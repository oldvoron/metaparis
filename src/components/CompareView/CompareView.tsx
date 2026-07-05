import { useMemo, useRef, useState } from 'react'
import type maplibregl from 'maplibre-gl'
import MapView, { type ChoroplethState } from '../MapView/MapView'
import type { ParisLayers } from '../../lib/loadData'
import { applyScenario } from '../../scenario-engine/engine'
import { PACKAGES } from '../../scenario-engine/packages'
import { indicatorById } from '../../scenario-engine/indicators'
import type { EngineContext, EngineResult, IndicatorId, ScenarioParams } from '../../scenario-engine/types'
import { indicatorHues } from '../../theme/tokens'
import { formatRange } from '../../lib/format'

type CompareMetric = IndicatorId | 'composite'

interface CompareViewProps {
  layers: ParisLayers
  engineContext: EngineContext
  /** The configuration currently loaded in single view (may be free-mode). */
  currentParams: ScenarioParams
  currentLabel: string
}

const METRICS: { id: CompareMetric; label: string }[] = [
  { id: 'modalCar', label: 'Car share' },
  { id: 'airQuality', label: 'Air quality' },
  { id: 'heatIsland', label: 'Heat island' },
  { id: 'canopyCover', label: 'Canopy' },
  { id: 'floodExposure', label: 'Flood exposure' },
  { id: 'composite', label: 'Composite' },
]

const SUMMARY_IDS: IndicatorId[] = ['modalCar', 'modalBike', 'airQuality', 'heatIsland', 'canopyCover', 'floodExposure']

function midpoints(result: EngineResult, metric: CompareMetric): number[] {
  return result.arrondissements.map((a) => {
    if (metric === 'composite') return (a.score.low + a.score.high) / 2
    const r = a.perIndicator[metric]
    return r ? (r.low + r.high) / 2 : 0
  })
}

function canopyByArr(result: EngineResult): Record<number, number> {
  const canopy = result.indicators.find((i) => i.id === 'canopyCover')!
  const out: Record<number, number> = {}
  for (const a of result.arrondissements) {
    const local = a.perIndicator.canopyCover
    out[a.code] = canopy.baseline + (local ? (local.low + local.high) / 2 : 0)
  }
  return out
}

/**
 * Split-view comparison (§8): two scenarios on synchronised maps, the same
 * indicator layer on both, intensities normalised on a SHARED scale so the
 * two sides are directly comparable.
 */
export default function CompareView({ layers, engineContext, currentParams, currentLabel }: CompareViewProps) {
  const [aId, setAId] = useState<string>('current')
  const [bId, setBId] = useState<string>(PACKAGES[0].id)
  const [metric, setMetric] = useState<CompareMetric>('airQuality')
  const maps = useRef<(maplibregl.Map | null)[]>([null, null])
  const syncing = useRef(false)

  const options = [
    { id: 'current', label: `Current configuration (${currentLabel})`, params: currentParams },
    ...PACKAGES.map((p) => ({ id: p.id, label: p.name, params: p.params })),
  ]
  const paramsOf = (id: string) => options.find((o) => o.id === id)!.params

  const resultA = useMemo(() => applyScenario(paramsOf(aId), engineContext), [aId, currentParams, engineContext])
  const resultB = useMemo(() => applyScenario(paramsOf(bId), engineContext), [bId, currentParams, engineContext])

  const [choroA, choroB] = useMemo<[ChoroplethState, ChoroplethState]>(() => {
    const midsA = midpoints(resultA, metric)
    const midsB = midpoints(resultB, metric)
    const maxAbs = Math.max(...midsA.map(Math.abs), ...midsB.map(Math.abs), 1e-9)
    const toState = (mids: number[]): ChoroplethState => {
      const intensity: Record<number, number> = {}
      mids.forEach((m, i) => {
        intensity[i + 1] = Math.abs(m) / maxAbs
      })
      return { color: indicatorHues[metric], intensity }
    }
    return [toState(midsA), toState(midsB)]
  }, [resultA, resultB, metric])

  const registerMap = (index: 0 | 1) => (map: maplibregl.Map) => {
    maps.current[index] = map
    map.on('move', () => {
      if (syncing.current) return
      const other = maps.current[1 - index]
      if (!other) return
      syncing.current = true
      other.jumpTo({ center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() })
      syncing.current = false
    })
  }

  const summary = (result: EngineResult) => (
    <dl className="compare-summary">
      {SUMMARY_IDS.map((id) => {
        const ind = result.indicators.find((i) => i.id === id)!
        return (
          <span key={id} className="compare-summary-row">
            <dt>{indicatorById[id].label}</dt>
            <dd className="data-value">
              {formatRange(ind.projected, 1)} <small>{indicatorById[id].unit}</small>
            </dd>
          </span>
        )
      })}
    </dl>
  )

  return (
    <div className="compare-view">
      <div className="compare-toolbar">
        <span className="compare-metric-label">Indicator layer:</span>
        {METRICS.map((m) => (
          <button
            key={m.id}
            className={`compare-metric ${metric === m.id ? 'compare-metric-active' : ''}`}
            onClick={() => setMetric(m.id)}
          >
            {m.label}
          </button>
        ))}
        <span className="compare-note">shared intensity scale · monochrome per indicator</span>
      </div>
      <div className="compare-panes">
        {([0, 1] as const).map((i) => {
          const id = i === 0 ? aId : bId
          const setId = i === 0 ? setAId : setBId
          const result = i === 0 ? resultA : resultB
          const choro = i === 0 ? choroA : choroB
          return (
            <div key={i} className="compare-pane">
              <select className="compare-select" value={id} onChange={(e) => setId(e.target.value)}>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
              <MapView
                layers={layers}
                selected={null}
                onSelect={() => {}}
                choropleth={choro}
                canopyByArr={canopyByArr(result)}
                onMapReady={registerMap(i)}
              />
              {summary(result)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
