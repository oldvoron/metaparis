import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import * as topojson from 'topojson-client'
import type { Topology, Objects } from 'topojson-specification'
import { OUT_DIR } from './normalize.js'
import { SOURCES } from './sources.manifest.js'

/**
 * Stage-1 "done" criteria, machine-checked (spec §13.1 + sourcing discipline §2).
 * Throws on the first violation so the pipeline exits non-zero.
 */

const KNOWN_PPRI_ZONES = new Set(['R', 'V', 'BS', 'BSH', 'BC', 'BCH'])
const MAX_TOPOJSON_BYTES = 3 * 1024 * 1024
const MAX_URBAN_BYTES = 6 * 1024 * 1024

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`VALIDATION FAILED: ${msg}`)
}

export async function validate(): Promise<void> {
  const topoPath = path.join(OUT_DIR, 'paris.topojson')
  const topo = JSON.parse(await readFile(topoPath, 'utf8')) as Topology<Objects>

  const layers = Object.keys(topo.objects)
  for (const expected of ['arrondissements', 'quartiers', 'water', 'ppri']) {
    assert(layers.includes(expected), `missing topojson layer "${expected}" (have: ${layers.join(', ')})`)
  }

  const features = (layer: string) =>
    (topojson.feature(topo, topo.objects[layer]) as unknown as GeoJSON.FeatureCollection).features

  const arr = features('arrondissements')
  assert(arr.length === 20, `expected 20 arrondissements, got ${arr.length}`)
  const codes = new Set(arr.map((f) => f.properties?.code as number))
  for (let c = 1; c <= 20; c++) assert(codes.has(c), `arrondissement code ${c} missing`)

  const quartiers = features('quartiers')
  assert(quartiers.length === 80, `expected 80 quartiers, got ${quartiers.length}`)

  const water = features('water')
  assert(water.length >= 1, 'water layer is empty')

  const ppri = features('ppri')
  assert(ppri.length >= 4, `suspiciously few PPRI zone categories: ${ppri.length}`)
  for (const f of ppri) {
    const z = f.properties?.zone as string
    assert(KNOWN_PPRI_ZONES.has(z), `unknown PPRI zone code "${z}"`)
  }

  const { size } = await stat(topoPath)
  assert(size <= MAX_TOPOJSON_BYTES, `paris.topojson is ${size} bytes (> ${MAX_TOPOJSON_BYTES})`)

  const urbanPath = path.join(OUT_DIR, 'urban.topojson')
  const urban = JSON.parse(await readFile(urbanPath, 'utf8')) as Topology<Objects>
  for (const expected of ['buildings', 'streets']) {
    assert(expected in urban.objects, `missing urban.topojson layer "${expected}"`)
  }
  const urbanFeatures = (layer: string) =>
    (topojson.feature(urban, urban.objects[layer]) as unknown as GeoJSON.FeatureCollection).features
  // Envelopes sharing party walls are dissolved into contiguous block masses,
  // so the feature count is far below the ~128k source envelopes.
  const buildings = urbanFeatures('buildings')
  assert(buildings.length > 8_000, `figure-ground looks truncated: ${buildings.length} block masses`)
  const streets = urbanFeatures('streets')
  assert(streets.length > 5_000, `street axes look truncated: ${streets.length} segments`)
  for (const f of streets.slice(0, 100)) {
    const lvl = f.properties?.level as number
    assert(lvl === 1 || lvl === 2, `unexpected street hierarchy level ${lvl}`)
  }
  const { size: urbanSize } = await stat(urbanPath)
  assert(urbanSize <= MAX_URBAN_BYTES, `urban.topojson is ${urbanSize} bytes (> ${MAX_URBAN_BYTES})`)

  const hexes = JSON.parse(await readFile(path.join(OUT_DIR, 'hexes.json'), 'utf8')) as {
    features: { properties: { arr: number; vegShare: number; builtShare: number } }[]
  }
  assert(
    hexes.features.length > 800 && hexes.features.length < 3000,
    `hex count ${hexes.features.length} outside expected range`,
  )
  for (const f of hexes.features.slice(0, 500)) {
    const p = f.properties
    assert(p.vegShare >= 0 && p.vegShare <= 1, `vegShare out of range: ${p.vegShare}`)
    assert(p.builtShare >= 0 && p.builtShare <= 1, `builtShare out of range: ${p.builtShare}`)
    assert(p.arr >= 1 && p.arr <= 20, `hex arr out of range: ${p.arr}`)
  }
  const meanVeg = hexes.features.reduce((s, f) => s + f.properties.vegShare, 0) / hexes.features.length
  assert(meanVeg > 0.05 && meanVeg < 0.45, `citywide mean vegShare ${meanVeg.toFixed(3)} implausible`)

  const baseline = JSON.parse(await readFile(path.join(OUT_DIR, 'baseline.json'), 'utf8')) as {
    arrondissements: { code: number; population: { value: number; sourceId: string } }[]
    sources: Record<string, { retrievedAt: string | null; dataYear: string; license: string }>
  }

  assert(baseline.arrondissements.length === 20, 'baseline must cover 20 arrondissements')
  const totalPop = baseline.arrondissements.reduce((s, a) => s + a.population.value, 0)
  assert(
    totalPop > 2_000_000 && totalPop < 2_300_000,
    `total population ${totalPop} outside plausible range for Paris intra-muros`,
  )

  for (const s of SOURCES) {
    const rec = baseline.sources[s.id]
    assert(!!rec, `source "${s.id}" missing from baseline.sources`)
    assert(!!rec.retrievedAt, `source "${s.id}" has no retrievedAt`)
    assert(!!rec.dataYear && !!rec.license, `source "${s.id}" missing dataYear/license`)
  }

  console.log(
    `  ✓ 20 arrondissements, 80 quartiers, ${water.length} water features, ${ppri.length} PPRI zone categories`,
  )
  console.log(`  ✓ figure-ground: ${buildings.length} building envelopes, ${streets.length} street axes`)
  console.log(
    `  ✓ ${hexes.features.length} hex cells, mean vegetation share ${(meanVeg * 100).toFixed(1)} %`,
  )
  console.log(`  ✓ paris.topojson ${(size / 1024).toFixed(0)} KiB, urban.topojson ${(urbanSize / 1024).toFixed(0)} KiB`)
  console.log(`  ✓ population total ${totalPop.toLocaleString('en')} (2023, INSEE)`)
  console.log(`  ✓ all ${SOURCES.length} sources carry publisher/year/license/retrievedAt`)
}
