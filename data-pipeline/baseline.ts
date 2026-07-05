import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import mapshaper from 'mapshaper'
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

/**
 * Overlays PPRI risk zones on arrondissement polygons and returns the share
 * of each arrondissement's area lying inside any PPRI zone.
 *
 * This feeds a *modelled* flood-exposure baseline: exposed population is
 * estimated as population × area share, i.e. assuming uniform population
 * density within each arrondissement. That crude assumption is carried as an
 * explicit caveat wherever the number is displayed (spec §2).
 */
async function computeFloodAreaShares(): Promise<Record<number, number>> {
  const tmp = path.join(RAW_DIR, 'normalized')
  const outFile = path.join(tmp, 'arr-flood-overlay.json')
  await mapshaper.runCommands(
    `-i ${path.join(tmp, 'arrondissements.geojson')}
     -each 'fullArea=this.area'
     -clip ${path.join(tmp, 'ppri.geojson')}
     -each 'floodArea=this.area'
     -o format=json ${outFile}`,
  )
  const rows = JSON.parse(await readFile(outFile, 'utf8')) as {
    code: number
    fullArea: number
    floodArea: number
  }[]
  const shares: Record<number, number> = {}
  for (let code = 1; code <= 20; code++) shares[code] = 0
  for (const r of rows) shares[r.code] = r.floodArea / r.fullArea
  return shares
}

export async function buildBaseline(lock: LockFile): Promise<void> {
  const arrondissements = await parsePopulation()
  const canopy = await parseCanopy()
  const floodAreaShares = await computeFloodAreaShares()

  const exposedThousands =
    arrondissements.reduce((sum, a) => sum + a.population.value * floodAreaShares[a.code], 0) / 1000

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
    citywide: {
      canopyCover: canopy,
      floodExposure: {
        exposedThousands: Number(exposedThousands.toFixed(1)),
        floodAreaShares,
        sourceIds: ['insee-population', 'ppri-zones'],
        confidence: 'modelled range',
        notes:
          'Overlay estimate: INSEE population × share of arrondissement area inside PPRI zones, assuming uniform density within each arrondissement. Regulatory reference flood: crue de type 1910.',
      },
    },
    sources,
  }

  await writeFile(path.join(OUT_DIR, 'baseline.json'), JSON.stringify(baseline, null, 2))
}
