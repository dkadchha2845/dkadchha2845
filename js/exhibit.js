/* ============================================================
   The exhibition: all sixty photographs, inside the page.

   A tall block (#exhibit) holds a stage one screen high that stays
   put while you scroll through the block (position: sticky, as the
   Lenis guide recommends), and while it stays, the scroll is what
   moves the photographs. Three views; the pill at the foot of the
   stage switches between them:

     SURF     surf-wave (src/islands/surf.tsx): the photos on one 3D
              wave with depth blur. Its View settings are saved per
              viewer; it starts on the sweep path, blur on at 0.5.
     ORBIT    a great wheel of photos with its top at the middle of the
              screen; pinch, ctrl + wheel, +/- or a double click zoom
              out to the whole wheel.
     SCATTER  js/phantom-gallery.js: an endless grid that bends away
              at the edges; drag or throw it, hold to zoom out.

   In every view the page scroll moves the photos, a sideways drag or
   swipe moves them by hand, and a click opens the photo viewer
   (js/main.js). The stage opens out of a framed window as it comes
   up. A view only exists while the stage is near the screen.

   Scroll: one Lenis instance driven by GSAP's ticker, ScrollTrigger
   updated on its scroll event (js/main.js). Nothing here reads the
   layout while scrolling: where the block is comes from ScrollTrigger.
   ============================================================ */
import { PHOTOS } from "./photos.js?v=2";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const N = PHOTOS.length;
const typing = (t) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/* ---------- Surf's settings, saved per viewer ---------- */
const SURF_KEY = "dk-surf";
export const SURF_START = { path: "sweep", blurOn: true, blur: 0.5, speed: 1, height: 1, slope: 1, twist: 1, density: 1 };
function loadSettings() {
  let v = {};
  try { v = JSON.parse(localStorage.getItem(SURF_KEY) || "{}") || {}; } catch (e) { v = {}; }
  const o = {};
  for (const k in SURF_START) o[k] = typeof v[k] === typeof SURF_START[k] ? v[k] : SURF_START[k];
  if (!["climb", "sweep", "orbit"].includes(o.path)) o.path = SURF_START.path;
  return o;
}
const saveSurf = (o) => { try { localStorage.setItem(SURF_KEY, JSON.stringify(o)); } catch (e) {} };
const surfProps = (o) => ({ path: o.path, blur: o.blurOn ? o.blur : 0, speed: o.speed, height: o.height, slope: o.slope, twist: o.twist, density: o.density });

