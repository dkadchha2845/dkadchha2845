/* ============================================================
   The drawing behind PixelTextFill (pixel-text-fill.tsx, built with
   Hyperiux Vault): text that fills in letter by letter, a dithered
   band of pixels in the accent running up through each letter ahead
   of the fill.

   Split out of the component so the page can use it without React
   and without a second copy of GSAP:
     drawFill()     one frame, for any list of letters (the component uses it)
     fillElement()  dk: lays the effect over text that is already on the
                    page, measured from the page itself, so its wrapping,
                    fonts and the elements inside it stay as they are
   ============================================================ */

export type FillDirection = "up" | "right"

export type Segment = { x: number; width: number; top: number; bottom: number; height: number }

export type FillLook = {
  pixelSize: number
  stagger: number
  bandFraction: number
  effectWidth: number
  settleBlend: number
  direction: FillDirection
}

export type FillLayout = {
  width: number
  height: number
  dpr: number
  chars: Segment[]
  crispDim: HTMLCanvasElement
  crispFill: HTMLCanvasElement
  crispAccent: HTMLCanvasElement
  scratch: HTMLCanvasElement
  mask: HTMLCanvasElement
}

export const LOOK: FillLook = { pixelSize: 3, stagger: 32, bandFraction: 1.15, effectWidth: 1.4, settleBlend: 0.45, direction: "up" }

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
]

