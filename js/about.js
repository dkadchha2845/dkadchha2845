/* ============================================================
   About.
   1. The statement: its words come up one after another as it is read,
      letter by letter: a dithered band of red pixels runs up through each
      letter before it fills (components/ui/pixel-fill-core.ts, through
      js/islands/pixel.js). Until that has loaded, and if it cannot,
      the words come up by themselves as they always did.
   2. What I do: a stage that stays put while the word, the text under
      it and a small photo change together; a word with more photos gets
      them one after another. The word is filled behind the photos, and
      only its outline runs over them.
   Without JS, with reduced motion or after the failsafe, the same
   markup is a plain row of texts with their photos (css/style.css).
   ============================================================ */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const mix = (a, b, t) => a + (b - a) * t;

// in steps of the scroll: before anything moves, a new word, another photo to the same word, the rest between two photos, the time to read before the next word
const HOLD = 0.25, STEP = 0.75, MORE = 0.45, REST = 0.15, READ = 0.35;

export function initAbout({ reduced = false } = {}) {
  const section = document.getElementById("about");
  if (!section) return;
  section.querySelectorAll("[data-case]").forEach((b) => b.addEventListener("click", () => {
    const card = document.querySelector(`.work-card[data-project="${b.dataset.case}"]`);
    if (card) card.click();
  }));
  const touch = window.matchMedia("(hover: none)").matches; // no pointer to hold over a photo there: a tap shows its colours
  if (touch) section.querySelectorAll(".print").forEach((el) => el.addEventListener("click", () => el.classList.toggle("is-colour")));
  if (reduced) return;

  /* ---- the statement ---- */
  const say = section.querySelector(".say"), words = [];
  [...say.childNodes].forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE) { words.push(node); return; }
    const f = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((w) => {
      if (!w.trim()) { if (w) f.append(" "); return; }
      const s = document.createElement("span"); s.className = "say__w"; s.textContent = w; words.push(s); f.append(s);
    });
    node.replaceWith(f);
  });
  let lit = -1, fill = null;
  const hand = say.querySelector(".hand");
  // held: the statement stays in the middle of the screen for a while and the scroll fills it in there.
  // Only where it fits between the header and the bottom of the screen; otherwise it scrolls and fills as it goes.
  const sayStage = section.querySelector(".say-stage"), sayPin = section.querySelector(".say-pin");
  let held = false;
  const hold = () => {
    if (!sayStage) return;
    const h = innerHeight, phone = innerWidth < 720;
    const top = (phone ? 62 : 91) + 16, bottom = phone ? (document.getElementById("playerPill")?.offsetHeight || 64) + 24 : 40;
    const label = sayPin.querySelector(".about__head"), tall = say.offsetHeight + (label ? label.offsetHeight : 0); // the heading is held with it
    const fits = tall <= h - top - bottom;
    sayStage.style.setProperty("--say-top", top + "px"); sayStage.style.setProperty("--say-bottom", bottom + "px");
    if (fits === held) return;
    held = fits; sayStage.classList.toggle("is-held", held);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  hold();
  const read = (h) => {
    const r = (held ? sayStage : say).getBoundingClientRect();
    if (r.top > h * 1.2 || r.bottom < -h * 0.2) return;
    // held: from when the stage is 60% of the way up the screen until it lets go, so the letters fill while they stand still;
    // otherwise: from when the text comes up from the bottom until it is a third of the way down, so the fill runs slower than the text moves
    const at = held ? clamp((h * 0.4 - r.top) / (r.height - h + h * 0.4)) : clamp((h * 0.85 - r.top) / (h * 0.5 + r.height));
    if (fill) {
      fill.set(clamp(at / (held ? 0.86 : 0.97))); // done a little before the end: held, a moment to read it whole before it moves on
      if (hand) { // the handwriting is not drawn in pixels: it comes up as the last letters fill
        const n = fill.count, s = fill.look.stagger, head = fill.progress * (n + s);
        hand.style.opacity = mix(0.14, 1, clamp((head - n + s * 0.3) / (s * 0.8))).toFixed(3);
      }
      return;
    }
    const soft = 5, now = at * (words.length + soft);
    if (now === lit) return;
    lit = now;
    words.forEach((w, i) => { w.style.opacity = mix(0.14, 1, clamp((now - i) / soft)).toFixed(3); });
  };
  // the pixel fill takes over from the words once its code is here
  const tone = document.createElement("span");
  tone.setAttribute("aria-hidden", "true");
  tone.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  section.append(tone);
  const rgb = (css) => { tone.style.color = css; return (getComputedStyle(tone).color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).join(","); };
  const colors = () => {
    const ink = rgb("var(--ink)");
    return { dim: `rgba(${ink},0.14)`, fill: `rgb(${ink})`, accent: `rgb(${rgb("var(--accent-t)")})` };
  };
  import("./islands/pixel.js?v=2").then(({ fillElement }) => {
    fill = fillElement(say, { colors, skip: ".hand", ease: 0.22, pixelFor: (px) => Math.max(2, Math.round(px / 16)) });
    words.forEach((w) => { if (w !== hand) w.style.opacity = ""; });
    say.classList.add("is-px");
    lit = -1;
    window.addEventListener("dk:theme", () => fill.refresh());
  }).catch(() => {});

  /* ---- what I do ---- */
  const prints = section.querySelector(".prints"), stage = prints.querySelector(".prints__stage");
  const crafts = [...prints.querySelectorAll(".craft")].map((el) => ({ word: el.querySelector(".craft__word"), text: el.querySelector(".craft__text"), photos: el.querySelectorAll(".print") }));
  const last = crafts.length - 1;
  // every photo in the order it lands: when, how long it takes, and how it lies on the pile
  const TILT = [-3, 4, 3, -4.5, -2, 5, 3.5, -4], SIDE = [0, -0.06, 0.03, -0.04, 0.02, -0.06, 0, -0.05], DOWN = [0, 0.03, -0.02, 0.025, 0, -0.025, 0.015, -0.02];
  const pile = []; let end = HOLD;
  crafts.forEach((c, i) => {
    c.from = i ? end : -Infinity;
    c.photos.forEach((el, n) => {
      const k = pile.length, takes = n ? MORE : STEP, first = !i && !n, over = document.createElement("div");
      pile.push({ el, i, over, takes, from: first ? -Infinity : end, tilt: TILT[k % 8], side: SIDE[k % 8], down: DOWN[k % 8] });
      if (!first) end += takes;
      if (!first || c.photos.length < 2) end += n < c.photos.length - 1 ? REST : READ;
      over.className = "print__over"; over.setAttribute("aria-hidden", "true");
      over.append(...crafts.map((o) => Object.assign(document.createElement("span"), { textContent: o.word.textContent.trim() })));
      el.querySelector(".print__in").append(over); el.style.zIndex = 2 + k;
    });
  });
  const LENGTH = end;
  prints.style.setProperty("--steps", LENGTH.toFixed(2));
  // the photos wait outside the stage, where "lazy" would leave them until they are already moving in
  const near = new IntersectionObserver((seen) => {
    if (!seen.some((e) => e.isIntersecting)) return;
    near.disconnect(); pile.forEach(({ el }) => { const img = el.querySelector("img"); img.loading = "eager"; img.decode().catch(() => {}); });
  }, { rootMargin: "150% 0px" });
  near.observe(prints);

  let g = null, shown = -1;
  const layout = () => {
    if (getComputedStyle(stage).position !== "sticky") { g = null; return; }
    const W = stage.clientWidth, H = stage.clientHeight, phone = W < 720, css = getComputedStyle(crafts[0].text), pad = parseFloat(css.left) || 20;
    const key = document.getElementById("playerPill")?.offsetHeight || 64;
    // the moving words sit at the foot of the screen, just above the music button
    const pill = document.getElementById("playerPill"), marq = stage.querySelector(".marquee");
    const mb = pill && pill.offsetWidth ? Math.max(18, innerHeight - pill.getBoundingClientRect().top + 10) : 18;
    if (marq) stage.style.setProperty("--marq-bottom", mb + "px");
    const from = (phone ? 62 : 91) + 12, to = H - 28 - (phone ? key + 10 : 0) - (marq ? marq.offsetHeight + mb - 28 - (phone ? key + 10 : 0) + 8 : 0); // free: under the header, above the moving words
    // the photo is a detail: about a third of the window, on the right
    const h = phone ? Math.min(H * 0.27, W * 0.58) : Math.min(H * 0.36, W * 0.24), w = h * 0.75, x = phone ? W / 2 - pad - w * 0.6 : W * 0.24;
    stage.style.setProperty("--print-w", w + "px"); stage.style.setProperty("--print-h", h + "px");
    // every word as wide as the window lets it be
    const sizes = crafts.map(({ word }) => { word.style.fontSize = "100px"; return Math.min(((W - 2 * pad) / word.firstElementChild.offsetWidth) * 100, H * 0.4); });
    const half = Math.max(...sizes) * 0.36, gap = phone ? 24 : Math.max(22, H * 0.05), tall = Math.max(...crafts.map((c) => c.text.offsetHeight));
    const above = Math.max(half, h / 2), below = above, top = from + Math.max(0, (to - from - above - below - gap - tall) / 2);
    g = { W, H, w, h, x, y: top + above - H / 2 };
    stage.style.setProperty("--word-y", top + above + "px"); stage.style.setProperty("--text-y", top + above + below + gap + "px");
    crafts.forEach((c, i) => { c.word.style.fontSize = sizes[i] + "px"; pile.forEach((p) => { p.over.children[i].style.fontSize = sizes[i] + "px"; }); });
    shown = -1;
  };

  let want = 0;
  const place = (u) => {
    const land = (k) => (k > last ? 0 : ease((u - crafts[k].from) / STEP)), words = [...crafts, 0].map((_, k) => land(k));
    crafts.forEach((c, i) => {
      const come = words[i], go = words[i + 1], a = clamp((come - 0.55) / 0.45) * (1 - clamp(go / 0.4));
      c.word.firstElementChild.style.transform = `translateY(${((1 - come) - go) * 108}%)`;
      c.text.style.opacity = a.toFixed(3); c.text.style.transform = `translateY(${((1 - come) * 22 - go * 22).toFixed(1)}px)`;
    });
    const landed = pile.map((p) => ease((u - p.from) / p.takes));
    pile.forEach((p, n) => {
      const come = landed[n];
      p.el.style.visibility = come ? "" : "hidden";
      if (!come) return;
      p.el.style.setProperty("--shade", (1 - (landed[n + 1] || 0)).toFixed(2)); // only the top one throws a shadow, or they would add up
      const x = g.x + p.side * g.w, y = mix(g.H * 0.8, p.down * g.h, come) + g.y, r = mix(p.tilt * 4, p.tilt, come);
      p.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(3)}deg)`;
      // the word stays where it is on the stage while the photo moves under it
      p.over.style.transform = `rotate(${(-r).toFixed(3)}deg) translate(${(-x).toFixed(2)}px,${(g.y - y).toFixed(2)}px)`;
      crafts.forEach((_, k) => { // a photo that has landed takes over the words of the ones after it
        p.over.children[k].style.opacity = k < p.i ? 0 : ((k === p.i ? 1 : clamp(words[k] * 2 - 1)) * (1 - clamp(words[k + 1] * 2))).toFixed(3);
      });
    });
  };

  layout();
  gsap.ticker.add(() => {
    const h = innerHeight;
    read(h);
    if (!g) return;
    const r = prints.getBoundingClientRect();
    if (r.top > h || r.bottom < 0) { if (shown >= 0 && shown !== (r.top > 0 ? 0 : LENGTH)) place((shown = r.top > 0 ? 0 : LENGTH)); if (shown >= 0) return; }
    want = clamp(-r.top / (r.height - g.H)) * LENGTH;
    // no smooth scrolling on a touch screen, so there the photos ease after the finger themselves
    const next = shown < 0 || !touch || Math.abs(want - shown) < 0.002 ? want : mix(shown, want, 0.22);
    if (next !== shown) place((shown = next));
  });
  let wait; window.addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { hold(); layout(); }, 120); });
  window.addEventListener("load", () => { hold(); layout(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(hold);
}
