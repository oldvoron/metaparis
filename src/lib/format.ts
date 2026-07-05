import type { ConfidenceTier, Range } from '../scenario-engine/types'

/** Range display: always the interval, never a synthetic midpoint (spec §2). */
export function formatRange(r: Range, digits = 1, unit = ''): string {
  const lo = r.low.toFixed(digits)
  const hi = r.high.toFixed(digits)
  const u = unit ? ` ${unit}` : ''
  return lo === hi ? `${lo}${u}` : `${lo} – ${hi}${u}`
}

export function formatDelta(r: Range, digits = 1): string {
  const sign = (v: number) => (v > 0 ? `+${v.toFixed(digits)}` : v.toFixed(digits))
  const lo = sign(r.low)
  const hi = sign(r.high)
  return lo === hi ? lo : `${lo} … ${hi}`
}

const TIER_ORDER: ConfidenceTier[] = [
  'measured',
  'modelled range',
  'illustrative heuristic',
  'placeholder',
]

/** The weakest tier present is the one displayed — never overstate (spec §2). */
export function worstConfidence(tiers: ConfidenceTier[]): ConfidenceTier {
  let worst: ConfidenceTier = 'measured'
  for (const t of tiers) {
    if (TIER_ORDER.indexOf(t) > TIER_ORDER.indexOf(worst)) worst = t
  }
  return worst
}