function hashNoise(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function cellThreshold(x: number, y: number) {
  const ordered = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64
  return ordered * 0.75 + hashNoise(x, y) * 0.25
}

export function clamp01(value: number) {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function smoothstep01(value: number) {
  const x = clamp01(value)
  return x * x * (3 - 2 * x)
}

export function makeLayer(width: number, height: number) {
  const layer = document.createElement("canvas")
  layer.width = Math.max(1, Math.ceil(width))
  layer.height = Math.max(1, Math.ceil(height))
  return layer
}

/* One frame at progress (0 to 1): the dim text, the band of accent pixels, and the fill behind it. */
export function drawFill(canvas: HTMLCanvasElement, layout: FillLayout, progress: number, look: FillLook) {
  const { width, height, dpr, chars } = layout
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(layout.crispDim, 0, 0, width, height)

  const total = chars.length
  if (!total) return

  const { pixelSize, stagger, bandFraction, effectWidth, settleBlend, direction } = look
  const head = progress * (total + stagger)
  const soft = Math.max(0.35, bandFraction) * Math.max(0.25, effectWidth)
  const settle = clamp01(settleBlend)
  const horizontal = direction === "right"
  const dissolve = new Path2D()
  let hasDissolve = false
  let hasFillMask = false
  const mctx = layout.mask.getContext("2d")
  if (!mctx) return

  mctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  mctx.clearRect(0, 0, width, height)
  mctx.globalCompositeOperation = "source-over"

  for (let index = 0; index < total; index += 1) {
    const local = (head - index) / stagger
    if (local <= 0) continue

    const char = chars[index]
    const axisSize = horizontal ? char.width : char.height
    const invAxis = axisSize > 0 ? 1 / axisSize : 0
    const right = char.x + char.width
    const front = Math.min(local, 1 + soft * 0.5)
    const fillDelay = clamp01(0.22 + (1 - settle) * 0.28)
    const fillT = smoothstep01((local - fillDelay) / Math.max(0.28, 1 - fillDelay))
    const fadePx = Math.max(axisSize * 0.42, soft * axisSize * 0.75)

    if (fillT >= 0.999) {
      mctx.fillStyle = "#fff"
      mctx.fillRect(char.x, char.top, char.width, char.height)
      hasFillMask = true
      continue // dk: a letter that is all fill hides its pixels anyway, so they are not worked out
    } else if (fillT > 0.001) {
      if (horizontal) {
        const crestX = char.x + fillT * (char.width + fadePx * 0.95)
        const grad = mctx.createLinearGradient(crestX - fadePx, 0, crestX + fadePx * 0.2, 0)
        grad.addColorStop(0, "rgba(255,255,255,1)")
        grad.addColorStop(0.65, "rgba(255,255,255,0.4)")
        grad.addColorStop(1, "rgba(255,255,255,0)")
        mctx.fillStyle = grad
        mctx.fillRect(char.x, char.top, char.width, char.height)
      } else {
        const crestY = char.bottom - fillT * (char.height + fadePx * 0.95)
        const gradTop = crestY - fadePx * 0.2
        const grad = mctx.createLinearGradient(0, gradTop, 0, crestY + fadePx)
        grad.addColorStop(0, "rgba(255,255,255,0)")
        grad.addColorStop(0.35, "rgba(255,255,255,0.4)")
        grad.addColorStop(1, "rgba(255,255,255,1)")
        mctx.fillStyle = grad
        mctx.fillRect(char.x, Math.max(char.top, gradTop), char.width, char.bottom - Math.max(char.top, gradTop))
      }
      hasFillMask = true
    }

    const firstRow = Math.floor(char.top / pixelSize)
    const lastRow = Math.ceil(char.bottom / pixelSize)
    const firstCol = Math.floor(char.x / pixelSize)
    const lastCol = Math.ceil(right / pixelSize)

    for (let row = firstRow; row < lastRow; row += 1) {
      const y = row * pixelSize
      const cy = y + pixelSize * 0.5
      const top = Math.max(y, char.top)
      const cellHeight = Math.min(y + pixelSize, char.bottom) - top
      if (cellHeight <= 0) continue

      for (let col = firstCol; col < lastCol; col += 1) {
        const x = Math.max(col * pixelSize, char.x)
        const cellWidth = Math.min((col + 1) * pixelSize, right) - x
        if (cellWidth <= 0) continue

        const cx = x + cellWidth * 0.5
        const fromStart = horizontal ? (cx - char.x) * invAxis : (char.bottom - cy) * invAxis
        const coverage = clamp01((front + soft * 0.5 - fromStart) / soft)
        if (coverage <= 0.001) continue
        if (coverage <= cellThreshold(col, row)) continue

        dissolve.rect(x, top, cellWidth, cellHeight)
        hasDissolve = true
      }
    }
  }

  const sctx = layout.scratch.getContext("2d")
  if (!sctx) return
  const stamp = (source: HTMLCanvasElement, cut: (c: CanvasRenderingContext2D) => void) => {
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    sctx.globalCompositeOperation = "source-over"
    sctx.clearRect(0, 0, width, height)
    sctx.drawImage(source, 0, 0, width, height)
    sctx.globalCompositeOperation = "destination-in"
    cut(sctx)
    sctx.globalCompositeOperation = "source-over"
    ctx.drawImage(layout.scratch, 0, 0, width, height)
  }
  if (hasDissolve) stamp(layout.crispAccent, (c) => c.fill(dissolve))
  if (hasFillMask) stamp(layout.crispFill, (c) => c.drawImage(layout.mask, 0, 0, width, height))
}

/* ================= dk: over text already on the page ================= */

export type Colors = { dim: string; fill: string; accent: string }

export type ElementFillOptions = {
  colors: () => Colors          // read again on refresh(), so a theme change only needs a refresh
  skip?: string                 // letters inside this selector are left to the page (they keep their own look)
  look?: Partial<FillLook>
  pixelFor?: (fontSizePx: number) => number  // the pixel size for the element's font size, worked out again on every refresh
  ease?: number                 // how quickly the drawing follows set(): 1 at once, 0.18 as the component
}

export type ElementFill = {
  set(progress: number): void   // call it every frame with where the reading is (0 to 1)
  refresh(): void               // measure and paint again (resize, fonts, theme)
  destroy(): void
  readonly count: number        // how many letters it draws
  readonly progress: number     // where the drawing is now (it eases after set())
  readonly look: FillLook
}

type Letter = Segment & { ch: string; font: string; baseline: number }

/* Lays a canvas over el (which needs position: relative) and draws its letters on it, where the page put them.
   The page's own text should be made transparent by the caller once this is running; it stays there for
   selection and for screen readers. */
export function fillElement(el: HTMLElement, { colors, skip, look: own, pixelFor, ease = 0.18 }: ElementFillOptions): ElementFill {
  const canvas = document.createElement("canvas")
  canvas.className = "px-fill"
  canvas.setAttribute("aria-hidden", "true")
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none" })
  el.append(canvas)

  const look: FillLook = { ...LOOK, ...own }
  let layout: FillLayout | null = null
  let letters: Letter[] = []
  let target = 0, progress = -1, drawn = -1, gone = false

  const build = () => {
    const box = el.getBoundingClientRect()
    const width = el.clientWidth, height = el.clientHeight
    if (width < 1 || height < 1) { layout = null; return }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.ceil(width * dpr); canvas.height = Math.ceil(height * dpr)
    canvas.style.width = width + "px"; canvas.style.height = height + "px"
    const probe = canvas.getContext("2d")
    if (!probe) return
    if (pixelFor) look.pixelSize = Math.max(1, pixelFor(parseFloat(getComputedStyle(el).fontSize) || 16))

    // every letter where the page drew it: one range per letter, measured against the element
    letters = []
    const range = document.createRange()
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (skip && n.parentElement && n.parentElement.closest(skip)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    })
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      const css = getComputedStyle(node.parentElement as Element)
      const font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
      probe.font = font
      const m = probe.measureText("Hg")
      const ascent = m.fontBoundingBoxAscent || parseFloat(css.fontSize) * 0.8
      const text = node.data
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i]
        if (!ch.trim()) continue
        range.setStart(node, i); range.setEnd(node, i + 1)
        const r = range.getClientRects()[0]
        if (!r || !r.width) continue
        const x = r.left - box.left, baseline = r.top - box.top + ascent
        const g = probe.measureText(ch)
        const top = baseline - (g.actualBoundingBoxAscent || ascent * 0.72) - 1
        const bottom = baseline + (g.actualBoundingBoxDescent || 0) + 1
        letters.push({ ch, font, baseline, x, width: r.width, top, bottom, height: bottom - top })
      }
    }
    range.detach()

    const c = colors()
    const paint = (color: string) => {
      const layer = makeLayer(width * dpr, height * dpr), t = layer.getContext("2d")
      if (!t) return layer
      t.setTransform(dpr, 0, 0, dpr, 0, 0)
      t.textBaseline = "alphabetic"; t.fillStyle = color
      let font = ""
      for (const l of letters) { if (l.font !== font) t.font = font = l.font; t.fillText(l.ch, l.x, l.baseline) }
      return layer
    }
    layout = {
      width, height, dpr, chars: letters,
      crispDim: paint(c.dim), crispFill: paint(c.fill), crispAccent: paint(c.accent),
      scratch: makeLayer(width * dpr, height * dpr), mask: makeLayer(width * dpr, height * dpr),
    }
    drawn = -1
  }

  const draw = () => {
    if (!layout || progress === drawn) return
    drawn = progress
    drawFill(canvas, layout, progress, look)
  }

  let pending = 0
  const refresh = () => {
    if (gone) return
    cancelAnimationFrame(pending)
    pending = requestAnimationFrame(() => { build(); draw() })
  }
  const ro = new ResizeObserver(refresh)
  ro.observe(el)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh)
  build()

  return {
    set(next: number) {
      target = clamp01(next)
      if (progress < 0) progress = target
      else {
        progress += (target - progress) * ease
        if (Math.abs(target - progress) < 0.0008) progress = target
      }
      draw()
    },
    refresh,
    destroy() { gone = true; cancelAnimationFrame(pending); ro.disconnect(); canvas.remove() },
    get count() { return letters.length },
    get progress() { return Math.max(0, progress) },
    look,
  }
}
