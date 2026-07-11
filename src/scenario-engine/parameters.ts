import type { ParameterDef } from './types'

/**
 * The nine adjustable parameters (spec §4). Baselines marked `placeholder`
 * in coefficients get real anchors in stage 4; ranges are deliberately wide
 * enough to express every package including rollback.
 */
export const PARAMETERS: ParameterDef[] = [
  {
    id: 'carRestriction',
    label: 'Car restriction in centre',
    domain: 'mobility',
    unit: '% of centre under restriction',
    min: 0,
    max: 100,
    step: 5,
    baseline: 15,
    description:
      'Share of the central area covered by traffic-restriction instruments (ZFE stages, limited-traffic zones).',
    spatialNote:
      'This instrument is centre-scoped: its effects concentrate in the historic core and taper toward the periphery. A near-flat outer ring on the map is the correct reflection of a centre-only intervention, not a modelling gap.',
  },
  {
    id: 'cyclingNetwork',
    label: 'Cycling network',
    domain: 'mobility',
    unit: 'km vs. current network',
    min: -200,
    max: 400,
    step: 10,
    baseline: 0,
    description: 'Protected cycling infrastructure added to (or removed from) the current network.',
  },
  {
    id: 'parkingPressure',
    label: 'Parking price / scarcity',
    domain: 'mobility',
    unit: '% change vs. current',
    min: -50,
    max: 100,
    step: 5,
    baseline: 0,
    description:
      'Combined index of on-street parking price and availability; positive values mean more expensive/scarcer parking, negative values cheaper/more plentiful.',
  },
  {
    id: 'treeCanopy',
    label: 'Tree canopy target',
    domain: 'greening',
    unit: '% of city area',
    min: 14,
    max: 35,
    step: 0.5,
    baseline: 17.6,
    description: 'Canopy cover target for 2050 (baseline: 17.57 % intra-muros, 2025).',
  },
  {
    id: 'deasphalting',
    label: 'De-asphalted surface',
    domain: 'greening',
    unit: '% of public surface',
    min: 0,
    max: 30,
    step: 1,
    baseline: 0,
    description: 'Share of public surface converted from sealed asphalt to permeable/planted ground.',
  },
  {
    id: 'buildingHeight',
    label: 'Permitted building height',
    domain: 'built form',
    unit: 'Δ storeys (zoned)',
    min: -2,
    max: 4,
    step: 1,
    baseline: 0,
    description: 'Change in permitted heights in designated intensification zones.',
  },
  {
    id: 'socialHousing',
    label: 'Social housing share',
    domain: 'built form',
    unit: '% of housing stock',
    min: 15,
    max: 40,
    step: 1,
    baseline: 25,
    description: 'Share of social housing in the total stock (baseline ≈ current SRU accounting).',
  },
  {
    id: 'permittingSpeed',
    label: 'Permitting speed',
    domain: 'governance',
    unit: 'index (1 = current)',
    min: 0.5,
    max: 2,
    step: 0.1,
    baseline: 1,
    description:
      'Relative speed of permitting/approval. Institutional mediation: scales how much of any built-form intervention is realised by 2050.',
  },
  {
    id: 'participation',
    label: 'Participatory intensity',
    domain: 'governance',
    unit: 'index (1 = current)',
    min: 0,
    max: 3,
    step: 0.5,
    baseline: 1,
    description:
      'Intensity of participatory processes. Institutional mediation: affects durability and local calibration of instruments.',
  },
]

export const parameterById = Object.fromEntries(PARAMETERS.map((p) => [p.id, p])) as Record<
  ParameterDef['id'],
  ParameterDef
>

export const baselineParams = Object.fromEntries(
  PARAMETERS.map((p) => [p.id, p.baseline]),
) as Record<ParameterDef['id'], number>