/* openPhoto(i, origin): the photo viewer in js/main.js; origin is what it flies out of. */
export function initExhibit({ lenis = null, openPhoto = () => {}, viewerOpen = () => false } = {}) {
  const root = document.getElementById("exhibit");
  if (!root || !window.gsap) return;
  const $ = (s) => root.querySelector(s);
  const frame = $(".exhibit__frame"), box = $(".exhibit__views"), hud = $(".exhibit__hud");
  const modeEl = $("#exMode"), nowEl = $("#exNow"), hintEl = $("#exHint"), bar = $(".exhibit__progress i");
  const pills = [...root.querySelectorAll("[data-show]")];
  const zoomVal = $("#exZoomVal");
  const cursorEl = document.getElementById("cursor"), cursorLabel = document.getElementById("cursorLabel");
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#e52525";

  let surf = loadSettings();
  let view = "surf", live = null, near = false, onScreen = false, holding = false;

  /* ---------- shared bits ---------- */
  const setCount = (i) => { if (i >= 0 && nowEl) nowEl.textContent = PHOTOS[i].num; }; // (the counter is gone from the page; kept for the hover)
  const cursor = (label) => {
    if (!FINE || !cursorEl) return;
    if (label) { cursorLabel.textContent = label.charAt(0) + label.slice(1).toLowerCase(); cursorEl.classList.add("is-label"); } // "View", "Drag": sentence case, like every label
    else cursorEl.classList.remove("is-label");
  };
  const showZoom = (z) => { if (zoomVal) zoomVal.textContent = Math.round(z * 100) + "%"; };
  // what the viewer flies out of: the photo itself, or a stand-in with the photo's shape for a tile that crops it
  const open = (i, el) => {
    if (i < 0 || i >= N) return;
    const p = PHOTOS[i];
    const origin = el && el.tagName === "IMG" ? el : el ? {
      getBoundingClientRect: () => el.getBoundingClientRect(),
      naturalWidth: Math.round(p.ratio * 1000), naturalHeight: 1000, src: p.thumb, currentSrc: p.thumb,
    } : null;
    cursor(null);
    openPhoto(i, origin);
  };

  /* ================= SURF ================= */
  const surfItems = PHOTOS.map((p) => ({ src: p.thumb, alt: `Photograph ${p.num}${p.cap ? ", " + p.cap : ""}`, aspect: p.ratio }));
  let surfModule = null;
  const loadSurf = () => surfModule ? Promise.resolve(surfModule) : import("./islands/surf.js?v=3").then((m) => (surfModule = m));
  // fetch the wave's code while the page is idle, so arriving at the stage only has to draw it
  addEventListener("load", () => (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => loadSurf().catch(() => {}), { timeout: 4000 }), { once: true });
  const SURF = {
    label: "Surf", hint: "Scroll or drag to ride the wave", native: true,
    mount(host) {
      const el = document.createElement("div");
      el.className = "exhibit__view exhibit__view--surf";
      el.innerHTML = '<div class="exhibit__surf"></div>';
      host.append(el);
      const mountEl = el.firstChild;
      let gone = false, ctl = null, downOn = null;
      // the page scroll is handed to the wave as wheel events (see scroll below); they stop here, so Lenis never sees them
      const stop = (e) => { if (!e.isTrusted) e.stopPropagation(); };
      const down = (e) => { downOn = e.target; };
      el.addEventListener("wheel", stop);
      el.addEventListener("pointerdown", down, true);
      const enter = () => cursor("DRAG"), leave = () => cursor(null);
      el.addEventListener("pointerenter", enter); el.addEventListener("pointerleave", leave);
      loadSurf()
        .then((m) => {
          if (gone) return;
          ctl = m.mount(mountEl, {
            items: surfItems,
            settings: surfProps(surf),
            onSelect: (i) => open(i, downOn && downOn.closest && downOn.closest(".surf-wave-card") ? downOn.closest(".surf-wave-card").querySelector("img") : null),
            onHover: (i) => { if (i !== null) setCount(i); cursor(i === null ? "DRAG" : "VIEW"); },
          });
        })
        .catch(() => el.classList.add("is-failed"));
      return {
        el,
        scroll(dy) {
          const wave = mountEl.firstElementChild;
          if (wave) wave.dispatchEvent(new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true }));
        },
        settings(s) { if (ctl) ctl.set(surfProps(s)); },
        unmount() {
          gone = true;
          if (ctl) ctl.unmount();
          el.removeEventListener("wheel", stop);
          el.removeEventListener("pointerdown", down, true);
          el.removeEventListener("pointerenter", enter); el.removeEventListener("pointerleave", leave);
          el.remove();
        },
      };
    },
  };

  /* ================= ORBIT ================= */
  const ORBIT = {
    label: "Orbit", hint: "Scroll or drag to turn · pinch to see it all", zoom: true,
    mount(host) {
      const el = document.createElement("div");
      el.className = "exhibit__view exhibit__view--orbit";
      el.innerHTML = '<div class="orbit__ring" aria-hidden="true"></div>';
      const ring = el.firstChild;
      const items = PHOTOS.map((p) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "orbit__item"; b.dataset.i = p.i;
        b.setAttribute("aria-label", `Open photograph ${p.num}${p.cap ? ", " + p.cap : ""}`);
        const im = new Image();
        im.alt = ""; im.decoding = "async"; im.draggable = false;
        im.onload = () => b.classList.add("is-loaded");
        im.src = p.thumb;
        b.append(im); el.append(b);
        b._vis = true; b._h = 0;
        return b;
      });
      host.append(el);

      const s = { rot: 0, vel: 0, z: 1, tz: 1, coast: false };
      let g = null, focus = -1, hover = -1, lastDrag = 0;
      const measure = () => {
        const W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight;
        const iw = items[0].offsetWidth || 160, ih = items[0].offsetHeight || iw * 4 / 3;
        const largeR = Math.max((N * (iw + 40)) / (2 * Math.PI), H * 0.9);
        g = { W, H, iw, ih, largeR, smallR: Math.min(W, H) * 0.3, step: 360 / N, k: 180 / (Math.PI * largeR) };
        ring.style.width = ring.style.height = g.largeR * 2 + "px";
      };
      const place = () => {
        const t = (s.z - 0.3) / 0.7, R = g.smallR + (g.largeR - g.smallR) * t;
        const cx = g.W / 2, cy = g.H / 2 + g.largeR * t; // zoomed in, the top of the wheel is the middle of the stage
        let best = 0, bd = 1e9;
        for (let i = 0; i < N; i++) {
          const b = items[i], deg = i * g.step + s.rot, ad = Math.abs((((deg % 360) + 540) % 360) - 180);
          if (ad < bd) { bd = ad; best = i; }
          const vis = ad < 100 || s.z < 0.6;
          if (vis !== b._vis) { b._vis = vis; b.style.visibility = vis ? "" : "hidden"; }
          if (!vis) continue;
          const a = ((deg - 90) * Math.PI) / 180;
          const x = cx + Math.cos(a) * R - g.iw / 2, y = cy + Math.sin(a) * R - g.ih / 2;
          const f = s.z > 0.8 ? clamp(1 - ad / (g.step * 1.4), 0, 1) : 0;
          b._h += ((i === hover ? 1 : 0) - b._h) * 0.15;
          b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${deg.toFixed(2)}deg) scale(${(s.z * (1 + b._h * 0.1) + f * 0.12).toFixed(3)})`;
          b.style.zIndex = Math.round(100 - ad + b._h * 50);
        }
        ring.style.transform = `translate3d(${(cx - g.largeR).toFixed(1)}px,${(cy - g.largeR).toFixed(1)}px,0) rotate(${s.rot.toFixed(2)}deg) scale(${(R / g.largeR).toFixed(4)})`;
        const inFocus = s.z > 0.8 ? best : -1;
        if (inFocus !== focus) {
          if (items[focus]) items[focus].classList.remove("is-focus");
          focus = inFocus;
          if (items[focus]) items[focus].classList.add("is-focus");
        }
        setCount(best);
      };
      measure();
      const ro = new ResizeObserver(() => { measure(); place(); });
      ro.observe(el);

      const tick = () => {
        if (!onScreen || viewerOpen()) return;
        s.z += (s.tz - s.z) * 0.12;
        if (s.coast) { s.rot += s.vel; s.vel *= 0.94; if (Math.abs(s.vel) < 0.02) s.coast = false; }
        else if (!REDUCED) s.rot -= 0.035; // it turns slowly by itself
        place();
      };
      gsap.ticker.add(tick);
      place();

      const setZoom = (z) => { s.tz = clamp(z, 0.3, 1); showZoom(s.tz); };
      showZoom(1);

      /* drag sideways to turn (up and down is the page's: touch-action pan-y), two fingers to zoom */
      const ptrs = new Map();
      let drag = null, pinch = null;
      const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      const down = (e) => {
        if (e.button) return;
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (ptrs.size === 2) { drag = null; pinch = { d0: dist(), z0: s.tz }; return; }
        drag = { id: e.pointerId, last: e.clientX, moved: 0, vx: 0 };
        s.coast = false; s.vel = 0;
      };
      const move = (e) => {
        if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && ptrs.size === 2) { setZoom(pinch.z0 * (dist() / Math.max(1, pinch.d0))); return; }
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.last;
        drag.last = e.clientX; drag.moved += Math.abs(dx); drag.vx = dx;
        if (drag.moved > 5 && !drag.held) { drag.held = true; el.classList.add("is-dragging"); try { el.setPointerCapture(e.pointerId); } catch (err) {} }
        if (drag.held) s.rot += (dx * g.k) / s.z;
      };
      const up = (e) => {
        ptrs.delete(e.pointerId);
        if (ptrs.size < 2) pinch = null;
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        el.classList.remove("is-dragging");
        if (d.held) {
          lastDrag = performance.now();
          s.vel = clamp((d.vx * g.k * 1.6) / s.z, -3.2, 3.2);
          s.coast = !REDUCED && Math.abs(s.vel) > 0.04;
        }
      };
      const click = (e) => {
        if (performance.now() - lastDrag < 250) return;
        const b = e.target.closest(".orbit__item");
        if (b) open(+b.dataset.i, b.querySelector("img"));
      };
      const over = (e) => {
        const b = e.target.closest && e.target.closest(".orbit__item");
        hover = b ? +b.dataset.i : -1;
        cursor(b ? "VIEW" : "DRAG");
      };
      const out = () => { hover = -1; cursor(null); };
      const wheel = (e) => { // only a pinch (ctrl + wheel) is the wheel's; scrolling is the page's
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        setZoom(s.tz * (1 - e.deltaY * 0.0035));
      };
      const dbl = (e) => { if (!e.target.closest(".orbit__item")) setZoom(s.tz > 0.6 ? 0.3 : 1); };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("click", click);
      el.addEventListener("mouseover", over);
      el.addEventListener("mouseleave", out);
      el.addEventListener("wheel", wheel, { passive: false });
      el.addEventListener("dblclick", dbl);

      return {
        el,
        scroll(dy) { s.coast = false; s.rot -= dy * g.k * 1.4; },
        setZoom, zoom: () => s.tz,
        key(e) {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return false;
          const dir = e.key === "ArrowRight" ? 1 : -1;
          s.coast = false;
          gsap.to(s, { rot: (Math.round(s.rot / g.step) - dir) * g.step, duration: REDUCED ? 0.01 : 0.65, ease: "power3.out", overwrite: true });
          return true;
        },
        unmount() {
          gsap.ticker.remove(tick);
          gsap.killTweensOf(s);
          ro.disconnect();
          cursor(null);
          el.remove();
        },
      };
    },
  };

  /* ================= SCATTER ================= */
  const SCATTER = {
    label: "Scatter", hint: "Scroll or drag · hold to zoom out · click to open", zoom: true,
    mount(host) {
      const el = document.createElement("div");
      el.className = "exhibit__view exhibit__view--scatter";
      host.append(el);
      if (!window.PhantomGallery) return { el, scroll() {}, unmount() { el.remove(); } };
      const pg = window.PhantomGallery(el, {
        items: PHOTOS.map((p) => ({ thumb: p.thumb, src: p.src, title: "Frame " + p.num, tag: "/ " + N, desc: p.cap })),
        hoverColor: accent,
        pageScroll: true,
        onCenter: setCount,
        onCursor: (label) => cursor(label === "CLOSE" ? null : label),
        onZoom: showZoom,
        onOpen: (i, tile) => open(i, tile),
      });
      showZoom(pg.zoom());
      const out = () => cursor(null);
      el.addEventListener("mouseleave", out);
      return {
        el,
        scroll(dy) { pg.pan(0, -dy); },
        setZoom: (z) => pg.setZoom(z), zoom: () => pg.zoom(),
        key(e) {
          const step = pg.cell();
          if (e.key === "ArrowRight") pg.pan(-step, 0);
          else if (e.key === "ArrowLeft") pg.pan(step, 0);
          else return false;
          return true;
        },
        unmount() { el.removeEventListener("mouseleave", out); cursor(null); pg.destroy(); el.remove(); },
      };
    },
  };

  const VIEWS = { surf: SURF, orbit: ORBIT, scatter: SCATTER };

  /* ---------- switching views, in three beats (after the archive at tirthjivani.in):
     the photographs on show dim and blur away; the pill slides to the new choice, stretching as it goes;
     then the new view's photographs come in one after another, left to right, each sharpening out of a blur ---------- */
  const PICS = ".surf-wave-card img, .orbit__item, .pg-thumb";
  const MOVED = ".orbit__item"; // placed by their view's own transform: only their light and focus are animated here
  function arrive(el) {
    el.style.opacity = "0"; // until its photographs are found and held back, so none shows early
    let tries = 0;
    const go = () => {
      if (!el.isConnected) return;
      const vw = innerWidth, vh = innerHeight;
      const pics = [...el.querySelectorAll(PICS)].map((p) => [p, p.getBoundingClientRect()]).filter(([, r]) => r.width > 2 && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh);
      if (!pics.length && tries++ < 30) { requestAnimationFrame(go); return; } // the wave lays its cards out a moment after it mounts
      pics.sort((a, b) => a[1].left - b[1].left);
      pics.forEach(([p], k) => p.animate(
        p.matches(MOVED)
          ? [{ opacity: 0, filter: "blur(16px)" }, { opacity: 1, filter: "blur(0px)" }]
          : [{ opacity: 0, filter: "blur(16px)", transform: "scale(0.9)" }, { opacity: 1, filter: "blur(0px)", transform: "scale(1)" }],
        { duration: 720, delay: Math.min(k * 42, 820), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
      ));
      el.style.opacity = "";
    };
    requestAnimationFrame(go);
    setTimeout(() => { el.style.opacity = ""; }, 900); // on the wall clock too
  }
  function mountView(animate) {
    const v = VIEWS[view];
    live = v.mount(box);
    if (!live) return;
    root.dataset.view = view;
    if (animate && !REDUCED) arrive(live.el);
  }
  function dropView(animate) {
    const old = live;
    live = null;
    if (!old) return;
    if (!animate || REDUCED) { old.unmount(); return; }
    old.el.style.pointerEvents = "none";
    gsap.to(old.el, { opacity: 0, scale: 0.97, filter: "blur(16px)", duration: 0.36, ease: "power2.in" });
    setTimeout(() => old.unmount(), 400); // on the wall clock, never only on a tween's end
  }
  // the pill behind the chosen view: it stretches over both, then lets go of the old one
  const thumb = root.querySelector(".exhibit__thumb");
  const placeThumb = (animate) => {
    const b = pills.find((p) => p.dataset.show === view);
    if (!thumb || !b || !b.offsetWidth) return;
    const x = b.offsetLeft, w = b.offsetWidth;
    gsap.killTweensOf(thumb);
    if (!animate || REDUCED) { gsap.set(thumb, { x, width: w }); return; }
    const from = gsap.getProperty(thumb, "x"), fw = parseFloat(thumb.style.width) || w;
    gsap.timeline()
      .to(thumb, { x: Math.min(from, x), width: Math.max(from + fw, x + w) - Math.min(from, x), duration: 0.2, ease: "power2.out" })
      .to(thumb, { x, width: w, duration: 0.55, ease: "expo.out" });
  };
  placeThumb(false);
  if (document.fonts) document.fonts.ready.then(() => placeThumb(false));
  addEventListener("resize", () => placeThumb(false));
  let pending = 0;
  function show(next) {
    if (!VIEWS[next] || next === view) return;
    dropView(true);
    view = next;
    pills.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.show === view)));
    placeThumb(true);
    modeEl.textContent = VIEWS[view].label;
    hintEl.textContent = VIEWS[view].hint;
    if (!REDUCED) gsap.fromTo([modeEl, hintEl], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", clearProps: "transform" });
    root.dataset.view = view;
    closeSettings();
    clearTimeout(pending);
    if (near) pending = setTimeout(() => { if (near && !live) mountView(true); }, REDUCED ? 0 : 320); // after the old one has gone
  }
  pills.forEach((b) => b.addEventListener("click", () => show(b.dataset.show)));

  /* ---------- only while near: a view costs nothing when the stage is far away ---------- */
  // ScrollTrigger, not an IntersectionObserver: it checks again whenever the layout settles (pins above, a reload half way down)
  let dropTimer = 0;
  let warm = false; // every view shows the same sixty small photographs: fetch them all once, quietly, as the stage comes near
  const warmUp = () => { if (warm) return; warm = true; (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => PHOTOS.forEach((p) => { const im = new Image(); im.decoding = "async"; im.src = p.thumb; })); };
  const setNear = (on) => {
    near = on;
    if (near) warmUp();
    clearTimeout(dropTimer);
    if (near && !live) mountView(false);
    else if (!near && live) dropTimer = setTimeout(() => { if (!near) dropView(false); }, 1200);
  };
  ScrollTrigger.create({ trigger: root, start: "top 160%", end: "bottom -60%", onToggle: (st) => setNear(st.isActive), onRefresh: (st) => { const y = st.scroll(), on = y >= st.start && y <= st.end; if (on !== near) setNear(on); } });

  /* ---------- the page scroll moves the photos ---------- */
  const wheel = { t: -1e9, over: false };
  addEventListener("wheel", (e) => {
    if (!e.isTrusted) return;
    wheel.t = performance.now();
    wheel.over = !!(live && live.el.contains(e.target));
  }, { capture: true, passive: true });
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY, dy = y - lastY;
    lastY = y;
    if (!dy || !onScreen || !live || viewerOpen()) return;
    // Surf rides on a real wheel over it by itself; anything else (touch, keys, the scrollbar, a wheel elsewhere) is handed over
    if (VIEWS[view].native && wheel.over && performance.now() - wheel.t < 160) return;
    live.scroll(clamp(dy, -400, 400));
  };
  if (lenis) lenis.on("scroll", onScroll);
  else addEventListener("scroll", onScroll, { passive: true });

  ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top", onToggle: (st) => { onScreen = st.isActive; if (!onScreen) cursor(null); }, onRefresh: (st) => { const y = st.scroll(); onScreen = y >= st.start && y <= st.end; } });
  ScrollTrigger.create({
    trigger: root, start: "top top", end: "bottom bottom",
    onToggle: (st) => { holding = st.isActive; root.classList.toggle("is-holding", holding); },
    onUpdate: (st) => { if (bar) bar.style.transform = `scaleX(${st.progress.toFixed(4)})`; },
  });

  /* ---------- coming up: the stage opens out of a framed window; going: it sinks back a little ---------- */
  if (!REDUCED) {
    gsap.timeline({ scrollTrigger: { trigger: root, start: "top bottom", end: "top top", scrub: 0.6 } })
      .fromTo(frame, { clipPath: "inset(13% 7% 13% 7% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power1.inOut", duration: 1 }, 0)
      .fromTo(box, { scale: 1.16 }, { scale: 1, ease: "power2.out", duration: 1 }, 0)
      .fromTo(hud, { autoAlpha: 0 }, { autoAlpha: 1, ease: "none", duration: 0.25 }, 0.75);
    gsap.fromTo(frame, { scale: 1 }, { scale: 0.94, ease: "none", scrollTrigger: { trigger: root, start: "bottom bottom", end: "bottom top", scrub: 0.6 } });
  }

  /* ---------- zoom (Orbit, Scatter) ---------- */
  $("#exZoomIn").addEventListener("click", () => live && live.setZoom && live.setZoom(live.zoom() + 0.2));
  $("#exZoomOut").addEventListener("click", () => live && live.setZoom && live.setZoom(live.zoom() - 0.2));

  /* ---------- keys: left and right while the stage is held on screen ---------- */
  addEventListener("keydown", (e) => {
    if (!holding || !live || !live.key || viewerOpen() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    if (live.key(e)) e.preventDefault();
  });

  /* ---------- View settings (Surf) ---------- */
  const panel = $("#exSettingsPanel"), toggle = $("#exSettingsBtn");
  const f = {
    blurOn: $("#exBlurOn"), blur: $("#exBlur"), speed: $("#exSpeed"), height: $("#exHeight"),
    slope: $("#exSlope"), twist: $("#exTwist"), density: $("#exDensity"),
  };
  const paths = [...root.querySelectorAll('input[name="exPath"]')];
  const outs = {};
  ["blur", "speed", "height", "slope", "twist", "density"].forEach((k) => (outs[k] = $(`#${f[k].id}Val`)));
  function paint() {
    paths.forEach((r) => (r.checked = r.value === surf.path));
    f.blurOn.checked = surf.blurOn;
    for (const k in outs) { f[k].value = surf[k]; outs[k].textContent = Number(surf[k]).toFixed(1); }
    f.blur.disabled = !surf.blurOn;
    root.querySelector(".exhibit__set--blur").classList.toggle("is-off", !surf.blurOn);
  }
  function read() {
    const n = (k) => parseFloat(f[k].value);
    surf = {
      path: (paths.find((r) => r.checked) || {}).value || "sweep", blurOn: f.blurOn.checked,
      blur: n("blur"), speed: n("speed"), height: n("height"), slope: n("slope"), twist: n("twist"), density: n("density"),
    };
    saveSurf(surf);
    paint();
    if (live && live.settings) live.settings(surf);
  }
  panel.addEventListener("input", read);
  $("#exReset").addEventListener("click", () => { surf = { ...SURF_START }; saveSurf(surf); paint(); if (live && live.settings) live.settings(surf); });
  function closeSettings() {
    if (panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = panel.hidden;
    panel.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
  });
  document.addEventListener("click", (e) => { if (!panel.hidden && !panel.contains(e.target) && e.target !== toggle) closeSettings(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { closeSettings(); toggle.focus(); } });
  paint();

  /* the old address of the exhibition (/archive) comes here: start at the stage */
  if (location.hash === "#exhibit") {
    addEventListener("load", () => setTimeout(() => {
      const y = root.getBoundingClientRect().top + scrollY;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
    }, 60), { once: true });
  }
}
