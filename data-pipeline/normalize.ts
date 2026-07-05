import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import mapshaper from 'mapshaper'
import { RAW_DIR } from './fetch.js'

export const OUT_DIR = new URL('../public/data/', import.meta.url).pathname
const TMP_DIR = path.join(RAW_DIR, 'normalized')

/**
 * Normalises the raw geo layers into a single quantised topojson.
 *
 * Simplification levels are deliberately different per layer: administrative
 * boundaries stay crisp, PPRI sectors are dissolved per zone code because the
 * map only ever displays the zone category, never individual survey polygons.
 */
export async function normalize(): Promise<void> {
  await mkdir(TMP_DIR, { recursive: true })
  await mkdir(OUT_DIR, { recursive: true })

  const raw = (f: string) => path.join(RAW_DIR, f)
  const tmp = (f: string) => path.join(TMP_DIR, f)

  await mapshaper.runCommands(
    `-i ${raw('arrondissements.geojson')}
     -filter-fields c_ar,c_arinsee,l_ar,l_aroff,surface
     -rename-fields code=c_ar,insee=c_arinsee,label=l_ar,name=l_aroff,area_m2=surface
     -simplify 20% keep-shapes -clean
     -o ${tmp('arrondissements.geojson')}`,
  )

  await mapshaper.runCommands(
    `-i ${raw('quartiers.geojson')}
     -filter-fields c_qu,l_qu,c_ar,surface
     -rename-fields code=c_qu,name=l_qu,arrondissement=c_ar,area_m2=surface
     -simplify 15% keep-shapes -clean
     -o ${tmp('quartiers.geojson')}`,
  )

  // Drop the 3 unclassified records; keep river reaches, basins, branches, locks.
  await mapshaper.runCommands(
    `-i ${raw('water.geojson')}
     -filter 'lib_classe != null'
     -filter-fields lib_classe
     -rename-fields kind=lib_classe
     -dissolve2 kind
     -simplify 25% keep-shapes -clean
     -o ${tmp('water.geojson')}`,
  )

  await mapshaper.runCommands(
    `-i ${raw('ppri-zones.geojson')}
     -filter-fields zonage
     -rename-fields zone=zonage
     -dissolve2 zone
     -simplify 15% keep-shapes -clean
     -o ${tmp('ppri.geojson')}`,
  )

  await mapshaper.runCommands(
    `-i ${tmp('arrondissements.geojson')} ${tmp('quartiers.geojson')} ${tmp('water.geojson')} ${tmp('ppri.geojson')} combine-files
     -o format=topojson quantization=1e5 target=* ${path.join(OUT_DIR, 'paris.topojson')}`,
  )

  // Figure-ground mass: heavy simplification is fine — the layer is a schematic
  // device (§10), never a building-accurate reconstruction.
  await mapshaper.runCommands(
    `-i ${raw('buildings.geojson')}
     -filter-fields
     -dissolve2
     -explode
     -filter-slivers min-area=80m2
     -simplify 8% keep-shapes
     -clean
     -o ${tmp('buildings.geojson')}`,
  )

  await mapshaper.runCommands(
    `-i ${raw('streets.geojson')}
     -filter-fields niv_sollicitation
     -rename-fields level=niv_sollicitation
     -simplify 40% keep-shapes
     -o ${tmp('streets.geojson')}`,
  )

  await mapshaper.runCommands(
    `-i ${tmp('buildings.geojson')} ${tmp('streets.geojson')} combine-files
     -o format=topojson quantization=2e4 target=* ${path.join(OUT_DIR, 'urban.topojson')}`,
  )
}
