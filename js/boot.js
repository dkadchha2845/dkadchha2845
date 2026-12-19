/* ============================================================
   Loading screen -> hero title, as one focus pull on grainy film.

     pixel static gets finer and finer until it is film grain
     1 · the DK mark comes into focus out of a red glow. Only the mark.
     2 · the lens lets go of it: it blurs back into light, and the light
         exposes the whole frame in grainy red. Behind it the dark room
         is swapped for the page
     3 · the same light is pulled into focus again, and is now the hero
         title, cooling from red to its own ink
   At the end the title on the canvas is the title on the page, in the
   same place, so there is no cut.

   A reload in the same session skips the static and runs faster.
   Reduced motion, a hidden tab or no #boot: no loading screen.
   Without WebGL the same focus pull is done with CSS blur.
   Every exit is also on a wall clock, so a throttled tab can never
   leave the page covered.
   ============================================================ */
import { lens } from "./lens.js?v=3";

const MARK = { src: "/images/brand/dk-chrome.webp", ratio: 1332 / 1544 };

const loadImage = (src) => new Promise((ok, no) => {
  const im = new Image();
  im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
  im.onerror = no;
  im.src = src;
});
const rgb = (css) => { const m = css.match(/[\d.]+/g) || [255, 255, 255]; return [m[0] / 255, m[1] / 255, m[2] / 255]; };

/* The hero title as the page draws it: how to paint it, its box, its colour.
   null when the title is off screen (deep link, restored scroll). */
