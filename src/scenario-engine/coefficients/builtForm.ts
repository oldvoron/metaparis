import type { Coefficient } from '../types'

/** STAGE-3 PLACEHOLDERS — see note in mobility.ts. */
export const builtFormCoefficients: Coefficient[] = [
  {
    id: 'height→heat-island',
    intervention: 'buildingHeight',
    indicator: 'heatIsland',
    deltaPerUnit: { low: 0.02, high: 0.08 },
    unitNote: '°C per permitted storey in intensification zones',
    source: null,
    confidence: 'placeholder',
    notes: 'Denser fabric stores more heat; magnitude strongly depends on zone placement.',
  },
  {
    id: 'height→flood-exposure',
    intervention: 'buildingHeight',
    indicator: 'floodExposure',
    deltaPerUnit: { low: 1, high: 6 },
    unitNote: 'thousand residents per permitted storey',
    source: null,
    confidence: 'placeholder',
    notes:
      'Assumes intensification zones are not excluded from PPRI sectors; stage 4 must condition this on actual zone placement.',
  },
]
