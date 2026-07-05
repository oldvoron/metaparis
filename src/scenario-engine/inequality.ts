import type { ArrondissementImpact, InequalityResult } from './types'

/**
 * Spatial inequality index (spec §5, resolved design): a formal coefficient
 * of variation as the top-level number, plus the descriptive
 * top-gaining/top-losing layer.
 *
 * Stage-3 formalisation (placeholder): CV is computed over per-arrondissement
 * composite levels (1 + score), i.e. dispersion of scenario impact around the
 * citywide mean. Stage 4 revisits this against real per-arrondissement
 * baselines so the CV reads on indicator *levels*, not just deltas.
 */

function coefficientOfVariation(values: number[]): number {
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  if (mean === 0) return 0
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length
  return Math.sqrt(variance) / Math.abs(mean)
}

export function computeInequality(arrondissements: ArrondissementImpact[]): InequalityResult {
  const lows = arrondissements.map((a) => 1 + a.score.low)
  const highs = arrondissements.map((a) => 1 + a.score.high)
  const cvA = coefficientOfVariation(lows)
  const cvB = coefficientOfVariation(highs)

  const byMidpoint = [...arrondissements].sort(
    (a, b) => (b.score.low + b.score.high) / 2 - (a.score.low + a.score.high) / 2,
  )

  return {
    coefficientOfVariation: { low: Math.min(cvA, cvB), high: Math.max(cvA, cvB) },
    topGaining: byMidpoint.slice(0, 3).map((a) => a.code),
    topLosing: byMidpoint.slice(-3).map((a) => a.code).reverse(),
  }
}
