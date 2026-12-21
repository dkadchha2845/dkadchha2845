/* ============================================================
   Theme: the site opens in dark; light is there for whoever picks it.
   The choice is saved and applied before first paint by the inline
   script in <head>. Switching lets the new
   theme out of the sun / moon button in flat square cells: the page
   in its new colours is already there, and each cell that the front
   reaches shows it. Nothing ever covers the page.
   (A view transition, cut to the cells. Reduced motion, a hidden tab
   or a browser without view transitions: at once.)
   Announces "dk:theme" so canvases can recolour.
   ============================================================ */
const KEY = "dk-theme-3"; // also in <head>. "dk-theme" and "dk-theme-2" were saved under earlier starts: not read any more
const META = { dark: "#080808", light: "#ffffff" };
const SPREAD = 1050;

export const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

const bar = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META[getTheme()]); // the browser's own bar

function paint(theme) {
  document.documentElement.dataset.theme = theme;
  bar();
  try { localStorage.setItem(KEY, theme); } catch (e) {}
  window.dispatchEvent(new CustomEvent("dk:theme", { detail: { theme } }));
}

function sync(btn) {
  const light = getTheme() === "light";
  btn.setAttribute("aria-pressed", light ? "true" : "false");
  btn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
}

/* The cells that a front from (ox, oy) has reached at k, 0..1, as a CSS path(). */
function cells(ox, oy) {
  const size = innerWidth <= 768 ? 10 : 13, cols = Math.ceil(innerWidth / size), rows = Math.ceil(innerHeight / size);

  // When the front reaches each cell, 0..1: an oval that leans towards the far corner, with a
  // frayed edge. The fray is mostly chance, partly neighbourhood, so cells go in clumps.
  const FRAY = 0.36, SQUASH = 0.84, due = new Float32Array(cols * rows);
  const gw = Math.ceil(cols / 3) + 2, gh = Math.ceil(rows / 3) + 2;
  const patch = Float32Array.from({ length: gw * gh }, Math.random), soft = (t) => t * t * (3 - 2 * t);
  const lean = Math.atan2(innerHeight / 2 - oy, innerWidth / 2 - ox), cos = Math.cos(lean), sin = Math.sin(lean);
  const reach = (x, y) => Math.hypot((x - ox) * cos + (y - oy) * sin, ((y - oy) * cos - (x - ox) * sin) / SQUASH);
  const far = Math.max(reach(0, 0), reach(innerWidth, 0), reach(0, innerHeight), reach(innerWidth, innerHeight));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i / 3, y = j / 3, a = x | 0, b = y | 0, u = soft(x - a), v = soft(y - b), k = b * gw + a;
    const near = (patch[k] * (1 - u) + patch[k + 1] * u) * (1 - v) + (patch[k + gw] * (1 - u) + patch[k + gw + 1] * u) * v;
    const d = Math.min(1, reach((i + 0.5) * size, (j + 0.5) * size) / far);
    // close to the button the edge is tight, so it visibly comes out of it
    due[j * cols + i] = (d + (Math.random() * 0.6 + near * 0.4) ** 1.7 * FRAY * Math.min(1, 0.12 + d * 2.4)) / (1 + FRAY);
  }
  return (k) => {
    let path = "";
    for (let j = 0; j < rows; j++) for (let i = 0, from = -1; i <= cols; i++) { // one box per run of cells
      const lit = i < cols && due[j * cols + i] < k;
      if (lit && from < 0) from = i;
      else if (!lit && from >= 0) { path += `M${from * size} ${j * size}H${i * size}V${(j + 1) * size}H${from * size}Z`; from = -1; }
    }
    return `path("${path || "M0 0Z"}")`;
  };
}

/* Runs fn(0..1). A slow frame holds the motion back instead of skipping it. */
const run = (ms, ease, fn) => new Promise((ok) => {
  let t = 0, last = 0, done = false;
  const end = () => { if (done) return; done = true; clearTimeout(late); fn(1); ok(); };
  const late = setTimeout(end, ms + 1500); // never leave the page half way
  const step = (now) => {
    if (done) return;
    t += last ? Math.min(34, now - last) : 0; last = now;
    if (t >= ms) return end();
    fn(ease(t / ms)); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

let front = null; // the one style rule that cuts the new page to its cells
async function change(swap, x, y) {
  if (!front) {
    const sheet = document.head.appendChild(document.createElement("style")).sheet;
    sheet.insertRule("::view-transition-new(root) { clip-path: path('M0 0Z'); }");
    front = sheet.cssRules[0].style;
  }
  const root = document.documentElement, shape = cells(x, y);
  front.clipPath = shape(0);
  root.classList.add("is-swapping"); // the new page is in its final colours from the start, not fading into them
  const view = document.startViewTransition(swap);
  try {
    await view.ready;
    root.animate({ opacity: [1, 1] }, { duration: SPREAD + 4000, pseudoElement: "::view-transition-new(root)" }); // holds the view open
    await run(SPREAD, (p) => 0.6 * p + 0.4 * p * p * (3 - 2 * p), (p) => { front.clipPath = shape(p); });
  } catch (e) { /* the browser skipped the effect; the theme itself has changed */ }
  finally { view.skipTransition(); await view.updateCallbackDone; root.classList.remove("is-swapping"); }
}

export function initTheme({ reduced = false } = {}) {
  const btn = document.getElementById("themeToggle");
  bar();
  if (!btn) return;
  sync(btn);
  let busy = false;
  btn.addEventListener("click", async () => {
    if (busy) return;
    const next = getTheme() === "light" ? "dark" : "light", swap = () => { paint(next); sync(btn); };
    if (reduced || document.hidden || !document.startViewTransition) { swap(); return; }
    busy = true;
    const r = btn.getBoundingClientRect();
    try { await change(swap, r.left + r.width / 2, r.top + r.height / 2); }
    finally { if (getTheme() !== next) swap(); busy = false; }
  });
}
