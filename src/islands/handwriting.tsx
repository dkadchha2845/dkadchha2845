/* ============================================================
   Handwriting island. Every <span class="hand" data-write> on the
   page is written by components/ui/handwriting-text.tsx when it
   scrolls into view.
     data-delay="0.7"   holds the pen
     data-words="a|b"   never stops: each phrase is written, held for
                        data-hold seconds, then wiped away from the left
                        while the next one is written right behind it

   A <span class="hand" data-live> is written by the page: it puts the words in
   data-say and sends the span a "dk:say" event, and the pen does the same.

   The component sizes each phrase to its own bounding box, so this
   file measures the phrase first and passes a height (and baseline
   drop) that keeps the letters one size and on one baseline,
   whatever ascenders or descenders the phrase has.

   The page works without it: the spans are plain text in the same
   handwriting face. Reduced motion keeps them that way.
   Build: npm run islands
   ============================================================ */
import { useEffect, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { HandwritingText } from "@/components/ui/handwriting-text"

const FONT_URL = "/fonts/shadows-into-light/ShadowsIntoLight.ttf"
const FACE = '"Shadows Into Light"'
const PAD = 12 // the component pads its 100-unit em box by this much
const BELOW = 0.36 // em kept under the baseline of a cycling line, for descenders

const roots = new Map<HTMLElement, Root>()
const ctx = document.createElement("canvas").getContext("2d")!

function measure(text: string) {
  ctx.font = `100px ${FACE}`
  const m = ctx.measureText(text)
  return {
    w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight + PAD * 2,
    h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + PAD * 2,
    drop: m.actualBoundingBoxDescent + PAD,
  }
}

const seconds = (text: string) => Math.min(2.2, 0.5 + text.length * 0.06)
const quick = (text: string) => Math.min(1.5, 0.45 + text.length * 0.036)
const em = (units: number) => `${(units / 100).toFixed(3)}em`

function Cycle({ el, words, hold, delay, k }: { el: HTMLElement; words: string[]; hold: number; delay: number; k: number }) {
  const [turn, setTurn] = useState(0)
  const wait = (i: number) => (i ? 0.22 : delay) // the wipe gets a head start on the pen
  const at = (i: number) => words[i % words.length]

  useEffect(() => {
    let id = 0
    const next = () => {
      const r = el.getBoundingClientRect()
      // nobody is looking: hold this phrase
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) id = window.setTimeout(next, 500)
      else setTurn((i) => i + 1)
    }
    id = window.setTimeout(next, (wait(turn) + quick(at(turn)) + hold) * 1000)
    return () => clearTimeout(id)
  }, [turn])

  return [turn - 1, turn].filter((i) => i >= 0).map((i) => {
    const size = measure(at(i))
    return (
      <span key={i} className={i === turn ? "hand__now" : "hand__past"} aria-hidden={i !== turn} style={{ bottom: em((BELOW * 100 - size.drop) * k) }}>
        <HandwritingText text={at(i)} fontUrl={FONT_URL} delay={wait(i)} duration={quick(at(i))} strokeWidth={2.4} height={em(size.h * k)} />
      </span>
    )
  })
}

function Live({ el }: { el: HTMLElement }) {
  const [lines, setLines] = useState([{ id: 0, text: el.dataset.say || "" }])

  useEffect(() => {
    const say = () => setLines((was) => {
      const last = was[was.length - 1], text = el.dataset.say || ""
      return text === last.text ? was : [last, { id: last.id + 1, text }]
    })
    say()
    el.addEventListener("dk:say", say)
    return () => el.removeEventListener("dk:say", say)
  }, [])

  return lines.map(({ id, text }, i) => {
    const size = measure(text)
    return (
      <span key={id} className={i === lines.length - 1 ? "hand__now" : "hand__past"} style={{ bottom: em(BELOW * 100 - size.drop) }}>
        <HandwritingText text={text} fontUrl={FONT_URL} delay={id ? 0.2 : 0.05} duration={quick(text)} strokeWidth={2.4} height={em(size.h)} />
      </span>
    )
  })
}

function write(el: HTMLElement) {
  if (roots.has(el)) return
  if (el.dataset.live !== undefined) {
    const root = createRoot(el)
    roots.set(el, root)
    el.classList.add("is-on", "is-live")
    root.render(<Live el={el} />)
    return
  }
  const text = (el.textContent || "").trim()
  const words = el.dataset.words?.split("|").map((w) => w.trim()).filter(Boolean)
  const delay = parseFloat(el.dataset.delay || "0.05")
  const widest = Math.max(...(words || [text]).map((w) => measure(w).w))
  // never wider than the column it sits in
  const column = el.closest("[data-hand-fit], p, h2, li, div") as HTMLElement | null
  const px = parseFloat(getComputedStyle(el).fontSize) || 16
  const k = column && column.clientWidth ? Math.min(1, column.clientWidth / ((widest / 100) * px)) : 1

  const root = createRoot(el)
  roots.set(el, root)
  el.classList.add("is-on")
  if (words) {
    el.classList.add("is-cycle")
    el.style.width = em(widest * k)
    root.render(<Cycle el={el} words={words} hold={parseFloat(el.dataset.hold || "3")} delay={delay} k={k} />)
    return
  }
  const size = measure(text)
  el.style.setProperty("--hw-drop", em(-size.drop * k))
  root.render(<HandwritingText text={text} fontUrl={FONT_URL} delay={delay} duration={seconds(text)} strokeWidth={2.4} height={em(size.h * k)} />)
}

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return
      io.unobserve(e.target)
      write(e.target as HTMLElement)
    }),
    { threshold: 0.6 },
  )
  const scan = () => {
    // spans that were re-created (resize re-splits the manifesto) start over
    roots.forEach((root, el) => { if (!el.isConnected) { root.unmount(); roots.delete(el) } })
    document.querySelectorAll<HTMLElement>(".hand[data-write], .hand[data-live]").forEach((el) => {
      if (!roots.has(el)) io.observe(el)
    })
  }
  const start = () => {
    document.documentElement.classList.add("hand-ready") // hides what is about to be written
    scan()
    window.addEventListener("dk:write", scan)
  }
  // wait for the face (to measure) and for the loading screen to leave
  const ready = () => new Promise<void>((ok) => {
    if (!document.getElementById("boot")) ok()
    else window.addEventListener("dk:page-open", () => ok(), { once: true })
  })
  Promise.all([document.fonts.load(`100px ${FACE}`), ready()]).then(start, () => {})
}
