import { createRoot } from 'react-dom/client'
import App from './App'

// StrictMode is intentionally omitted: its dev-only double mount/unmount
// creates and immediately disposes a second MapLibre instance on the same
// container, which is wasteful for a single heavy map and complicates the
// live-map handle used for verification. The map effect still cleans up
// correctly on real unmount.
createRoot(document.getElementById('root')!).render(<App />)
