import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { palette, demoPalette, indicatorHues } from '../../theme/tokens'
import type { ParisLayers } from '../../lib/loadData'
import { buildCanopyDots } from '../../lib/canopyDots'

export interface ChoroplethState {
  /** Bin fill colours, light → dark (single-hue sequential ramp, §8). */
  colors: string[]
  /** Bin index (0–4) per arrondissement code. */
  binOf: Record<number, number>
  /** All-zero scenario: keep the map unfilled (the legend explains). */
  zero: boolean
}

export interface HexView {
  /** Which measured hex property to encode. */
  field: 'vegShare' | 'builtShare'
  /** Bin fill colours, light → dark. */
  colors: string[]
  /** Bin boundaries (length 6) over the 0..1 field values. */
  breaks: number[]
}

interface MapViewProps {
  layers: ParisLayers
  selected: number | null
  onSelect: (code: number | null) => void
  choropleth: ChoroplethState | null
  /** Projected canopy level (% of area, midpoint) per arrondissement — drives the tree-density dots (§8). */
  canopyByArr?: Record<number, number>
  /** Hex-resolution overlay (revision brief #6): measured within-arrondissement structure. */
  hexView?: HexView | null
  /** Axonometric mode (§10): tilts the camera and extrudes quartier blocks. */
  axonometric?: boolean
  /** Schematic block height in metres per arrondissement (axonometric mode). */
  extrusionByArr?: Record<number, number>
  /** Demo / conference skin (revision v2 §2): dark background, glowing Seine. */
  demoMode?: boolean
  /** Exposes the map instance (camera sync in compare mode). */
  onMapReady?: (map: maplibregl.Map) => void
}

const BASE_BLOCK_HEIGHT_M = 16

const PARIS_BOUNDS: [[number, number], [number, number]] = [
  [2.2242, 48.8156],
  [2.4699, 48.9022],
]

/**
 * Schematic atlas-register map (spec §8/§10): no basemap tiles, only the
 * pipeline layers on an archival-paper background. Quartiers are the
 * aggregated blocks; arrondissements carry selection.
 */
