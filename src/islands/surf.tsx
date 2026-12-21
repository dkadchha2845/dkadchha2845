/* ============================================================
   The Surf view of the exhibition: surf-wave by Tirth Jivani (npm
   surf-wave, MIT), a looping row of the photographs on one 3D wave
   with depth blur. Scroll, drag or the arrow keys ride along.

   This island only mounts it. js/exhibit.js imports it when the
   exhibition comes near and decides where it goes, when it goes and
   with which settings (the View settings panel); see mount() below.
   Build: npm run islands
   ============================================================ */
import { createRoot } from "react-dom/client"
import { Surf, SURF_DEFAULTS, type SurfItem, type SurfPath } from "surf-wave"

export type SurfSettings = {
  path: SurfPath
  blur: number
  speed: number
  height: number
  slope: number
  twist: number
  density: number
}

export type SurfMount = {
  items: SurfItem[]
  settings: SurfSettings
  initialIndex?: number
  onSelect: (index: number) => void
  onHover: (index: number | null) => void
}

export const defaults: SurfSettings = { ...SURF_DEFAULTS }

/* Puts the wave in el. set() changes its settings in place; unmount() takes it away. */
export function mount(el: HTMLElement, { items, settings, initialIndex = 0, onSelect, onHover }: SurfMount) {
  const root = createRoot(el)
  const draw = (s: SurfSettings) =>
    root.render(<Surf items={items} {...s} initialIndex={initialIndex} onSelect={onSelect} onHover={onHover} />)
  draw(settings)
  return { set: draw, unmount: () => root.unmount() }
}
