/* ============================================================
   Loading screen: the name, big, exactly where the page has it.
   Each letter is a window onto the photographs, which keep changing
   while the letters rise in one after another and a small counter
   counts to 100. Then ink fills the letters from the bottom, the
   screen behind them lifts, and they are the page's own title.
   About two and a half seconds; one and a half on a reload in the
   same session.

   Reduced motion, a hidden tab or no #boot: no loading screen.
   Every exit is also on a wall clock, so a throttled tab can never
   leave the page covered.
   ============================================================ */
import { PHOTOS } from "./photos.js?v=2";

const PICS = 12; // how many photographs pass through the letters

/* onOpen: the page is about to show. onNear: most of it is there. onDone: the loading screen is gone. */
export function runBoot({ reduced = false, onOpen = () => {}, onNear = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot"), once = (fn) => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };
  const open = once(onOpen), near = once(onNear);
  let cycle = 0;
  const finish = once(() => {
    clearInterval(cycle);
    open(); near();
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  });
  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }
  setTimeout(finish, 6500); // wall clock

  const again = document.documentElement.classList.contains("is-rebooted");
  const count = boot.querySelector(".boot__count span"), shade = boot.querySelector(".boot__bg");

  /* the letters, over the title's own (laid out by now, still transparent). If the title is not on screen
     (a reload further down the page), the name stands in the middle instead and simply goes at the end. */
  const chars = [...document.querySelectorAll(".hero__title .char")].filter((c) => c.textContent.trim());
  const rects = chars.map((c) => c.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
  const onScreen = chars.length && top >= 0 && bottom <= innerHeight + 2;
  let dx = 0, dy = 0;
  if (chars.length && !onScreen) {
    const left = Math.min(...rects.map((r) => r.left)), right = Math.max(...rects.map((r) => r.right));
    dx = (innerWidth - (right - left)) / 2 - left; dy = (innerHeight - (bottom - top)) / 2 - top;
  }
  const name = document.createElement("div");
  name.className = "boot__name"; name.setAttribute("aria-hidden", "true");
  const cells = [], letters = chars.map((c) => {
    const css = getComputedStyle(c), cell = document.createElement("span"), l = document.createElement("span");
    cell.className = "boot__cell";
    l.className = "boot__letter"; l.textContent = c.textContent;
    l.style.cssText = `font-family:${css.fontFamily};font-weight:${css.fontWeight};letter-spacing:${css.letterSpacing}`;
    cell.append(l); name.append(cell); cells.push(cell);
    return l;
  });
  /* where each letter goes: over the title's own. The page is still settling while this runs (fonts, the handwriting,
     a phone's bars), so it is measured again before the ink and on every frame from the lift on */
  const place = (glide) => {
    chars.forEach((c, i) => {
      const r = onScreen ? c.getBoundingClientRect() : rects[i], size = getComputedStyle(c).fontSize;
      const to = { left: r.left + dx, top: r.top + dy, width: r.width, height: r.height };
      if (glide) gsap.to(cells[i], { ...to, duration: 0.35, ease: "power2.inOut", overwrite: true });
      else gsap.set(cells[i], to);
      letters[i].style.fontSize = size; letters[i].style.lineHeight = r.height + "px";
    });
  };
  place(false);
  boot.append(name);
  gsap.set(letters, { yPercent: 105 });

  // the photographs: spread through the archive, as absolute addresses (a url() in a custom property is read where it is used)
  const step = Math.max(1, Math.floor(PHOTOS.length / PICS));
  const pics = Array.from({ length: Math.min(PICS, PHOTOS.length) }, (_, i) => new URL(PHOTOS[(i * step + 3) % PHOTOS.length].thumb, location.href).href);
  const imgs = pics.map((src) => Object.assign(new Image(), { src, decoding: "async" }));
  let k = 0;
  const show = () => { letters.forEach((l, i) => l.style.setProperty("--pic", `url("${pics[(k + i * 5) % pics.length]}")`)); k++; };
  show();

  const play = once(() => {
    cycle = setInterval(show, again ? 110 : 150);
    const n = { v: 0 }, RISE = again ? 0.45 : 0.8, COUNT = again ? 0.85 : 1.75, FILL = again ? 0.75 : 1.6, LIFT = again ? 1.15 : 2.1;
    const tl = gsap.timeline({ paused: true })
      .to(letters, { yPercent: 0, duration: RISE, ease: "expo.out", stagger: again ? 0.02 : 0.045 }, 0.05)
      .to(n, { v: 100, duration: COUNT, ease: "power2.inOut", onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(2, "0"); } }, 0)
      .add(() => place(true), FILL - 0.3)
      .to(letters, { "--fill": "100%", duration: again ? 0.3 : 0.45, ease: "power2.inOut", stagger: again ? 0.012 : 0.025, onStart: () => setTimeout(() => clearInterval(cycle), 450) }, FILL)
      .add(open, LIFT) // the title is there now, under the letters
      .to(count.parentNode, { autoAlpha: 0, y: 8, duration: 0.3, ease: "power2.in" }, LIFT - 0.2)
      .to(shade, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, LIFT)
      .add(near, LIFT + 0.15)
      .to(name, { opacity: onScreen ? 1 : 0, duration: 0.3 }, LIFT + 0.2);
    // its own clock: while the rest of the page is still being set up, a slow frame holds the motion back instead of skipping it
    let t = 0, last = 0;
    const tick = (now) => {
      if (!boot.isConnected) return;
      t += last ? Math.min(34, now - last) / 1000 : 0; last = now;
      tl.time(t);
      if (onScreen && t >= LIFT - 0.05) place(false); // from the lift on the letters sit exactly on the title's
      if (t < tl.duration()) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
  });
  // wait for the first photographs, but never long
  Promise.all(imgs.slice(0, 4).map((im) => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}))).then(play);
  setTimeout(play, again ? 250 : 600);
}
