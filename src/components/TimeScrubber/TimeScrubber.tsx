import { useEffect, useRef, useState } from 'react'
import { ANCHOR_YEARS, CLIMATE_CONTEXT, HORIZON_YEAR, START_YEAR } from '../../scenario-engine/temporal'
import InfoTip from '../InfoTip/InfoTip'

interface TimeScrubberProps {
  year: number
  onChange: (year: number) => void
}

const PLAY_MS = 5000

/**
 * Time scrubber (revision brief #5): anchor years 2026–2050, continuous
 * interpolation between them via the engine's per-domain adoption ramps.
 * Play animates baseline → horizon. The climate context line carries the
 * TRACC warming trajectory with its pathway stated — context, not a driver.
 */
export default function TimeScrubber({ year, onChange }: TimeScrubberProps) {
  const [playing, setPlaying] = useState(false)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (!playing) return
    const t0 = performance.now()
    const from = year >= HORIZON_YEAR ? START_YEAR : year
    const duration = PLAY_MS * ((HORIZON_YEAR - from) / (HORIZON_YEAR - START_YEAR))
    // Interval rather than rAF: keeps ticking in throttled/background tabs.
    const id = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - t0) / duration)
      const y = from + (HORIZON_YEAR - from) * progress
      onChangeRef.current(Math.round(y * 2) / 2)
      if (progress >= 1) setPlaying(false)
    }, 60)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing])

  return (
    <div className="time-scrubber">
      <button className="time-play" onClick={() => setPlaying((v) => !v)} aria-label="Animate to 2050">
        {playing ? '❚❚' : '▶'}
      </button>
      <span className="time-year data-value">{Math.round(year)}</span>
      <div className="time-track">
        <input
          type="range"
          min={START_YEAR}
          max={HORIZON_YEAR}
          step={0.5}
          value={year}
          onChange={(e) => {
            setPlaying(false)
            onChange(Number(e.target.value))
          }}
          list="time-anchors"
        />
        <datalist id="time-anchors">
          {ANCHOR_YEARS.map((y) => (
            <option key={y} value={y} label={String(y)} />
          ))}
        </datalist>
        <div className="time-anchors">
          {ANCHOR_YEARS.map((y) => (
            <button key={y} className={Math.round(year) === y ? 'time-anchor-active' : ''} onClick={() => { setPlaying(false); onChange(y) }}>
              {y}
            </button>
          ))}
        </div>
      </div>
      <span className="time-climate">
        context: France ≈ +{CLIMATE_CONTEXT.warmingAt(year).toFixed(1)} °C vs. pre-industrial
        <InfoTip
          definition="Regional warming context along the scrubber's timeline. The displayed indicators are intervention-driven (structural UHI differential; regulatory PPRI flood reference), so this trajectory does not scale them — it situates them."
          confidence={CLIMATE_CONTEXT.confidence}
          source={CLIMATE_CONTEXT.source}
          note={CLIMATE_CONTEXT.pathway}
        />
      </span>
    </div>
  )
}
