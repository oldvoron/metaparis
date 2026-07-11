import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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

/** Fires when any tip opens; every other tip closes if the id isn't theirs. */
const OPEN_EVENT = 'metaparis:infotip-open'
const POP_WIDTH = 272

/**
 * Standard "what is this, and where's it from" affordance (revision brief v1 #4):
 * definition, confidence badge, source + year, baseline anchor — §2/§9 at the
 * point of interaction.
 *
 * Revision v2 §1.1: the popover renders in a portal with fixed, viewport-clamped
 * positioning so it is never clipped by an overflow container, and only one tip
 * is open at a time (opening one closes the rest).
 */
export default function InfoTip({ definition, confidence, source, baseline, note }: InfoTipProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  // Single-open: close when another tip announces it opened.
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) setOpen(false)
    }
    window.addEventListener(OPEN_EVENT, onOther)
    return () => window.removeEventListener(OPEN_EVENT, onOther)
  }, [id])

  // Close on Escape, scroll, resize, or a pointer press outside the popover
  // and its own icon (containment check avoids catching the opening click).
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return
      setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  // Position the portal from the icon rect, clamped to the viewport.
  useLayoutEffect(() => {
    if (!open || !btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    const margin = 8
    const left = Math.min(Math.max(margin, r.left), window.innerWidth - POP_WIDTH - margin)
    const top = Math.min(r.bottom + 6, window.innerHeight - 40)
    setPos({ left, top })
  }, [open])

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const next = !open
    setOpen(next)
    if (next) window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }))
  }

  return (
    <span className="infotip">
      <button
        ref={btnRef}
        type="button"
        className={`infotip-icon ${open ? 'infotip-icon-open' : ''}`}
        aria-label="Definition and source"
        aria-expanded={open}
        onClick={toggle}
      >
        i
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={popRef}
            className="infotip-pop"
            style={{ left: pos.left, top: pos.top, width: POP_WIDTH }}
            onClick={(e) => e.stopPropagation()}
          >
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
          </div>,
          document.body,
        )}
    </span>
  )
}
