/* ============================================================
   Footer island: components/ui/ridgeline-dither-footer.tsx at the foot of
   the contact section, in the site's colours and type. The plain links
   inside #siteFoot in index.html are what shows without JavaScript; this
   replaces them. It follows the theme (js/theme.js says "dk:theme").
   Build: npm run islands
   ============================================================ */
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import RidgelineDitherFooter from "@/components/ui/ridgeline-dither-footer"

const theme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark")
const watch = (fn: () => void) => {
  window.addEventListener("dk:theme", fn)
  return () => window.removeEventListener("dk:theme", fn)
}

/* The range: grey far off, red up close. Mist to the deepest ridge, the paper first. */
const PALETTE = {
  dark: {
    paper: "#080808", ink: "#ffffff", muted: "#9b9b9b", line: "rgba(255, 255, 255, 0.15)", heart: "#e52525", accent: "#ff4a45",
    tones: ["#080808", "#141414", "#212121", "#323232", "#5c1111", "#a31a1a", "#e52525"],
  },
  light: {
    paper: "#ffffff", ink: "#080808", muted: "#5c5c5c", line: "rgba(8, 8, 8, 0.16)", heart: "#e52525", accent: "#cc1a1a",
    tones: ["#ffffff", "#f0f0f0", "#dedede", "#c9c9c9", "#ee9a9a", "#e52525", "#9e1616"],
  },
}

/* ---------------- the contact block, in the footer's right half ----------------
   Numbered rows like the site's section labels: the email large (its letters
   scramble through the site's glyphs on hover), where, the time there with the
   seconds in red, and what he is open for. */
const ROLES = ["Full-Stack Development", "AI/ML & Agentic AI", "Generative AI", "Product Design", "UI Design", "Brand Design"]
const MAIL = "dhrumilkadchha@gmail.com"
const GLYPHS = "x0S8@#=+*%"
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const d = (ms: number) => ({ "--d": ms }) as React.CSSProperties

const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
const figs = (s: string) => [...s].map((c, i) => (/\d/.test(c) ? <span className="d" key={i}>{c}</span> : <span key={i}>{c}</span>))
function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const p = Object.fromEntries(parts.formatToParts(now).map((x) => [x.type, x.value]))
  return (
    <span className="fi__clock" aria-label={`${p.hour}:${p.minute} in Bangalore`}>
      {figs(`${p.hour}:${p.minute}:`)}
      <span className="fi__s">{figs(p.second)}</span>
      <span className="fi__tz">IST</span>
    </span>
  )
}

function Mail() {
  const [text, setText] = useState(MAIL)
  const raf = useRef(0)
  const scramble = () => {
    if (reduced()) return
    cancelAnimationFrame(raf.current)
    const t0 = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 520), n = Math.floor(p * MAIL.length)
      setText(MAIL.slice(0, n) + MAIL.slice(n).replace(/[^@.]/g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      if (p < 1) raf.current = requestAnimationFrame(step)
      else setText(MAIL)
    }
    raf.current = requestAnimationFrame(step)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return (
    <a className="fi__mail" href={"mailto:" + MAIL} onMouseEnter={scramble} onFocus={scramble} aria-label={"Email " + MAIL}>
      <span className="fi__big" aria-hidden="true">{text}</span>
      <svg className="fi__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg>
    </a>
  )
}

function Row({ no, label, at, children }: { no: string; label: string; at: number; children: React.ReactNode }) {
  return (
    <div className="fi__row rdf-r" style={d(at)}>
      <dt><span className="fi__no">{no}</span>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Info() {
  return (
    <dl className="fi">
      <Row no="01" label="Email" at={260}>
        <Mail />
      </Row>
      <Row no="02" label="Based in" at={360}>
        <span className="fi__val">Bangalore, India</span>
        <small>Working worldwide</small>
      </Row>
      <Row no="03" label="Local time" at={460}>
        <Clock />
        <small>Usually replies within 48h</small>
      </Row>
      <Row no="04" label="Open for" at={560}>
        <span className="fi__status"><i aria-hidden="true" />Freelance &amp; collaborations</span>
        <ul className="fi__chips" aria-label="Work I take on">
          {ROLES.map((r, k) => <li key={r} style={{ "--k": k } as React.CSSProperties}>{r}</li>)}
        </ul>
      </Row>
    </dl>
  )
}

function toTop(e: React.MouseEvent) {
  const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis
  if (!lenis) return
  e.preventDefault()
  lenis.scrollTo(0, { duration: 2.2 })
}

function Footer() {
  const t = useSyncExternalStore(watch, theme)
  return (
    <RidgelineDitherFooter
      className="foot"
      preset="night"
      palette={PALETTE[t]}
      seed={23}
      ridges={7}
      pixel={2}
      maxWidth="none"
      height="720px"
      sceneMinHeight="300px"
      fontFamily="var(--font-body)"
      monoFamily="var(--font-body)"
      name="Dhrumil Kadchha"
      brandHref="#hero"
      logo={null}
      tagline="Full-stack and AI/ML engineer, designer and photographer based in Bangalore, India."
      aside={<Info />}
      socials={[
        { icon: "instagram", href: "https://www.instagram.com/photos.labyrinth/" },
        { icon: "linkedin", href: "https://www.linkedin.com/in/dhrumilkadchha/" },
        { icon: "x", href: "https://x.com/dhrumil_kadchha" },
        { icon: "github", href: "https://github.com/dkadchha2845" },
      ]}
      copyright={`© ${new Date().getFullYear()} Dhrumil Kadchha · Bangalore, India`}
      credit={null}
      barEnd={
        <a className="foot__top" href="#hero" onClick={toTop}>
          Back to top
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
        </a>
      }
    />
  )
}

const mount = document.getElementById("siteFoot")
if (mount) createRoot(mount).render(<Footer />)
