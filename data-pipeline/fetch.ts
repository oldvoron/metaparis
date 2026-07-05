import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { SOURCES, type SourceEntry } from './sources.manifest.js'

export const RAW_DIR = new URL('./raw/', import.meta.url).pathname
const LOCK_PATH = path.join(RAW_DIR, 'fetch.lock.json')

export interface LockEntry {
  id: string
  url: string
  retrievedAt: string
  sha256: string
  bytes: number
}

export type LockFile = Record<string, LockEntry>

function rawPath(source: SourceEntry): string {
  const ext = source.format === 'zip' ? 'zip' : source.format === 'json' ? 'json' : 'geojson'
  return path.join(RAW_DIR, `${source.id}.${ext}`)
}

async function download(source: SourceEntry): Promise<LockEntry> {
  const res = await fetch(source.downloadUrl, { redirect: 'follow' })
  if (!res.ok) {
    throw new Error(`${source.id}: HTTP ${res.status} from ${source.downloadUrl}`)
  }
  const body = Buffer.from(await res.arrayBuffer())
  if (body.length < 200) {
    throw new Error(`${source.id}: suspiciously small response (${body.length} bytes)`)
  }
  await writeFile(rawPath(source), body)
  return {
    id: source.id,
    url: source.downloadUrl,
    retrievedAt: new Date().toISOString(),
    sha256: createHash('sha256').update(body).digest('hex'),
    bytes: body.length,
  }
}

/** INSEE ships a zip; we only need the communes file (arrondissements municipaux live there). */
function extractInsee(): void {
  const zip = path.join(RAW_DIR, 'insee-population.zip')
  execFileSync('unzip', ['-o', '-q', zip, 'donnees_communes.csv', '-d', RAW_DIR])
}

export async function fetchAll(force = false): Promise<LockFile> {
  await mkdir(RAW_DIR, { recursive: true })
  let lock: LockFile = {}
  if (!force && existsSync(LOCK_PATH)) {
    lock = JSON.parse(await readFile(LOCK_PATH, 'utf8')) as LockFile
  }

  for (const source of SOURCES) {
    if (!force && lock[source.id] && existsSync(rawPath(source))) {
      console.log(`  ${source.id}: cached (${lock[source.id].bytes} bytes)`)
      continue
    }
    console.log(`  ${source.id}: downloading…`)
    lock[source.id] = await download(source)
    console.log(`  ${source.id}: ${lock[source.id].bytes} bytes`)
  }

  extractInsee()
  await writeFile(LOCK_PATH, JSON.stringify(lock, null, 2))
  return lock
}
