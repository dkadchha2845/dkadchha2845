/* ============================================================
   00 · BOOT: a tape that tunes in, then an aperture that opens.

   Full run (first visit of the session, ~2.9s):
     snow + tracking roll + OSD counter -> the picture locks to a
     red signal field -> the DK. mark is traced, then filled ->
     a six-blade aperture opens from the centre onto the page.
   Return visits in the same session: the field and the filled
   mark, then the aperture (~0.9s). Reduced motion: no boot.

   irisTo(url): the same aperture in reverse, for leaving the
   page (to /archive); it closes over the page, then navigates.

   Every exit is also on a wall clock, so a throttled rAF can
   never leave the page covered.
   ============================================================ */
const EASE_IO = "expo.inOut";

const CLIP_OK = typeof CSS !== "undefined" && CSS.supports && CSS.supports("clip-path", 'path(evenodd, "M0 0H1V1Z")');

function hexPath(cx, cy, r, rot) {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = rot + (Math.PI / 3) * i;
    d += (i ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r).toFixed(1);
  }
  return d + "Z";
}
/* the whole screen minus a hexagonal hole (even-odd) */
function holeClip(r, rot) {
  const W = innerWidth, H = innerHeight;
  return `path(evenodd, "M0 0H${W}V${H}H0Z ${hexPath(W / 2, H / 2, r, rot)}")`;
}
/* only a hexagon (used to close over the page) */
function hexClip(cx, cy, r, rot) {
  return `path("${hexPath(cx, cy, r, rot)}")`;
}

/* TV snow on a tiny canvas, scaled up with pixelated rendering */
function startSnow(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};
  const w = 180, h = 110;
  canvas.width = w; canvas.height = h;
  const img = ctx.createImageData(w, h);
  const buf = new Uint32Array(img.data.buffer);
  let raf = 0, last = 0, alive = true;
  const draw = (t) => {
    if (!alive) return;
    raf = requestAnimationFrame(draw);
    if (t - last < 42) return; // ~24 fps, like tape
    last = t;
    for (let i = 0; i < buf.length; i++) {
      const v = (Math.random() * 255) | 0;
      buf[i] = 0xff000000 | (v << 16) | (v << 8) | v;
    }
    // a darker tracking band drifting down
    const band = ((t / 18) % (h + 30)) - 15;
    for (let y = Math.max(0, band | 0); y < Math.min(h, (band | 0) + 9); y++) {
      for (let x = 0; x < w; x++) buf[y * w + x] &= 0xff3f3f3f;
    }
    ctx.putImageData(img, 0, 0);
  };
  raf = requestAnimationFrame(draw);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

function timecode(sec) {
  const f = Math.floor((sec % 1) * 25);
  const s = Math.floor(sec) % 60;
  const m = Math.floor(sec / 60) % 60;
  const p = (n) => String(n).padStart(2, "0");
  return `SP 00:${p(m)}:${p(s)}:${p(f)}`;
}

