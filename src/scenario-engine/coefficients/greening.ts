import type { Coefficient } from '../types'

/**
 * Sourced greening coefficients (stage 4).
 *
 * Note on a dropped link: the stage-3 placeholder `deasphalting→floodExposure`
 * was removed after sourcing. De-sealing mainly affects pluvial (rainfall)
 * flooding, while the PPRI zoning underlying our exposure indicator is fluvial
 * (Seine, crue de type 1910). Keeping the link would have fabricated a
 * mechanism the sources do not support (spec §2).
 */
export const greeningCoefficients: Coefficient[] = [
  {
    id: 'canopy-target→canopy-cover',
    intervention: 'treeCanopy',
    indicator: 'canopyCover',
    deltaPerUnit: { low: 0.8, high: 1 },
    unitNote: 'pp of realised canopy per pp of target',
    source: {
      name: 'Ville de Paris, Indice de canopée 2015→2025 (14.03 %→17.57 %, delivery roughly on the programmed trajectory); Cour des comptes, La politique de végétalisation de Paris',
      url: 'https://www.ccomptes.fr/sites/default/files/2024-05/IDR2024-22.pdf',
      year: 2024,
    },
    confidence: 'illustrative heuristic',
    notes:
      'Institutional mediation (§0): planting programmes under-deliver against targets through attrition, funding cycles and site constraints; the observed decade suggests delivery near, but below, target pace.',
  },
  {
    id: 'canopy-target→heat-island',
    intervention: 'treeCanopy',
    indicator: 'heatIsland',
    deltaPerUnit: { low: -0.08, high: -0.03 },
    unitNote: '°C of UHI differential per pp of canopy',
    source: {
      name: 'Global meta-analysis (≈ −0.3 °C per +10 pp canopy; WRI synthesis) and npj Urban Sustainability 2025 (−0.8 °C per +10 pp in heat-prone areas); scale-dependence per PNAS 2019',
      url: 'https://www.nature.com/articles/s42949-025-00277-x',
      year: 2025,
    },
    confidence: 'modelled range',
    notes:
      'Transferred from a global city sample; dense, highly sealed Paris plausibly sits toward the stronger end, but the range is kept full rather than narrowed by that intuition.',
  },
  {
    id: 'deasphalting→heat-island',
    intervention: 'deasphalting',
    indicator: 'heatIsland',
    deltaPerUnit: { low: -0.03, high: -0.005 },
    unitNote: '°C per pp of de-asphalted public surface',
    source: {
      name: 'EPICEA programme (Météo-France / APUR / CSTB): greening and moist permeable soils reduce street-level temperature during heatwave episodes',
      url: 'https://www.cnrm.meteo.fr/spip.php?article271',
      year: 2012,
    },
    confidence: 'illustrative heuristic',
    notes:
      'EPICEA quantifies episode-scale local cooling, not the annual-mean UHI differential this indicator tracks; the transfer keeps direction and order of magnitude only.',
  },
  {
    id: 'deasphalting→canopy',
    intervention: 'deasphalting',
    indicator: 'canopyCover',
    deltaPerUnit: { low: 0.05, high: 0.15 },
    unitNote: 'pp of canopy per pp of de-asphalted surface (planted share)',
    source: {
      name: 'Cour des comptes, La politique de végétalisation de Paris (composition of débitumisation/planting programmes)',
      url: 'https://www.ccomptes.fr/sites/default/files/2024-05/IDR2024-22.pdf',
      year: 2024,
    },
    confidence: 'illustrative heuristic',
    notes: 'Only a fraction of de-sealed surface receives tree planting; the rest is low vegetation or permeable mineral.',
  },
]
