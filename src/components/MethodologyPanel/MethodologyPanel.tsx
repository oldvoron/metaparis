import { COEFFICIENTS } from '../../scenario-engine/coefficients'
import { INDICATORS } from '../../scenario-engine/indicators'
import { parameterById } from '../../scenario-engine/parameters'
import { indicatorById } from '../../scenario-engine/indicators'
import type { Baseline } from '../../lib/types'
import { formatRange } from '../../lib/format'

interface MethodologyPanelProps {
  baseline: Baseline
  onClose: () => void
}

/**
 * Methodology panel (spec §9) — a first-class interface element, not an
 * about page. The coefficient table renders directly from the same registry
 * the engine computes with; there is no separately maintained copy.
 */
export default function MethodologyPanel({ baseline, onClose }: MethodologyPanelProps) {
  return (
    <div className="methodology-overlay" role="dialog" aria-label="Methodology and sources">
      <div className="methodology-panel">
        <header className="methodology-header">
          <h2>Methodology &amp; sources</h2>
          <button className="methodology-close" onClick={onClose}>
            Close
          </button>
        </header>

        <section>
          <h3>On scale</h3>
          <p>
            Métaparis models the Ville de Paris intra-muros — 20 arrondissements, about 105 km².
            This is a scalar choice, not a neutral frame. Several effects set in motion by the
            instruments simulated here occur largely beyond this boundary — commuter traffic
            displaced into the Petite Couronne, regional heat exchange, upstream Seine flood
            dynamics — and are therefore not represented. What the tool shows are effects{' '}
            <em>within this administrative boundary</em>, not the full spatial footprint of a
            policy.
          </p>
        </section>

        <section>
          <h3>On time</h3>
          <p>
            Every scenario is computed for a fixed 2050 horizon and should be read in the
            conditional mood: <em>if</em> this configuration of instruments were adopted and held,{' '}
            <em>then</em> by 2050 the indicators would move within the ranges shown. 2050 was
            chosen because it lies inside the operating horizon of the French and EU planning
            documents from which most coefficients are drawn (PPRI, SNBC, Plan Climat de Paris);
            beyond it, uncertainty widens faster than sources can support. It is a modelling
            decision, not a prediction date. No coefficient in the current registry depends on a
            specific SSP/RCP pathway: the heat indicator tracks the structural urban–rural
            differential (not absolute heatwave frequency), and flood exposure is defined against
            the regulatory PPRI reference flood (crue de type 1910). Should a pathway-dependent
            coefficient enter the registry, its pathway will be stated next to the number.
          </p>
          <p>
            Years before 2050 on the time scrubber show partial realisation of the 2050 state, not
            separately sourced projections. The interpolation is deliberately not uniform:
            mobility instruments follow an S-shaped adoption curve, greening a slow ease-in
            (canopy matures over decades), built form a permitting lag followed by linear
            accumulation. The warming figure shown alongside the scrubber is the French TRACC
            reference trajectory (+2.0 °C in 2030, +2.7 °C in 2050 vs. pre-industrial) — context
            for reading the numbers, not a driver of them.
          </p>
        </section>

        <section>
          <h3>On neutrality</h3>
          <p>
            Several instruments simulated here — car restriction, cycling infrastructure, building
            height — are objects of live political disagreement in Paris. Métaparis is an
            instrument for exploring configurations, not an argument for or against any of them.
            No indicator is coloured as “good” or “bad”; each scenario package, including those
            rolling measures back, corresponds to a position actually present in Parisian public
            debate and is simulated under the same coefficient discipline as every other. The
            composite behind the gaining/losing layer covers only physical exposures (air, heat,
            canopy, flood); modal shares are deliberately excluded from it, because ranking modal
            shift would itself take a side. The Composite map layer keeps this spatial,
            physical-exposure definition; the governance dimension is reported separately in the
            Governance &amp; reflexivity panel as a citywide radar footprint, not mapped
            per-arrondissement.
          </p>
        </section>

        <section>
          <h3>On the numbers</h3>
          <p>
            Every coefficient linking an intervention to an indicator carries three annotations:
            its source, the year of the underlying data or study, and a confidence tier —{' '}
            <strong>measured</strong> (observed data), <strong>modelled range</strong> (published
            model or evaluation), or <strong>illustrative heuristic</strong> (direction and order
            of magnitude only, transferred or trend-based). Where the literature supports only a
            direction, the tool shows a range, never a point estimate. The tables below render
            from the same registry the engine computes with.
          </p>
        </section>

        <section>
          <h3>Coefficients ({COEFFICIENTS.length})</h3>
          <table className="methodology-table">
            <thead>
              <tr>
                <th>Intervention → indicator</th>
                <th>Effect per unit</th>
                <th>Confidence</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {COEFFICIENTS.map((c) => (
                <tr key={c.id}>
                  <td>
                    {parameterById[c.intervention].label} → {indicatorById[c.indicator].label}
                  </td>
                  <td className="data-value">
                    {formatRange(c.deltaPerUnit, 3)}
                    <small> {c.unitNote}</small>
                  </td>
                  <td>{c.confidence}</td>
                  <td>
                    {c.source && (
                      <a href={c.source.url} target="_blank" rel="noreferrer">
                        {c.source.name}
                      </a>
                    )}
                    {c.source && <small> ({c.source.year})</small>}
                    {c.notes && <p className="methodology-note">{c.notes}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>Indicator baselines</h3>
          <table className="methodology-table">
            <thead>
              <tr>
                <th>Indicator</th>
                <th>Baseline</th>
                <th>Confidence</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {INDICATORS.map((d) => (
                <tr key={d.id}>
                  <td>{d.label}</td>
                  <td className="data-value">
                    {d.id === 'floodExposure'
                      ? baseline.citywide.floodExposure.exposedThousands
                      : d.baseline}{' '}
                    <small>{d.unit}</small>
                  </td>
                  <td>{d.baselineConfidence}</td>
                  <td>
                    {d.baselineSource && (
                      <a href={d.baselineSource.url} target="_blank" rel="noreferrer">
                        {d.baselineSource.name}
                      </a>
                    )}
                    {d.baselineSource && <small> ({d.baselineSource.year})</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>Base data layers</h3>
          <table className="methodology-table">
            <thead>
              <tr>
                <th>Dataset</th>
                <th>Publisher</th>
                <th>Data year</th>
                <th>License</th>
                <th>Retrieved</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(baseline.sources).map(([id, s]) => (
                <tr key={id}>
                  <td>
                    <a href={s.infoUrl} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  </td>
                  <td>{s.publisher}</td>
                  <td>{s.dataYear}</td>
                  <td>{s.license}</td>
                  <td>{s.retrievedAt?.slice(0, 10) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}
