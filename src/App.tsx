import { useEffect, useState } from 'react'
import MapView from './components/MapView/MapView'
import ArrondissementDrilldown from './components/ArrondissementDrilldown/ArrondissementDrilldown'
import { loadParisLayers, loadBaseline, type ParisLayers } from './lib/loadData'
import type { Baseline } from './lib/types'
import { cssVariables } from './theme/tokens'
import './styles.css'

interface LoadedData {
  layers: ParisLayers
  baseline: Baseline
}

export default function App() {
  const [data, setData] = useState<LoadedData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([loadParisLayers(), loadBaseline()])
      .then(([layers, baseline]) => setData({ layers, baseline }))
      .catch((e: Error) => setError(e.message))
  }, [])

  return (
    <div className="app" style={cssVariables as React.CSSProperties}>
      <header className="app-header">
        <h1>Métaparis</h1>
        <span className="subtitle">scenario instrument · Ville de Paris intra-muros · horizon 2050</span>
      </header>
      <div className="app-body">
        {error && <p className="app-status">Failed to load data: {error}</p>}
        {!error && !data && <p className="app-status">Loading base layers…</p>}
        {data && (
          <>
            <MapView layers={data.layers} selected={selected} onSelect={setSelected} />
            <ArrondissementDrilldown baseline={data.baseline} selected={selected} />
          </>
        )}
      </div>
    </div>
  )
}
