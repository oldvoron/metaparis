/**
 * Registry of every external dataset the pipeline consumes.
 *
 * Sourcing discipline (spec §2): each entry records publisher, data year and
 * license. Retrieval date and content hash are recorded at fetch time in
 * data-pipeline/raw/fetch.lock.json. Nothing enters public/data/ without a
 * manifest entry.
 */

export interface SourceEntry {
  id: string
  title: string
  publisher: string
  /** Human-readable dataset page. */
  infoUrl: string
  /** Machine download URL used by the fetch step; for `arcgis` this is the layer endpoint. */
  downloadUrl: string
  /** Year (or span) of the underlying data, not of retrieval. */
  dataYear: string
  license: string
  format: 'geojson' | 'zip' | 'json' | 'arcgis' | 'geotiff'
  /** Which pipeline output this feeds. */
  role: string
  /** Optional WHERE clause for `arcgis` sources. */
  arcgisWhere?: string
  /** Attribute fields to keep for `arcgis` sources (empty = geometry only). */
  arcgisFields?: string[]
  notes?: string
}

const parisExport = (id: string) =>
  `https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/${id}/exports/geojson`

export const SOURCES: SourceEntry[] = [
  {
    id: 'arrondissements',
    title: 'Arrondissements',
    publisher: "Direction de l'Urbanisme — Ville de Paris (via opendata.paris.fr)",
    infoUrl: 'https://opendata.paris.fr/explore/dataset/arrondissements/',
    downloadUrl: parisExport('arrondissements'),
    dataYear: '2016',
    license: 'ODbL',
    format: 'geojson',
    role: 'paris.topojson#arrondissements',
    notes: 'Administrative boundaries of the 20 arrondissements, stable since dataset publication.',
  },
  {
    id: 'quartiers',
    title: 'Quartiers administratifs',
    publisher: "Direction de l'Urbanisme — Ville de Paris (via opendata.paris.fr)",
    infoUrl: 'https://opendata.paris.fr/explore/dataset/quartier_paris/',
    downloadUrl: parisExport('quartier_paris'),
    dataYear: '2017',
    license: 'ODbL',
    format: 'geojson',
    role: 'paris.topojson#quartiers',
    notes: '80 quartiers administratifs (4 per arrondissement) — the aggregation unit for schematic blocks (§10).',
  },
  {
    id: 'water',
    title: "Plan de voirie — Voies d'eau",
    publisher: 'Direction de la Voirie et des Déplacements — Ville de Paris (via opendata.paris.fr)',
    infoUrl: 'https://opendata.paris.fr/explore/dataset/plan-de-voirie-voies-deau/',
    downloadUrl: parisExport('plan-de-voirie-voies-deau'),
    dataYear: '2026',
    license: 'ODbL',
    format: 'geojson',
    role: 'paris.topojson#water',
    notes: 'Seine, canals and basins as surveyed roadway-plan water areas.',
  },
  {
    id: 'ppri-zones',
    title: 'PLU bioclimatique — Secteurs de risque — Inondations (PPRI zonage)',
    publisher: "Direction de l'Urbanisme — Ville de Paris (via opendata.paris.fr); zoning derived from PPRI de Paris (DRIEAT)",
    infoUrl: 'https://opendata.paris.fr/explore/dataset/plub_pprizone/',
    downloadUrl: parisExport('plub_pprizone'),
    dataYear: '2025',
    license: 'ODbL',
    format: 'geojson',
    role: 'paris.topojson#ppri',
    notes:
      'Flood-risk sectors as integrated in the PLU bioclimatique. Zone codes R/V/BS/BSH/BC/BCH follow the PPRI de Paris legend; human-readable labels must be verified against the PPRI règlement during coefficient sourcing (stage 4).',
  },
  {
    id: 'buildings',
    title: 'Emprise bâtie de Paris',
    publisher: 'APUR — Atelier Parisien d\'Urbanisme (opendata.apur.org)',
    infoUrl: 'https://opendata.apur.org/datasets/Apur::emprise-batie-paris/about',
    downloadUrl: 'https://carto2.apur.org/apur/rest/services/OPENDATA/EMPRISE_BATIE_PARIS/MapServer/0',
    dataYear: '2025',
    license: 'ODbL-1.0',
    format: 'arcgis',
    arcgisFields: [],
    role: 'urban.topojson#buildings',
    notes:
      'Aggregated building-envelope footprints (~128k), not individual buildings — the figure-ground mass for the schematic blocks (§8/§10). Also carries median building heights (h_med) for later block-height baselines.',
  },
  {
    id: 'streets',
    title: 'Tronçons de voie — Paris (axes principaux)',
    publisher: 'APUR — Atelier Parisien d\'Urbanisme (opendata.apur.org)',
    infoUrl: 'https://opendata.apur.org/datasets/Apur::troncon-voie-paris/about',
    downloadUrl: 'https://carto2.apur.org/apur/rest/services/OPENDATA/TRONCON_VOIE_PARIS/MapServer/0',
    dataYear: '2025',
    license: 'ODbL-1.0',
    format: 'arcgis',
    arcgisWhere: 'niv_sollicitation <= 2',
    arcgisFields: ['niv_sollicitation'],
    role: 'urban.topojson#streets',
    notes:
      'Street network restricted to hierarchy levels 1–2 (major and secondary axes, ~9k of 25k segments) for atlas legibility; local streets read as figure-ground voids.',
  },
  {
    id: 'vegetation-height',
    title: 'Hauteur de la végétation 2021 (MNE-MNT)',
    publisher: 'APUR — Atelier Parisien d\'Urbanisme (opendata.apur.org)',
    infoUrl: 'https://opendata.apur.org/datasets/Apur::hauteur-vegetation-2021/about',
    downloadUrl:
      'https://carto2.apur.org/apur/rest/services/OPENDATA/HAUTEUR_VEGETATION_2021/ImageServer/exportImage?bbox=2.2242,48.8156,2.4699,48.9022&bboxSR=4326&imageSR=4326&size=2000,1420&format=tiff&pixelType=F32&noData=0&interpolation=RSP_NearestNeighbor&f=image',
    dataYear: '2021',
    license: 'ODbL-1.0',
    format: 'geotiff',
    role: 'hexes.json#vegShare',
    notes:
      'Vegetation height raster (photogrammetric MNE−MNT), nearest-neighbour export at ≈6 m/px for hex aggregation. A cell counts as vegetation when 3 m ≤ height ≤ 35 m; the upper cap discards building-edge artifacts (values to ~1000 m) present in the unmasked surface model. At the pixel level the citywide ≥3 m share (≈19 %) sits close to the independently measured canopy index (17.6 %), which calibrates the threshold; the hex layer is used for relative within-arrondissement structure, not as an absolute canopy figure. Chosen over the Paris Data tree registry, which currently exposes only a ~1.8k subset of its historical ~210k records.',
  },
  {
    id: 'insee-population',
    title: 'Populations de référence 2023 — fichier d\'ensemble',
    publisher: 'INSEE',
    infoUrl: 'https://www.insee.fr/fr/statistiques/8681011',
    downloadUrl: 'https://www.insee.fr/fr/statistiques/fichier/8680726/ensemble.zip',
    dataYear: '2023',
    license: 'Licence Ouverte / Open Licence (Etalab)',
    format: 'zip',
    role: 'baseline.json#population',
    notes:
      'Population municipale (PMUN) per arrondissement municipal 75101–75120, reference date 2023-01-01, authenticated December 2025.',
  },
  {
    id: 'canopy-index',
    title: 'Indice de canopée',
    publisher: 'Direction des Espaces Verts et de l\'Environnement — Ville de Paris (via opendata.paris.fr)',
    infoUrl: 'https://opendata.paris.fr/explore/dataset/indice-de-canopee/',
    downloadUrl:
      'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/indice-de-canopee/records?select=annee,typologie,valeur&limit=20',
    dataYear: '2015–2025',
    license: 'Licence Ouverte (Etalab)',
    format: 'json',
    role: 'baseline.json#canopy',
    notes:
      'Citywide canopy cover (%) for 2015/2023/2025, both intra-muros and including the two Bois. Per-arrondissement canopy is NOT in this dataset — to be sourced in stage 4 (candidate: APUR vegetation-height rasters).',
  },
]
