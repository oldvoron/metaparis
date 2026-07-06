import type { ConfidenceTier, SourceRef } from '../../scenario-engine/types'

interface InfoTipProps {
  /** One-sentence plain-language definition. */
  definition: string
  /** Confidence tier of the underlying baseline/coefficient, if applicable. */
  confidence?: ConfidenceTier
  /** Explicit source (name + year), if applicable. */
  source?: SourceRef | null
  /** The baseline figure the estimate is anchored to, pre-formatted. */
  baseline?: string
  /** Extra caveat line (e.g. pathway, overlay assumption). */
  note?: string
}

/**
 * Standard "what is this, and where's it from" affordance (revision brief #4):
 * attached to every parameter and every indicator. Fixed structure —
 * definition, confidence badge, source + year, baseline anchor. This is §2/§9
 * operationalised at the point of interaction.
 *
 * Native <details> keeps it dependency-free and keyboard-accessible.
 */
export default function InfoTip({ definition, confidence, source, baseline, note }: InfoTipProps) {
  return (
    <details className="infotip" onClick={(e) => e.stopPropagation()}>
      <summary aria-label="Definition and source">i</summary>
      <div className="infotip-pop">
        <p className="infotip-definition">{definition}</p>
        {confidence && (
          <span className={`confidence-badge confidence-${confidence.replace(/\s+/g, '-')}`}>
            {confidence}
          </span>
        )}
        {source && (
          <p className="infotip-source">
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.name}
            </a>{' '}
            ({source.year})
          </p>
        )}
        {baseline && <p className="infotip-baseline data-value">{baseline}</p>}
        {note && <p className="infotip-note">{note}</p>}
      </div>
    </details>
  )
}
