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

/**
 * Demo / conference mode (revision v2 §2): a dark "command-center" skin for
 * presentation contexts. The glow/pulse *technique* is adopted; the reference
 * images' evaluative multi-hue logic is NOT — indicator encoding stays one
 * neutral hue per indicator even here. This is a presentation skin, an
 * explicit user toggle, never the default the tool's credibility rests on.
 */
export const demoPalette = {
  paper: '#12161b',
  paperShade: '#1b212a',
  graphite: '#e6ebef',
  graphiteSoft: '#7d8996',
  accent: '#5fd0a8',
  block: '#2a333d',
  water: '#3fa7c4',
  flood: '#2f4a57',
} as const

export const typography = {
  interface: "'Helvetica Neue', 'Arial', sans-serif",
  data: "'SF Mono', 'Menlo', 'Consolas', monospace",
} as const

type Palette = { [K in keyof typeof palette]: string }

/** CSS custom properties mirroring a palette, injected at the app root. */
function toVars(p: Palette): Record<string, string> {
  return {
    '--paper': p.paper,
    '--paper-shade': p.paperShade,
    '--graphite': p.graphite,
    '--graphite-soft': p.graphiteSoft,
    '--accent': p.accent,
    '--font-interface': typography.interface,
    '--font-data': typography.data,
  }
}

export const cssVariables = toVars(palette)
export const demoCssVariables = toVars(demoPalette)
