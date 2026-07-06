import { describe, expect, it } from 'vitest'
import { applyScenario, scaleRange } from '../engine'
import { baselineParams } from '../parameters'
import { PACKAGES } from '../packages'
import { COEFFICIENTS } from '../coefficients'
import { rampFraction } from '../temporal'

describe('scaleRange', () => {
  it('keeps low ≤ high under negative scalars', () => {
    expect(scaleRange({ low: 2, high: 5 }, -1)).toEqual({ low: -5, high: -2 })
  })
})

describe('applyScenario', () => {
  it('returns baselines (zero-width ranges) for the pure baseline vector', () => {
    const result = applyScenario({ ...baselineParams })
    for (const ind of result.indicators) {
      expect(ind.projected.low).toBeCloseTo(ind.baseline, 8)
      expect(ind.projected.high).toBeCloseTo(ind.baseline, 8)
    }
  })

  it('always yields low ≤ high on every indicator, for every package', () => {
    for (const pkg of PACKAGES) {
      const result = applyScenario(pkg.params)
      for (const ind of result.indicators) {
        expect(ind.projected.low).toBeLessThanOrEqual(ind.projected.high)
      }
    }
  })

  it('is deterministic', () => {
    const pkg = PACKAGES.find((p) => p.id === 'paris-sans-voiture')!
    expect(applyScenario(pkg.params)).toEqual(applyScenario(pkg.params))
  })

  it('moves car share monotonically down as restriction rises', () => {
    const lowR = applyScenario({ ...baselineParams, carRestriction: 30 })
    const highR = applyScenario({ ...baselineParams, carRestriction: 80 })
    const car = (r: ReturnType<typeof applyScenario>) =>
      r.indicators.find((i) => i.id === 'modalCar')!
    expect(car(highR).projected.high).toBeLessThan(car(lowR).projected.high)
    expect(car(highR).projected.low).toBeLessThan(car(lowR).projected.low)
  })

  it('keeps the modal split a valid composition (midpoints sum to ~100, shares ≥ 0)', () => {
    for (const pkg of PACKAGES) {
      const result = applyScenario(pkg.params)
      const shares = (['modalCar', 'modalBike', 'modalTransit', 'modalWalk'] as const).map(
        (id) => result.indicators.find((i) => i.id === id)!.projected,
      )
      for (const s of shares) expect(s.low).toBeGreaterThanOrEqual(0)
      const midSum = shares.reduce((sum, s) => sum + (s.low + s.high) / 2, 0)
      expect(midSum).toBeGreaterThan(95)
      expect(midSum).toBeLessThan(105)
    }
  })

  it('permitting speed scales greening realisation (institutional mediation)', () => {
    const slow = applyScenario({ ...baselineParams, treeCanopy: 25, permittingSpeed: 0.5 })
    const fast = applyScenario({ ...baselineParams, treeCanopy: 25, permittingSpeed: 2 })
    const canopy = (r: ReturnType<typeof applyScenario>) =>
      r.indicators.find((i) => i.id === 'canopyCover')!
    expect(canopy(fast).projected.high).toBeGreaterThan(canopy(slow).projected.high)
  })

  it('reads improvement direction correctly in the gaining/losing layer', () => {
    // Cleaner air with centre-weighted effects: central arrondissements gain.
    const result = applyScenario({ ...baselineParams, carRestriction: 80 })
    const central = [1, 2, 3, 4]
    expect(result.inequality.topGaining.some((c) => central.includes(c))).toBe(true)
    expect(result.inequality.topLosing.every((c) => !central.includes(c))).toBe(true)
  })

  it('differentiates arrondissements (redistribution is visible, §0)', () => {
    const pkg = PACKAGES.find((p) => p.id === 'paris-sans-voiture')!
    const result = applyScenario(pkg.params)
    const mids = result.arrondissements.map((a) => (a.score.low + a.score.high) / 2)
    expect(new Set(mids.map((m) => m.toFixed(6))).size).toBeGreaterThan(1)
    expect(result.inequality.topGaining).toHaveLength(3)
    expect(result.inequality.topLosing).toHaveLength(3)
    expect(result.inequality.topGaining[0]).not.toBe(result.inequality.topLosing[0])
  })
})

describe('temporal ramps (revision brief #5)', () => {
  const pkg = () => PACKAGES.find((p) => p.id === 'paris-sans-voiture')!.params

  it('is (near) baseline at 2026 and exactly the 2050 state at the horizon', () => {
    const early = applyScenario(pkg(), {}, 2026)
    for (const ind of early.indicators) {
      expect(Math.abs(ind.projected.low - ind.baseline)).toBeLessThan(0.75)
    }
    expect(applyScenario(pkg(), {}, 2050)).toEqual(applyScenario(pkg()))
  })

  it('realises effects monotonically over the years', () => {
    const airAt = (year: number) =>
      applyScenario(pkg(), {}, year).indicators.find((i) => i.id === 'airQuality')!.projected.low
    let prev = airAt(2026)
    for (const year of [2032, 2038, 2044, 2050]) {
      const cur = airAt(year)
      expect(cur).toBeLessThanOrEqual(prev)
      prev = cur
    }
  })

  it('greening lags mobility mid-period (canopy matures slower than pricing bites)', () => {
    expect(rampFraction('mobility', 2038)).toBeGreaterThan(rampFraction('greening', 2038))
    expect(rampFraction('built form', 2029)).toBe(0)
    expect(rampFraction('governance', 2027)).toBe(1)
  })
})

describe('engine context (pipeline data injection)', () => {
  it('overrides the flood baseline and drives flood weights from PPRI shares', () => {
    const shares: Record<number, number> = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [i + 1, 0]),
    )
    shares[1] = 0.5 // only the 1er intersects PPRI in this synthetic context
    const result = applyScenario(
      { ...baselineParams, buildingHeight: 2 },
      { baselineOverrides: { floodExposure: 300 }, floodAreaShares: shares },
    )
    const flood = result.indicators.find((i) => i.id === 'floodExposure')!
    expect(flood.baseline).toBe(300)
    const arr1 = result.arrondissements.find((a) => a.code === 1)!
    const arr20 = result.arrondissements.find((a) => a.code === 20)!
    expect(arr1.perIndicator.floodExposure!.high).toBeGreaterThan(0)
    expect(arr20.perIndicator.floodExposure!.high).toBe(0)
  })
})

describe('coefficient registry discipline', () => {
  it('every non-placeholder coefficient carries a source', () => {
    for (const c of COEFFICIENTS) {
      if (c.confidence !== 'placeholder') expect(c.source).not.toBeNull()
    }
  })

  it('every coefficient range has low ≤ high', () => {
    for (const c of COEFFICIENTS) {
      expect(c.deltaPerUnit.low).toBeLessThanOrEqual(c.deltaPerUnit.high)
    }
  })
})
