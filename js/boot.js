/* ============================================================
   Loading screen: the DK mark, the name under it, and straight
   through the name into the page.

   The counter of one letter (the D of KADCHHA) is a hole in the
   screen. The camera goes in through it until the counter is bigger
   than the window, and the page behind it is simply there. No scroll,
   no cut. After StickyPortalReveal, driven by time instead of scroll.

   A reload in the same session holds the mark for less time.
   Reduced motion, a hidden tab or no #boot: no loading screen.
   Every exit is also on a wall clock, so a throttled tab can never
   leave the page covered.
   ============================================================ */
const WORD = "DHRUMIL KADCHHA", LETTER = 10, TRACK = -0.015; // tracking as in the hero title
const smooth = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));

/* A letter's counter (the hole inside it), in shares of the font size from its origin on the baseline:
   its middle, its edge all the way round, and a cut half way through the stroke around it. The letter is
   painted over the cut and trims it back to exactly the counter. */
function counterOf(ch, font) {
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
  const edge = [], cut = [];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), near = out(dx, dy, 0, true), far = out(dx, dy, near, false);
    edge.push([dx, dy, near / S]); cut.push([(dx * (near + far)) / 2 / S, (dy * (near + far)) / 2 / S]);
  }
  return { x: (x - S * 0.25) / S, y: (y - S * 1.1) / S, edge, cut };
}

/* The picture: draw(k) is the way in, 0..1; name is how far the name has come up. */
function portal(canvas, logo) {
  const css = getComputedStyle(document.documentElement), ground = css.getPropertyValue("--bg").trim(), ink = css.getPropertyValue("--ink").trim();
  const font = (px) => `600 ${px}px ${css.getPropertyValue("--font-display")}`;
  const g = canvas.getContext("2d"), w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);

  // letters one by one, as the hero title sets them
  g.font = font(100);
  let wide = 0;
  const letters = [...WORD].map((ch) => { const m = g.measureText(ch), at = wide; wide += m.width / 100 + TRACK + (ch === " " ? 0.07 : 0); return { ch, at, w: m.width / 100 }; });
  const cap = g.measureText("H").actualBoundingBoxAscent / 100;
  const mark = logo.getBoundingClientRect(), size = Math.min(mark.height * 0.4, (w * 0.86) / wide);
  const left = (w - (wide - TRACK) * size) / 2, base = mark.bottom + mark.height * 0.3 + cap * size;

  const hole = counterOf(WORD[LETTER], font), cx = left + (letters[LETTER].at + hole.x) * size, cy = base + hole.y * size;
  // in far enough that every edge of the window is inside the counter
  const full = Math.max(...hole.edge.map(([dx, dy, d]) => Math.min(w / 2 / Math.max(1e-6, Math.abs(dx)), h / 2 / Math.max(1e-6, Math.abs(dy))) / (d * size))) * 1.03;

  return (k, name) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    if (k >= 1) return;
    const s = full ** (k * 0.7 + smooth(k) * 0.3), m = smooth(clamp(k * 1.25)); // even speed all the way in
    const tx = cx + (w / 2 - cx) * m, ty = cy + (h / 2 - cy) * m;
    const seen = (x, y, ww, hh) => tx + (x - cx) * s < w && tx + (x + ww - cx) * s > 0 && ty + (y - cy) * s < h && ty + (y + hh - cy) * s > 0;
    if (k > 0) { // until then the ground and the mark are the page's own
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = ground; g.fillRect(0, 0, w, h);
    }
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (tx - cx * s), dpr * (ty - cy * s));
    if (k > 0) {
      g.globalCompositeOperation = "destination-out"; g.globalAlpha = clamp(k / 0.1);
      g.beginPath(); hole.cut.forEach(([x, y]) => g.lineTo(cx + x * size, cy + y * size)); g.fill();
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      if (logo.naturalWidth && seen(mark.left, mark.top, mark.width, mark.height)) { g.imageSmoothingQuality = "high"; g.drawImage(logo, mark.left, mark.top, mark.width, mark.height); }
    }
    g.globalAlpha = name; g.fillStyle = ink; g.font = font(size);
    const y = base + (1 - name) * 8;
    letters.forEach((c) => { if (seen(left + c.at * size, y - size, c.w * size, size * 1.3)) g.fillText(c.ch, left + c.at * size, y); });
    g.globalAlpha = 1;
  };
}

/* onOpen: the page starts to show. onNear: most of it does. onDone: the loading screen is gone. */
export function runBoot({ reduced = false, onOpen = () => {}, onNear = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot"), once = (fn) => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };
  const open = once(onOpen), near = once(onNear);
  let tl = null;
  const finish = once(() => {
    open(); near();
    if (tl) tl.progress(1); // cut short by the wall clock: everything goes to its place
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  });
  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }

  const logo = boot.querySelector(".boot__logo"), again = document.documentElement.classList.contains("is-rebooted");
  const play = once(() => {
    const draw = portal(boot.querySelector(".boot__view"), logo), s = { name: 0, k: 0 }, IN = again ? 0.75 : 1.15;
    const stage = [document.getElementById("webgl"), document.querySelector(".hero__content")];
    tl = gsap.timeline({ paused: true })
      .to(s, { name: 1, duration: 0.5, ease: "power2.out", onUpdate: () => draw(0, s.name) }, 0)
      .add(() => { draw(0.0001, 1); boot.classList.add("is-open"); open(); }, IN)
      .to(s, { k: 1, duration: 1.3, ease: "sine.in", onUpdate: () => draw(s.k, 1) }, IN)
      .add(near, IN + 0.95)
      // through the small opening only the field shows; the big title comes up once there is room for it
      .fromTo(stage[1], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.inOut", immediateRender: false, clearProps: "opacity" }, IN + 0.85)
      .set(stage[1], { opacity: 0 }, IN)
      // the page stands a little deeper than the name, and is still settling as the last of it goes by
      .fromTo(stage, { scale: 1.16, transformOrigin: (i, el) => `50% ${innerHeight / 2 - el.getBoundingClientRect().top}px` },
        { scale: 1, duration: 1.45, ease: "power3.out", immediateRender: false, clearProps: "transform,transformOrigin" }, IN + 0.25);
    // its own clock: while the rest of the page is still being set up, a slow frame holds the motion back instead of skipping it
    let t = 0, last = 0;
    const step = (now) => {
      t += last ? Math.min(34, now - last) / 1000 : 0; last = now;
      tl.time(t);
      if (t < tl.duration() && boot.isConnected) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  });
  (logo.decode ? logo.decode() : Promise.resolve()).then(play, play);
  setTimeout(play, 2500);   // slow network: go on with what there is
  setTimeout(finish, 7000); // wall clock
}
