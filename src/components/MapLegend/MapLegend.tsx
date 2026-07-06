import type { ChoroplethScale } from '../../lib/choropleth'

interface MapLegendProps {
  scale: ChoroplethScale
}

const fmt = (v: number) => {
  const abs = Math.abs(v)
  const digits = abs >= 100 ? 0 : abs >= 1 ? 1 : 2
  const s = v.toFixed(digits)
  return v > 0 ? `+${s}` : s
}

/**
 * Persistent labelled legend for the active indicator layer (revision brief
 * #6): swatches mapped to numeric bins with units — values are Δ vs. the 2050
 * baseline (midpoints of the projected ranges).
 */
export default function MapLegend({ scale }: MapLegendProps) {
  return (
    <div className="map-legend">
      <span className="map-legend-title">
        {scale.label} — Δ vs. baseline, <span className="data-value">{scale.unit}</span>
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
      <span className="map-legend-note">midpoints of projected ranges</span>
    </div>
  )
}
