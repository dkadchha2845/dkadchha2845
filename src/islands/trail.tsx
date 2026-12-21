/* ============================================================
   The ASCII trail behind the whole page: AsciiField
   (components/ui/ascii-field.tsx) in #asciiTrail, a fixed layer
   under everything on the page and over its background (css:
   .trail). Wherever the mouse has just been, characters show
   through and flow away like liquid, then fade.

   In the page's own colours: its greys, and its red where the
   characters are densest, switching with the theme. Drawn in
   Urbanist, the site's face. No wandering cursor when the mouse is
   still (it would draw behind whatever is being read) and no
   opening sweep (the loading screen is the entrance).
   Only with a mouse or trackpad; none with reduced motion or
   without WebGL 2.
   Build: npm run islands
   ============================================================ */
import { useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import AsciiField from "@/components/ui/ascii-field"

const html = document.documentElement
const theme = () => (html.dataset.theme === "light" ? "light" : "dark")
const watch = (fn: () => void) => {
  window.addEventListener("dk:theme", fn)
  return () => window.removeEventListener("dk:theme", fn)
}

// faintest, middle, densest: the page's greys, then its red (css/style.css --accent)
const COLORS: Record<"dark" | "light", [string, string, string]> = {
  dark: ["#4a4a4a", "#8a8a8a", "#e52525"],
  light: ["#c2c2c2", "#878787", "#e52525"],
}
const FONT = '"Urbanist", ui-sans-serif, system-ui, sans-serif'

function Trail() {
  const t = useSyncExternalStore(watch, theme)
  return <AsciiField key={t} colors={COLORS[t]} characters=" .:-=+x08S#@" cell={11} wander={false} sweep={false} font={FONT} />
}

const root = document.getElementById("asciiTrail")
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
if (root && fine && !calm) createRoot(root).render(<Trail />)
