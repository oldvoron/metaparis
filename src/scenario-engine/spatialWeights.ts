import type { IndicatorId } from './types'

/**
 * STAGE-3 PLACEHOLDER spatial modulation.
 *
 * The metaplanning core claim (§0) is that instruments redistribute effects
 * unevenly across space. Until stage 4 replaces these with data-driven weights
 * (per-arrondissement canopy from APUR rasters, PPRI population overlay,
 * traffic exposure), each arrondissement modulates the citywide delta through
 * the crude factors below. They encode only two defensible structural facts:
 * centre/periphery position and Seine adjacency.
 */

/** Arrondissements 1–4 = historic centre; 5–11 inner ring; 12–20 outer ring. */
const centrality = (code: number): number => (code <= 4 ? 1.4 : code <= 11 ? 1.0 : 0.7)

/** Arrondissements bordering the Seine (PPRI-relevant). */
const SEINE_ADJACENT = new Set([1, 4, 5, 6, 7, 8, 12, 13, 15, 16])
const seineFactor = (code: number): number => (SEINE_ADJACENT.has(code) ? 1.5 : 0.3)

/** Outer arrondissements have more plantable surface than the dense centre. */
const greeningRoom = (code: number): number => (code <= 4 ? 0.6 : code <= 11 ? 0.9 : 1.3)

export function spatialWeight(indicator: IndicatorId, code: number): number {
  switch (indicator) {
    case 'modalCar':
    case 'modalBike':
    case 'modalTransit':
    case 'modalWalk':
    case 'airQuality':
      return centrality(code)
    case 'canopyCover':
    case 'heatIsland':
      return greeningRoom(code)
    case 'floodExposure':
      return seineFactor(code)
  }
}

export const ALL_ARRONDISSEMENTS = Array.from({ length: 20 }, (_, i) => i + 1)
