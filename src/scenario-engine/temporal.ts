import type { ParameterDomain, SourceRef } from './types'

/**
 * Temporal interpolation layer (revision brief #5).
 *
 * Anchor years stay within the 2050 horizon (§6 of the base TZ — beyond it,
 * uncertainty stops being source-grounded). Interpolation is deliberately NOT
 * uniform linear: each parameter domain follows the adoption dynamics its
 * instruments actually exhibit. The fraction is 1 at 2050 by construction —
 * the sourced coefficients define the 2050 state; earlier years show partial
 * realisation.
 */

export const START_YEAR = 2026
export const HORIZON_YEAR = 2050
export const ANCHOR_YEARS = [2026, 2032, 2038, 2044, 2050]

const span = HORIZON_YEAR - START_YEAR

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

/**
 * Fraction of the 2050 effect realised at `year`, per parameter domain:
 * - mobility: S-curve — pricing/restriction instruments bite quickly once
 *   adopted, behavioural adoption plateaus (logistic, midpoint ≈ 2032);
 * - greening: slow ease-in — canopy is planted early but crowns take decades
 *   to close (power ramp, exponent 1.6);
 * - built form: lag then linear — permitting delay defers visible change to
 *   ≈ 2030, construction accumulates linearly to 2050;
 * - governance: constant — it modifies other instruments, it is not itself
 *   phased in.
 */
export function rampFraction(domain: ParameterDomain, year: number): number {
  const y = Math.max(START_YEAR, Math.min(HORIZON_YEAR, year))
  const t = (y - START_YEAR) / span
  switch (domain) {
    case 'mobility': {
      const logistic = (yy: number) => 1 / (1 + Math.exp(-0.45 * (yy - 2032)))
      // Normalised so the curve is exactly 0 at start and 1 at horizon.
      return clamp01((logistic(y) - logistic(START_YEAR)) / (logistic(HORIZON_YEAR) - logistic(START_YEAR)))
    }
    case 'greening':
      return clamp01(t ** 1.6)
    case 'built form':
      return y <= 2030 ? 0 : clamp01((y - 2030) / (HORIZON_YEAR - 2030))
    case 'governance':
      return 1
  }
}

/**
 * Climate context (revision decision: "ramps + climate layer").
 *
 * The displayed indicators are intervention-driven (the UHI differential is
 * structural, flood exposure is defined against the regulatory PPRI reference
 * flood), so the climate pathway does not scale them; instead the scrubber
 * carries the regional warming trajectory as explicit context, with its
 * pathway stated (§6).
 *
 * Anchors: TRACC — trajectoire de réchauffement de référence pour
 * l'adaptation, adopted by the French government in 2023 (basis of PNACC-3):
 * +2.0 °C in 2030 and +2.7 °C in 2050 for metropolitan France vs.
 * pre-industrial; ≈ +1.8 °C around 2026 interpolated from the observed level.
 *
 * TODO(sourcing): add DRIAS heatwave-day counts for Île-de-France under the
 * TRACC trajectory once the portal figures are re-verified — not included now
 * rather than quoted from memory (§2).
 */
export const CLIMATE_CONTEXT: {
  source: SourceRef
  pathway: string
  confidence: 'modelled range'
  note: string
  warmingAt: (year: number) => number
} = {
  source: {
    name: "TRACC — trajectoire de réchauffement de référence pour l'adaptation (Gouvernement français / Météo-France; DRIAS « les futurs du climat »)",
    url: 'https://www.drias-climat.fr/',
    year: 2023,
  },
  pathway: 'TRACC reference trajectory (+2.0 °C France in 2030, +2.7 °C in 2050 vs. pre-industrial)',
  confidence: 'modelled range',
  note: 'Context only: these indicators are intervention-driven and are not scaled by the warming trajectory.',
  warmingAt(year: number): number {
    const anchors: [number, number][] = [
      [2026, 1.8],
      [2030, 2.0],
      [2050, 2.7],
    ]
    const y = Math.max(anchors[0][0], Math.min(anchors[anchors.length - 1][0], year))
    for (let i = 0; i < anchors.length - 1; i++) {
      const [y0, w0] = anchors[i]
      const [y1, w1] = anchors[i + 1]
      if (y <= y1) return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
    }
    return anchors[anchors.length - 1][1]
  },
}