export function runBoot({ reduced = false, onOpen = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot");
  const d = document.documentElement;
  let opened = false, done = false;
  const open = () => { if (opened) return; opened = true; onOpen(); };
  const finish = () => {
    if (done) return;
    done = true;
    open();
    stopSnow();
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  };
  let stopSnow = () => {};

  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }

  const rebooted = d.classList.contains("is-rebooted");
  const field = boot.querySelector(".boot__field");
  const trace = boot.querySelector(".boot__trace");
  const sub = boot.querySelector(".boot__sub");
  const osd = boot.querySelector(".boot__osd");
  const mark = boot.querySelector(".boot__mark");
  const snow = document.getElementById("bootSnow");
  const countEl = document.getElementById("bootCount");
  const stateEl = document.getElementById("bootState");
  const tcEl = document.getElementById("bootTc");
  const ticksEl = document.getElementById("bootTicks");
  const diag = Math.hypot(innerWidth, innerHeight) * 0.62;

  /* the aperture: a hexagonal hole that opens and turns */
  const aperture = (tl, at, dur) => {
    const ap = { r: 0, rot: 0 };
    if (CLIP_OK) {
      tl.to(ap, {
        r: diag, rot: Math.PI / 3, duration: dur, ease: EASE_IO,
        onUpdate: () => { boot.style.clipPath = holeClip(ap.r, ap.rot); },
      }, at);
    } else {
      tl.to(boot, { opacity: 0, duration: dur * 0.6, ease: "power2.inOut" }, at + dur * 0.2);
    }
    tl.to(mark, { scale: 1.18, opacity: 0, duration: dur * 0.7, ease: "power2.in" }, at);
  };

  if (rebooted) {
    const tl = gsap.timeline({ onComplete: finish });
    tl.set(sub, { opacity: 1 });
    tl.add(open, 0.25);
    aperture(tl, 0.18, 0.85);
    setTimeout(finish, 2200);
    return;
  }

  /* ---- full boot ---- */
  stopSnow = startSnow(snow);
  if (ticksEl) ticksEl.innerHTML = "<i></i>".repeat(48);
  const ticks = ticksEl ? [...ticksEl.children] : [];
  const prog = { v: 0 };
  const t0 = performance.now();
  const setProgress = () => {
    const v = Math.round(prog.v);
    if (countEl) countEl.textContent = String(v).padStart(3, "0");
    if (tcEl) tcEl.textContent = timecode((performance.now() - t0) / 1000);
    const n = Math.round((v / 100) * ticks.length);
    ticks.forEach((t, i) => { t.className = i < n - 1 ? "on" : i === n - 1 ? "head" : ""; });
  };

  const tl = gsap.timeline({ onComplete: finish });
  tl.to(prog, { v: 100, duration: 1.55, ease: "power1.inOut", onUpdate: setProgress }, 0.05)
    .call(() => { if (stateEl) stateEl.textContent = "Tracking"; }, null, 0.45)
    // tune in: the picture jumps a few times, then locks
    .to(field, { opacity: 1, duration: 0.05 }, 0.7)
    .to(field, { x: -26, duration: 0.05, ease: "steps(1)" }, 0.75)
    .to(field, { x: 14, opacity: 0.6, duration: 0.05, ease: "steps(1)" }, 0.8)
    .to(field, { x: 0, opacity: 1, duration: 0.05, ease: "steps(1)" }, 0.86)
    .to(snow, { opacity: 0.1, duration: 0.35, ease: "power2.out" }, 0.72)
    .call(() => { if (stateEl) stateEl.textContent = "Signal locked"; }, null, 0.88)
    // the mark: traced, then filled
    .to(trace, { strokeDashoffset: 0, duration: 0.95, ease: "power2.inOut" }, 0.86)
    .to(trace, { fillOpacity: 1, strokeOpacity: 0, duration: 0.35, ease: "power2.out" }, 1.6)
    .fromTo(sub, { opacity: 0, letterSpacing: "0.6em" }, { opacity: 1, letterSpacing: "0.3em", duration: 0.6, ease: "expo.out" }, 1.55)
    .to(osd, { opacity: 0, duration: 0.25 }, 2.05)
    .to(snow, { opacity: 0, duration: 0.2 }, 2.05)
    .add(open, 2.15);
  aperture(tl, 2.08, 0.9);

  /* wall clock: never leave the page covered */
  setTimeout(finish, 4800);
}

/* Leave the page through the aperture (closing over it), then go. */
export function irisTo(url, { reduced = false, from } = {}) {
  const iris = document.getElementById("iris");
  let gone = false;
  const go = () => { if (gone) return; gone = true; window.location.href = url; };
  if (!iris || reduced || !window.gsap || !CLIP_OK) { go(); return; }
  const field = iris.querySelector(".iris__field");
  const label = iris.querySelector(".iris__label");
  const cx = from ? from.x : innerWidth / 2;
  const cy = from ? from.y : innerHeight / 2;
  const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.25;
  const ap = { r: 0, rot: 0 };
  iris.classList.add("is-active");
  field.style.clipPath = hexClip(cx, cy, 0, 0);
  gsap.timeline()
    .to(ap, { r: R, rot: -Math.PI / 3, duration: 0.75, ease: EASE_IO, onUpdate: () => { field.style.clipPath = hexClip(cx, cy, ap.r, ap.rot); } }, 0)
    .to(label, { opacity: 1, duration: 0.25 }, 0.5)
    .call(go, null, 0.95);
  setTimeout(go, 1500);
  // back/forward cache: never come back to a covered page
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    iris.classList.remove("is-active");
    field.style.clipPath = "";
    gsap.set(label, { opacity: 0 });
  }, { once: true });
}
