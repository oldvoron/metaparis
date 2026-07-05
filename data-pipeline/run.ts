import { fetchAll } from './fetch.js'
import { normalize } from './normalize.js'
import { buildBaseline } from './baseline.js'
import { validate } from './validate.js'

const args = new Set(process.argv.slice(2))
const validateOnly = args.has('--validate-only')
const force = args.has('--force')

async function main(): Promise<void> {
  if (!validateOnly) {
    console.log('[1/4] fetch')
    const lock = await fetchAll(force)
    console.log('[2/4] normalize')
    await normalize()
    console.log('[3/4] baseline')
    await buildBaseline(lock)
  } else {
    console.log('[skip] fetch/normalize/baseline (--validate-only)')
  }
  console.log('[4/4] validate')
  await validate()
  console.log('pipeline OK')
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