export default function MapView({
  layers,
  selected,
  onSelect,
  choropleth,
  canopyByArr,
  hexView,
  axonometric = false,
  extrusionByArr,
  demoMode = false,
  onMapReady,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const selectedRef = useRef<number | null>(null)
  const styleReadyRef = useRef(false)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const onMapReadyRef = useRef(onMapReady)
  onMapReadyRef.current = onMapReady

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
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'Data: Ville de Paris (ODbL), INSEE',
      }),
    )
    mapRef.current = map

    // The map lives in a flex column that can be 0-height at construction time
    // (the scrubber sibling settles a frame later). Refit whenever the
    // container gains real size until Paris is framed, then stop.
    let framed = false
    const container = containerRef.current
    const ro = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect()
      if (width < 20 || height < 20) return
      map.resize()
      if (!framed) {
        map.fitBounds(PARIS_BOUNDS, { padding: 24, duration: 0 })
        framed = true
      }
    })
    ro.observe(container)

    map.on('load', () => {
      map.resize()
      if (!framed) {
        map.fitBounds(PARIS_BOUNDS, { padding: 24, duration: 0 })
        framed = true
      }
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
      // Axonometric block extrusion (§10): quartier-level schematic volumes,
      // explicitly not a building reconstruction. Hidden until toggled.
      map.addLayer({
        id: 'block-extrusion',
        type: 'fill-extrusion',
        source: 'quartiers',
        layout: { visibility: 'none' },
        paint: {
          'fill-extrusion-color': palette.block,
          'fill-extrusion-opacity': 0.45,
          'fill-extrusion-height': BASE_BLOCK_HEIGHT_M,
          'fill-extrusion-height-transition': { duration: 600, delay: 0 },
        },
      })
      // Tree-density dots (§8): schematic device, not real tree positions.
      map.addSource('canopy-dots', { type: 'geojson', data: buildCanopyDots(layers.arrondissements) })
      map.addLayer({
        id: 'canopy-dots',
        type: 'circle',
        source: 'canopy-dots',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.4, 14, 3.2],
          'circle-color': indicatorHues.canopyCover,
          'circle-opacity': 0.35,
        },
      })
      // Hex overlay (revision brief #6): measured within-arrondissement structure.
      map.addSource('hexes', { type: 'geojson', data: layers.hexes })
      map.addLayer({
        id: 'hex-fill',
        type: 'fill',
        source: 'hexes',
        layout: { visibility: 'none' },
        paint: { 'fill-color': palette.block, 'fill-opacity': 0.92 },
      })
      map.addLayer({
        id: 'hex-line',
        type: 'line',
        source: 'hexes',
        layout: { visibility: 'none' },
        paint: { 'line-color': palette.paper, 'line-width': 0.4 },
      })
      // Indicator choropleth: binned single-hue sequential fill (§8, revision #6).
      map.addLayer({
        id: 'arr-impact',
        type: 'fill',
        source: 'arrondissements',
        paint: {
          'fill-color': palette.graphite,
          'fill-opacity': 0,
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
      onMapReadyRef.current?.(map)
      // Expose the live, loaded map for verification (points to this instance only).
      if (import.meta.env.DEV) {
        ;(window as unknown as { __map?: maplibregl.Map }).__map = map
      }
    })

    return () => {
      styleReadyRef.current = false
      ro.disconnect()
      map.remove()
      mapRef.current = null
    }
    // Layers arrive once via App's single load; the map is built once around them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers])

  // Demo / conference skin (revision v2 §2): swap the atlas palette for a dark
  // command-center one and pulse a glow on the Seine. Indicator choropleth
  // colours are NOT touched — encoding stays one neutral hue per indicator.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    let raf = 0
    const apply = () => {
      const p = demoMode ? demoPalette : palette
      map.setPaintProperty('background', 'background-color', p.paper)
      map.setPaintProperty('building-fill', 'fill-color', p.block)
      map.setPaintProperty('quartier-line', 'line-color', p.graphiteSoft)
      map.setPaintProperty('street-line', 'line-color', p.graphiteSoft)
      map.setPaintProperty('arr-line', 'line-color', p.graphite)
      map.setPaintProperty('ppri-fill', 'fill-color', p.flood)
      map.setPaintProperty('canopy-dots', 'circle-color', indicatorHues.canopyCover)
      map.setPaintProperty('water-fill', 'fill-color', p.water)
      if (demoMode) {
        map.setPaintProperty('canopy-dots', 'circle-opacity', 0.55)
        // Gentle opacity pulse on the Seine — the glow *technique*, kept subtle.
        const t0 = performance.now()
        const pulse = () => {
          const m = mapRef.current
          if (!m || !styleReadyRef.current) return
          const v = 0.7 + 0.25 * (0.5 + 0.5 * Math.sin((performance.now() - t0) / 900))
          m.setPaintProperty('water-fill', 'fill-opacity', v)
          raf = requestAnimationFrame(pulse)
        }
        raf = requestAnimationFrame(pulse)
      } else {
        map.setPaintProperty('canopy-dots', 'circle-opacity', 0.35)
        map.setPaintProperty('water-fill', 'fill-opacity', 0.9)
      }
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
    return () => cancelAnimationFrame(raf)
  }, [demoMode])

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
      const active = !!choropleth && !choropleth.zero
      if (active) {
        const c = choropleth.colors
        map.setPaintProperty('arr-impact', 'fill-color', [
          'step',
          ['coalesce', ['feature-state', 'bin'], 0],
          c[0],
          0.5,
          c[1],
          1.5,
          c[2],
          2.5,
          c[3],
          3.5,
          c[4],
        ] as never)
      }
      map.setPaintProperty('arr-impact', 'fill-opacity', active ? 0.72 : 0)
      for (let code = 1; code <= 20; code++) {
        map.setFeatureState(
          { source: 'arrondissements', id: code },
          { bin: choropleth?.binOf[code] ?? 0 },
        )
      }
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
  }, [choropleth])

  // Hex overlay: bin the (measured field × per-arrondissement scenario factor)
  // with a step expression, and hide the arrondissement choropleth while active.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      const on = !!hexView
      map.setLayoutProperty('hex-fill', 'visibility', on ? 'visible' : 'none')
      map.setLayoutProperty('hex-line', 'visibility', on ? 'visible' : 'none')
      map.setLayoutProperty('canopy-dots', 'visibility', on ? 'none' : 'visible')
      // In hex mode the cells are the primary layer: mute the figure-ground
      // underneath so the sequential fill reads clearly on paper.
      map.setLayoutProperty('building-fill', 'visibility', on ? 'none' : 'visible')
      map.setLayoutProperty('street-line', 'visibility', on ? 'none' : 'visible')
      if (on) {
        const step: unknown[] = ['step', ['get', hexView.field], hexView.colors[0]]
        for (let i = 1; i < 5; i++) step.push(hexView.breaks[i], hexView.colors[i])
        map.setPaintProperty('hex-fill', 'fill-color', step as never)
      }
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
  }, [hexView])

  // Dot opacity tracks the projected canopy level per arrondissement:
  // 14 % of area → nearly invisible, 30 % → prominent. Monochrome intensity (§8).
  useEffect(() => {
    const map = mapRef.current
    if (!map || !canopyByArr) return
    const apply = () => {
      const match: (string | number | string[])[] = ['match', ['get', 'arr']]
      for (let code = 1; code <= 20; code++) {
        const level = canopyByArr[code] ?? 17.5
        match.push(code, Math.min(0.85, Math.max(0.06, ((level - 14) / 16) * 0.8)))
      }
      match.push(0.3)
      map.setPaintProperty('canopy-dots', 'circle-opacity', match as never)
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
  }, [canopyByArr])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      map.setLayoutProperty('block-extrusion', 'visibility', axonometric ? 'visible' : 'none')
      map.jumpTo(axonometric ? { pitch: 48, bearing: -12 } : { pitch: 0, bearing: 0 })
      if (axonometric && extrusionByArr) {
        const match: (string | number | string[])[] = ['match', ['get', 'arrondissement']]
        for (let code = 1; code <= 20; code++) {
          match.push(code, extrusionByArr[code] ?? BASE_BLOCK_HEIGHT_M)
        }
        match.push(BASE_BLOCK_HEIGHT_M)
        map.setPaintProperty('block-extrusion', 'fill-extrusion-height', match as never)
      }
    }
    if (styleReadyRef.current) apply()
    else map.once('metaparis.ready', apply)
  }, [axonometric, extrusionByArr])

  return <div ref={containerRef} className="map-container" data-testid="map" />
}
