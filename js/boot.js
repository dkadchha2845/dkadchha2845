/* ============================================================
   Loading screen: the DK mark, the name under it, and one camera
   move from there to the page.

   The page is in the picture from the start, only very small. Inside
   the D of KADCHHA stands another D, turned a little; inside that one
   another; and inside the last one, the page itself. The camera rolls
   and dives down the middle, and each D opens into the next, until the
   page has come up to full size and stands straight. Everything hangs
   together as one drawing, so there is no cut and no fade anywhere.

   A reload in the same session holds the mark for less time.
   Reduced motion, a hidden tab or no #boot: no loading screen.
   Every exit is also on a wall clock, so a throttled tab can never
   leave the page covered.
   ============================================================ */
const WORD = "DHRUMIL KADCHHA", LETTER = 10, TRACK = -0.015; // tracking as in the hero title
const RINGS = 3;              // letters inside the letter
const STEPS = 180, TURN = 12; // the outline is measured every 2 degrees; each letter is turned 12 of those from the last
const ROLL = (TURN / STEPS) * Math.PI * 2;
const smooth = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));

/* A letter measured from the middle of its counter (the hole inside it), in shares of the font size:
   where that middle is from the letter's origin on the baseline, and for every direction how far it is
   to the inner edge (near) and to the outer edge (far) of the stroke. */
function measure(ch, font) {
  const S = 400, c = document.createElement("canvas");
  c.width = c.height = S * 1.5;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.font = font(S); g.fillText(ch, S * 0.25, S * 1.1);
  const { data, width } = g.getImageData(0, 0, c.width, c.height);
  const ink = (x, y) => data[(Math.round(y) * width + Math.round(x)) * 4 + 3] > 127;
  let l = width, r = 0, t = width, b = 0;
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) if (ink(x, y)) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  let x = (l + r) / 2, y = (t + b) / 2;
  const out = (dx, dy, from, solid) => { let d = from; while (d < S && ink(x + dx * d, y + dy * d) !== solid) d += 0.5; return d; };
  x += (out(1, 0, 0, true) - out(-1, 0, 0, true)) / 2; y += (out(0, 1, 0, true) - out(0, -1, 0, true)) / 2;
  const near = [], far = [];
  for (let i = 0; i < STEPS; i++) {
    const a = (i / STEPS) * Math.PI * 2, n = out(Math.cos(a), Math.sin(a), 0, true);
    near.push(n / S); far.push(out(Math.cos(a), Math.sin(a), n, false) / S);
  }
  return { x: (x - S * 0.25) / S, y: (y - S * 1.1) / S, near, far };
}

/* The drawing, and where the camera is in it: draw(z, name), z from 0 (the mark) to 1 (the page). */
function drawing(canvas, logo, page) {
  const css = getComputedStyle(document.documentElement), colour = (k) => css.getPropertyValue(k).trim();
  const ground = colour("--bg"), ink = colour("--ink"), red = colour("--accent");
  const font = (px) => `600 ${px}px ${css.getPropertyValue("--font-display")}`;
  const g = canvas.getContext("2d"), w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);

  // the name, letter by letter, as the hero title sets it
  g.font = font(100);
  let wide = 0;
  const letters = [...WORD].map((ch) => { const at = wide; wide += g.measureText(ch).width / 100 + TRACK + (ch === " " ? 0.07 : 0); return { ch, at }; });
  const cap = g.measureText("H").actualBoundingBoxAscent / 100;
  const mark = logo.getBoundingClientRect(), size = Math.min(mark.height * 0.4, (w * 0.86) / wide);
  const left = (w - (wide - TRACK) * size) / 2, base = mark.bottom + mark.height * 0.3 + cap * size;

  // the letters inside it: each as big as fits in the counter of the one before, turned as it is
  const D = measure(WORD[LETTER], font), at = (i) => ((i % STEPS) + STEPS) % STEPS;
  const fit = 0.9 * Math.min(...D.near.map((n, i) => n / D.far[at(i + TURN)])), inner = Math.min(...D.near), outer = Math.min(...D.far);
  const cx = left + (letters[LETTER].at + D.x) * size, cy = base + D.y * size, em = (i) => size * fit ** i;
  // and the page inside the last: its corners stay clear of the letter, so the letter is gone before the page is home
  const side = (i) => { const a = (i / STEPS) * Math.PI * 2; return Math.min(w / 2 / Math.max(1e-6, Math.abs(Math.cos(a))), h / 2 / Math.max(1e-6, Math.abs(Math.sin(a)))); };
  const small = Math.min(...D.near.map((n, i) => (n * em(RINGS)) / side(at(i + TURN)))) / 1.28;
  const turn = ROLL * (RINGS + 1), depth = 1 / small;

  return (z, name) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    const s = depth ** z, roll = turn * smooth(z), m = smooth(clamp(z / 0.4)), tx = cx + (w / 2 - cx) * m, ty = cy + (h / 2 - cy) * m;
    const reach = Math.hypot(w / 2 + Math.abs(tx - w / 2), h / 2 + Math.abs(ty - h / 2)); // to the farthest corner of the window
    const look = (scale, angle) => { const c = Math.cos(angle) * scale * dpr, n = Math.sin(angle) * scale * dpr; g.setTransform(c, n, -n, c, tx * dpr, ty * dpr); };
    if (z > 0) {
      page(s * small, roll - turn);
      if (s * em(RINGS) * inner > reach) return; // through the last letter: only the page is left
      g.fillStyle = ground; g.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (s * size * outer < reach) { // the mark and the name, until the camera is inside the stroke of the D
      look(s, roll); g.translate(-cx, -cy);
      if (z > 0 && logo.naturalWidth) { g.imageSmoothingQuality = "high"; g.drawImage(logo, mark.left, mark.top, mark.width, mark.height); }
      g.globalAlpha = name; g.fillStyle = ink; g.font = font(size);
      letters.forEach((c) => g.fillText(c.ch, left + c.at * size, base + (1 - name) * 8));
      g.globalAlpha = 1;
    }
    if (z <= 0) return;
    for (let i = 0; i <= RINGS; i++) {
      const e = s * em(i);
      if (e * inner > reach || e < 3) continue; // already around the window, or still too small to see
      look(e / 100, roll - ROLL * i);
      if (i === RINGS) { // the window on to the page: cut half way through the stroke, and the letter over it trims it
        g.globalCompositeOperation = "destination-out"; g.beginPath();
        D.near.forEach((n, j) => { const a = (j / STEPS) * Math.PI * 2, d = (n + D.far[j]) * 50; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); });
        g.fill(); g.globalCompositeOperation = "source-over";
      }
      g.fillStyle = i % 2 ? red : ink; g.font = font(100);
      g.fillText(WORD[LETTER], -D.x * 100, -D.y * 100);
    }
  };
}

