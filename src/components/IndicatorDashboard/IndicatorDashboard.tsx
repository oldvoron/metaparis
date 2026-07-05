import type { EngineResult, IndicatorId } from '../../scenario-engine/types'
import { indicatorById } from '../../scenario-engine/indicators'
import { formatRange, worstConfidence } from '../../lib/format'

/** What the map choropleth is keyed to. */
export type MapMetric = IndicatorId | 'composite' | null

interface DashboardProps {
  result: EngineResult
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
 * Top-level dashboard (spec §5): modal split, air quality, UHI, canopy,
 * flood exposure, spatial inequality. Values are always ranges; each card
 * carries the weakest confidence tier feeding it. Clicking a card keys the
 * map choropleth to that indicator.
 */
export default function IndicatorDashboard({ result, mapMetric, onSelectMetric }: DashboardProps) {
  const ind = (id: IndicatorId) => result.indicators.find((i) => i.id === id)!

  const card = (
    metric: Exclude<MapMetric, null>,
    title: string,
    body: React.ReactNode,
    confidence: string,
  ) => (
    <button
      key={metric}
      className={`indicator-card ${mapMetric === metric ? 'indicator-card-active' : ''}`}
      onClick={() => onSelectMetric(mapMetric === metric ? null : metric)}
    >
      <span className="indicator-title">{title}</span>
      {body}
      <span className={`confidence-badge confidence-${confidence.replace(/\s+/g, '-')}`}>
        {confidence}
      </span>
    </button>
  )

  return (
    <section className="indicator-dashboard">
      <h2 className="panel-title">Indicators · 2050, conditional</h2>

      {card(
        'modalCar',
        'Modal split',
        <span className="modal-rows">
          {MODAL_IDS.map((id) => (
            <span key={id} className="modal-row">
              <span>{indicatorById[id].label}</span>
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
        ),
      )}

      {card(
        'composite',
        'Spatial inequality',
        <span className="indicator-value data-value">
          CV {formatRange(result.inequality.coefficientOfVariation, 3)}
          <small className="inequality-drill">
            gaining: {result.inequality.topGaining.map((c) => `${c}e`).join(', ')} · losing:{' '}
            {result.inequality.topLosing.map((c) => `${c}e`).join(', ')}
          </small>
        </span>,
        'illustrative heuristic',
      )}
    </section>
  )
}
