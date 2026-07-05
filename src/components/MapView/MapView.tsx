import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { palette } from '../../theme/tokens'
import type { ParisLayers } from '../../lib/loadData'

export interface ChoroplethState {
  /** Hue for the active metric (one neutral hue per indicator, §8). */
  color: string
  /** Normalised intensity 0..1 per arrondissement code. */
  intensity: Record<number, number>
}

interface MapViewProps {
  layers: ParisLayers
  selected: number | null
  onSelect: (code: number | null) => void
  choropleth: ChoroplethState | null
}

const PARIS_BOUNDS: [[number, number], [number, number]] = [
  [2.2242, 48.8156],
  [2.4699, 48.9022],
]

/**
 * Schematic atlas-register map (spec §8/§10): no basemap tiles, only the
 * pipeline layers on an archival-paper background. Quartiers are the
 * aggregated blocks; arrondissements carry selection.
 */
export default function MapView({ layers, selected, onSelect, choropleth }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const selectedRef = useRef<number | null>(null)
  const styleReadyRef = useRef(false)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useEffect(() => {
    if (!containerRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [
          { id: 'background', type: 'background', paint: { 'background-color': palette.paper } },
        ],
      },
      bounds: PARIS_BOUNDS,
      fitBoundsOptions: { padding: 24 },
      attributionControl: false,
      dragRotate: false,
    })
    map.touchZoomRotate.disableRotation()
    if (import.meta.env.DEV) {
      ;(window as unknown as { __map?: maplibregl.Map }).__map = map
    }
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'Data: Ville de Paris (ODbL), INSEE',
      }),
    )
    mapRef.current = map

    map.on('load', () => {
      // The flex container may have settled after construction; refit.
      map.resize()
      map.fitBounds(PARIS_BOUNDS, { padding: 24, duration: 0 })
      map.addSource('ppri', { type: 'geojson', data: layers.ppri })
      map.addSource('water', { type: 'geojson', data: layers.water })
      map.addSource('quartiers', { type: 'geojson', data: layers.quartiers })
      map.addSource('buildings', { type: 'geojson', data: layers.buildings })
      map.addSource('streets', { type: 'geojson', data: layers.streets })
      map.addSource('arrondissements', {
        type: 'geojson',
        data: layers.arrondissements,
        promoteId: 'code',
      })

      map.addLayer({
        id: 'ppri-fill',
        type: 'fill',
        source: 'ppri',
        paint: { 'fill-color': palette.flood, 'fill-opacity': 0.3 },
      })
      map.addLayer({
        id: 'quartier-line',
        type: 'line',
        source: 'quartiers',
        paint: { 'line-color': palette.graphiteSoft, 'line-width': 0.35, 'line-opacity': 0.5 },
      })
      // Figure-ground: zinc building mass on limestone; local streets read as voids.
      map.addLayer({
        id: 'building-fill',
        type: 'fill',
        source: 'buildings',
        paint: { 'fill-color': palette.block, 'fill-opacity': 0.75 },
      })
      // Major/secondary axes carved through the mass in paper colour.
      map.addLayer({
        id: 'street-line',
        type: 'line',
        source: 'streets',
        paint: {
          'line-color': palette.paper,
          'line-width': ['case', ['==', ['get', 'level'], 1], 2.2, 1.1],
          'line-opacity': 0.9,
        },
      })
      map.addLayer({
        id: 'water-fill',
        type: 'fill',
        source: 'water',
        paint: { 'fill-color': palette.water, 'fill-opacity': 0.9 },
      })
      // Indicator choropleth: monochrome intensity within a single hue (§8).
      map.addLayer({
        id: 'arr-impact',
        type: 'fill',
        source: 'arrondissements',
        paint: {
          'fill-color': palette.graphite,
          'fill-opacity': [
            'interpolate',
            ['linear'],
            ['coalesce', ['feature-state', 'impact'], 0],
            0,
            0,
            1,
            0.62,
          ],
        },
      })
      map.addLayer({
        id: 'arr-selected',
        type: 'fill',
        source: 'arrondissements',
        paint: {
          'fill-color': palette.accent,
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            0.22,
            ['boolean', ['feature-state', 'hover'], false],
            0.1,
            0,
          ],
        },
      })
      map.addLayer({
        id: 'arr-line',
        type: 'line',
        source: 'arrondissements',
        paint: { 'line-color': palette.graphite, 'line-width': 0.9 },
      })

      let hovered: number | null = null
      map.on('mousemove', 'arr-selected', (e) => {
        const code = e.features?.[0]?.properties?.code as number | undefined
        if (code === undefined || code === hovered) return
        if (hovered !== null) {
          map.setFeatureState({ source: 'arrondissements', id: hovered }, { hover: false })
        }
        hovered = code
        map.setFeatureState({ source: 'arrondissements', id: code }, { hover: true })
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'arr-selected', () => {
        if (hovered !== null) {
          map.setFeatureState({ source: 'arrondissements', id: hovered }, { hover: false })
        }
        hovered = null
        map.getCanvas().style.cursor = ''
      })
      map.on('click', (e) => {
        const hits = map.queryRenderedFeatures(e.point, { layers: ['arr-selected'] })
        const code = (hits[0]?.properties?.code as number | undefined) ?? null
        onSelectRef.current(code === selectedRef.current ? null : code)
      })

      styleReadyRef.current = true
      map.fire('metaparis.ready')
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
    // Layers arrive once via App's single load; the map is built once around them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers])

  useEffect(() => {
    const map = mapRef.current
    const previous = selectedRef.current
    selectedRef.current = selected
    if (!map || !styleReadyRef.current) return
    if (previous !== null) {
      map.setFeatureState({ source: 'arrondissements', id: previous }, { selected: false })
    }
    if (selected !== null) {
      map.setFeatureState({ source: 'arrondissements', id: selected }, { selected: true })
    }
  }, [selected])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      map.setPaintProperty('arr-impact', 'fill-color', choropleth?.color ?? palette.graphite)
      for (let code = 1; code <= 20; code++) {
        map.setFeatureState(
          { source: 'arrondissements', id: code },
          { impact: choropleth?.intensity[code] ?? 0 },
        )
      }
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
  }, [choropleth])

  return <div ref={containerRef} className="map-container" data-testid="map" />
}
