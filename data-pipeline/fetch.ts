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
  const ext =
    source.format === 'zip'
      ? 'zip'
      : source.format === 'json'
        ? 'json'
        : source.format === 'geotiff'
          ? 'tiff'
          : 'geojson'
  return path.join(RAW_DIR, `${source.id}.${ext}`)
}

/**
 * Pages through an ArcGIS FeatureServer/MapServer layer (resultOffset loop)
 * and stores the concatenated GeoJSON FeatureCollection.
 */
async function downloadArcgis(source: SourceEntry): Promise<LockEntry> {
  const pageSize = 3000
  const features: unknown[] = []
  for (let offset = 0; ; offset += pageSize) {
    const params = new URLSearchParams({
      where: source.arcgisWhere ?? '1=1',
      outFields: (source.arcgisFields ?? []).join(','),
      returnGeometry: 'true',
      outSR: '4326',
      geometryPrecision: '6',
      resultOffset: String(offset),
      resultRecordCount: String(pageSize),
      f: 'geojson',
    })
    const res = await fetch(`${source.downloadUrl}/query?${params}`)
    if (!res.ok) throw new Error(`${source.id}: HTTP ${res.status} at offset ${offset}`)
    const page = (await res.json()) as {
      features?: unknown[]
      properties?: { exceededTransferLimit?: boolean }
      exceededTransferLimit?: boolean
      error?: { message?: string }
    }
    if (page.error) throw new Error(`${source.id}: ${page.error.message ?? 'ArcGIS error'}`)
    features.push(...(page.features ?? []))
    process.stdout.write(`\r  ${source.id}: ${features.length} features`)
    const more = page.exceededTransferLimit ?? page.properties?.exceededTransferLimit ?? false
    if (!more || (page.features ?? []).length === 0) break
  }
  process.stdout.write('\n')
  const body = Buffer.from(JSON.stringify({ type: 'FeatureCollection', features }))
  await writeFile(rawPath(source), body)
  return {
    id: source.id,
    url: source.downloadUrl,
    retrievedAt: new Date().toISOString(),
    sha256: createHash('sha256').update(body).digest('hex'),
    bytes: body.length,
  }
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
    lock[source.id] = source.format === 'arcgis' ? await downloadArcgis(source) : await download(source)
    console.log(`  ${source.id}: ${lock[source.id].bytes} bytes`)
  }

  extractInsee()
  await writeFile(LOCK_PATH, JSON.stringify(lock, null, 2))
  return lock
}
