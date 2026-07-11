import { PARAMETERS } from '../../scenario-engine/parameters'
import type { ParameterDomain, ScenarioParams } from '../../scenario-engine/types'
import InfoTip from '../InfoTip/InfoTip'

interface ParameterPanelProps {
  params: ScenarioParams
  /** Any manual adjustment moves the session into free mode. */
  onChange: (next: ScenarioParams) => void
}

const DOMAINS: ParameterDomain[] = ['mobility', 'greening', 'built form', 'governance']

/**
 * The nine adjustable parameters (spec §4), grouped by domain in collapsible
 * sections (revision brief #1) so the panel does not permanently compete with
 * the map for width. All groups start open; state is per-group.
 */
export default function ParameterPanel({ params, onChange }: ParameterPanelProps) {
  return (
    <section className="parameter-panel">
      <h2 className="panel-title">Parameters</h2>
      {DOMAINS.map((domain) => (
        <details key={domain} className="param-domain" open>
          <summary>{domain}</summary>
          {PARAMETERS.filter((p) => p.domain === domain).map((p) => (
            <label key={p.id} className="param">
              <span className="param-label">
                <span className="param-name">
                  {p.label}
                  <InfoTip
                    definition={p.description}
                    baseline={`Baseline (status quo): ${p.baseline} ${p.unit}`}
                    note={p.spatialNote}
                  />
                </span>
                <span className="param-value data-value">
                  {params[p.id]} <small>{p.unit}</small>
                </span>
              </span>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={p.step}
                value={params[p.id]}
                onChange={(e) => onChange({ ...params, [p.id]: Number(e.target.value) })}
              />
            </label>
          ))}
        </details>
      ))}
    </section>
  )
}
