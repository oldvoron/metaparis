import type { ScenarioParams } from './types'
import { parameterById } from './parameters'
import { HORIZON_YEAR, START_YEAR } from './temporal'

/**
 * Reflexivity / legitimacy layer (revision v2 §3).
 *
 * This operationalises the governance-reflexivity dimension named as the
 * theoretical core of the wider metaplanning project (base TZ §0) but absent
 * from the physical indicator set (§5): procedural legitimacy, epistemic
 * autonomy, institutional reflexivity, spatial justice, climate adaptive
 * capacity.
 *
 * SOURCING NOTE (base TZ §2): unlike the physical indicators, these are NOT
 * measured or modelled from data — there is no dataset for "epistemic
 * autonomy". They are transparent heuristic constructs: bounded functions of
 * the governance/mobility/greening/built-form configuration, exposed so the
 * user can see the grammar rather than a black box. Every reading carries an
 * "illustrative construct — no empirical source" marker in the UI, and the
 * weights below are the whole of the definition. They are deliberately kept
 * out of the sourced-coefficient registry so the §2 validator never treats
 * them as empirical.
 */

export type ReflexivityMetric =
  | 'proceduralLegitimacy'
  | 'epistemicAutonomy'
  | 'institutionalReflexivity'
  | 'spatialJustice'
  | 'climateAdaptiveCapacity'

export const REFLEXIVITY_METRICS: { id: ReflexivityMetric; label: string; blurb: string }[] = [
  {
    id: 'proceduralLegitimacy',
    label: 'Procedural legitimacy',
    blurb: 'Whether the way decisions are reached is accepted as fair — built by deliberation, eroded by rushing instruments through.',
  },
  {
    id: 'epistemicAutonomy',
    label: 'Epistemic autonomy',
    blurb: 'The planning system’s capacity to sustain its own evidence base and judgement rather than being captured or externally dictated.',
  },
  {
    id: 'institutionalReflexivity',
    label: 'Institutional reflexivity',
    blurb: 'Capacity to observe its own instruments and revise them — feedback channels plus the ability to act on what they show.',
  },
  {
    id: 'spatialJustice',
    label: 'Spatial justice',
    blurb: 'How evenly benefits and burdens fall across space and groups; centre-only restriction without alternatives displaces cost outward.',
  },
  {
    id: 'climateAdaptiveCapacity',
    label: 'Climate adaptive capacity',
    blurb: 'Ability to implement and sustain adaptation — greening, de-sealing, resilient housing, and the institutional capacity to deliver them.',
  },
]

export type Reflexivity = Record<ReflexivityMetric, number>

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))
const norm = (v: number, lo: number, hi: number): number => clamp01((v - lo) / (hi - lo))

function range(id: keyof ScenarioParams): [number, number] {
  const p = parameterById[id]
  return [p.min, p.max]
}
const n = (params: ScenarioParams, id: keyof ScenarioParams): number => {
  const [lo, hi] = range(id)
  return norm(params[id], lo, hi)
}

/** Total intervention magnitude relative to status quo (0..1), a proxy for "how much there is to learn from". */
function activity(params: ScenarioParams): number {
  let sum = 0
  let max = 0
  for (const p of Object.values(parameterById)) {
    const span = p.max - p.min
    if (span <= 0) continue
    sum += Math.abs(params[p.id] - p.baseline) / span
    max += 1
  }
  return clamp01(sum / (max * 0.35))
}

/**
 * Base metrics as a function of the configuration (before time / shocks).
 * Weights ARE the definition; see the sourcing note above.
 */
