# Métaparis

Interactive scenario simulator of Paris — a demonstrator artifact within a research programme on metaplanning. Full specification: `TZ_paris_scenario_simulator.md` (kept outside the repo by the author).

## Architecture

Three layers, physically separated (spec §11–12):

| Layer | Location | Rule |
|---|---|---|
| Data pipeline | `data-pipeline/` | Build-time only; fetches and normalises open data into `public/data/` |
| Scenario engine | `src/scenario-engine/` | Pure TypeScript, no React imports; coefficients registry is the single source of truth |
| Presentation | `src/components/` | Renders engine output; never hardcodes coefficients or copy about them |

The engine returns **ranges** (`{low, high}`) per indicator, never point estimates — enforced at the type level (spec §2).

## Data pipeline

```
npm run pipeline            # fetch (cached) → normalize → baseline → validate
npm run pipeline -- --force # re-download all sources
npm run pipeline:validate   # checks only, against existing outputs
```

Outputs:
- `public/data/paris.topojson` — layers `arrondissements` (20), `quartiers` (80), `water`, `ppri` (flood-risk zone categories, dissolved by zone code)
- `public/data/baseline.json` — status-quo statistics; every value carries `sourceId` + confidence tier, resolved via the embedded `sources` table

Source registry: `data-pipeline/sources.manifest.ts`. Retrieval dates and content hashes: `data-pipeline/raw/fetch.lock.json` (gitignored raw cache; the lock travels with fetches).

## Sourcing discipline (hard constraint, spec §2)

Every coefficient or baseline value records **source, year of underlying data, and a confidence tier**: `measured` | `modelled range` | `illustrative heuristic` | `placeholder` (build-time only). Where literature gives direction and order of magnitude, the tool shows a range — never a fabricated point estimate. The validator fails the pipeline if source metadata is missing.

## Build stages (spec §13)

1. ✅ Boundaries + base geographic layers + baseline stats
2. ✅ Map shell: tile-free figure-ground (APUR built envelopes), street axes, selection
3. ✅ Scenario engine: 9 parameters, packages with device configurations, range arithmetic
4. ✅ Sourced coefficients + methodology panel (`npm run validate:sources` gates the build)
5. ✅ Visual design (spec §8): compare mode, canopy dots, axonometric blocks, Paris material palette
6. ✅ Neutrality QA (spec §7): see [NEUTRALITY-QA.md](NEUTRALITY-QA.md)

## Dev

```
npm install
npm run dev
```
