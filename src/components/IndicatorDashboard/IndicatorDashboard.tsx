import type { EngineResult, IndicatorId } from '../../scenario-engine/types'
import { indicatorById } from '../../scenario-engine/indicators'
import { formatRange, worstConfidence } from '../../lib/format'
import InfoTip from '../InfoTip/InfoTip'

/** What the map choropleth is keyed to. */
export type MapMetric = IndicatorId | 'composite' | null

interface DashboardProps {
  result: EngineResult
  year: number
  mapMetric: MapMetric
  onSelectMetric: (metric: MapMetric) => void
}

const MODAL_IDS: IndicatorId[] = ['modalCar', 'modalBike', 'modalTransit', 'modalWalk']

function confidenceOf(result: EngineResult, ids: IndicatorId[]): string {
  const tiers = ids.flatMap((id) => {
    const ind = result.indicators.find((i) => i.id === id)!
    return ind.contributions.length > 0
      ? ind.contributions.map((c) => c.coefficient.confidence)
      : [indicatorById[id].baselineConfidence]
  })
  return worstConfidence(tiers)
}

/**
 * Labels for the descriptive inequality layer (§5) must stay factually
 * honest (§7): under a scenario where every arrondissement's composite
 * moves the same way, the bottom three are not "losing" — they simply
 * shift least. The wording adapts to the sign of each group's scores.
 */
function describeExtremes(result: EngineResult): string {
  const mid = (code: number) => {
    const a = result.arrondissements.find((x) => x.code === code)!
    return (a.score.low + a.score.high) / 2
  }
  const list = (codes: number[]) => codes.map((c) => (c === 1 ? '1er' : `${c}e`)).join(', ')
  const top = result.inequality.topGaining
  const bottom = result.inequality.topLosing
  if (top.every((c) => Math.abs(mid(c)) < 1e-9) && bottom.every((c) => Math.abs(mid(c)) < 1e-9)) {
    return 'no differentiated local effects under this configuration'
  }
  const topLabel = mid(top[0]) > 0 ? 'gaining most' : 'declining least'
  const bottomLabel = mid(bottom[0]) < 0 ? 'declining most' : 'gaining least'
  return `${topLabel}: ${list(top)} · ${bottomLabel}: ${list(bottom)}`
}

/**
 * Top-level dashboard (spec §5): modal split, air quality, UHI, canopy,
 * flood exposure, spatial inequality. Values are always ranges; each card
 * carries the weakest confidence tier feeding it. Clicking a card keys the
 * map choropleth to that indicator.
 */
export default function IndicatorDashboard({ result, year, mapMetric, onSelectMetric }: DashboardProps) {
  const ind = (id: IndicatorId) => result.indicators.find((i) => i.id === id)!

  const card = (
    metric: Exclude<MapMetric, null>,
    title: string,
    body: React.ReactNode,
    confidence: string,
    info?: React.ReactNode,
  ) => (
    <button
      key={metric}
      className={`indicator-card ${mapMetric === metric ? 'indicator-card-active' : ''}`}
      onClick={() => onSelectMetric(mapMetric === metric ? null : metric)}
    >
      <span className="indicator-title">
        {title}
        {info}
      </span>
      {body}
      <span className={`confidence-badge confidence-${confidence.replace(/\s+/g, '-')}`}>
        {confidence}
      </span>
    </button>
  )

  const infoFor = (id: IndicatorId) => {
    const def = indicatorById[id]
    return (
      <InfoTip
        definition={def.description}
        confidence={def.baselineConfidence}
        source={def.baselineSource}
        baseline={`Baseline: ${def.baseline} ${def.unit}`}
        note={def.spatialNote}
      />
    )
  }

  return (
    <section className="indicator-dashboard">
      <h2 className="panel-title">Indicators · {Math.round(year)}, conditional</h2>

      {card(
        'modalCar',
        'Modal split',
        <span className="modal-rows">
          {MODAL_IDS.map((id) => (
            <span key={id} className="modal-row">
              <span>
                {indicatorById[id].label}
                {infoFor(id)}
              </span>
              <span className="data-value">{formatRange(ind(id).projected, 1, '%')}</span>
            </span>
          ))}
        </span>,
        confidenceOf(result, MODAL_IDS),
      )}

      {(['airQuality', 'heatIsland', 'canopyCover', 'floodExposure'] as const).map((id) =>
        card(
          id,
          indicatorById[id].label,
          <span className="indicator-value data-value">
            {formatRange(ind(id).projected, 1)} <small>{indicatorById[id].unit}</small>
          </span>,
          confidenceOf(result, [id]),
          infoFor(id),
        ),
      )}

      {card(
        'composite',
        'Spatial inequality',
        <span className="indicator-value data-value">
          CV {formatRange(result.inequality.coefficientOfVariation, 3)}
          <small className="inequality-drill">{describeExtremes(result)}</small>
        </span>,
        'illustrative heuristic',
        <InfoTip
          definition="Coefficient of variation of a composite local-impact score across the 20 arrondissements — how unevenly the scenario's physical effects distribute over space."
          confidence="illustrative heuristic"
          baseline="Composite: equal-weight normalised deltas of air quality, heat island, canopy and flood exposure; modal shares are deliberately excluded (see Methodology)."
        />,
      )}
    </section>
  )
}
