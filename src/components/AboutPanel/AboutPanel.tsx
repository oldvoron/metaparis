interface AboutPanelProps {
  onClose: () => void
}

/**
 * About panel: a short personal/authorship note, kept deliberately distinct
 * from the Methodology & sources panel (which carries the sourcing-discipline
 * documentation). This is not a methodology statement.
 */
export default function AboutPanel({ onClose }: AboutPanelProps) {
  return (
    <div className="methodology-overlay" role="dialog" aria-label="About Métaparis">
      <div className="methodology-panel about-panel">
        <header className="methodology-header">
          <h2>About</h2>
          <button className="methodology-close" onClick={onClose}>
            Close
          </button>
        </header>

        <p>
          Métaparis is an independent personal research project. It is <strong>not</strong> an
          official Ville de Paris, Métropole du Grand Paris, or other institutional tool, and
          nothing in it should be read as a public position of any planning authority.
        </p>
        <p>
          It is built as part of an academic research programme on <em>metaplanning</em> — the study
          of how planning systems themselves are designed, governed, observed, and made legible. The
          instrument is a demonstrator within that programme: a way to make the grammar of planning
          instruments explorable rather than an attempt to predict Paris in 2050.
        </p>
        <p>
          For the details of where each number comes from — sources, years, and confidence
          qualifiers — see the separate <strong>Methodology &amp; sources</strong> panel.
        </p>
        <p className="about-contact">
          Contact: <a href="mailto:CONTACT_EMAIL_PLACEHOLDER">CONTACT_EMAIL_PLACEHOLDER</a>
        </p>
      </div>
    </div>
  )
}
