/**
 * Minimalist tree-density point icons (§8): deterministic dot sampling inside
 * each arrondissement polygon. The dots are a schematic device — their
 * density/visibility responds to the projected canopy level, they do not mark
 * real tree positions (the map legend and methodology say as much).
 */

/** mulberry32 — tiny deterministic PRNG so dots don't jump between renders. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Ring = [number, number][]

function pointInRing(x: number, y: number, ring: Ring): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function pointInPolygon(x: number, y: number, polygon: Ring[]): boolean {
  if (!pointInRing(x, y, polygon[0])) return false
  for (let h = 1; h < polygon.length; h++) {
    if (pointInRing(x, y, polygon[h])) return false
  }
  return true
}

const DOTS_PER_KM2 = 9

/** Samples schematic canopy dots for every arrondissement feature. */
export function buildCanopyDots(arrondissements: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = []

  for (const feature of arrondissements.features) {
    const code = feature.properties?.code as number
    const areaKm2 = ((feature.properties?.area_m2 as number) ?? 0) / 1e6
    const target = Math.max(6, Math.round(areaKm2 * DOTS_PER_KM2))
    const rand = mulberry32(code * 7919)

    const polygons: Ring[][] =
      feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates as Ring[]]
        : feature.geometry.type === 'MultiPolygon'
          ? (feature.geometry.coordinates as Ring[][])
          : []
    if (polygons.length === 0) continue

    // Sample within the bbox of the largest polygon, rejecting outside points.
    const outer = polygons.reduce((a, b) => (b[0].length > a[0].length ? b : a))
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [x, y] of outer[0]) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }

    let placed = 0
    let attempts = 0
    while (placed < target && attempts < target * 60) {
      attempts++
      const x = minX + rand() * (maxX - minX)
      const y = minY + rand() * (maxY - minY)
      if (!pointInPolygon(x, y, outer)) continue
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [x, y] },
        properties: { arr: code },
      })
      placed++
    }
  }

  return { type: 'FeatureCollection', features }
}
