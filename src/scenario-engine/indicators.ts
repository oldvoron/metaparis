import type { IndicatorDef } from './types'

/**
 * Top-level indicators (spec §5) with sourced status-quo baselines (stage 4).
 *
 * Modal shares: Enquête Mobilité par GPS (EMG), Institut Paris Région /
 * Île-de-France Mobilités, fieldwork Oct 2022 – Apr 2023, published Apr 2024.
 * Shares for trips by Parisians sum to ≈99 %; the ~1 % residual (two-wheelers,
 * taxis, other motorised) is held constant by the engine's composition rule.
 *
 * Flood exposure: the static value below is the pipeline's INSEE×PPRI overlay
 * result; at runtime the app injects the current pipeline value via
 * EngineContext so the two cannot drift apart.
 */

const EMG_SOURCE = {
  name: 'Institut Paris Région / IdFM, Enquête Mobilité par GPS (EMG)',
  url: 'https://www.institutparisregion.fr/mobilite-et-transports/deplacements/enquete-regionale-sur-la-mobilite-des-franciliens/',
  year: 2024,
}

export const INDICATORS: IndicatorDef[] = [
  {
    id: 'modalCar',
    compositeDirection: 0,
    label: 'Car share',
    unit: '% of trips',
    baseline: 4.3,
    baselineSource: EMG_SOURCE,
    baselineConfidence: 'measured',
    description: 'Share of trips by private motorised vehicle, Parisians, within Paris.',
  },
  {
    id: 'modalBike',
    compositeDirection: 0,
    label: 'Cycling share',
    unit: '% of trips',
    baseline: 11.2,
    baselineSource: EMG_SOURCE,
    baselineConfidence: 'measured',
    description: 'Share of trips by bicycle (up from ≈3 % in 2010).',
  },
  {
    id: 'modalTransit',
    compositeDirection: 0,
    label: 'Public transport share',
    unit: '% of trips',
    baseline: 30,
    baselineSource: EMG_SOURCE,
    baselineConfidence: 'measured',
    description: 'Share of trips by public transport.',
  },
  {
    id: 'modalWalk',
    compositeDirection: 0,
    label: 'Walking share',
    unit: '% of trips',
    baseline: 53.5,
    baselineSource: EMG_SOURCE,
    baselineConfidence: 'measured',
    description: 'Share of trips on foot — the residual mode in the engine\'s composition rule.',
  },
  {
    id: 'airQuality',
    compositeDirection: -1,
    label: 'Air quality proxy',
    unit: 'index vs. 2025 = 100',
    baseline: 100,
    baselineSource: {
      name: 'Definitional: NO₂/PM2.5 composite set to 100 in the 2025 baseline year',
      url: 'https://www.airparif.fr/surveiller-la-pollution/bilan-de-la-qualite-de-lair',
      year: 2025,
    },
    baselineConfidence: 'measured',
    description:
      'NO₂/PM2.5 composite relative to the 2025 baseline year. Lower values mean lower concentrations; the tool does not colour this as better or worse.',
    spatialNote:
      'Largely driven by the centre-scoped car-restriction instrument, so change concentrates in the historic core; a near-flat periphery is expected, not a modelling gap.',
  },
  {
    id: 'heatIsland',
    compositeDirection: -1,
    label: 'Urban heat island',
    unit: '°C vs. rural reference',
    baseline: 2.5,
    baselineSource: {
      name: 'Météo-France, cartographie de l\'îlot de chaleur urbain parisien (nocturnal annual mean; EPICEA programme with APUR/CSTB)',
      url: 'https://meteofrance.com/le-changement-climatique/les-bases-du-changement-climatique/cartographie-de-leffet-dilot-de-chaleur',
      year: 2022,
    },
    baselineConfidence: 'modelled range',
    description:
      'Nocturnal air-temperature differential against the non-urban reference, annual city mean. Peaks far higher during heatwave episodes; the differential itself is a structural (morphology-driven) quantity, which is why no SSP/RCP pathway is attached (see methodology panel).',
  },
  {
    id: 'canopyCover',
    compositeDirection: 1,
    label: 'Tree canopy cover',
    unit: '% of area',
    baseline: 17.57,
    baselineSource: {
      name: 'Ville de Paris, Indice de canopée (intra-muros)',
      url: 'https://opendata.paris.fr/explore/dataset/indice-de-canopee/',
      year: 2025,
    },
    baselineConfidence: 'measured',
    description: 'Canopy cover as a share of intra-muros area, excluding the two Bois.',
  },
  {
    id: 'floodExposure',
    compositeDirection: -1,
    label: 'Flood-risk exposure',
    unit: 'thousand residents in PPRI zones',
    baseline: 266,
    baselineSource: {
      name: 'Pipeline overlay: INSEE population × PPRI zone area share per arrondissement (uniform-density assumption; reference flood: crue de type 1910)',
      url: 'https://opendata.paris.fr/explore/dataset/plub_pprizone/',
      year: 2025,
    },
    baselineConfidence: 'modelled range',
    description:
      'Residents within PPRI-defined risk zones under the regulatory centennial scenario. Estimated by area overlay, not by address-level counts — treat the level as an order of magnitude.',
  },
]

export const indicatorById = Object.fromEntries(INDICATORS.map((i) => [i.id, i])) as Record<
  IndicatorDef['id'],
  IndicatorDef
>
