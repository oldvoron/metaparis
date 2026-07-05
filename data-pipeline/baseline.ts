import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { RAW_DIR, type LockFile } from './fetch.js'
import { OUT_DIR } from './normalize.js'
import { SOURCES } from './sources.manifest.js'

/**
 * Baseline (status quo) statistics consumed by the scenario engine.
 *
 * Every value block carries a `sourceId` resolving into the embedded `sources`
 * table (publisher, data year, license, retrieval date) plus a confidence tier
 * per spec §2. Only pipeline-derived open data lives here; literature-derived
 * constants (e.g. modal split from the IdFM/IPR mobility survey) belong to the
 * scenario-engine coefficient registry where they carry full citations.
 */

interface SourcedValue<T> {
  value: T
  sourceId: string
  confidence: 'measured'
  notes?: string
}

interface ArrondissementBaseline {
  code: number
  insee: string
  name: string
  population: SourcedValue<number>
}

async function parsePopulation(): Promise<ArrondissementBaseline[]> {
  const csv = await readFile(path.join(RAW_DIR, 'donnees_communes.csv'), 'utf8')
  const rows: ArrondissementBaseline[] = []
  for (const line of csv.split('\n')) {
    const cols = line.split(';')
    const com = cols[6]
    if (!com || !/^751[0-2]\d$/.test(com)) continue
    rows.push({
      code: Number(com) - 75100,
      insee: com,
      name: cols[7],
      population: {
        value: Number(cols[8]),
        sourceId: 'insee-population',
        confidence: 'measured',
        notes: 'Population municipale (PMUN), reference date 2023-01-01.',
      },
    })
  }
  return rows.sort((a, b) => a.code - b.code)
}

interface CanopyRecord {
  annee: string
  typologie: string
  valeur: number
}

async function parseCanopy(): Promise<Record<string, unknown>> {
  const json = JSON.parse(await readFile(path.join(RAW_DIR, 'canopy-index.json'), 'utf8')) as {
    results: CanopyRecord[]
  }
  const series = json.results
    .filter((r) => r.typologie === 'Intramuros')
    .map((r) => ({ year: Number(r.annee), pct: r.valeur }))
    .sort((a, b) => a.year - b.year)
  return {
    scope: 'Ville de Paris intra-muros, excluding Bois de Boulogne and Bois de Vincennes',
    series,
    sourceId: 'canopy-index',
    confidence: 'measured',
    notes:
      'Citywide only; per-arrondissement canopy baseline is not published in this dataset and is deferred to stage 4 sourcing.',
  }
}

export async function buildBaseline(lock: LockFile): Promise<void> {
  const arrondissements = await parsePopulation()
  const canopy = await parseCanopy()

  const sources = Object.fromEntries(
    SOURCES.map((s) => [
      s.id,
      {
        title: s.title,
        publisher: s.publisher,
        infoUrl: s.infoUrl,
        dataYear: s.dataYear,
        license: s.license,
        retrievedAt: lock[s.id]?.retrievedAt ?? null,
        notes: s.notes ?? null,
      },
    ]),
  )

  const baseline = {
    generatedAt: new Date().toISOString(),
    unit: 'Ville de Paris intra-muros — 20 arrondissements',
    arrondissements,
    citywide: { canopyCover: canopy },
    sources,
  }

  await writeFile(path.join(OUT_DIR, 'baseline.json'), JSON.stringify(baseline, null, 2))
}
