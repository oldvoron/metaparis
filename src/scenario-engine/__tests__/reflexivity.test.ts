import { describe, expect, it } from 'vitest'
import {
  baseReflexivity,
  buildShockSchedule,
  computeReflexivity,
  radarFootprint,
  REFLEXIVITY_METRICS,
  SHOCK_POOL,
} from '../reflexivity'
import { baselineParams } from '../parameters'
import { PACKAGES } from '../packages'
import { HORIZON_YEAR, START_YEAR } from '../temporal'

const climate = () => PACKAGES.find((p) => p.id === 'climate-adaptation')!.params

describe('baseReflexivity', () => {
  it('keeps every metric within [0, 1] across all packages', () => {
    for (const pkg of PACKAGES) {
      const m = baseReflexivity(pkg.params)
      for (const { id } of REFLEXIVITY_METRICS) {
        expect(m[id]).toBeGreaterThanOrEqual(0)
        expect(m[id]).toBeLessThanOrEqual(1)
      }
    }
  })

  it('raises procedural legitimacy with participation', () => {
    const low = baseReflexivity({ ...baselineParams, participation: 0 })
    const high = baseReflexivity({ ...baselineParams, participation: 3 })
    expect(high.proceduralLegitimacy).toBeGreaterThan(low.proceduralLegitimacy)
  })

  it('raises climate adaptive capacity with canopy and de-asphalting', () => {
    const base = baseReflexivity(baselineParams)
    const green = baseReflexivity({ ...baselineParams, treeCanopy: 30, deasphalting: 20 })
    expect(green.climateAdaptiveCapacity).toBeGreaterThan(base.climateAdaptiveCapacity)
  })
})

describe('buildShockSchedule', () => {
  it('is deterministic for a given seed and reshuffles for another', () => {
    const a = buildShockSchedule(42)
    const b = buildShockSchedule(42)
    const c = buildShockSchedule(43)
    expect(a).toEqual(b)
    expect(JSON.stringify(a.map((s) => s.event.id))).not.toBe(
      JSON.stringify(c.map((s) => s.event.id)),
    )
  })

  it('schedules distinct events at distinct years inside the horizon', () => {
    const s = buildShockSchedule(7, 4)
    expect(s.length).toBe(4)
    expect(new Set(s.map((x) => x.event.id)).size).toBe(4)
    expect(new Set(s.map((x) => x.year)).size).toBe(4)
    for (const x of s) {
      expect(x.year).toBeGreaterThan(START_YEAR)
      expect(x.year).toBeLessThan(HORIZON_YEAR)
    }
  })
})

describe('computeReflexivity', () => {
  it('applies only shocks that have fired by the given year, clamped to [0,1]', () => {
    const schedule = buildShockSchedule(1)
    const early = computeReflexivity(climate(), baselineParams, START_YEAR, schedule)
    const late = computeReflexivity(climate(), baselineParams, HORIZON_YEAR, schedule)
    expect(early.active.length).toBe(0)
    expect(late.active.length).toBeGreaterThan(0)
    for (const { id } of REFLEXIVITY_METRICS) {
      expect(late.metrics[id]).toBeGreaterThanOrEqual(0)
      expect(late.metrics[id]).toBeLessThanOrEqual(1)
    }
  })

  it('same configuration survives different shock sequences differently (§3)', () => {
    const foot = (seed: number) =>
      radarFootprint(
        computeReflexivity(climate(), baselineParams, HORIZON_YEAR, buildShockSchedule(seed)).metrics,
      )
    const footprints = [1, 2, 3, 4, 5].map(foot)
    expect(new Set(footprints.map((f) => f.toFixed(4))).size).toBeGreaterThan(1)
  })

  it('a participation reservoir cushions the populist-backlash shock', () => {
    const backlash = SHOCK_POOL.find((s) => s.id === 'populist-backlash')!
    // Measure the shock-induced drop at a fully phased-in year: with-shock vs
    // no-shock, for each configuration acting as its own baseline (so the
    // realisation ramp doesn't confound the comparison).
    const drop = (participation: number) => {
      const p = { ...baselineParams, participation }
      const withShock = computeReflexivity(p, p, 2049, [{ event: backlash, year: 2048 }])
      const noShock = computeReflexivity(p, p, 2049, [])
      return noShock.metrics.proceduralLegitimacy - withShock.metrics.proceduralLegitimacy
    }
    expect(drop(3)).toBeLessThan(drop(0))
  })
})

describe('radarFootprint', () => {
  it('is 0 for an all-zero radar and 1 for an all-one radar', () => {
    const zero = Object.fromEntries(REFLEXIVITY_METRICS.map((m) => [m.id, 0])) as ReturnType<typeof baseReflexivity>
    const one = Object.fromEntries(REFLEXIVITY_METRICS.map((m) => [m.id, 1])) as ReturnType<typeof baseReflexivity>
    expect(radarFootprint(zero)).toBeCloseTo(0, 6)
    expect(radarFootprint(one)).toBeCloseTo(1, 6)
  })
})
