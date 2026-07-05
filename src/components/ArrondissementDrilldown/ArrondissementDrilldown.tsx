import type { Baseline } from '../../lib/types'

interface DrilldownProps {
  baseline: Baseline
  selected: number | null
}

/**
 * Per-arrondissement drill-down (spec §5). Stage 2 shows baseline facts only;
 * the full indicator set with sourcing annotations arrives with the scenario
 * engine (stages 3–4).
 */
export default function ArrondissementDrilldown({ baseline, selected }: DrilldownProps) {
  if (selected === null) {
    return (
      <aside className="drilldown">
        <p className="drilldown-hint">Select an arrondissement on the map.</p>
      </aside>
    )
  }

  const arr = baseline.arrondissements.find((a) => a.code === selected)
  if (!arr) return null
  const populationSource = baseline.sources[arr.population.sourceId]

  return (
    <aside className="drilldown">
      <h2>{arr.name}</h2>
      <dl>
        <dt>Population</dt>
        <dd className="data-value">{arr.population.value.toLocaleString('en')}</dd>
      </dl>
      <p className="source-note">
        {populationSource.publisher.split('—')[0].trim()}, {populationSource.dataYear} ·{' '}
        {arr.population.confidence}
      </p>
      <p className="drilldown-hint">Scenario indicators arrive in stage 3.</p>
    </aside>
  )
}
