/**
 * Design tokens (spec §8). Palette drawn from the material colours of Paris:
 * pierre de taille limestone (background), zinc rooftops (building mass),
 * Seine slate (water), vert Wallace (the single accent — fountains, Morris
 * columns, Métro ironwork). Stage 5 refines; nothing outside this file may
 * hardcode a colour.
 *
 * Deliberately NO red/green evaluative pairs anywhere (spec §7/§8): the accent
 * green marks selection state only, never a "good" value.
 */
export const palette = {
  /** Pierre de taille — pale warm limestone, page and map background. */
  paper: '#f1eee6',
  /** Slightly deeper limestone for panels. */
  paperShade: '#e8e4d8',
  /** Near-black slate for borders and primary text. */
  graphite: '#33383b',
  /** Weathered zinc for secondary text and quartier hairlines. */
  graphiteSoft: '#8b9198',
  /** Vert Wallace — single muted accent, selection state only. */
  accent: '#3e6b58',
  /** Zinc rooftops — the figure-ground building mass. */
  block: '#aab3ba',
  /** The Seine — slate blue, the one more saturated element. */
  water: '#5d7f94',
  /** PPRI flood-risk wash — neutral single-hue intensity, not alarm-coloured. */
  flood: '#b4c3cb',
} as const

/**
 * One neutral hue per indicator, displayed as monochrome intensity (§8).
 * Hues are material identities (canopy is foliage, flood is river slate),
 * never a good/bad scale — intensity encodes magnitude only.
 */
export const indicatorHues = {
  modalCar: '#4a5258',
  modalBike: '#4a5258',
  modalTransit: '#4a5258',
  modalWalk: '#4a5258',
  airQuality: '#5b7285',
  heatIsland: '#8a6a52',
  canopyCover: '#5d7059',
  floodExposure: '#54738a',
  composite: '#75687e',
} as const

export const typography = {
  interface: "'Helvetica Neue', 'Arial', sans-serif",
  data: "'SF Mono', 'Menlo', 'Consolas', monospace",
} as const

/** CSS custom properties mirroring the tokens, injected once at the app root. */
export const cssVariables: Record<string, string> = {
  '--paper': palette.paper,
  '--paper-shade': palette.paperShade,
  '--graphite': palette.graphite,
  '--graphite-soft': palette.graphiteSoft,
  '--accent': palette.accent,
  '--font-interface': typography.interface,
  '--font-data': typography.data,
}
