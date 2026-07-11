import { useMemo, useRef, useState } from 'react'
import type maplibregl from 'maplibre-gl'
import MapView from '../MapView/MapView'
import MapLegend from '../MapLegend/MapLegend'
import TimeScrubber from '../TimeScrubber/TimeScrubber'
import { buildSharedScales, type ChoroplethScale } from '../../lib/choropleth'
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
  year: number
  onYearChange: (year: number) => void
  demoMode?: boolean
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

function midpointsByArr(result: EngineResult, metric: CompareMetric): Record<number, number> {
  const out: Record<number, number> = {}
  for (const a of result.arrondissements) {
    const r = metric === 'composite' ? a.score : a.perIndicator[metric]
    out[a.code] = r ? (r.low + r.high) / 2 : 0
  }
  return out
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
export default function CompareView({
  layers,
  engineContext,
  year,
  onYearChange,
  demoMode = false,
  currentParams,
  currentLabel,
}: CompareViewProps) {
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

  const resultA = useMemo(
    () => applyScenario(paramsOf(aId), engineContext, year),
    [aId, currentParams, engineContext, year],
  )
  const resultB = useMemo(
    () => applyScenario(paramsOf(bId), engineContext, year),
    [bId, currentParams, engineContext, year],
  )

  const [choroA, choroB] = useMemo<[ChoroplethScale, ChoroplethScale]>(() => {
    const label =
      metric === 'composite' ? 'Composite (physical exposures)' : indicatorById[metric].label
    const unit = metric === 'composite' ? 'index' : indicatorById[metric].unit
    return buildSharedScales(
      midpointsByArr(resultA, metric),
      midpointsByArr(resultB, metric),
      indicatorHues[metric],
      label,
      unit,
    )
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
        <span className="compare-note">shared scale on both maps · monochrome per indicator</span>
      </div>
      <div className="compare-legend-row">
        <MapLegend scale={choroA} />
      </div>
      <div className="compare-time-row">
        <TimeScrubber year={year} onChange={onYearChange} />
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
                demoMode={demoMode}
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
