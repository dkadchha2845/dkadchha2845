/* ============================================================
   Hover for buttons, and only buttons: a camera finding focus.
   Four corner marks close in on the button, turn red once they
   have it, glide on to the next one, and tighten on a press.
   One frame for the whole page; it runs only while in use.
   (Mouse only. Reduced motion: the frame is simply there.)
   ============================================================ */
const BUTTONS = [
  ".tool", ".nav-toggle", ".contact__btn", ".glass__open", ".glass__close", ".ex-pill",
  ".case__close", ".case__next", ".lightbox__close", ".lightbox__arrow",
  ".player__key", ".player__card button:not(.player__track)", ".player__head a",
  ".archive-header__close", ".flow-settings__toggle", ".fs-reset", ".xlb__close", ".xlb__arrow",
].join(",");
const CORNER = 10, GAP = 6, WIDE = 20;

if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement;
  const frame = document.createElement("div");
  frame.className = "focus"; frame.setAttribute("aria-hidden", "true");
  frame.innerHTML = "<i></i><i></i><i></i><i></i>";
  document.body.appendChild(frame);
  const corners = [...frame.children];
  let button = null, last = null, pressed = false, gone = 0, raf = 0, then = 0;
  const at = [0, 0, 0, 0], speed = [0, 0, 0, 0]; // centre x, centre y, width, height

  function aim(el, gap) {
    const r = el.getBoundingClientRect(); // its own size, so a button that turns does not stretch the frame
    return [r.left + r.width / 2, r.top + r.height / 2, (el.offsetWidth || r.width) + gap * 2, (el.offsetHeight || r.height) + gap * 2];
  }
  function place() {
    const [x, y, w, h] = at, l = x - w / 2, t = y - h / 2, r = x + w / 2 - CORNER, b = y + h / 2 - CORNER;
    [[l, t], [r, t], [r, b], [l, b]].forEach(([cx, cy], i) => { corners[i].style.transform = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0) rotate(${i * 90}deg)`; });
  }
  function step(now) {
    const dt = Math.min(0.034, (now - then) / 1000 || 0.016); then = now;
    if (button && (!button.isConnected || !button.matches(":hover"))) set(null);
    if (!button && now - gone > 260) { raf = 0; last = null; return; }
    const el = button || last, tight = el.closest(".player__card") ? 1 : GAP;
    const to = aim(el, button ? (pressed ? tight - 3 : tight) : tight + 8);
    let off = 0;
    for (let i = 0; i < 4; i++) {
      if (reduced) at[i] = to[i];
      else for (let n = 0; n < 2; n++) { speed[i] += ((to[i] - at[i]) * 560 - speed[i] * 35) * (dt / 2); at[i] += speed[i] * (dt / 2); }
      off = Math.max(off, Math.abs(to[i] - at[i]));
    }
    frame.classList.toggle("is-locked", !!button && off < 1.5);
    place();
    raf = requestAnimationFrame(step);
  }
  function set(el) {
    if (el === button) return;
    if (el && !button && !last) { const from = aim(el, WIDE); for (let i = 0; i < 4; i++) { at[i] = from[i]; speed[i] = 0; } place(); }
    button = el; pressed = false;
    if (el) last = el; else gone = performance.now();
    frame.classList.toggle("is-on", !!el); root.classList.toggle("on-button", !!el);
    if (!raf) { then = 0; raf = requestAnimationFrame(step); }
  }
  document.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") set(e.target.closest?.(BUTTONS) || null); });
  root.addEventListener("pointerleave", () => set(null));
  addEventListener("pointerdown", () => { pressed = true; });
  addEventListener("pointerup", () => { pressed = false; });
}
