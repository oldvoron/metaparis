/**
 * Design tokens (spec §8). Values here are stage-2 placeholders in the right
 * register — archival paper, graphite hairlines, one muted accent. Stage 5
 * refines them; nothing outside this file may hardcode a colour.
 *
 * Deliberately NO red/green evaluative pairs anywhere (spec §7/§8).
 */
export const palette = {
  /** Warm off-white, archival paper — page and map background. */
  paper: '#f4f0e6',
  /** Slightly deeper paper for panels. */
  paperShade: '#ece7d9',
  /** Graphite grey — borders, hairlines, primary text. */
  graphite: '#3d3d3a',
  /** Lighter graphite for secondary text and quartier lines. */
  graphiteSoft: '#8a887f',
  /** Single muted accent (dusty terracotta) — active selection only. */
  accent: '#b06a4f',
  /** Aggregated quartier blocks at rest. */
  block: '#e3ddcc',
  /** The Seine — the one more saturated (still muted) element. */
  water: '#7d98a3',
  /** PPRI flood-risk wash — neutral single-hue intensity, not alarm-coloured. */
  flood: '#a9b8bf',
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
