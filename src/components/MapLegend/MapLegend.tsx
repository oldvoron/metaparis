import type { ChoroplethScale } from '../../lib/choropleth'

interface MapLegendProps {
  scale: ChoroplethScale
  /** True for the measured hex overlay: values are absolute levels, not deltas. */
  absolute?: boolean
}

const fmtDelta = (v: number) => {
  const abs = Math.abs(v)
  const digits = abs >= 100 ? 0 : abs >= 1 ? 1 : 2
  const s = v.toFixed(digits)
  return v > 0 ? `+${s}` : s
}

const fmtLevel = (v: number) => (v <= 1 ? `${Math.round(v * 100)}%` : v.toFixed(1))

/**
 * Persistent labelled legend for the active indicator layer (revision brief
 * #6): swatches mapped to numeric bins with units. Deltas vs. the 2050
 * baseline in arrondissement view; absolute measured levels in hex view.
 */
export default function MapLegend({ scale, absolute = false }: MapLegendProps) {
  const fmt = absolute ? fmtLevel : fmtDelta
  return (
    <div className="map-legend">
      <span className="map-legend-title">
        {scale.label}
        {absolute ? ' — ' : ' — Δ vs. baseline, '}
        <span className="data-value">{scale.unit}</span>
      </span>
      {scale.zero ? (
        <span className="map-legend-zero">no change under this configuration</span>
      ) : (
        <ul>
          {scale.colors.map((c, i) => (
            <li key={c}>
              <span className="map-legend-swatch" style={{ background: c }} />
              <span className="data-value">
                {fmt(scale.breaks[i])} … {fmt(scale.breaks[i + 1])}
              </span>
            </li>
          ))}
        </ul>
      )}
      <span className="map-legend-note">
        {absolute ? 'measured 2021 baseline structure' : 'midpoints of projected ranges'}
      </span>
    </div>
  )
}
