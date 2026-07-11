interface InstructionsPanelProps {
  onClose: () => void
  /** When present, shows a "don't show again" dismiss (onboarding context). */
  onDismissForever?: () => void
}

/**
 * "How to use this" guide. The same component is used both for the header
 * button (deliberate re-open) and the first-load onboarding modal — in the
 * onboarding case `onDismissForever` is provided so the user can suppress it.
 */
export default function InstructionsPanel({ onClose, onDismissForever }: InstructionsPanelProps) {
  const onboarding = !!onDismissForever
  return (
    <div className="methodology-overlay" role="dialog" aria-label="How to use Métaparis">
      <div className="methodology-panel instructions-panel">
        <header className="methodology-header">
          <h2>{onboarding ? 'Welcome to Métaparis — how to use it' : 'How to use this'}</h2>
          <button className="methodology-close" onClick={onClose}>
            {onboarding ? 'Explore' : 'Close'}
          </button>
        </header>

        {onboarding && (
          <p className="instructions-intro">
            A quick orientation. You can re-open this any time from <strong>How to use this</strong>{' '}
            in the header.
          </p>
        )}

        <dl className="instructions-list">
          <dt>Scenario packages</dt>
          <dd>
            One-click configurations grounded in live Parisian debates. <em>Status quo</em> continues
            the current trajectory; <em>Paris sans voiture</em> pushes near-total centre restriction;{' '}
            <em>Rollback</em> eases restrictions and removes cycle lanes; <em>Climate-adapted
            intensification</em> combines greening with targeted upzoning; <em>Free mode</em> lets you
            set every parameter yourself. Each package can unfold the concrete instruments behind it.
          </dd>

          <dt>Parameter sliders</dt>
          <dd>
            Nine adjustable levers, grouped by domain. <strong>Mobility</strong> — car restriction,
            cycling network, parking pressure. <strong>Greening</strong> — tree canopy, de-asphalted
            surface. <strong>Built form</strong> — permitted height, social-housing share.{' '}
            <strong>Governance</strong> — permitting speed, participatory intensity. Moving any slider
            switches you into Free mode.
          </dd>

          <dt>Indicator layers</dt>
          <dd>
            Click an indicator card (Car share, Air quality, Heat island, Canopy, Flood exposure,
            Composite) to recolour the map by that indicator’s change vs. baseline, using a single
            neutral hue with a labelled legend — darker means a larger change, never “good” or “bad”.
            Canopy and Heat island also offer a finer hex-resolution view.
          </dd>

          <dt>Compare scenarios</dt>
          <dd>
            Splits the view into two synchronised maps so you can hold two configurations side by
            side. Both maps share one colour scale, so shades are directly comparable.
          </dd>

          <dt>Time scrubber (2026–2050)</dt>
          <dd>
            Moves the horizon. Intermediate years show partial realisation of the 2050 state,
            interpolated per domain — they are not independently measured. The line also carries the
            regional warming context for that year.
          </dd>

          <dt>Governance &amp; reflexivity</dt>
          <dd>
            A separate radar of governance-outcome constructs (legitimacy, autonomy, reflexivity,
            spatial justice, adaptive capacity), perturbed by a reshuffleable timeline of shock
            events. These are illustrative constructs, not measured data — the panel says so.
          </dd>

          <dt>Dark mode</dt>
          <dd>
            A visual-only toggle. Background and glow change; the underlying data and the one-hue-per-
            indicator colour logic stay exactly the same.
          </dd>

          <dt>The “i” icons</dt>
          <dd>
            Every parameter and indicator carries an info icon opening its source, year, and
            confidence qualifier (measured / modelled range / illustrative heuristic) — the same
            discipline documented in full under Methodology &amp; sources.
          </dd>
        </dl>

        {onboarding && (
          <div className="instructions-onboard-actions">
            <button className="methodology-close" onClick={onClose}>
              Explore
            </button>
            <button className="devices-toggle" onClick={onDismissForever}>
              Don’t show this again
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
