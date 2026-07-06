import type {
  ArrondissementImpact,
  Coefficient,
  EngineContext,
  EngineResult,
  IndicatorId,
  IndicatorResult,
  Range,
  ScenarioParams,
} from './types'
import { COEFFICIENTS } from './coefficients'
import { INDICATORS } from './indicators'
import { baselineParams, parameterById } from './parameters'
import { ALL_ARRONDISSEMENTS, spatialWeight } from './spatialWeights'
import { computeInequality } from './inequality'
import { HORIZON_YEAR, rampFraction } from './temporal'

/** Multiply a range by a scalar, keeping low ≤ high. */
export function scaleRange(r: Range, s: number): Range {
  const a = r.low * s
  const b = r.high * s
  return a <= b ? { low: a, high: b } : { low: b, high: a }
}

const addRanges = (a: Range, b: Range): Range => ({ low: a.low + b.low, high: a.high + b.high })
const ZERO: Range = { low: 0, high: 0 }

/**
 * Institutional mediation (§0), stage-3 form: permitting speed scales how much
 * of a greening/built-form intervention is realised by 2050. Mobility
 * instruments (decrees, pricing) are treated as not permitting-bound.
 */
const MEDIATED: ReadonlySet<Coefficient['intervention']> = new Set([
  'treeCanopy',
  'deasphalting',
  'buildingHeight',
  'socialHousing',
])

function realisationFactor(params: ScenarioParams): number {
  const speed = params.permittingSpeed
  // 1 at current speed; 0.85 at half speed; 1.15 at double. Placeholder shape.
  return 0.7 + 0.3 * speed
}

export function applyScenario(
  params: ScenarioParams,
  context: EngineContext = {},
  year: number = HORIZON_YEAR,
): EngineResult {
  const factor = realisationFactor(params)

  const contributionsByIndicator = new Map<IndicatorId, { coefficient: Coefficient; delta: Range }[]>()
  for (const coeff of COEFFICIENTS) {
    const paramDelta = params[coeff.intervention] - baselineParams[coeff.intervention]
    if (paramDelta === 0) continue
    const mediation = MEDIATED.has(coeff.intervention) ? factor : 1
    // Temporal realisation: fraction of the 2050 effect present at `year`,
    // per the domain-specific adoption ramp (revision brief #5).
    const ramp = rampFraction(parameterById[coeff.intervention].domain, year)
    const delta = scaleRange(coeff.deltaPerUnit, paramDelta * mediation * ramp)
    const list = contributionsByIndicator.get(coeff.indicator) ?? []
    list.push({ coefficient: coeff, delta })
    contributionsByIndicator.set(coeff.indicator, list)
  }

  const indicators: IndicatorResult[] = INDICATORS.map((def) => {
    const contributions = contributionsByIndicator.get(def.id) ?? []
    const delta = contributions.reduce((acc, c) => addRanges(acc, c.delta), ZERO)
    const baseline = context.baselineOverrides?.[def.id] ?? def.baseline
    return {
      id: def.id,
      baseline,
      projected: { low: baseline + delta.low, high: baseline + delta.high },
      contributions,
    }
  })

  balanceModalSplit(indicators)

  const arrondissements = spatialise(indicators, context)
  return { indicators, arrondissements, inequality: computeInequality(arrondissements) }
}

/**
 * The EMG shares sum to ≈99 %; the residual (two-wheelers, taxis, other
 * motorised) is held constant. Walking absorbs the remainder so the split
 * stays a full composition; all four shares are clamped to ≥ 0. (Bounds
 * combine worst/best cases across the other shares, so the walking range is
 * conservative by construction.)
 */
const OTHER_MODES_SHARE = 1.0

function balanceModalSplit(indicators: IndicatorResult[]): void {
  const byId = new Map(indicators.map((i) => [i.id, i]))
  const car = byId.get('modalCar')!
  const bike = byId.get('modalBike')!
  const transit = byId.get('modalTransit')!
  const walk = byId.get('modalWalk')!

  for (const share of [car, bike, transit]) {
    share.projected = {
      low: Math.max(0, share.projected.low),
      high: Math.max(0, share.projected.high),
    }
  }
  const budget = 100 - OTHER_MODES_SHARE
  walk.projected = {
    low: Math.max(0, budget - car.projected.high - bike.projected.high - transit.projected.high),
    high: Math.max(0, budget - car.projected.low - bike.projected.low - transit.projected.low),
  }
}

/**
 * Distributes citywide deltas across arrondissements through the placeholder
 * spatial weights, and aggregates a composite score per arrondissement for
 * the inequality index and the gaining/losing drill-down (spec §5).
 *
 * The composite covers only indicators with a non-zero compositeDirection —
 * physical exposures with a defensible welfare direction. Modal shares are
 * excluded: ranking modal shift would encode exactly the contested political
 * judgment the tool refuses to make (§7). Deltas are normalised by an
 * indicator-scale constant so no unit dominates.
 */
function spatialise(indicators: IndicatorResult[], context: EngineContext): ArrondissementImpact[] {
  const scales: Partial<Record<IndicatorId, number>> = {
    airQuality: 10,
    heatIsland: 0.5,
    canopyCover: 5,
    floodExposure: 50,
  }
  const composited = INDICATORS.filter((d) => d.compositeDirection !== 0)

  return ALL_ARRONDISSEMENTS.map((code) => {
    const perIndicator: Partial<Record<IndicatorId, Range>> = {}
    let score: Range = ZERO
    for (const ind of indicators) {
      const delta: Range = {
        low: ind.projected.low - ind.baseline,
        high: ind.projected.high - ind.baseline,
      }
      const local = scaleRange(delta, spatialWeight(ind.id, code, context.floodAreaShares))
      perIndicator[ind.id] = local
      const def = composited.find((d) => d.id === ind.id)
      if (def) {
        score = addRanges(
          score,
          scaleRange(local, def.compositeDirection / (scales[ind.id] ?? 1) / composited.length),
        )
      }
    }
    return { code, score, perIndicator }
  })
}
