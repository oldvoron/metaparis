import { palette } from '../theme/tokens'

/**
 * Binned single-hue sequential encoding (revision brief #6): light → dark
 * within one neutral hue, five bins with round breaks, rendered with a
 * numeric legend. Sequential-within-one-hue keeps §8's ban on evaluative
 * colour coding intact.
 */

export interface ChoroplethScale {
  hue: string
  label: string
  unit: string
  /** Bin boundaries, length 6 (5 bins). */
  breaks: number[]
  /** Bin fill colours, length 5, light → dark. */
  colors: string[]
  /** Bin index (0–4) per arrondissement code. */
  binOf: Record<number, number>
  /** True when every value is ≈ 0 — the map stays unfilled and the legend says so. */
  zero: boolean
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function mix(a: string, b: string, t: number): string {
  const ra = hexToRgb(a)
  const rb = hexToRgb(b)
  const c = ra.map((v, i) => Math.round(v + (rb[i] - v) * t))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Five shades from a lightly tinted hue to a deepened version. The lightest
 * bin stays visibly distinct from the paper background (starts at ~32 % hue,
 * not near-white) so low-value cells read as data, not as empty map.
 */
export function sequentialRamp(hue: string): string[] {
  const dark = mix(hue, palette.graphite, 0.4)
  return [
    mix(palette.paper, hue, 0.32),
    mix(palette.paper, hue, 0.55),
    mix(palette.paper, hue, 0.78),
    hue,
    dark,
  ]
}

/** Rounds a step size to 1/2/5 × 10^k. */
function niceStep(raw: number): number {
  const mag = 10 ** Math.floor(Math.log10(raw))
  const norm = raw / mag
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10
  return nice * mag
}

interface Breaks {
  breaks: number[]
  step: number
  zero: boolean
}

function computeBreaks(nums: number[]): Breaks {
  const maxAbs = Math.max(...nums.map(Math.abs))
  if (maxAbs < 1e-9) return { breaks: [], step: 1, zero: true }
  const lo = Math.min(...nums)
  const hi = Math.max(...nums)
  const span = hi - lo || Math.abs(hi) || 1
  const step = niceStep(span / 5)
  const start = Math.floor(lo / step) * step
  const breaks = Array.from({ length: 6 }, (_, i) => start + i * step)
  // The top break must cover the maximum even after floor-alignment of the start.
  breaks[5] = Math.max(breaks[5], Math.ceil(hi / step) * step)
  return { breaks, step, zero: false }
}

function assignBins(values: Record<number, number>, b: Breaks): Record<number, number> {
  const binOf: Record<number, number> = {}
  for (const [code, v] of Object.entries(values)) {
    binOf[Number(code)] = b.zero ? 0 : Math.max(0, Math.min(4, Math.floor((v - b.breaks[0]) / b.step)))
  }
  return binOf
}

/**
 * Darkness encodes magnitude of change: when the value range is predominantly
 * negative, the ramp is reversed so the strongest delta is always the darkest
 * shade — otherwise a large reduction would read as the faintest fill.
 */
function orientedRamp(hue: string, breaks: number[]): string[] {
  const ramp = sequentialRamp(hue)
  if (breaks.length === 0) return ramp
  return Math.abs(breaks[0]) > Math.abs(breaks[breaks.length - 1]) ? [...ramp].reverse() : ramp
}

export function buildChoroplethScale(
  values: Record<number, number>,
  hue: string,
  label: string,
  unit: string,
): ChoroplethScale {
  const b = computeBreaks(Object.values(values))
  return {
    hue,
    label,
    unit,
    breaks: b.breaks,
    colors: orientedRamp(hue, b.breaks),
    binOf: assignBins(values, b),
    zero: b.zero,
  }
}

/**
 * Fixed 0..1 scale for a measured hex field (revision brief #6). Five even
 * bins to the 95th percentile so a few very green/built cells don't wash out
 * the ramp; darkness = more of the field, single hue (§8).
 */
export function buildHexScale(
  values: number[],
  hue: string,
): { colors: string[]; breaks: number[] } {
  const sorted = [...values].sort((a, b) => a - b)
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 1
  const top = Math.max(0.1, niceStep(p95 / 5) * 5)
  const breaks = Array.from({ length: 6 }, (_, i) => (i * top) / 5)
  return { colors: sequentialRamp(hue), breaks }
}

/**
 * Two scenarios, one scale (revision brief #6 / compare mode): breaks are
 * computed over the union of both value sets so the two maps are directly
 * comparable, then bins are assigned per side.
 */
export function buildSharedScales(
  valuesA: Record<number, number>,
  valuesB: Record<number, number>,
  hue: string,
  label: string,
  unit: string,
): [ChoroplethScale, ChoroplethScale] {
  const b = computeBreaks([...Object.values(valuesA), ...Object.values(valuesB)])
  const colors = orientedRamp(hue, b.breaks)
  const base = { hue, label, unit, breaks: b.breaks, colors, zero: b.zero }
  return [
    { ...base, binOf: assignBins(valuesA, b) },
    { ...base, binOf: assignBins(valuesB, b) },
  ]
}
