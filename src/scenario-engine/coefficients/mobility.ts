import type { Coefficient } from '../types'

/**
 * Sourced mobility coefficients (stage 4).
 *
 * Confidence discipline (spec §2): 'modelled range' only where a published
 * model/evaluation covers the actual instrument; 'illustrative heuristic'
 * where the number is transferred from analogous instruments or observed
 * trends with confounders. Ranges are deliberately wide; midpoints carry no
 * special status.
 */
export const mobilityCoefficients: Coefficient[] = [
  {
    id: 'car-restriction→car-share',
    intervention: 'carRestriction',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.045, high: -0.02 },
    unitNote: 'pp of car trips per pp of centre under restriction',
    source: {
      name: 'Transport for London, Congestion Charging Impacts Monitoring (car traffic into zone ≈ −30 %); Comune di Milano, Area C monitoring',
      url: 'https://tfl.gov.uk/corporate/publications-and-reports/congestion-charge',
      year: 2008,
    },
    confidence: 'illustrative heuristic',
    notes:
      'Transfer from cordon-pricing evidence (London, Milan) to ZFE-style restriction: near-total centre restriction (≈+85 pp on this scale) is read as removing roughly half to three-quarters of the remaining 4.3 pp car share. Linear interpolation between anchors is itself a heuristic.',
  },
  {
    id: 'car-restriction→transit-share',
    intervention: 'carRestriction',
    indicator: 'modalTransit',
    deltaPerUnit: { low: 0.01, high: 0.03 },
    unitNote: 'pp of transit trips per pp of centre under restriction',
    source: {
      name: 'Transport for London, Congestion Charging Impacts Monitoring (majority of displaced car trips shifted to public transport)',
      url: 'https://tfl.gov.uk/corporate/publications-and-reports/congestion-charge',
      year: 2008,
    },
    confidence: 'illustrative heuristic',
    notes: 'Displacement split transferred from the London cordon experience.',
  },
  {
    id: 'car-restriction→air-quality',
    intervention: 'carRestriction',
    indicator: 'airQuality',
    deltaPerUnit: { low: -0.35, high: -0.12 },
    unitNote: 'index points per pp of centre under restriction',
    source: {
      name: 'Airparif, évaluation a priori de l\'étape Crit\'Air 3 de la ZFE-m (−14 % NOx trafic, ≈ −4 % NOx total dans le périmètre, plein respect supposé); étude 2026 sur la suppression de la ZFE',
      url: 'https://www.airparif.fr/sites/default/files/document_publication/20240826_ZFE_MGP_Eval_a_priori_Etape_Critair3_2025_web.pdf',
      year: 2024,
    },
    confidence: 'modelled range',
    notes:
      'Anchored on Airparif\'s modelling of one ZFE stage (≈ +15 pp on this scale) and of ZFE suppression (≈ two-year delay in NO₂ compliance; +40 000 residents above limits by 2030). Caveats: modelled for the MGP perimeter inside the A86, not intra-muros alone; assumes full compliance — institutional mediation pushes real effects down; concentrations respond less than emissions.',
  },
  {
    id: 'cycling-network→bike-share',
    intervention: 'cyclingNetwork',
    indicator: 'modalBike',
    deltaPerUnit: { low: 0.015, high: 0.03 },
    unitNote: 'pp of bike trips per km of protected network',
    source: {
      name: 'Observed Paris trajectory: ≈3 % (2010) → 11.2 % (EMG 2022-23) alongside the Plan Vélo network build-out (Ville de Paris; Institut Paris Région)',
      url: 'https://www.paris.fr/pages/paris-a-velo-225',
      year: 2024,
    },
    confidence: 'illustrative heuristic',
    notes:
      'NOT a causal estimate: the observed shift bundles Covid-era pop-up lanes, the 2019 transit strikes, Vélib\', and fuel prices. The range divides the observed share gain by the network growth with a wide safety margin.',
  },
  {
    id: 'cycling-network→car-share',
    intervention: 'cyclingNetwork',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.008, high: -0.002 },
    unitNote: 'pp of car trips per km of protected network',
    source: {
      name: 'Observed concurrent car-share decline in Paris (EMG 2022-23 vs. EGT 2010), Institut Paris Région',
      url: 'https://www.institutparisregion.fr/mobilite-et-transports/deplacements/enquete-regionale-sur-la-mobilite-des-franciliens/',
      year: 2024,
    },
    confidence: 'illustrative heuristic',
    notes: 'Only part of cycling growth substitutes car trips; most substitutes walking/transit.',
  },
  {
    id: 'parking-pressure→car-share',
    intervention: 'parkingPressure',
    indicator: 'modalCar',
    deltaPerUnit: { low: -0.02, high: -0.005 },
    unitNote: 'pp of car trips per % of parking price/scarcity increase',
    source: {
      name: 'Lehner & Peer, The price elasticity of parking: a meta-analysis (Transportation Research Part A 121), baseline demand elasticity ≈ −0.3',
      url: 'https://www.sciencedirect.com/science/article/abs/pii/S0965856417308832',
      year: 2019,
    },
    confidence: 'illustrative heuristic',
    notes:
      'Translated from parking-demand elasticity to citywide modal share assuming only a fraction of Paris car trips is price-sensitive on-street parking demand. Air-quality knock-on effects of parking/cycling-induced car decline are NOT separately modelled — they sit inside the air-quality coefficient\'s uncertainty.',
  },
]
