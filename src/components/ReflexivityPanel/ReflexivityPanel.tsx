import { useMemo } from 'react'
import {
  computeReflexivity,
  radarFootprint,
  REFLEXIVITY_METRICS,
  type ReflexivityMetric,
  type ScheduledShock,
} from '../../scenario-engine/reflexivity'
import { baselineParams } from '../../scenario-engine/parameters'
import { ANCHOR_YEARS, HORIZON_YEAR, START_YEAR } from '../../scenario-engine/temporal'
import type { ScenarioParams } from '../../scenario-engine/types'
import { palette } from '../../theme/tokens'

interface ReflexivityPanelProps {
  params: ScenarioParams
  year: number
  schedule: ScheduledShock[]
  onReshuffle: () => void
  onClose: () => void
}

const SIZE = 300
const CX = SIZE / 2
const CY = SIZE / 2
const R = SIZE / 2 - 54

function spoke(index: number, count: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index / count) * 2 * Math.PI
  return [CX + radius * Math.cos(angle), CY + radius * Math.sin(angle)]
}

/**
 * Reflexivity / legitimacy layer (revision v2 §3): a pentagon radar of five
 * governance-outcome constructs, recomputed at the current year, perturbed by
 * a reproducible schedule of shock events. Toggleable overlay — does not
 * compete with the map. Everything here is an illustrative construct, not a
 * measured indicator; the panel says so.
 */
export default function ReflexivityPanel({
  params,
  year,
  schedule,
  onReshuffle,
  onClose,
}: ReflexivityPanelProps) {
  const state = useMemo(
    () => computeReflexivity(params, baselineParams, year, schedule),
    [params, year, schedule],
  )
  const footprint = radarFootprint(state.metrics)

  const rings = [0.25, 0.5, 0.75, 1]
  const axisPoints = REFLEXIVITY_METRICS.map((_, i) => spoke(i, REFLEXIVITY_METRICS.length, R))
  const polygon = REFLEXIVITY_METRICS.map((m, i) =>
    spoke(i, REFLEXIVITY_METRICS.length, R * state.metrics[m.id as ReflexivityMetric]),
  )
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')

  return (
    <div className="methodology-overlay" role="dialog" aria-label="Governance and reflexivity">
      <div className="methodology-panel reflexivity-panel">
        <header className="methodology-header">
          <h2>Governance &amp; reflexivity · {Math.round(year)}</h2>
          <button className="methodology-close" onClick={onClose}>
            Close
          </button>
        </header>

        <p className="reflexivity-disclaimer">
          Illustrative constructs — no empirical source. These five measures operationalise the
          governance-reflexivity dimension at the theoretical core of the project (§0); unlike the
          physical indicators they are not measured or modelled from data, but transparent functions
          of the configuration and the shocks below. The weights are the whole of the definition.
        </p>

        <div className="reflexivity-body">
          <div className="reflexivity-radar">
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" role="img" aria-label="Reflexivity radar">
              {rings.map((r) => (
                <polygon
                  key={r}
                  points={REFLEXIVITY_METRICS.map((_, i) => spoke(i, REFLEXIVITY_METRICS.length, R * r))
                    .map(([x, y]) => `${x},${y}`)
                    .join(' ')}
                  fill="none"
                  stroke={palette.graphiteSoft}
                  strokeWidth={0.5}
                  opacity={0.5}
                />
              ))}
              {axisPoints.map(([x, y], i) => (
                <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke={palette.graphiteSoft} strokeWidth={0.5} opacity={0.6} />
              ))}
              <polygon points={polygon} fill={palette.accent} fillOpacity={0.28} stroke={palette.accent} strokeWidth={1.5} />
              {REFLEXIVITY_METRICS.map((m, i) => {
                const [lx, ly] = spoke(i, REFLEXIVITY_METRICS.length, R + 22)
                return (
                  <text
                    key={m.id}
                    x={lx}
                    y={ly}
                    fontSize={8.5}
                    fill={palette.graphite}
                    textAnchor={lx > CX + 5 ? 'start' : lx < CX - 5 ? 'end' : 'middle'}
                    dominantBaseline="middle"
                  >
                    {m.label.split(' ').map((w, wi) => (
                      <tspan key={wi} x={lx} dy={wi === 0 ? 0 : 9}>
                        {w}
                      </tspan>
                    ))}
                  </text>
                )
              })}
            </svg>
            <p className="reflexivity-footprint">
              Radar footprint <span className="data-value">{(footprint * 100).toFixed(0)}%</span>
              <span className="reflexivity-footprint-note">
                area of the pentagon vs. maximum — a citywide governance summary. The Composite map
                layer keeps its spatial, physical-exposure definition; this footprint is the
                institutional counterpart, deliberately not mapped per-arrondissement.
              </span>
            </p>
          </div>

          <div className="reflexivity-metrics">
            {REFLEXIVITY_METRICS.map((m) => (
              <div key={m.id} className="reflexivity-metric">
                <span className="reflexivity-metric-head">
                  <span>{m.label}</span>
                  <span className="data-value">{(state.metrics[m.id] * 100).toFixed(0)}</span>
                </span>
                <span className="reflexivity-bar">
                  <span className="reflexivity-bar-fill" style={{ width: `${state.metrics[m.id] * 100}%` }} />
                </span>
                <span className="reflexivity-blurb">{m.blurb}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="reflexivity-shocks">
          <div className="reflexivity-shocks-head">
            <h3>Shock timeline</h3>
            <button className="devices-toggle" onClick={onReshuffle}>
              Reshuffle shocks
            </button>
          </div>
          <p className="reflexivity-shocks-intro">
            The same configuration survives different shocks differently. Each shock’s effect is
            shaped by the current parameters (e.g. a participation reservoir cushions a populist
            backlash). Reshuffle to test this configuration against a different sequence.
          </p>
          <div className="reflexivity-timeline">
            <div className="reflexivity-timeline-track">
              <span
                className="reflexivity-timeline-now"
                style={{ left: `${((year - START_YEAR) / (HORIZON_YEAR - START_YEAR)) * 100}%` }}
              />
              {schedule.map((s) => {
                const pct = ((s.year - START_YEAR) / (HORIZON_YEAR - START_YEAR)) * 100
                const fired = s.year <= year
                return (
                  <span
                    key={s.event.id}
                    className={`reflexivity-shock-marker ${fired ? 'fired' : ''}`}
                    style={{ left: `${pct}%` }}
                    title={`${s.event.label} (${s.year})`}
                  />
                )
              })}
            </div>
            <div className="reflexivity-timeline-years">
              {ANCHOR_YEARS.map((y) => (
                <span key={y}>{y}</span>
              ))}
            </div>
          </div>
          <ul className="reflexivity-shock-list">
            {schedule.map((s) => (
              <li key={s.event.id} className={s.year <= year ? 'fired' : ''}>
                <span className="reflexivity-shock-year data-value">{s.year}</span>
                <span>
                  <strong>{s.event.label}</strong>
                  <span className="reflexivity-shock-desc"> — {s.event.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
