/* ============================================================
   Darkroom island: mounts the ScrollGradientReveal component as
   the safelight of chapter 02 (index.html #darkroom).

   The component is used as-is from components/ui. It carries no
   text here: the story (prints developing on a line, the timer,
   the safelight lamp) is the overlay in index.html, driven by
   js/darkroom.js on the same scroll range. This file only picks
   the palette for the current theme and re-renders when the
   theme toggles (the component redraws on prop changes).

   Build: npm run build  ->  js/islands/darkroom.js
   ============================================================ */
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import ScrollGradientReveal from "@/components/ui/scroll-gradient-reveal"

type Theme = "dark" | "light"

/* The hill rises from the bottom. Its edge runs from the "before"
   colour, through the gradient, into the "after" colour inside it.
   Dark: black room, a deep red edge with a white-hot line where the
   safelight is brightest. Light: white paper, a pale edge with a
   burnt line, the same red inside. Only black, white and the
   signal red (and steps between them). */
const PALETTES: Record<Theme, { before: string; gradient: string[]; after: string }> = {
  dark: {
    before: "#080808",
    gradient: ["#1f0404", "#6d0b0b", "#E52525", "#ffe1e1", "#E52525"],
    after: "#E52525",
  },
  light: {
    before: "#FFFFFF",
    gradient: ["#fdeeee", "#f5a5a5", "#E52525", "#4a0606", "#E52525"],
    after: "#E52525",
  },
}

const readTheme = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark"

function Darkroom({ scrollLength }: { scrollLength: number }) {
  const [theme, setTheme] = useState<Theme>(readTheme)

  useEffect(() => {
    const onTheme = () => setTheme(readTheme())
    window.addEventListener("dk:theme", onTheme)
    // tell js/darkroom.js the safelight is live (it hides its CSS fallback)
    document.documentElement.classList.add("has-safelight")
    window.dispatchEvent(new CustomEvent("dk:darkroom-ready"))
    return () => window.removeEventListener("dk:theme", onTheme)
  }, [])

  const p = PALETTES[theme]
  return (
    <ScrollGradientReveal
      label="Darkroom: the safelight comes on and the prints develop"
      className="darkroom__reveal"
      beforeColor={p.before}
      gradient={p.gradient}
      afterColor={p.after}
      scrollLength={scrollLength}
      waveHeight={0.62}
      waveWidth={0.26}
      wavePosition={0.62}
      softness={0.42}
      grain={7}
      smoothness={0.14}
      beforeText=""
      beforeText2=""
      afterText=""
      afterText2=""
    />
  )
}

const root = document.getElementById("darkroom-root")
if (root) {
  const len = parseFloat(root.dataset.scroll || "3.2") || 3.2
  createRoot(root).render(<Darkroom scrollLength={len} />)
}
