/* ============================================================
   Hero background: ASCII characters falling like the Matrix, from
   GradientASCII (React Bits, components/ui/gradient-ascii.jsx) with
   its rain on. Mounted in #heroBg.

   Only the characters show, no gradient: grey trails with a red head,
   the grey and red of the page. The cursor scrambles the characters
   under it (they light up red), a click sends a ring out, and the
   music (window.dkAudio, js/music.js) makes it rain faster and sends
   a ring out on each beat. It switches with the theme and waits for
   the loading screen to go. Without WebGL2 the hero is plain.
   Build: npm run islands
   ============================================================ */
import { useEffect, useState, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import GradientASCII from "@/components/ui/gradient-ascii"

type Beat = { bass: number; mid: number; high: number }

const html = document.documentElement
const theme = () => (html.dataset.theme === "light" ? "light" : "dark")
const watch = (fn: () => void) => {
  window.addEventListener("dk:theme", fn)
  return () => window.removeEventListener("dk:theme", fn)
}
const music = (): Beat | null => (window as unknown as { dkAudio?: Beat }).dkAudio || null

// trail and head: the greys of the page in each theme, and its red (css/style.css)
const LIGHT: { rain: [string, string]; ink: number } = { rain: ["#9b9b9b", "#e52525"], ink: 0.8 }
const DARK: { rain: [string, string]; ink: number } = { rain: ["#5c5c5c", "#e52525"], ink: 0.9 }
const MONO = '"Urbanist", ui-sans-serif, system-ui, sans-serif' // the site's own face (it used to be Space Mono); every character sits in its own cell, so it need not be monospaced

// the loading screen is gone, or nearly: the characters may come in
const opened = () =>
  new Promise<void>((ok) => {
    if (!document.getElementById("boot")) return ok()
    window.addEventListener("dk:page-open", () => ok(), { once: true })
    setTimeout(ok, 7000) // the loading screen's own wall clock is 6.5 s
  })

function Rain() {
  const light = useSyncExternalStore(watch, theme) === "light"
  const [hold, setHold] = useState(true)
  useEffect(() => void opened().then(() => setHold(false)), [])
  const c = light ? LIGHT : DARK
  return (
    <GradientASCII
      colors={[c.rain[1], c.rain[0]]}
      shape="horizon"
      characters=" =+xX0S8#@"
      cellSize={18}
      density={0.8}
      gradientOpacity={0}
      glyphOpacity={c.ink}
      rain
      rainColors={c.rain}
      lightMode={light}
      fontFamily={MONO}
      audio={music()}
      hold={hold}
    />
  )
}

const home = document.getElementById("heroBg")
if (home) createRoot(home).render(<Rain />)