export function baseReflexivity(params: ScenarioParams): Reflexivity {
  const part = n(params, 'participation')
  const speed = n(params, 'permittingSpeed')
  const act = activity(params)
  const centreDisplacement = n(params, 'carRestriction') * (1 - n(params, 'cyclingNetwork'))

  return {
    proceduralLegitimacy: clamp01(
      0.35 + 0.45 * part - 0.18 * Math.max(0, params.permittingSpeed - 1) * (1 - part),
    ),
    epistemicAutonomy: clamp01(
      0.4 + 0.25 * speed + 0.2 * (1 - Math.abs(part - 0.5) * 2) - 0.12 * centreDisplacement,
    ),
    institutionalReflexivity: clamp01(0.3 + 0.3 * part + 0.2 * speed + 0.2 * act),
    spatialJustice: clamp01(
      0.32 +
        0.3 * n(params, 'socialHousing') +
        0.15 * n(params, 'deasphalting') +
        0.1 * part -
        0.18 * centreDisplacement,
    ),
    climateAdaptiveCapacity: clamp01(
      0.18 +
        0.3 * n(params, 'treeCanopy') +
        0.2 * n(params, 'deasphalting') +
        0.16 * speed +
        0.16 * n(params, 'socialHousing'),
    ),
  }
}

// ---------------------------------------------------------------------------
// Shock events (revision v2 §3): the same institutional configuration survives
// different shocks differently. Each shock's impact on the radar is shaped by
// the current configuration's resilience.
// ---------------------------------------------------------------------------

export interface ShockEvent {
  id: string
  label: string
  description: string
  /** Per-metric deltas as a function of the configuration (points on the 0..1 scale). */
  impact: (params: ScenarioParams) => Partial<Reflexivity>
  /** Years over which the impact linearly decays. */
  decayYears: number
  /** Fraction of the impact that never decays (structural). */
  persistent: number
}

export const SHOCK_POOL: ShockEvent[] = [
  {
    id: 'eu-climate-directive',
    label: 'EU climate directive',
    description: 'A binding EU adaptation directive lands. Fast-permitting systems comply and learn; external mandate trims autonomy.',
    impact: (p) => ({
      climateAdaptiveCapacity: 0.06 + 0.1 * n(p, 'permittingSpeed'),
      institutionalReflexivity: 0.05,
      epistemicAutonomy: -0.08,
    }),
    decayYears: 12,
    persistent: 0.5,
  },
  {
    id: 'housing-price-crisis',
    label: 'Housing-price crisis',
    description: 'A housing affordability shock. A larger social-housing share cushions the hit to spatial justice.',
    impact: (p) => ({
      spatialJustice: -0.22 + 0.16 * n(p, 'socialHousing'),
      proceduralLegitimacy: -0.05,
    }),
    decayYears: 10,
    persistent: 0.3,
  },
  {
    id: 'populist-backlash',
    label: 'Populist backlash against technocratic planning',
    description: 'Anti-technocratic mobilisation. A participation reservoir absorbs it; thin participation makes it bite.',
    impact: (p) => ({
      proceduralLegitimacy: -0.24 + 0.2 * n(p, 'participation'),
      epistemicAutonomy: -0.12 + 0.06 * n(p, 'participation'),
    }),
    decayYears: 8,
    persistent: 0.25,
  },
  {
    id: 'data-misuse-scandal',
    label: 'Data-misuse scandal',
    description: 'A planning-data scandal. Technocratic overreach (very fast permitting, thin deliberation) deepens the damage.',
    impact: (p) => ({
      epistemicAutonomy: -0.2 - 0.08 * Math.max(0, p.permittingSpeed - 1),
      proceduralLegitimacy: -0.1,
    }),
    decayYears: 9,
    persistent: 0.35,
  },
  {
    id: 'drought-water-emergency',
    label: 'Drought / water emergency',
    description: 'An acute heat-and-drought episode. Prior greening and de-sealing blunt it; it forces institutional learning either way.',
    impact: (p) => ({
      climateAdaptiveCapacity: -0.2 + 0.18 * n(p, 'treeCanopy') + 0.08 * n(p, 'deasphalting'),
      institutionalReflexivity: 0.06,
    }),
    decayYears: 6,
    persistent: 0.2,
  },
  {
    id: 'blocked-referendum',
    label: 'Blocked / contested referendum',
    description: 'A contested local referendum. Strong participatory channels keep it legitimate; weak ones turn it into a crisis.',
    impact: (p) => ({
      proceduralLegitimacy: -0.2 + 0.18 * n(p, 'participation'),
      institutionalReflexivity: 0.04,
    }),
    decayYears: 7,
    persistent: 0.2,
  },
  {
    id: 'cross-border-coordination',
    label: 'Cross-border coordination need',
    description: 'Effects spilling past the périphérique force Métropole-scale coordination — echoing the tool’s own scalar limit (§1).',
    impact: () => ({
      epistemicAutonomy: -0.12,
      institutionalReflexivity: 0.08,
      spatialJustice: 0.05,
    }),
    decayYears: 14,
    persistent: 0.6,
  },
  {
    id: 'austerity-cuts',
    label: 'Austerity cuts',
    description: 'Budget retrenchment. Delivery capacity for adaptation falls; social-housing stock buffers the spatial-justice hit.',
    impact: (p) => ({
      climateAdaptiveCapacity: -0.18,
      institutionalReflexivity: -0.1,
      spatialJustice: -0.12 + 0.1 * n(p, 'socialHousing'),
    }),
    decayYears: 11,
    persistent: 0.4,
  },
]

