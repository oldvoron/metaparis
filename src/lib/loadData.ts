import * as topojson from 'topojson-client'
import type { Topology, Objects } from 'topojson-specification'
import type { Baseline } from './types'

export interface ParisLayers {
  arrondissements: GeoJSON.FeatureCollection
  quartiers: GeoJSON.FeatureCollection
  water: GeoJSON.FeatureCollection
  ppri: GeoJSON.FeatureCollection
  buildings: GeoJSON.FeatureCollection
  streets: GeoJSON.FeatureCollection
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`failed to load ${url}: HTTP ${res.status}`)
  return (await res.json()) as T
}

export async function loadParisLayers(): Promise<ParisLayers> {
  const [topo, urban] = await Promise.all([
    fetchJson<Topology<Objects>>('/data/paris.topojson'),
    fetchJson<Topology<Objects>>('/data/urban.topojson'),
  ])
  const layer = (t: Topology<Objects>, name: string) =>
    topojson.feature(t, t.objects[name]) as unknown as GeoJSON.FeatureCollection
  return {
    arrondissements: layer(topo, 'arrondissements'),
    quartiers: layer(topo, 'quartiers'),
    water: layer(topo, 'water'),
    ppri: layer(topo, 'ppri'),
    buildings: layer(urban, 'buildings'),
    streets: layer(urban, 'streets'),
  }
}

export function loadBaseline(): Promise<Baseline> {
  return fetchJson<Baseline>('/data/baseline.json')
}
