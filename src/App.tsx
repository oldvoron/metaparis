import { useEffect, useMemo, useState } from 'react'
import MapView, { type ChoroplethState } from './components/MapView/MapView'
import ArrondissementDrilldown from './components/ArrondissementDrilldown/ArrondissementDrilldown'
import ScenarioPackageSelector from './components/ScenarioPackageSelector/ScenarioPackageSelector'
import ParameterPanel from './components/ParameterPanel/ParameterPanel'
import IndicatorDashboard, {
  type MapMetric,
} from './components/IndicatorDashboard/IndicatorDashboard'
import MethodologyPanel from './components/MethodologyPanel/MethodologyPanel'
import { loadParisLayers, loadBaseline, type ParisLayers } from './lib/loadData'
import type { Baseline } from './lib/types'
import { applyScenario } from './scenario-engine/engine'
import { FREE_MODE_ID, PACKAGES } from './scenario-engine/packages'
import type { EngineContext, ScenarioParams } from './scenario-engine/types'
import { cssVariables, indicatorHues } from './theme/tokens'
import './styles.css'

interface LoadedData {
  layers: ParisLayers
  baseline: Baseline
}

const DEFAULT_PACKAGE = PACKAGES[0]

export default function App() {
  const [data, setData] = useState<LoadedData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [packageId, setPackageId] = useState<string>(DEFAULT_PACKAGE.id)
  const [params, setParams] = useState<ScenarioParams>(DEFAULT_PACKAGE.params)
  const [mapMetric, setMapMetric] = useState<MapMetric>(null)
  const [methodologyOpen, setMethodologyOpen] = useState(false)

  useEffect(() => {
    Promise.all([loadParisLayers(), loadBaseline()])
      .then(([layers, baseline]) => setData({ layers, baseline }))
      .catch((e: Error) => setError(e.message))
  }, [])

  const engineContext = useMemo<EngineContext>(() => {
    if (!data) return {}
    const flood = data.baseline.citywide.floodExposure
    return {
      baselineOverrides: { floodExposure: flood.exposedThousands },
      floodAreaShares: flood.floodAreaShares,
    }
  }, [data])

  const result = useMemo(() => applyScenario(params, engineContext), [params, engineContext])

  const choropleth = useMemo<ChoroplethState | null>(() => {
    if (!mapMetric) return null
    const midpoints = result.arrondissements.map((a) => {
      if (mapMetric === 'composite') return (a.score.low + a.score.high) / 2
      const r = a.perIndicator[mapMetric]
      return r ? (r.low + r.high) / 2 : 0
    })
    const maxAbs = Math.max(...midpoints.map(Math.abs), 1e-9)
    const intensity: Record<number, number> = {}
    result.arrondissements.forEach((a, i) => {
      intensity[a.code] = Math.abs(midpoints[i]) / maxAbs
    })
    return { color: indicatorHues[mapMetric], intensity }
  }, [mapMetric, result])

  const selectPackage = (id: string) => {
    setPackageId(id)
    const pkg = PACKAGES.find((p) => p.id === id)
    if (pkg) setParams(pkg.params)
  }

  const changeParams = (next: ScenarioParams) => {
    setParams(next)
    setPackageId(FREE_MODE_ID)
  }

  return (
    <div className="app" style={cssVariables as React.CSSProperties}>
      <header className="app-header">
        <h1>Métaparis</h1>
        <span className="subtitle">
          scenario instrument · Ville de Paris intra-muros · horizon 2050 · all values are ranges
        </span>
        <button className="methodology-button" onClick={() => setMethodologyOpen(true)}>
          Methodology &amp; sources
        </button>
      </header>
      {methodologyOpen && data && (
        <MethodologyPanel baseline={data.baseline} onClose={() => setMethodologyOpen(false)} />
      )}
      <div className="app-body">
        {error && <p className="app-status">Failed to load data: {error}</p>}
        {!error && !data && <p className="app-status">Loading base layers…</p>}
        {data && (
          <>
            <div className="left-panel">
              <ScenarioPackageSelector activeId={packageId} onSelect={selectPackage} />
              <ParameterPanel params={params} onChange={changeParams} />
            </div>
            <MapView
              layers={data.layers}
              selected={selected}
              onSelect={setSelected}
              choropleth={choropleth}
            />
            <div className="right-panel">
              <IndicatorDashboard
                result={result}
                mapMetric={mapMetric}
                onSelectMetric={setMapMetric}
              />
              <ArrondissementDrilldown baseline={data.baseline} result={result} selected={selected} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
