import { useEffect, useMemo, useState } from 'react'
import MapView, { type HexView } from './components/MapView/MapView'
import MapLegend from './components/MapLegend/MapLegend'
import { buildChoroplethScale, buildHexScale, type ChoroplethScale } from './lib/choropleth'
import { indicatorById } from './scenario-engine/indicators'
import ArrondissementDrilldown from './components/ArrondissementDrilldown/ArrondissementDrilldown'
import ScenarioPackageSelector from './components/ScenarioPackageSelector/ScenarioPackageSelector'
import ParameterPanel from './components/ParameterPanel/ParameterPanel'
import IndicatorDashboard, {
  type MapMetric,
} from './components/IndicatorDashboard/IndicatorDashboard'
import MethodologyPanel from './components/MethodologyPanel/MethodologyPanel'
import ReflexivityPanel from './components/ReflexivityPanel/ReflexivityPanel'
import AboutPanel from './components/AboutPanel/AboutPanel'
import InstructionsPanel from './components/InstructionsPanel/InstructionsPanel'
import CompareView from './components/CompareView/CompareView'
import TimeScrubber from './components/TimeScrubber/TimeScrubber'
import { HORIZON_YEAR } from './scenario-engine/temporal'
import { buildShockSchedule } from './scenario-engine/reflexivity'
import { loadParisLayers, loadBaseline, type ParisLayers } from './lib/loadData'
import type { Baseline } from './lib/types'
import { applyScenario } from './scenario-engine/engine'
import { FREE_MODE_ID, PACKAGES } from './scenario-engine/packages'
import type { EngineContext, ScenarioParams } from './scenario-engine/types'
import { cssVariables, demoCssVariables, indicatorHues } from './theme/tokens'
import './styles.css'

interface LoadedData {
  layers: ParisLayers
  baseline: Baseline
}

const DEFAULT_PACKAGE = PACKAGES[0]
const ONBOARDED_KEY = 'metaparis.onboarded.v1'

