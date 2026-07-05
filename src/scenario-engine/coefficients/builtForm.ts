import type { Coefficient } from '../types'

/**
 * Sourced built-form coefficients (stage 4).
 *
 * socialHousing deliberately has no citywide coefficient: its effects are
 * distributional (who lives where), which the indicator set of §5 captures
 * only through the spatial layer — a documented model boundary, not an
 * oversight.
 */
export const builtFormCoefficients: Coefficient[] = [
  {
    id: 'height→heat-island',
    intervention: 'buildingHeight',
    indicator: 'heatIsland',
    deltaPerUnit: { low: 0.01, high: 0.06 },
    unitNote: '°C per permitted storey in intensification zones',
    source: {
      name: 'Oke, Canyon geometry and the nocturnal urban heat island (Journal of Climatology 1) — UHI maximum scales with canyon height/width ratio',
      url: 'https://doi.org/10.1002/joc.3370010304',
      year: 1981,
    },
    confidence: 'illustrative heuristic',
    notes:
      'Classical canyon-geometry relation transferred to a zoned storey increment; actual magnitude depends heavily on where intensification zones are placed.',
  },
  {
    id: 'height→flood-exposure',
    intervention: 'buildingHeight',
    indicator: 'floodExposure',
    deltaPerUnit: { low: 0, high: 3 },
    unitNote: 'thousand residents per permitted storey',
    source: {
      name: 'PPRI de Paris / PLU bioclimatique — construction in risk sectors is regulated and partly excluded (secteurs de risque, plub_pprizone)',
      url: 'https://opendata.paris.fr/explore/dataset/plub_pprizone/',
      year: 2025,
    },
    confidence: 'illustrative heuristic',
    notes:
      'Lower bound 0 because the PPRI règlement restricts new residential capacity in risk sectors; upper bound reflects densification pressure at zone edges and non-compliant grandfathering. Conditional on actual zone placement.',
  },
]
