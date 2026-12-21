/* ============================================================
   The hero name, to play with. Every letter is jelly on springs
   that overshoot:
   - near the pointer the letters swell, and the line spreads out
     around it so they make room for each other;
   - moving fast stretches them the way the pointer goes, tips them,
     and the ones it runs over keep jiggling after it has gone;
   - press a letter and it squashes; pull it and it stretches after
     the pointer like rubber, dragging its neighbours a little;
     let go and it snaps back and bounces;
   - a click (or a tap on a touch screen) makes the letter jump and
     sends a bounce rippling through the rest of the name.
   With a mouse or trackpad all of it; on a touch screen the tap
   (a drag there is the page scrolling). None with reduced motion.
   Each letter is a .char span (js/main.js splits the title); only
   its transform is touched.
   ============================================================ */
const K = 420, C = 12;     // spring stiffness and damping: low damping is the wobble
const GROW = 0.17;         // how much bigger the letter right at the pointer gets
const PULL = 0.55;         // how far a pulled letter can go, in its own heights (it gives less and less)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function initWobble(title, { reduced = false } = {}) {
  if (!title || reduced) return;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const all = [...title.querySelectorAll(".char")].filter((c) => c.textContent.trim()); // the name in the hero, or the DK in the nav
  if (!all.length) return;
  const L = all.map((el) => ({
    el, row: 0,                                                          // which line it stands on, as laid out
    x: 0, y: 0, sx: 1, sy: 1, r: 0, vx: 0, vy: 0, vsx: 0, vsy: 0, vr: 0, // the springs and their speeds
    cx: 0, cy: 0, w: 0, h: 0,                                            // where the letter is, untransformed
  }));
  all.forEach((el) => { el.style.transformOrigin = "50% 70%"; });
  title.style.touchAction = "pan-y"; // a tap is ours, a drag is still the page's scroll
  title.dataset.cursor = "move"; // the cursor's badge (js/cursor.js): these letters can be pulled about

  // where the letters are, without their transforms (offset boxes), against the box they are laid out in
  let box = null;
  const measure = () => {
    box = all[0].offsetParent || title;
    for (const l of L) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; l.cx = l.el.offsetLeft + l.w / 2; l.cy = l.el.offsetTop + l.h / 2; }
    const rows = []; // the two words share one line on wide screens and stand on two on narrow ones
    for (const l of L) { let r = rows.findIndex((y) => Math.abs(y - l.cy) < l.h / 2); if (r < 0) r = rows.push(l.cy) - 1; l.row = r; }
  };
  measure();
  new ResizeObserver(measure).observe(title);
  addEventListener("resize", measure);

  let px = 0, py = 0, near = false, vpx = 0, vpy = 0, lastMove = 0;   // the pointer, in the same box, and how fast it goes (px/s)
  let grab = null, gx = 0, gy = 0, moved = 0, pulled = false;                         // a pressed letter, where the press began
  let queue = [];                                                     // ripple kicks still to come: { at, l, vy, vs }
  let running = false, last = 0;

  const local = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const at = (e) => { const c = e.target.closest && e.target.closest(".char"); return c ? L.find((l) => l.el === c) : null; };

  const ripple = (from, power = 1) => { // a bounce that runs out from one letter through the others
    const now = performance.now();
    for (const l of L) {
      const d = Math.abs(l.cx - from.cx) / from.w + Math.abs(l.cy - from.cy) / from.h * 1.4;
      queue.push({ at: now + d * 55, l, vy: -l.h * (l === from ? 9 : 5.5) * power * Math.max(0.25, 1 - d * 0.07), vs: 2.4 * power });
    }
  };

  const targets = (l) => {
    let tx = 0, ty = 0, tsx = 1, tsy = 1, tr = 0;
    if (near && !grab) {
      // swell by distance to the pointer, and push the letters of the line apart around it
      const R = l.h * 0.85, f = Math.exp(-(((l.cx - px) ** 2) + ((l.cy - py) ** 2) * 0.6) / (R * R));
      tsx = tsy = 1 + GROW * f;
      const row = L.filter((o) => o.row === l.row), grow = (o) => GROW * Math.exp(-(((o.cx - px) ** 2) + ((o.cy - py) ** 2) * 0.6) / ((o.h * 0.85) ** 2)) * o.w;
      let before = 0, under = 0;
      for (const o of row) {
        const g = grow(o);
        if (o.cx < l.cx) before += g; else if (o === l) before += g / 2;
        under += g * clamp((px - (o.cx - o.w / 2)) / o.w, 0, 1); // how much of the growth lies left of the pointer
      }
      tx = before - under;
      // fast moves stretch along the motion and tip the letter
      const s = f * clamp(Math.hypot(vpx, vpy) / 2600, 0, 0.32), ax = Math.abs(vpx) / (Math.abs(vpx) + Math.abs(vpy) + 1);
      tsx *= 1 + s * ax - s * (1 - ax) * 0.5; tsy *= 1 + s * (1 - ax) - s * ax * 0.5;
      tr = clamp(vpx / 180, -14, 14) * f;
    }
    if (grab) {
      const dx = px - gx, dy = py - gy, lim = grab.h * PULL;
      const ox = lim * Math.tanh(dx / lim), oy = lim * Math.tanh(dy / lim); // rubber: it gives less the further it goes
      const d = l.row === grab.row ? Math.abs(L.indexOf(l) - L.indexOf(grab)) : 9, k = [1, 0.32, 0.1][d] || 0; // its neighbours come along a little
      tx += ox * k; ty += oy * k;
      if (l === grab) {
        const pull = Math.hypot(ox, oy) / grab.h;
        tsx = 1 + Math.abs(ox) / grab.w * 0.45 + (pull < 0.08 ? 0.16 : 0);  // squashed while it is only pressed,
        tsy = 1 + Math.abs(oy) / grab.h * 0.45 - (pull < 0.08 ? 0.22 : 0); // stretched once it is pulled
        tr = clamp(ox / grab.w * 10, -16, 16);
      }
    }
    return [tx, ty, tsx, tsy, tr];
  };

  const tick = (now) => {
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016); last = now;
    if (now - lastMove > 60) { vpx *= Math.pow(0.001, dt); vpy *= Math.pow(0.001, dt); } // the pointer has stopped
    queue = queue.filter((q) => { if (q.at > now) return true; q.l.vy += q.vy; q.l.vsy += q.vs; q.l.vsx -= q.vs * 0.6; return false; });
    let moving = queue.length > 0;
    for (const l of L) {
      const t = targets(l);
      const step = (k, v, i, near) => {
        l[v] += (K * (t[i] - l[k]) - C * l[v]) * dt; l[k] += l[v] * dt;
        if (Math.abs(t[i] - l[k]) > near || Math.abs(l[v]) > near * 6) moving = true;
      };
      step("x", "vx", 0, 0.05); step("y", "vy", 1, 0.05); step("sx", "vsx", 2, 0.001); step("sy", "vsy", 3, 0.001); step("r", "vr", 4, 0.02);
      const rest = Math.abs(l.x) < 0.01 && Math.abs(l.y) < 0.01 && Math.abs(l.sx - 1) < 0.0005 && Math.abs(l.sy - 1) < 0.0005 && Math.abs(l.r) < 0.01;
      l.el.style.transform = rest ? "" : `translate3d(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px,0) rotate(${l.r.toFixed(2)}deg) scale(${l.sx.toFixed(4)},${l.sy.toFixed(4)})`;
    }
    if (moving || near || grab) requestAnimationFrame(tick);
    else { running = false; last = 0; for (const l of L) { Object.assign(l, { x: 0, y: 0, sx: 1, sy: 1, r: 0, vx: 0, vy: 0, vsx: 0, vsy: 0, vr: 0 }); l.el.style.transform = ""; } }
  };
  const run = () => { if (!running) { running = true; requestAnimationFrame(tick); } };

  let over = null;
  if (fine) {
    title.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const [x, y] = local(e), now = performance.now(), dt = Math.max(8, now - lastMove) / 1000;
      if (lastMove && now - lastMove < 120) { vpx = vpx * 0.6 + ((x - px) / dt) * 0.4; vpy = vpy * 0.6 + ((y - py) / dt) * 0.4; }
      px = x; py = y; lastMove = now; near = true;
      if (grab) moved = Math.max(moved, Math.hypot(x - gx, y - gy));
      const l = at(e);
      if (l && l !== over && !grab) { const s = clamp(Math.hypot(vpx, vpy) / 1600, 0.3, 1.4); l.vsy -= 2.2 * s; l.vsx += 1.6 * s; l.vr += (vpx > 0 ? 40 : -40) * s; } // running over a letter sets it off
      over = l;
      run();
    });
    title.addEventListener("pointerleave", () => { if (!grab) { near = false; over = null; run(); } });
    title.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const l = at(e); if (!l) return;
      e.preventDefault(); // no text selection while pulling
      [gx, gy] = local(e); px = gx; py = gy; grab = l; moved = 0;
      title.setPointerCapture(e.pointerId);
      run();
    });
    const release = (e) => {
      if (!grab) return;
      const l = grab; grab = null;
      if (title.hasPointerCapture && title.hasPointerCapture(e.pointerId)) title.releasePointerCapture(e.pointerId);
      if (moved < 5) ripple(l, 1); // a click: jump, and the rest bounce after it
      else { l.vsy += 3; l.vsx -= 2; ripple(l, 0.45); pulled = true; setTimeout(() => (pulled = false), 400); } // let go after a pull: it snaps back, and the name shakes a little
      const r = box.getBoundingClientRect(); near = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      run();
    };
    title.addEventListener("pointerup", release);
    title.addEventListener("pointercancel", release);
    // a pull that ends on a link (the DK in the nav) is play, not a click on it
    title.addEventListener("click", (e) => { if (pulled) { e.preventDefault(); e.stopPropagation(); pulled = false; } }, true);
  }
  // touch: a tap is a jump and a ripple; anything that moves is the page scrolling
  let tap = null;
  title.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") tap = { l: at(e), x: e.clientX, y: e.clientY, t: performance.now() }; });
  title.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse" || !tap) return;
    const ok = tap.l && performance.now() - tap.t < 400 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12;
    if (ok) { ripple(tap.l, 1); run(); }
    tap = null;
  });
  title.addEventListener("pointercancel", () => { tap = null; });
}