export default function App() {
  const [data, setData] = useState<LoadedData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [packageId, setPackageId] = useState<string>(DEFAULT_PACKAGE.id)
  const [params, setParams] = useState<ScenarioParams>(DEFAULT_PACKAGE.params)
  const [mapMetric, setMapMetric] = useState<MapMetric>(null)
  const [methodologyOpen, setMethodologyOpen] = useState(false)
  const [compareMode, setCompareMode] = useState(false)
  const [year, setYear] = useState(HORIZON_YEAR)
  const [hexResolution, setHexResolution] = useState(false)
  const [reflexivityOpen, setReflexivityOpen] = useState(false)
  const [shockSeed, setShockSeed] = useState(1)
  const [demoMode, setDemoMode] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  // First-load onboarding: show the guide once, then remember the dismissal.
  const [onboardingOpen, setOnboardingOpen] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDED_KEY) !== '1',
  )

  const dismissOnboardingForever = () => {
    try {
      localStorage.setItem(ONBOARDED_KEY, '1')
    } catch {
      /* private mode / storage disabled — just close for this session */
    }
    setOnboardingOpen(false)
  }

  const shockSchedule = useMemo(() => buildShockSchedule(shockSeed), [shockSeed])

  useEffect(() => {
    Promise.all([loadParisLayers(), loadBaseline()])
      .then(([layers, baseline]) => setData({ layers, baseline }))
      .catch((e: Error) => setError(e.message))
  }, [])

  // Mirror the active palette onto :root so portaled popovers (InfoTip) resolve
  // the same CSS variables even though they render outside .app (§1.1), and so
  // demo mode (§2) restyles them too.
  useEffect(() => {
    const vars = demoMode ? demoCssVariables : cssVariables
    for (const [k, v] of Object.entries(vars)) {
      document.documentElement.style.setProperty(k, v)
    }
  }, [demoMode])

  const engineContext = useMemo<EngineContext>(() => {
    if (!data) return {}
    const flood = data.baseline.citywide.floodExposure
    return {
      baselineOverrides: { floodExposure: flood.exposedThousands },
      floodAreaShares: flood.floodAreaShares,
    }
  }, [data])

  const result = useMemo(() => applyScenario(params, engineContext, year), [params, engineContext, year])

  const [axonometric, setAxonometric] = useState(false)

  // Schematic block heights (§10): base 16 m; the permitted-height delta is
  // applied in the outer ring (the schematic "intensification zones"),
  // modulated by the governance realisation factor already inside the engine
  // via the buildingHeight contributions. 3 m per storey.
  // Heights exaggerated (×12 m per storey) so the zoned increment reads at
  // city scale — a schematic device, labelled as such next to the toggle.
  const extrusionByArr = useMemo(() => {
    const delta = params.buildingHeight
    const out: Record<number, number> = {}
    for (let code = 1; code <= 20; code++) {
      const zoned = code >= 12
      out[code] = 60 + (zoned ? Math.max(-2, delta) * 120 : 0)
    }
    return out
  }, [params.buildingHeight])

  const canopyByArr = useMemo(() => {
    const canopy = result.indicators.find((i) => i.id === 'canopyCover')!
    const out: Record<number, number> = {}
    for (const a of result.arrondissements) {
      const local = a.perIndicator.canopyCover
      out[a.code] = canopy.baseline + (local ? (local.low + local.high) / 2 : 0)
    }
    return out
  }, [result])

  const choroplethScale = useMemo<ChoroplethScale | null>(() => {
    if (!mapMetric) return null
    const values: Record<number, number> = {}
    for (const a of result.arrondissements) {
      const r = mapMetric === 'composite' ? a.score : a.perIndicator[mapMetric]
      values[a.code] = r ? (r.low + r.high) / 2 : 0
    }
    const label =
      mapMetric === 'composite' ? 'Composite (physical exposures)' : indicatorById[mapMetric].label
    const unit = mapMetric === 'composite' ? 'index' : indicatorById[mapMetric].unit
    return buildChoroplethScale(values, indicatorHues[mapMetric], label, unit)
  }, [mapMetric, result])

  // Hex overlay only applies to the two indicators with real sub-arrondissement
  // structure (revision brief #6): canopy (vegShare) and heat island (builtShare
  // as an Oke-style morphology proxy).
  const hexMetric: 'canopyCover' | 'heatIsland' | null =
    mapMetric === 'canopyCover' || mapMetric === 'heatIsland' ? mapMetric : null

  const hexView = useMemo<HexView | null>(() => {
    if (!hexResolution || !hexMetric || !data) return null
    // The hex layer shows measured 2021 baseline structure (canopy / built
    // density) at sub-arrondissement resolution; the scenario response is read
    // at arrondissement resolution in the choropleth, so the hex field is not
    // scenario-modulated (its legend says "measured baseline structure").
    const field = hexMetric === 'canopyCover' ? 'vegShare' : 'builtShare'
    const values = data.layers.hexes.features.map((f) => (f.properties?.[field] as number) ?? 0)
    const { colors, breaks } = buildHexScale(values, indicatorHues[hexMetric])
    return { field, colors, breaks }
  }, [hexResolution, hexMetric, data])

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
    <div
      className={`app${demoMode ? ' app-demo' : ''}`}
      style={(demoMode ? demoCssVariables : cssVariables) as React.CSSProperties}
    >
      <header className="app-header">
        <h1>Métaparis</h1>
        <span className="subtitle">
          scenario instrument · Ville de Paris intra-muros · horizon 2050 · all values are ranges
        </span>
        <button
          className={`demo-button${demoMode ? ' demo-button-on' : ''}`}
          onClick={() => setDemoMode((v) => !v)}
        >
          {demoMode ? 'Light mode' : 'Dark mode'}
        </button>
        <button className="compare-button" onClick={() => setCompareMode((v) => !v)}>
          {compareMode ? 'Single view' : 'Compare scenarios'}
        </button>
        <button className="methodology-button" onClick={() => setInstructionsOpen(true)}>
          How to use this
        </button>
        <button className="methodology-button" onClick={() => setAboutOpen(true)}>
          About
        </button>
        <button className="methodology-button" onClick={() => setReflexivityOpen(true)}>
          Governance &amp; reflexivity
        </button>
        <button className="methodology-button" onClick={() => setMethodologyOpen(true)}>
          Methodology &amp; sources
        </button>
      </header>
      {aboutOpen && <AboutPanel onClose={() => setAboutOpen(false)} />}
      {instructionsOpen && <InstructionsPanel onClose={() => setInstructionsOpen(false)} />}
      {onboardingOpen && !instructionsOpen && (
        <InstructionsPanel
          onClose={() => setOnboardingOpen(false)}
          onDismissForever={dismissOnboardingForever}
        />
      )}
      {methodologyOpen && data && (
        <MethodologyPanel baseline={data.baseline} onClose={() => setMethodologyOpen(false)} />
      )}
      {reflexivityOpen && (
        <ReflexivityPanel
          params={params}
          year={year}
          schedule={shockSchedule}
          onReshuffle={() => setShockSeed((s) => s + 1)}
          onClose={() => setReflexivityOpen(false)}
        />
      )}
      <div className="app-body">
        {error && <p className="app-status">Failed to load data: {error}</p>}
        {!error && !data && <p className="app-status">Loading base layers…</p>}
        {data && compareMode && (
          <CompareView
            layers={data.layers}
            engineContext={engineContext}
            year={year}
            onYearChange={setYear}
            demoMode={demoMode}
            currentParams={params}
            currentLabel={
              PACKAGES.find((p) => p.id === packageId)?.name ??
              (packageId === FREE_MODE_ID ? 'free mode' : packageId)
            }
          />
        )}
        {data && !compareMode && (
          <>
            <div className="left-panel">
              <div className="left-panel-pinned">
                <ScenarioPackageSelector activeId={packageId} onSelect={selectPackage} />
              </div>
              <div className="left-panel-scroll">
                <ParameterPanel params={params} onChange={changeParams} />
              </div>
            </div>
            <div className="center-column">
              {/* Clean scrubber bar above the map (matches compare-mode layout,
                  revision v2 §1.2) so it never collides with the map legend. */}
              <div className="scrubber-bar">
                <TimeScrubber year={year} onChange={setYear} />
              </div>
              <div className="map-wrap">
                <MapView
                  layers={data.layers}
                  selected={selected}
                  onSelect={setSelected}
                  choropleth={hexView ? null : choroplethScale}
                  canopyByArr={canopyByArr}
                  hexView={hexView}
                  axonometric={axonometric}
                  extrusionByArr={extrusionByArr}
                  demoMode={demoMode}
                />
                {hexView ? (
                  <MapLegend
                    scale={{
                      label: hexMetric === 'canopyCover' ? 'Canopy (measured, hex)' : 'Built density (measured, hex)',
                      unit: hexView.field === 'vegShare' ? 'share ≥3 m veg' : 'share built',
                      colors: hexView.colors,
                      breaks: hexView.breaks,
                      binOf: {},
                      zero: false,
                      hue: '',
                    }}
                    absolute
                  />
                ) : (
                  choroplethScale && <MapLegend scale={choroplethScale} />
                )}
                {hexMetric && (
                  <button className="hex-toggle" onClick={() => setHexResolution((v) => !v)}>
                    {hexResolution ? 'Arrondissement view' : 'Hex view'}
                  </button>
                )}
                <button className="axo-toggle" onClick={() => setAxonometric((v) => !v)}>
                  {axonometric ? 'Plan view' : 'Axonometric'}
                </button>
                {axonometric && (
                  <span className="axo-note">schematic quartier volumes — not a building reconstruction</span>
                )}
              </div>
            </div>
            <div className="right-panel">
              <IndicatorDashboard
                result={result}
                year={year}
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
