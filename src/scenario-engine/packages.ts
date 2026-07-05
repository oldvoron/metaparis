import type { ScenarioPackage, ScenarioParams } from './types'
import { baselineParams } from './parameters'

/**
 * Scenario packages (spec §3): pre-configured parameter vectors, each grounded
 * in a live Parisian policy debate, each exposing its concrete device
 * configuration (spec §0). Neutral naming per §7 — "Rollback" replaces the
 * spec's working title "Regression" (evaluative overtone), describing an
 * actual position in Parisian opposition politics, not a straw-man.
 */

const withBaseline = (overrides: Partial<ScenarioParams>): ScenarioParams => ({
  ...baselineParams,
  ...overrides,
})

export const PACKAGES: ScenarioPackage[] = [
  {
    id: 'status-quo',
    name: 'Status quo',
    summary: 'Current trajectory continued: existing ZFE stage, Plan Vélo at current pace, current greening rate.',
    devices: [
      { instrument: 'ZFE at current Crit\'Air stage, no extension', parameter: 'carRestriction', value: 15 },
      { instrument: 'Plan Vélo continuation at current pace', parameter: 'cyclingNetwork', value: 60 },
      { instrument: 'Canopy programme at current planting rate', parameter: 'treeCanopy', value: 20 },
    ],
    params: withBaseline({ carRestriction: 15, cyclingNetwork: 60, treeCanopy: 20 }),
  },
  {
    id: 'paris-sans-voiture',
    name: 'Paris sans voiture',
    summary: 'Near-total centre restriction for private cars; public transport and cycling prioritised.',
    devices: [
      { instrument: 'ZFE extended toward near-total centre restriction', parameter: 'carRestriction', value: 85 },
      { instrument: 'Accelerated protected-network build-out', parameter: 'cyclingNetwork', value: 250 },
      { instrument: 'On-street parking supply reduction and repricing', parameter: 'parkingPressure', value: 70 },
      { instrument: 'Reallocated carriageway to planting', parameter: 'deasphalting', value: 8 },
    ],
    params: withBaseline({
      carRestriction: 85,
      cyclingNetwork: 250,
      parkingPressure: 70,
      deasphalting: 8,
      treeCanopy: 20,
    }),
  },
  {
    id: 'rollback',
    name: 'Rollback',
    summary:
      'Partial removal of cycling infrastructure and easing of car restrictions — a position present in current Parisian political debate.',
    devices: [
      { instrument: 'ZFE freeze / partial repeal', parameter: 'carRestriction', value: 5 },
      { instrument: 'Removal of selected protected lanes', parameter: 'cyclingNetwork', value: -100 },
      { instrument: 'Parking price reduction, supply increased', parameter: 'parkingPressure', value: -30 },
    ],
    params: withBaseline({ carRestriction: 5, cyclingNetwork: -100, parkingPressure: -30 }),
  },
  {
    id: 'climate-adaptation',
    name: 'Climate-adapted intensification',
    summary:
      'De-asphalting and canopy expansion combined with targeted upzoning that concentrates additional density within the existing fabric.',
    devices: [
      { instrument: 'Canopy target raised (Plan Climat register)', parameter: 'treeCanopy', value: 25 },
      { instrument: 'De-asphalting programme on public surface', parameter: 'deasphalting', value: 15 },
      { instrument: 'Targeted upzoning in designated sectors', parameter: 'buildingHeight', value: 2 },
      { instrument: 'Social-housing share raised in new stock', parameter: 'socialHousing', value: 30 },
      { instrument: 'Accelerated permitting for adaptation works', parameter: 'permittingSpeed', value: 1.3 },
    ],
    params: withBaseline({
      treeCanopy: 25,
      deasphalting: 15,
      buildingHeight: 2,
      socialHousing: 30,
      permittingSpeed: 1.3,
    }),
  },
]

/** Free mode is a UI state (unconstrained parameters), not a package vector. */
export const FREE_MODE_ID = 'free'
