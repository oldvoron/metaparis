/**
 * Scenario-logic layer (spec §11). Pure TypeScript — no React, no rendering.
 *
 * Central invariant (spec §2): the engine never produces point estimates.
 * Every effect is a Range, and every coefficient carries source + confidence.
 */

export interface Range {
  low: number
  high: number
}

export type ConfidenceTier =
  | 'measured'
  | 'modelled range'
  | 'illustrative heuristic'
  | 'placeholder'

export interface SourceRef {
  name: string
  url: string
  /** Year of the underlying data or study. */
  year: number
}

/** The nine user-adjustable parameters (spec §4). */
export type ParameterId =
  | 'carRestriction'
  | 'cyclingNetwork'
  | 'parkingPressure'
  | 'treeCanopy'
  | 'deasphalting'
  | 'buildingHeight'
  | 'socialHousing'
  | 'permittingSpeed'
  | 'participation'

export type ParameterDomain = 'mobility' | 'greening' | 'built form' | 'governance'

export interface ParameterDef {
  id: ParameterId
  label: string
  domain: ParameterDomain
  unit: string
  min: number
  max: number
  step: number
  /** Status-quo value the deltas are computed against. */
  baseline: number
  description: string
  /** Optional caveat on how the effect distributes over space (revision v2 §1.4). */
  spatialNote?: string
}

/** Top-level indicators (spec §5). Modal split is decomposed into shares. */
export type IndicatorId =
  | 'modalCar'
  | 'modalBike'
  | 'modalTransit'
  | 'modalWalk'
  | 'airQuality'
  | 'heatIsland'
  | 'canopyCover'
  | 'floodExposure'

export interface IndicatorDef {
  id: IndicatorId
  label: string
  unit: string
  /** Baseline (status quo today) level the deltas apply to. */
  baseline: number
  baselineSource: SourceRef | null
  baselineConfidence: ConfidenceTier
  /**
   * Direction used ONLY by the composite gaining/losing layer (§5): +1 if an
   * increase counts as local gain, −1 if a decrease does, 0 if the indicator
   * is excluded from the composite. Physical-exposure indicators carry a
   * defensible health/welfare direction; modal shares carry 0 because ranking
   * modal shift IS the contested political question (§7) — the tool must not
   * encode a side. Visual coding stays direction-free regardless (§8).
   */
  compositeDirection: -1 | 0 | 1
  description: string
  /** Optional caveat on how the effect distributes over space (revision v2 §1.4). */
  spatialNote?: string
}

/**
 * One intervention→indicator link: the indicator moves by `deltaPerUnit`
 * (a range) for each unit the parameter departs from its baseline.
 */
export interface Coefficient {
  id: string
  intervention: ParameterId
  indicator: IndicatorId
  deltaPerUnit: Range
  /** Human-readable statement of the units, e.g. "pp bike share per 100 km". */
  unitNote: string
  source: SourceRef | null
  confidence: ConfidenceTier
  /** Set when the value depends on a climate pathway; then `pathway` is mandatory (§6). */
  climateDependent?: boolean
  /** SSP/RCP pathway when it materially affects the number (spec §6). */
  pathway?: string
  notes?: string
}

export type ScenarioParams = Record<ParameterId, number>

/**
 * Runtime data injected from the pipeline outputs (baseline.json) so that
 * pipeline-derived numbers cannot drift from the engine's static registry.
 */
export interface EngineContext {
  /** Pipeline-computed baseline levels overriding the static registry values. */
  baselineOverrides?: Partial<Record<IndicatorId, number>>
  /** Share of each arrondissement's area inside PPRI zones (data-driven flood weights). */
  floodAreaShares?: Record<number, number>
}

export interface PackageDevice {
  /** A concrete governance instrument, e.g. "ZFE extended to Crit'Air 2". */
  instrument: string
  /** What it sets in the parameter vector. */
  parameter: ParameterId
  value: number
}

export interface ScenarioPackage {
  id: string
  name: string
  summary: string
  /** The concrete device configuration behind the label (spec §0/§3). */
  devices: PackageDevice[]
  params: ScenarioParams
}

export interface IndicatorResult {
  id: IndicatorId
  baseline: number
  /** Projected 2050 level under the scenario, as a range. */
  projected: Range
  /** Coefficients that contributed, for the methodology panel. */
  contributions: { coefficient: Coefficient; delta: Range }[]
}

export interface ArrondissementImpact {
  code: number
  /** Composite normalised delta score (placeholder composite in stage 3). */
  score: Range
  perIndicator: Partial<Record<IndicatorId, Range>>
}

export interface InequalityResult {
  /** Coefficient of variation of the composite score across arrondissements. */
  coefficientOfVariation: Range
  topGaining: number[]
  topLosing: number[]
}

export interface EngineResult {
  indicators: IndicatorResult[]
  arrondissements: ArrondissementImpact[]
  inequality: InequalityResult
}