export interface ScheduledShock {
  event: ShockEvent
  year: number
}

/** mulberry32 — small deterministic PRNG so a given seed reproduces a schedule. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A reproducible shock schedule: `count` distinct events at distinct years in
 * (START, HORIZON). Changing the seed explores a different sequence of shocks
 * against the same configuration — the core "survives shocks differently"
 * comparison (§3).
 */
export function buildShockSchedule(seed: number, count = 4): ScheduledShock[] {
  const rand = mulberry32(seed)
  const pool = [...SHOCK_POOL]
  // Fisher–Yates on a copy.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const chosen = pool.slice(0, Math.min(count, pool.length))
  const years = new Set<number>()
  return chosen
    .map((event) => {
      let year = 0
      do {
        year = START_YEAR + 2 + Math.floor(rand() * (HORIZON_YEAR - START_YEAR - 3))
      } while (years.has(year))
      years.add(year)
      return { event, year }
    })
    .sort((a, b) => a.year - b.year)
}

/**
 * Slow institutional-realisation ramp (0 at 2026 → 1 at 2050). Institutional
 * change is gradual; a plain ease-in mirrors that.
 */
function institutionalRamp(year: number): number {
  const t = clamp01((year - START_YEAR) / (HORIZON_YEAR - START_YEAR))
  return t ** 1.4
}

export interface ReflexivityState {
  metrics: Reflexivity
  /** Shocks that have fired on or before `year`. */
  active: ScheduledShock[]
}

/**
 * Radar state at `year`: the configuration's target metrics phased in from the
 * status-quo baseline, plus the decaying contribution of every shock that has
 * fired by `year`.
 */
export function computeReflexivity(
  params: ScenarioParams,
  baselineParams: ScenarioParams,
  year: number,
  schedule: ScheduledShock[],
): ReflexivityState {
  const target = baseReflexivity(params)
  const base = baseReflexivity(baselineParams)
  const ramp = institutionalRamp(year)

  const metrics = {} as Reflexivity
  for (const { id } of REFLEXIVITY_METRICS) {
    metrics[id] = base[id] + (target[id] - base[id]) * ramp
  }

  const active: ScheduledShock[] = []
  for (const s of schedule) {
    if (s.year > year) continue
    active.push(s)
    const elapsed = year - s.year
    const { persistent, decayYears } = s.event
    const decay = persistent + (1 - persistent) * Math.max(0, 1 - elapsed / decayYears)
    const impact = s.event.impact(params)
    for (const [k, v] of Object.entries(impact)) {
      const key = k as ReflexivityMetric
      metrics[key] = clamp01(metrics[key] + (v as number) * decay)
    }
  }

  return { metrics, active }
}

/**
 * Radar "footprint": normalised area of the pentagon the five metrics trace,
 * as a fraction of the maximum (all metrics = 1). A single scalar summary of
 * governance-outcome strength — a candidate definition for the Composite tab
 * (§3, pending decision).
 */
export function radarFootprint(metrics: Reflexivity): number {
  const vals = REFLEXIVITY_METRICS.map((m) => metrics[m.id])
  const k = vals.length
  const angle = (2 * Math.PI) / k
  let area = 0
  for (let i = 0; i < k; i++) {
    area += 0.5 * vals[i] * vals[(i + 1) % k] * Math.sin(angle)
  }
  const maxArea = 0.5 * k * Math.sin(angle)
  return clamp01(area / maxArea)
}
