import { PARAMETERS } from '../../scenario-engine/parameters'
import type { ParameterDomain, ScenarioParams } from '../../scenario-engine/types'

interface ParameterPanelProps {
  params: ScenarioParams
  /** Any manual adjustment moves the session into free mode. */
  onChange: (next: ScenarioParams) => void
}

const DOMAINS: ParameterDomain[] = ['mobility', 'greening', 'built form', 'governance']

/** The nine adjustable parameters (spec §4), grouped by domain. */
export default function ParameterPanel({ params, onChange }: ParameterPanelProps) {
  return (
    <section className="parameter-panel">
      <h2 className="panel-title">Parameters</h2>
      {DOMAINS.map((domain) => (
        <fieldset key={domain} className="param-domain">
          <legend>{domain}</legend>
          {PARAMETERS.filter((p) => p.domain === domain).map((p) => (
            <label key={p.id} className="param" title={p.description}>
              <span className="param-label">
                {p.label}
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
        </fieldset>
      ))}
    </section>
  )
}