/* The page as one sheet that can be made small and turned about the middle of the window. Uses the scale and
   rotate properties, so whatever transform and transitions its parts have of their own stay as they are. */
function sheet() {
  const parts = [...document.querySelectorAll("#header, #player, #top > *")].map((el) => {
    const own = getComputedStyle(el).position === "fixed", r = own ? { left: el.offsetLeft, top: el.offsetTop } : el.getBoundingClientRect();
    return !own && (r.bottom < 1 || r.top > innerHeight - 1) ? null : { el, from: `${innerWidth / 2 - r.left}px ${innerHeight / 2 - r.top}px` };
  }).filter(Boolean);
  parts.forEach(({ el, from }) => { el.style.transformOrigin = from; el.style.willChange = "transform"; });
  return {
    set: (scale, angle) => parts.forEach(({ el }) => { el.style.scale = scale; el.style.rotate = angle + "rad"; }),
    clear: () => parts.forEach(({ el }) => { el.style.scale = el.style.rotate = el.style.transformOrigin = el.style.willChange = ""; }),
  };
}

/* onOpen: the page is about to show. onNear: it is nearly home. onDone: the loading screen is gone. */
export function runBoot({ reduced = false, onOpen = () => {}, onNear = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot"), once = (fn) => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };
  const open = once(onOpen), near = once(onNear);
  let page = null;
  const finish = once(() => {
    open(); near();
    if (page) page.clear();
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  });
  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }

  const logo = boot.querySelector(".boot__logo"), again = document.documentElement.classList.contains("is-rebooted");
  const play = once(() => {
    const draw = drawing(boot.querySelector(".boot__view"), logo, (scale, angle) => page.set(scale, angle));
    const s = { name: 0, z: 0 }, IN = again ? 0.65 : 1, DIVE = 2.3;
    const tl = gsap.timeline({ paused: true })
      .to(s, { name: 1, duration: 0.5, ease: "power2.out", onUpdate: () => draw(0, s.name) }, 0)
      .add(() => { open(); page = sheet(); draw(1e-5, 1); boot.classList.add("is-open"); }, IN)
      .to(s, { z: 1, duration: DIVE, ease: "sine.inOut", onUpdate: () => { if (page) draw(s.z, 1); } }, IN)
      .add(near, IN + DIVE * 0.8);
    // its own clock: while the rest of the page is still being set up, a slow frame holds the motion back instead of skipping it
    let t = 0, last = 0;
    const step = (now) => {
      if (!boot.isConnected) return;
      t += last ? Math.min(34, now - last) / 1000 : 0; last = now;
      tl.time(t);
      if (t < tl.duration()) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  });
  (logo.decode ? logo.decode() : Promise.resolve()).then(play, play);
  setTimeout(play, 2500);   // slow network: go on with what there is
  setTimeout(finish, 7500); // wall clock
}
