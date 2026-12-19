/* ============================================================
   Theme: light and dark. The choice is saved and applied before
   first paint by the inline script in <head>. Switching sends flat
   square cells, in the colour of the theme to come, out of the
   sun / moon button until they cover the page. The theme changes
   while nothing shows, then the cells clear in the same direction.
   (Reduced motion, or a hidden tab: at once.)
   Announces "dk:theme" so canvases can recolour.
   ============================================================ */
const KEY = "dk-theme";
const META = { dark: "#080808", light: "#ffffff" };
const COVER = 660, CLEAR = 760;

export const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function paint(theme) {
  const d = document.documentElement;
  d.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META[theme]);
  try { localStorage.setItem(KEY, theme); } catch (e) {}
  window.dispatchEvent(new CustomEvent("dk:theme", { detail: { theme } }));
}

function sync(btn) {
  const light = getTheme() === "light";
  btn.setAttribute("aria-pressed", light ? "true" : "false");
  btn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
}

/* The sheet: a canvas with one pixel per cell, scaled up with hard edges. (ox, oy) is where it starts. */
function sheet(theme, ox, oy) {
  const size = innerWidth <= 768 ? 10 : 13;
  const cols = Math.ceil(innerWidth / size) + 1, rows = Math.ceil(innerHeight / size) + 1;
  const c = document.createElement("canvas");
  c.className = "cells"; c.width = cols; c.height = rows;
  c.setAttribute("aria-hidden", "true");
  Object.assign(c.style, {
    width: cols * size + "px", height: rows * size + "px",
    left: (innerWidth - cols * size) / 2 + "px", top: (innerHeight - rows * size) / 2 + "px",
  });
  const ctx = c.getContext("2d"), img = ctx.createImageData(cols, rows), px = new Uint32Array(img.data.buffer);
  const FLAT = theme === "light" ? 0xffffffff : 0xff080808;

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
    const d = Math.min(1, reach((i + 0.5 - cols / 2) * size + innerWidth / 2, (j + 0.5 - rows / 2) * size + innerHeight / 2) / far);
    // close to the button the edge is tight, so it visibly comes out of it
    due[j * cols + i] = (d + (Math.random() * 0.6 + near * 0.4) ** 1.7 * FRAY * Math.min(1, 0.12 + d * 2.4)) / (1 + FRAY);
  }
  /* Flat between the two fronts: on is where covering has got to, off where clearing has. */
  const draw = (on, off) => {
    for (let i = 0; i < due.length; i++) px[i] = (on >= 1 || due[i] < on) && off < 1 && due[i] >= off ? FLAT : 0;
    ctx.putImageData(img, 0, 0);
  };
  return { canvas: c, draw };
}

/* Runs fn(0..1). A slow frame holds the motion back instead of skipping it. */
const run = (ms, ease, fn) => new Promise((ok) => {
  let t = 0, last = 0, done = false;
  const end = () => { if (done) return; done = true; clearTimeout(late); fn(1); ok(); };
  const late = setTimeout(end, ms + 1500); // never leave the page covered
  const step = (now) => {
    if (done) return;
    t += last ? Math.min(34, now - last) : 0; last = now;
    if (t >= ms) return end();
    fn(ease(t / ms)); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});
const frame = () => new Promise((ok) => { const id = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(id); ok(); }); });

async function change(next, swap, x, y) {
  const s = sheet(next, x, y), root = document.documentElement;
  s.draw(0, 0); document.body.appendChild(s.canvas);
  try {
    await run(COVER, (p) => p ** 1.35, (p) => s.draw(p, 0));
    await frame(); // the full sheet is on screen
    root.classList.add("is-swapping"); // colours jump now, rather than fade in behind the cells
    swap();
    await frame(); await frame();
    root.classList.remove("is-swapping");
    await run(CLEAR, (p) => 1 - (1 - p) ** 1.5, (p) => s.draw(1, p));
  } finally { root.classList.remove("is-swapping"); s.canvas.remove(); }
}

export function initTheme({ reduced = false } = {}) {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  sync(btn);
  let busy = false;
  btn.addEventListener("click", async () => {
    if (busy) return;
    const next = getTheme() === "light" ? "dark" : "light", swap = () => { paint(next); sync(btn); };
    if (reduced || document.hidden) { swap(); return; }
    busy = true;
    const r = btn.getBoundingClientRect();
    try { await change(next, swap, r.left + r.width / 2, r.top + r.height / 2); }
    finally { if (getTheme() !== next) swap(); busy = false; }
  });
}
