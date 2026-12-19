/* ============================================================
   The music button and the meter on its card, both drawn in dots
   like the field behind the hero title.

     grille(canvas, audio)  a round speaker grille. At rest its dots
                            spell a note; while music plays the beat
                            runs outwards through the rings in red.
                            Hovering sends one beat through it.
     meter(canvas)          a strip of dots: lows left, highs right.

   Nothing runs while nothing moves.
   ============================================================ */
const N = 11, MID = (N - 1) / 2;
const NOTE = ["..#####", "..#####", "..#...#", "..#...#", "..#...#", "###.###", "###.###"];
const dots = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const far = Math.hypot(x - MID, y - MID);
  if (far < MID + 0.45) dots.push({ x, y, far, note: NOTE[y - 2]?.[x - 2] === "#" ? 1 : 0 });
}

const colours = () => {
  const s = getComputedStyle(document.documentElement), rgb = (k) => s.getPropertyValue(k).split(",").map(Number);
  return { ink: rgb("--ink-rgb"), red: rgb("--accent-rgb"), dim: document.documentElement.dataset.theme === "light" ? 0.24 : 0.3 };
};
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const clamp = (v) => Math.max(0, Math.min(1, v));

/* Size the bitmap to the screen's real pixels; returns a context in CSS pixels. */
function fit(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(3, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

export function grille(canvas, audio, { reduced = false } = {}) {
  const ring = new Float32Array(Math.ceil(MID) + 2);
  let c = colours(), raf = 0, last = 0, playing = 0, usual = 0, tap = 0;

  function draw() {
    const { ctx, w } = fit(canvas), gap = w / (N + 2.4), edge = (w - gap * (N - 1)) / 2;
    for (const d of dots) {
      const x = edge + d.x * gap, y = edge + d.y * gap, i = Math.floor(d.far), f = d.far - i;
      const beat = reduced ? d.note * playing : ring[i] * (1 - f) + ring[i + 1] * f;
      const note = reduced ? d.note : d.note * (1 - playing);
      const red = clamp(beat * 1.25), up = clamp(Math.max(note, beat));
      const [r, g, b] = mix(c.ink, c.red, red);
      ctx.fillStyle = `rgba(${r},${g},${b},${(c.dim + (1 - c.dim) * up).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, gap * (0.2 + 0.23 * up), 0, 6.3); ctx.fill();
    }
  }
  function step(now) {
    const dt = Math.min(50, now - last || 16), ease = (ms) => 1 - Math.exp(-dt / ms);
    last = now;
    playing += ((audio.on ? 1 : 0) - playing) * ease(audio.on ? 160 : 240);
    tap = Math.max(0, tap - dt / 150);
    // what beats is the bass above its own recent average, so quiet tracks move too
    usual += (audio.bass - usual) * ease(900);
    const beat = clamp(0.14 + (audio.bass - usual) * 5 + audio.mid * 0.25) * playing;
    ring[0] += (Math.max(beat, tap > 0 ? 1 : 0) - ring[0]) * ease(24);
    for (let i = 1; i < ring.length; i++) ring[i] += (ring[i - 1] - ring[i]) * ease(58);
    const still = !audio.on && playing < 0.004 && !tap && Math.max(...ring) < 0.004;
    if (still) { playing = 0; ring.fill(0); }
    draw();
    raf = still ? 0 : requestAnimationFrame(step);
  }
  const wake = () => {
    if (reduced) { playing = audio.on ? 1 : 0; draw(); return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(step); }
  };

  const host = canvas.closest("button") || canvas;
  if (!reduced && matchMedia("(hover: hover)").matches) host.addEventListener("pointerenter", () => { tap = 1; wake(); });
  addEventListener("dk:theme", () => { c = colours(); draw(); });
  new ResizeObserver(() => { if (!raf) draw(); }).observe(canvas);
  draw();
  return { wake };
}

export function meter(canvas) {
  const GAP = 5.5;
  let c = colours(), last = null;
  function draw(levels = last) {
    last = levels;
    const { ctx, w, h } = fit(canvas);
    if (!w) return;
    const cols = Math.floor(w / GAP), rows = Math.floor(h / GAP), left = (w - (cols - 1) * GAP) / 2, dim = `rgba(${c.ink},${c.dim * 0.6})`;
    for (let i = 0; i < cols; i++) {
      const v = levels ? levels[Math.floor((i / cols) * levels.length)] * rows : 0;
      for (let j = 0; j < rows; j++) {
        const lit = clamp(v - j); // the top dot of a column grows in
        ctx.fillStyle = lit > 0.02 ? `rgba(${c.red},${0.35 + 0.65 * lit})` : dim;
        ctx.beginPath(); ctx.arc(left + i * GAP, h - GAP / 2 - j * GAP, 1.05 + 0.85 * lit, 0, 6.3); ctx.fill();
      }
    }
  }
  addEventListener("dk:theme", () => { c = colours(); draw(); });
  new ResizeObserver(() => draw()).observe(canvas);
  return { draw };
}
