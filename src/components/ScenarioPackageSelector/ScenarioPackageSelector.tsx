import { useState } from 'react'
import { FREE_MODE_ID, PACKAGES } from '../../scenario-engine/packages'
import { parameterById } from '../../scenario-engine/parameters'

interface SelectorProps {
  activeId: string
  onSelect: (packageId: string) => void
}

/**
 * Package selection (spec §3). Each package can unfold its concrete device
 * configuration — the bundle of governance instruments behind the label (§0).
 */
export default function ScenarioPackageSelector({ activeId, onSelect }: SelectorProps) {
  const [devicesOpen, setDevicesOpen] = useState<string | null>(null)

  return (
    <section className="package-selector">
      <h2 className="panel-title">Scenario</h2>
      {PACKAGES.map((pkg) => (
        <div key={pkg.id} className={`package ${activeId === pkg.id ? 'package-active' : ''}`}>
          <button className="package-button" onClick={() => onSelect(pkg.id)}>
            {pkg.name}
          </button>
          {activeId === pkg.id && (
            <div className="package-detail">
              <p className="package-summary">{pkg.summary}</p>
              <button
                className="devices-toggle"
                onClick={() => setDevicesOpen(devicesOpen === pkg.id ? null : pkg.id)}
              >
                {devicesOpen === pkg.id ? 'Hide device configuration' : 'Show device configuration'}
              </button>
              {devicesOpen === pkg.id && (
                <ul className="devices-list">
                  {pkg.devices.map((d) => (
                    <li key={d.instrument}>
                      <span>{d.instrument}</span>
                      <span className="device-value">
                        {parameterById[d.parameter].label}: {d.value}{' '}
                        {parameterById[d.parameter].unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      ))}
      <div className={`package ${activeId === FREE_MODE_ID ? 'package-active' : ''}`}>
        <button className="package-button" onClick={() => onSelect(FREE_MODE_ID)}>
          Free mode
        </button>
        {activeId === FREE_MODE_ID && (
          <p className="package-summary package-detail">
            User-defined configuration across all parameters; no package constraint.
          </p>
        )}
      </div>
    </section>
  )
}
