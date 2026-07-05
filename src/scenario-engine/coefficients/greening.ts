import type { Coefficient } from '../types'

/** STAGE-3 PLACEHOLDERS — see note in mobility.ts. */
export const greeningCoefficients: Coefficient[] = [
  {
    id: 'canopy-target→canopy-cover',
    intervention: 'treeCanopy',
    indicator: 'canopyCover',
    deltaPerUnit: { low: 0.8, high: 1 },
    unitNote: 'pp of realised canopy per pp of target',
    source: null,
    confidence: 'placeholder',
    notes:
      'Below 1 by design: institutional mediation (§0) — planting programmes historically under-deliver against targets.',
  },
  {
    id: 'canopy-target→heat-island',
    intervention: 'treeCanopy',
    indicator: 'heatIsland',
    deltaPerUnit: { low: -0.08, high: -0.03 },
    unitNote: '°C of UHI differential per pp of canopy',
    source: null,
    confidence: 'placeholder',
    notes:
      'Stage-4 anchor: −0.3…−0.8 °C per +10 pp canopy (global meta-analysis / npj Urban Sustainability 2025).',
  },
  {
    id: 'deasphalting→heat-island',
    intervention: 'deasphalting',
    indicator: 'heatIsland',
    deltaPerUnit: { low: -0.03, high: -0.01 },
    unitNote: '°C per pp of de-asphalted public surface',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'deasphalting→canopy',
    intervention: 'deasphalting',
    indicator: 'canopyCover',
    deltaPerUnit: { low: 0.05, high: 0.15 },
    unitNote: 'pp of canopy per pp of de-asphalted surface (planted share)',
    source: null,
    confidence: 'placeholder',
  },
  {
    id: 'deasphalting→flood-exposure',
    intervention: 'deasphalting',
    indicator: 'floodExposure',
    deltaPerUnit: { low: -1.2, high: -0.3 },
    unitNote: 'thousand exposed residents per pp of de-asphalted surface',
    source: null,
    confidence: 'placeholder',
    notes:
      'Caveat for stage 4: permeability mainly affects pluvial flooding; the PPRI zoning is fluvial (Seine). This link may not survive sourcing and could be dropped or re-scoped.',
  },
]