function readTitle(chars) {
  if (!chars.length) return null;
  const cs = getComputedStyle(chars[0]), size = parseFloat(cs.fontSize);
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${cs.fontWeight} 200px ${cs.fontFamily}`;
  const k = size / 200;
  const glyphs = chars.map((c) => {
    const ch = c.textContent, m = ctx.measureText(ch), r = c.getBoundingClientRect();
    return { ch, x: r.left, y: r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * k) / 2 + m.fontBoundingBoxAscent * k, w: r.width, up: m.actualBoundingBoxAscent * k };
  });
  const first = glyphs[0], last = glyphs[glyphs.length - 1];
  if (first.y - first.up < 0 || last.y > innerHeight) return null;
  const x0 = Math.min(...glyphs.map((g) => g.x)) - 8, x1 = Math.max(...glyphs.map((g) => g.x + g.w)) + 8, y0 = first.y - first.up - 8;
  return {
    box: [x0, y0, x1 - x0, last.y + 12 - y0],
    ink: rgb(cs.color),
    paint: (g) => { g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; g.fillStyle = "#000"; glyphs.forEach((c) => g.fillText(c.ch, c.x, c.y)); },
  };
}

/* chars: the letters of the hero title, already in their final place.
   onOpen: the page is becoming visible. onTitle(i, delay): show title letter i. */
export function runBoot({ reduced = false, chars = [], onOpen = () => {}, onTitle = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot");
  let opened = false, done = false, film = null;
  const open = () => { if (!opened) { opened = true; onOpen(); } };
  const finish = () => {
    if (done) return;
    done = true;
    open();
    if (film) film.destroy();
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  };
  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }

  const room = boot.querySelector(".boot__room"), logo = boot.querySelector(".boot__logo");
  const again = document.documentElement.classList.contains("is-rebooted");
  let begun = false;

  const play = (img) => {
    if (begun || done) return;
    begun = true;
    const title = readTitle(chars), all = () => chars.forEach((c, i) => onTitle(i));
    const w = Math.min(innerWidth * 0.58, innerHeight * 0.58, 500), h = w * MARK.ratio;
    film = img ? lens(boot.querySelector(".boot__lens"), { img, box: [(innerWidth - w) / 2, (innerHeight - h) / 2, w, h] }, title) : null;
    const tl = gsap.timeline({ onComplete: finish });

    if (!film) {
      tl.fromTo(logo, { opacity: 0, scale: 0.92, filter: "blur(40px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.9, ease: "power3.out" }, 0.1)
        .to(logo, { opacity: 0, scale: 1.25, filter: "blur(46px)", duration: 0.7, ease: "power2.in" }, 1.35)
        .to(room, { opacity: 0, duration: 0.6, ease: "power2.inOut" }, 1.8)
        .add(() => { open(); chars.forEach((c, i) => onTitle(i, 0)); }, 1.9)
        .fromTo(".hero__title", { filter: "blur(26px)" }, { filter: "blur(0px)", duration: 0.9, ease: "power3.out", clearProps: "filter" }, 1.9);
      return;
    }

    const s = film.state, far = Math.min(innerWidth, innerHeight) * 0.13; // the widest defocus
    Object.assign(s, { blur: far, gain: 0, scale: 0.94, sheen: -0.4 });
    tl.set(room, { autoAlpha: 0 }, 0.05); // the canvas carries the dark from here

    /* static -> grain */
    let C = 0;
    if (!again) {
      C = 0.42;
      Object.assign(s, { snow: 0.62, cell: 9 });
      tl.to(s, { cell: 1, duration: 0.95, ease: "power2.inOut" }, 0.1).to(s, { snow: 0.075, duration: 0.9, ease: "power2.inOut" }, 0.22);
    } else s.snow = 0.075;

    /* 1 · into focus */
    tl.to(s, { gain: 2.6, duration: 0.5, ease: "sine.out" }, C)
      .to(s, { blur: 0, duration: 1.15, ease: "power3.inOut" }, C + 0.12)
      .to(s, { scale: 1, duration: 1.5, ease: "power2.out" }, C)
      .to(s, { sheen: 1.7, duration: 0.95, ease: "sine.inOut" }, C + 0.95);

    /* 2 · let go: the light takes the frame */
    const B = C + 1.72, F = B + 0.86;
    tl.to(s, { blur: far, duration: 0.8, ease: "power2.in" }, B)
      .to(s, { scale: 1.3, duration: 0.95, ease: "power2.in" }, B)
      .to(s, { gain: 4.2, duration: 0.8, ease: "power2.in" }, B + 0.06)
      .to(s, { flood: 1, duration: 0.62, ease: "power2.in" }, B + 0.24)
      .to(s, { paper: document.documentElement.dataset.theme === "light" ? 1 : 0, duration: 0.35, ease: "sine.inOut" }, F - 0.2)
      .set(s, { room: 0, snow: 0 }, F + 0.02).add(open, F + 0.02);

    /* 3 · into focus again, on the title */
    tl.to(s, { swap: 1, duration: 0.3, ease: "sine.inOut" }, F - 0.12)
      .to(s, { flood: 0, duration: 0.8, ease: "sine.inOut" }, F + 0.12);
    if (title) {
      tl.fromTo(s, { breathe: 1.07 }, { breathe: 1, duration: 1.45, ease: "power3.out", immediateRender: false }, F)
        .to(s, { gain: 1.5, duration: 0.9, ease: "power2.inOut" }, F + 0.15)
        .to(s, { blur: 0, duration: 1.3, ease: "power3.inOut" }, F + 0.1)
        .to(s, { ink: 1, duration: 0.5, ease: "sine.inOut" }, F + 0.98)
        .to(s, { grain: 0, duration: 0.5, ease: "sine.in" }, F + 0.9)
        .add(all, F + 1.5)                       // same shapes, same colour, same place
        .to(s, { alpha: 0, duration: 0.14 }, F + 1.53);
    } else tl.to(s, { gain: 0, duration: 0.8, ease: "sine.inOut" }, F + 0.12).add(all, F + 0.3);
    if (again) tl.timeScale(1.3);
  };

  loadImage(MARK.src).then(play, () => play(null));
  setTimeout(() => play(null), 3000);  // slow network: go on without the film
  setTimeout(finish, 8000);            // wall clock
}
