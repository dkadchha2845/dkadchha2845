/* ============================================================
   Nav logo. At rest it is a still image. On hover it turns into
   the real thing: the eight chrome bars burst apart white-hot,
   snap back together, and while the pointer stays the metal is
   soft - it leans away from the cursor and the light follows it.
   Any <a data-chrome-logo> with an <img> inside. Built on first
   hover; nothing runs while it rests.
   ============================================================ */
import { foundry, loadImage, DK } from "./chrome.js?v=10";

const SRC = "/images/brand/dk-nav.webp";
const ROOM = 0.7; // space around the logo for the bars to fly into, in logo heights

function arm(link) {
  const img = link.querySelector("img");
  if (!img) return;
  let metal = null, bars = null, making = null, over = false, rest = 0, size = "";
  const canvas = document.createElement("canvas");
  canvas.className = "chrome-logo__gl";
  canvas.setAttribute("aria-hidden", "true");
  const ptr = { x: 0, y: 0, on: 0 };

  const place = () => { // the bars' home, measured from the still image
    const h = img.clientHeight, w = img.clientWidth, r = h * ROOM;
    Object.assign(canvas.style, { left: img.offsetLeft - r + "px", top: img.offsetTop - r + "px", width: w + 2 * r + "px", height: h + 2 * r + "px" });
    metal.size();
    const k = h / DK.h;
    if (!bars) bars = metal.mark(bars_tex, r, r, k);
    else bars.forEach((p) => { const s = h / p.k0; p.w *= s; p.h *= s; p.hx = r + (p.hx - p.r0) * s; p.hy = r + (p.hy - p.r0) * s; });
    bars.forEach((p) => { p.k0 = h; p.r0 = r; p.ox = p.oy = 0; p.bx = p.bx || 0; p.by = p.by || 0; p.alpha = 1; });
    size = h + "x" + w;
  };
  let bars_tex = null;
  const make = () => making || (making = loadImage(SRC).then((im) => {
    link.appendChild(canvas);
    metal = foundry(canvas, { unit: (w, h) => h * 0.62 });
    if (!metal) { canvas.remove(); return false; }
    bars_tex = metal.texture(im);
    metal.onFrame(() => {
      const h = img.clientHeight;
      bars.forEach((p) => {
        const dx = p.hx + p.w / 2 - ptr.x, dy = p.hy + p.h / 2 - ptr.y, d = Math.hypot(dx, dy) || 1;
        const push = ptr.on * Math.max(0, 1 - d / (h * 1.1)) * h * 0.075;
        p.ox += ((dx / d) * push - p.ox) * 0.16; p.oy += ((dy / d) * push - p.oy) * 0.16;
        p.x = p.hx + p.bx + p.ox; p.y = p.hy + p.by + p.oy;
      });
      metal.light.v += ((ptr.on ? (ptr.x + ptr.y * 0.45) / metal.unit() : -2) - metal.light.v) * (ptr.on ? 0.2 : 0.05);
    });
    return true;
  }, () => false));

  const enter = async (e) => {
    over = true;
    if (!(await make()) || !over) return;
    if (size !== img.clientHeight + "x" + img.clientWidth) place();
    clearTimeout(rest);
    move(e);
    metal.start();
    img.style.opacity = "0"; canvas.style.opacity = "1";
    const r = img.clientHeight * 0.34;
    gsap.killTweensOf(bars);
    gsap.timeline()
      .to(bars, { bx: (i, p) => p.dx * r, by: (i, p) => p.dy * r, melt: 0.5, heat: 0.9, duration: 0.16, ease: "power3.out", stagger: { each: 0.008, from: "random" } }, 0)
      .to(bars, { bx: 0, by: 0, duration: 0.85, ease: "elastic.out(1.1, 0.42)", stagger: { each: 0.018, from: "random" } }, 0.16)
      .to(bars, { melt: 0.075, heat: 0, duration: 0.55, ease: "power2.out" }, 0.2);
    gsap.to(ptr, { on: 1, duration: 0.4, delay: 0.3 });
  };
  const move = (e) => {
    if (!e || !e.clientX) { ptr.x = canvas.clientWidth / 2; ptr.y = canvas.clientHeight / 2; return; }
    const c = canvas.getBoundingClientRect();
    ptr.x = e.clientX - c.left; ptr.y = e.clientY - c.top;
  };
  const leave = () => {
    over = false;
    if (!metal || !bars) return;
    gsap.killTweensOf(ptr); gsap.to(ptr, { on: 0, duration: 0.25 });
    gsap.killTweensOf(bars);
    gsap.timeline()
      .to(bars, { melt: 0.36, duration: 0.14, ease: "sine.out" })
      .to(bars, { bx: 0, by: 0, melt: 0, heat: 0, duration: 0.6, ease: "expo.out" });
    clearTimeout(rest);
    rest = setTimeout(() => { if (over) return; img.style.opacity = ""; canvas.style.opacity = "0"; metal.stop(); }, 950);
  };
  link.addEventListener("pointerenter", enter);
  link.addEventListener("pointermove", move);
  link.addEventListener("pointerleave", leave);
  link.addEventListener("focus", () => { if (link.matches(":focus-visible")) enter(); });
  link.addEventListener("blur", leave);
}

if (window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll("[data-chrome-logo]").forEach(arm);
}
