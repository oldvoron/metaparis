import type { Coefficient } from '../types'

/**
 * STAGE-3 PLACEHOLDERS. Every entry here has confidence 'placeholder' and a
 * null source; magnitudes are order-of-magnitude sketches chosen only to make
 * the interaction model testable end-to-end. Stage 4 replaces each with a
 * sourced range (anchors: Airparif ZFE evaluations, IdFM/IPR mobility survey,
 * ADEME emission factors) — the validator will refuse any surviving
 * 'placeholder' at that point.
 */
export const mobilityCoefficients: Coefficient[] = [
  {
    id: 'car-restriction→car-share',
    intervention: 'carRestriction',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.09, high: -0.05 },
    unitNote: 'pp of car trips per pp of centre under restriction',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'car-restriction→transit-share',
    intervention: 'carRestriction',
    indicator: 'modalTransit',
    deltaPerUnit: { low: 0.02, high: 0.05 },
    unitNote: 'pp of transit trips per pp of centre under restriction',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'car-restriction→air-quality',
    intervention: 'carRestriction',
    indicator: 'airQuality',
    deltaPerUnit: { low: -0.22, high: -0.1 },
    unitNote: 'index points per pp of centre under restriction',
    source: null,
    confidence: 'placeholder',
    notes:
      'Stage-4 anchor: Airparif a-priori evaluation of the Crit\'Air 3 stage (−14 % traffic NOx under full compliance).',
  },
  {
    id: 'cycling-network→bike-share',
    intervention: 'cyclingNetwork',
    indicator: 'modalBike',
    deltaPerUnit: { low: 0.015, high: 0.03 },
    unitNote: 'pp of bike trips per km of protected network',
    source: null,
    confidence: 'placeholder',
    notes: 'Stage-4 anchor: observed Paris trend 3 %→11 % alongside Plan Vélo network doubling.',
  },
  {
    id: 'cycling-network→car-share',
    intervention: 'cyclingNetwork',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.012, high: -0.004 },
    unitNote: 'pp of car trips per km of protected network',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'parking-pressure→car-share',
    intervention: 'parkingPressure',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.05, high: -0.02 },
    unitNote: 'pp of car trips per % of parking price/scarcity increase',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'parking-pressure→air-quality',
    intervention: 'parkingPressure',
    indicator: 'airQuality',
    deltaPerUnit: { low: -0.05, high: -0.015 },
    unitNote: 'index points per % of parking price/scarcity increase',
    source: null,
    confidence: 'placeholder',
  },
]
