/**
 * Build-time enforcement of the sourcing discipline (spec §2, stage-4 gate):
 * fails the build if any coefficient or indicator baseline still carries
 * 'placeholder' confidence, lacks a source/year, or (when flagged
 * climate-dependent) lacks an SSP/RCP pathway.
 *
 * Wired into `npm run build` and runnable standalone:
 *   npx tsx scripts/validate-coefficients.ts
 */
import { COEFFICIENTS } from '../src/scenario-engine/coefficients'
import { INDICATORS } from '../src/scenario-engine/indicators'

const problems: string[] = []

for (const c of COEFFICIENTS) {
  if (c.confidence === 'placeholder') {
    problems.push(`coefficient ${c.id}: confidence is still 'placeholder'`)
  }
  if (!c.source) {
    problems.push(`coefficient ${c.id}: missing source`)
  } else {
    if (!c.source.url || !c.source.name) problems.push(`coefficient ${c.id}: incomplete source`)
    if (!Number.isInteger(c.source.year)) problems.push(`coefficient ${c.id}: missing source year`)
  }
  if (c.deltaPerUnit.low > c.deltaPerUnit.high) {
    problems.push(`coefficient ${c.id}: range low > high`)
  }
  if (c.deltaPerUnit.low === c.deltaPerUnit.high && c.confidence !== 'measured') {
    problems.push(
      `coefficient ${c.id}: zero-width range with non-measured confidence — point estimates are forbidden (§2)`,
    )
  }
  if (c.climateDependent && !c.pathway) {
    problems.push(`coefficient ${c.id}: climate-dependent but no SSP/RCP pathway stated (§6)`)
  }
}

for (const d of INDICATORS) {
  if (d.baselineConfidence === 'placeholder') {
    problems.push(`indicator ${d.id}: baseline confidence is still 'placeholder'`)
  }
  if (!d.baselineSource) {
    problems.push(`indicator ${d.id}: baseline has no source`)
  }
}

if (problems.length > 0) {
  console.error(`Sourcing discipline check FAILED (${problems.length} problem(s)):`)
  for (const p of problems) console.error(`  ✗ ${p}`)
  process.exit(1)
}

console.log(
  `Sourcing discipline OK: ${COEFFICIENTS.length} coefficients, ${INDICATORS.length} indicator baselines — all carry source/year/confidence, no placeholders.`,
)
