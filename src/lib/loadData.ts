import * as topojson from 'topojson-client'
import type { Topology, Objects } from 'topojson-specification'
import type { Baseline } from './types'

export interface ParisLayers {
  arrondissements: GeoJSON.FeatureCollection
  quartiers: GeoJSON.FeatureCollection
  water: GeoJSON.FeatureCollection
  ppri: GeoJSON.FeatureCollection
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`failed to load ${url}: HTTP ${res.status}`)
  return (await res.json()) as T
}

export async function loadParisLayers(): Promise<ParisLayers> {
  const topo = await fetchJson<Topology<Objects>>('/data/paris.topojson')
  const layer = (name: string) =>
    topojson.feature(topo, topo.objects[name]) as unknown as GeoJSON.FeatureCollection
  return {
    arrondissements: layer('arrondissements'),
    quartiers: layer('quartiers'),
    water: layer('water'),
    ppri: layer('ppri'),
  }
}

export function loadBaseline(): Promise<Baseline> {
  return fetchJson<Baseline>('/data/baseline.json')
}
