import type { IndicatorDef } from './types'

/**
 * Top-level indicators (spec §5) with status-quo baselines.
 *
 * Baselines marked `placeholder` are stage-3 scaffolding; stage 4 replaces
 * them with sourced values (modal split: IdFM/Institut Paris Région survey;
 * flood exposure: PPRI population overlay). Canopy is already measured.
 */
export const INDICATORS: IndicatorDef[] = [
  {
    id: 'modalCar',
    compositeDirection: 0,
    label: 'Car share',
    unit: '% of trips',
    baseline: 11,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description: 'Share of trips by private motorised vehicle, residents, within Paris.',
  },
  {
    id: 'modalBike',
    compositeDirection: 0,
    label: 'Cycling share',
    unit: '% of trips',
    baseline: 11,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description: 'Share of trips by bicycle.',
  },
  {
    id: 'modalTransit',
    compositeDirection: 0,
    label: 'Public transport share',
    unit: '% of trips',
    baseline: 30,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description: 'Share of trips by public transport.',
  },
  {
    id: 'modalWalk',
    compositeDirection: 0,
    label: 'Walking share',
    unit: '% of trips',
    baseline: 48,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description: 'Share of trips on foot (residual of the other three shares).',
  },
  {
    id: 'airQuality',
    compositeDirection: -1,
    label: 'Air quality proxy',
    unit: 'index vs. 2025 = 100',
    baseline: 100,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description:
      'NO₂/PM2.5 composite relative to the 2025 baseline year. Lower values mean lower concentrations; the tool does not colour this as better or worse.',
  },
  {
    id: 'heatIsland',
    compositeDirection: -1,
    label: 'Urban heat island',
    unit: '°C vs. rural reference',
    baseline: 2.5,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description:
      'Summer-night air-temperature differential against the non-urban reference, city average.',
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
    baseline: 240,
    baselineSource: null,
    baselineConfidence: 'placeholder',
    description:
      'Residents within PPRI-defined risk zones (centennial Seine flood scenario). Population can shift into or out of risk zones as built form changes.',
  },
]

export const indicatorById = Object.fromEntries(INDICATORS.map((i) => [i.id, i])) as Record<
  IndicatorDef['id'],
  IndicatorDef
>
