import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fromArrayBuffer } from 'geotiff'
import mapshaper from 'mapshaper'
import { RAW_DIR } from './fetch.js'
import { OUT_DIR } from './normalize.js'

/**
 * Hexagonal aggregation (revision brief #6): within-arrondissement structure
 * from two REAL layers —
 *  - vegShare: fraction of the cell covered by vegetation ≥ 3 m, from the
 *    APUR 2021 vegetation-height raster (measured);
 *  - builtShare: fraction of the cell covered by building envelopes, from the
 *    APUR emprise bâtie (measured; centroid-assigned, so block-scale
 *    approximate at cell edges).
 * No synthetic downscaling: the hex layer shows measured baseline structure;
 * the frontend only modulates it by the scenario's per-arrondissement factor.
 */

const BBOX = { west: 2.2242, south: 48.8156, east: 2.4699, north: 48.9022 }
const LAT0 = (BBOX.south + BBOX.north) / 2
const M_PER_DEG_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)
const M_PER_DEG_LAT = 110574
/** Hex circumradius in metres (pointy-top); width ≈ R·√3 ≈ 310 m. */
const R = 180
/** Canopy band: ≥3 m is a tree; the upper cap discards building-edge artifacts
 *  in the unmasked MNE−MNT surface model (values run to ~1000 m otherwise). */
const TREE_MIN_M = 3
const TREE_MAX_M = 35

const toXY = (lon: number, lat: number): [number, number] => [
  (lon - BBOX.west) * M_PER_DEG_LON,
  (lat - BBOX.south) * M_PER_DEG_LAT,
]
const toLonLat = (x: number, y: number): [number, number] => [
  BBOX.west + x / M_PER_DEG_LON,
  BBOX.south + y / M_PER_DEG_LAT,
]

/** Pointy-top axial coordinates with cube rounding. */
function hexIndexAt(x: number, y: number): string {
  const q = ((Math.sqrt(3) / 3) * x - y / 3) / R
  const r = ((2 / 3) * y) / R
  let rq = Math.round(q)
  let rr = Math.round(r)
  const rs = Math.round(-q - r)
  const dq = Math.abs(rq - q)
  const dr = Math.abs(rr - r)
  const ds = Math.abs(rs + q + r)
  if (dq > dr && dq > ds) rq = -rr - rs
  else if (dr > ds) rr = -rq - rs
  return `${rq},${rr}`
}

function hexCenter(key: string): [number, number] {
  const [q, r] = key.split(',').map(Number)
  return [R * Math.sqrt(3) * (q + r / 2), R * 1.5 * r]
}

function hexPolygon(key: string): [number, number][] {
  const [cx, cy] = hexCenter(key)
  const pts: [number, number][] = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    pts.push(toLonLat(cx + R * Math.cos(angle), cy + R * Math.sin(angle)))
  }
  pts.push(pts[0])
  return pts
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

interface ArrFeature {
  code: number
  polygons: Ring[][]
}

function arrondissementAt(lon: number, lat: number, arrs: ArrFeature[]): number | null {
  for (const arr of arrs) {
    for (const poly of arr.polygons) {
      if (pointInRing(lon, lat, poly[0]) && !poly.slice(1).some((h) => pointInRing(lon, lat, h))) {
        return arr.code
      }
    }
  }
  return null
}

interface HexAccumulator {
  pixels: number
  vegPixels: number
  builtArea: number
}

export async function buildHexes(): Promise<void> {
  const tmp = path.join(RAW_DIR, 'normalized')

  // 1. Vegetation raster → per-hex vegetation share.
  const tiffBytes = await readFile(path.join(RAW_DIR, 'vegetation-height.tiff'))
  const tiff = await fromArrayBuffer(
    tiffBytes.buffer.slice(tiffBytes.byteOffset, tiffBytes.byteOffset + tiffBytes.byteLength),
  )
  const image = await tiff.getImage()
  const width = image.getWidth()
  const height = image.getHeight()
  const [raster] = (await image.readRasters()) as unknown as [Float32Array]

  const cells = new Map<string, HexAccumulator>()
  const acc = (key: string): HexAccumulator => {
    let c = cells.get(key)
    if (!c) {
      c = { pixels: 0, vegPixels: 0, builtArea: 0 }
      cells.set(key, c)
    }
    return c
  }

  const degPerPxX = (BBOX.east - BBOX.west) / width
  const degPerPxY = (BBOX.north - BBOX.south) / height
  for (let py = 0; py < height; py++) {
    const lat = BBOX.north - (py + 0.5) * degPerPxY
    for (let px = 0; px < width; px++) {
      const lon = BBOX.west + (px + 0.5) * degPerPxX
      const [x, y] = toXY(lon, lat)
      const cell = acc(hexIndexAt(x, y))
      cell.pixels++
      const h = raster[py * width + px]
      if (h >= TREE_MIN_M && h <= TREE_MAX_M) cell.vegPixels++
    }
  }

  // 2. Building envelopes → per-hex built area (centroid assignment).
  const centroidsFile = path.join(tmp, 'building-centroids.json')
  await mapshaper.runCommands(
    `-i ${path.join(RAW_DIR, 'buildings.geojson')}
     -each 'cx=this.centroidX, cy=this.centroidY, a=this.area'
     -drop geometry
     -o format=json ${centroidsFile}`,
  )
  const centroids = JSON.parse(await readFile(centroidsFile, 'utf8')) as {
    cx: number
    cy: number
    a: number
  }[]
  for (const b of centroids) {
    if (!b || typeof b.cx !== 'number') continue
    const [x, y] = toXY(b.cx, b.cy)
    acc(hexIndexAt(x, y)).builtArea += b.a
  }

  // 3. Assign arrondissements by hex centre; drop hexes outside the city.
  const arrGeo = JSON.parse(
    await readFile(path.join(tmp, 'arrondissements.geojson'), 'utf8'),
  ) as GeoJSON.FeatureCollection
  const arrs: ArrFeature[] = arrGeo.features.map((f) => {
    const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon
    return {
      code: (f.properties as { code: number }).code,
      polygons:
        g.type === 'Polygon' ? [g.coordinates as Ring[]] : (g.coordinates as Ring[][]),
    }
  })

  const hexAreaM2 = ((3 * Math.sqrt(3)) / 2) * R * R
  const features: GeoJSON.Feature[] = []
  let id = 0
  for (const [key, cell] of cells) {
    if (cell.pixels < 10) continue
    const [cx, cy] = hexCenter(key)
    const [lon, lat] = toLonLat(cx, cy)
    const arr = arrondissementAt(lon, lat, arrs)
    if (arr === null) continue
    features.push({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [hexPolygon(key)] },
      properties: {
        id: id++,
        arr,
        vegShare: Number((cell.vegPixels / cell.pixels).toFixed(3)),
        builtShare: Number(Math.min(1, cell.builtArea / hexAreaM2).toFixed(3)),
      },
    })
  }

  await writeFile(
    path.join(OUT_DIR, 'hexes.json'),
    JSON.stringify({ type: 'FeatureCollection', features }),
  )
}
