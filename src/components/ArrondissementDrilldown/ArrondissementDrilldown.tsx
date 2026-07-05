import type { Baseline } from '../../lib/types'
import type { EngineResult } from '../../scenario-engine/types'
import { INDICATORS } from '../../scenario-engine/indicators'
import { formatDelta } from '../../lib/format'

interface DrilldownProps {
  baseline: Baseline
  result: EngineResult
  selected: number | null
}

/**
 * Per-arrondissement drill-down (spec §5): scenario deltas for the full
 * indicator set. Spatial modulation is stage-3 placeholder weighting —
 * flagged as such until stage 4 brings data-driven weights.
 */
export default function ArrondissementDrilldown({ baseline, result, selected }: DrilldownProps) {
  if (selected === null) {
    return (
      <aside className="drilldown">
        <p className="drilldown-hint">
          Select an arrondissement on the map for local scenario effects.
        </p>
      </aside>
    )
  }

  const arr = baseline.arrondissements.find((a) => a.code === selected)
  const impact = result.arrondissements.find((a) => a.code === selected)
  if (!arr || !impact) return null
  const populationSource = baseline.sources[arr.population.sourceId]

  return (
    <aside className="drilldown">
      <h2>{arr.name}</h2>
      <dl>
        <dt>Population</dt>
        <dd className="data-value">
          {arr.population.value.toLocaleString('en')}
          <span className="source-inline">
            {' '}
            · {populationSource.publisher.split('—')[0].trim()} {populationSource.dataYear} ·{' '}
            {arr.population.confidence}
          </span>
        </dd>
      </dl>
      <h3>Scenario deltas vs. baseline</h3>
      <dl className="drill-indicators">
        {INDICATORS.map((def) => {
          const local = impact.perIndicator[def.id]
          if (!local) return null
          return (
            <span key={def.id} className="drill-row">
              <dt>{def.label}</dt>
              <dd className="data-value">
                {formatDelta(local, def.id === 'heatIsland' ? 2 : 1)} <small>{def.unit}</small>
              </dd>
            </span>
          )
        })}
      </dl>
      <p className="source-note">
        Local modulation: flood weights are data-driven (share of arrondissement area inside PPRI
        zones); mobility and greening weights are structural heuristics (centre/periphery,
        plantable room) — see Methodology.
      </p>
    </aside>
  )
}
