import type { Coefficient } from '../types'
import { mobilityCoefficients } from './mobility'
import { greeningCoefficients } from './greening'
import { builtFormCoefficients } from './builtForm'

/**
 * The single coefficient registry — the one source of truth consumed by both
 * the engine and the methodology panel (spec §9/§11).
 *
 * Governance parameters (permittingSpeed, participation) do not appear as
 * additive coefficients: they act as realisation modifiers on greening and
 * built-form contributions inside the engine — institutional mediation (§0),
 * not a physical effect.
 */
export const COEFFICIENTS: Coefficient[] = [
  ...mobilityCoefficients,
  ...greeningCoefficients,
  ...builtFormCoefficients,
]

const ids = new Set<string>()
for (const c of COEFFICIENTS) {
  if (ids.has(c.id)) throw new Error(`duplicate coefficient id: ${c.id}`)
  ids.add(c.id)
  if (c.confidence !== 'placeholder' && c.source === null) {
    throw new Error(`coefficient ${c.id}: non-placeholder confidence requires a source`)
  }
}
