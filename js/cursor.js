/* ============================================================
   The cursor and the click.

   With a mouse or trackpad the dot is the pointer: the system arrow
   is hidden and the dot sits exactly where the mouse is. Beside it a
   small badge says what a press will do there:
     ↗  a page somewhere else        →  a part of this page
     ✉  email                        ▤  the resume (PDF)
     ☀ / ☾  the theme it switches to  ♪  the music
     ×  close or go back             ←  →  previous, next
     +  open a project               ✥  the name, to pull about
   Plain buttons just make the dot bigger. Over the work and the
   photographs the dot opens into a word (View, Open, Drag): those are
   set by the parts themselves (js/main.js, js/exhibit.js) through the
   .is-label class, or by a data-hover-label on an element.
   A data-cursor="<icon>" (or "none") on an element picks its badge.

   A press squashes the dot. A click, or a tap on a touch screen,
   throws out a small burst of the hero's characters, in the red and
   the ink of the page, that fall away in half a second. None of it
   with reduced motion (the dot stays, without the burst).
   ============================================================ */
import { getTheme } from "./theme.js?v=9";

const ICONS = {
  out: "M7 17 17 7M8.5 7H17v8.5",
  go: "M4 12h15M13 6l6 6-6 6",
  mail: "M3.5 6.5h17v11h-17zM3.5 7.5l8.5 6 8.5-6",
  doc: "M7 3.5h7l4 4v13H7zM14 3.5v4h4M9.5 13h6M9.5 16.5h6",
  sun: "M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5",
  moon: "M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z",
  note: "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  menu: "M4.5 9h15M4.5 15h15",
  left: "M14.5 6l-6 6 6 6",
  right: "M9.5 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  move: "M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5",
  drag: "M4 12h16M4 12l3-3M4 12l3 3M20 12l-3-3M20 12l-3 3",
};
const PRESSABLE = 'a[href], button, [role="button"], input, label[for], summary, [data-cursor], [data-hover-label]';

function iconFor(el) {
  const own = el.dataset.cursor;
  if (own) return own === "none" ? null : own;
  const id = el.id, aria = el.getAttribute("aria-label") || "";
  if (id === "themeToggle") return getTheme() === "dark" ? "sun" : "moon";
  if (id === "soundToggle" || id === "playerPill" || id === "trackPlay" || el.classList.contains("player__track")) return "note";
  if (id === "navToggle") return document.documentElement.classList.contains("is-menu-open") ? "close" : "menu";
  if (/^(close|back)/i.test(aria) || id === "glassClose") return "close";
  if (/prev/i.test(id) || /^previous/i.test(aria)) return "left";
  if (/next/i.test(id) || /^next/i.test(aria)) return "right";
  if (id === "exZoomIn") return "plus";
  if (id === "exZoomOut") return "minus";
  if (el.matches('input[type="range"]')) return "drag";
  if (el.matches("[data-case]")) return "plus";
  if (el.tagName === "A") {
    const href = el.getAttribute("href") || "";
    if (href.startsWith("mailto:")) return "mail";
    if (/\.pdf($|[?#])/i.test(href)) return "doc";
    if (href.startsWith("#")) return "go";
    if (el.target === "_blank" || (/^https?:/i.test(href) && !href.includes(location.host))) return "out";
    return "go";
  }
  return null;
}

/* ---- the dot ---- */
export function initCursor() {
  const cursor = document.getElementById("cursor"), label = document.getElementById("cursorLabel"), icon = document.getElementById("cursorIcon");
  if (!cursor || !label || !icon) return;
  document.documentElement.classList.add("has-cursor");
  let x = -100, y = -100, queued = false, over = null, mine = false;
  const place = () => { queued = false; cursor.style.transform = `translate3d(${x}px,${y}px,0)`; };

  const read = (target) => {
    const el = target && target.closest ? target.closest(PRESSABLE) : null;
    if (el === over) return;
    over = el;
    if (mine) { cursor.classList.remove("is-label"); mine = false; } // a word this file put up; the parts' own words stay theirs
    if (el && el.dataset.hoverLabel) {
      const w = el.dataset.hoverLabel;
      label.textContent = w.charAt(0) + w.slice(1).toLowerCase();
      cursor.classList.add("is-label"); mine = true;
    }
    const name = el ? iconFor(el) : null;
    if (name && ICONS[name]) icon.setAttribute("d", ICONS[name]);
    cursor.classList.toggle("is-icon", !!name && !mine);
    cursor.classList.toggle("is-press", !!el && !name && !mine);
  };

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    cursor.classList.remove("is-hidden");
    if (!queued) { queued = true; requestAnimationFrame(place); }
    read(e.target);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
  addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") cursor.classList.add("is-down"); }, { passive: true });
  addEventListener("pointerup", () => cursor.classList.remove("is-down"), { passive: true });
  // what a control does can change when it is used (the theme, the menu): read it again
  const again = () => { const el = over; over = null; read(el); };
  addEventListener("click", () => setTimeout(again, 30));
  addEventListener("dk:theme", again);
  cursor.classList.add("is-hidden"); // until the mouse moves
  window.__bindHover = () => {}; // content added later needs no binding: the dot reads whatever is under it
}

/* ---- the click ---- */
const CHARS = "x0S8@#=+*%";
export function initBurst({ reduced = false } = {}) {
  if (reduced) return;
  let canvas = null, ctx = null, parts = [], rings = [], raf = 0, last = 0, dpr = 1;
  const make = () => {
    canvas = document.createElement("canvas");
    canvas.className = "burst"; canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; };
    size(); addEventListener("resize", size);
  };
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rings = rings.filter((r) => (r.t += dt) < r.life);
    for (const r of rings) {
      const k = r.t / r.life;
      ctx.globalAlpha = 0.7 * (1 - k); ctx.strokeStyle = r.color; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, 4 + 30 * (1 - (1 - k) ** 3), 0, Math.PI * 2); ctx.stroke();
    }
    parts = parts.filter((p) => (p.t += dt) < p.life);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const p of parts) {
      p.vy += 900 * dt; p.vx *= Math.pow(0.18, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      const k = p.t / p.life;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = p.color; ctx.font = `700 ${p.size * (1 - 0.35 * k)}px Urbanist, ui-sans-serif, system-ui, sans-serif`;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillText(p.ch, 0, 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (parts.length || rings.length) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };
  const fire = (x, y) => {
    if (!canvas) make();
    const css = getComputedStyle(document.documentElement);
    const red = css.getPropertyValue("--accent").trim() || "#e52525", ink = css.getPropertyValue("--ink").trim() || "#fff";
    rings.push({ x, y, t: 0, life: 0.38, color: red });
    for (let i = 0, n = 13; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, v = 170 + Math.random() * 230;
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, r: (Math.random() - 0.5) * 1.2, vr: (Math.random() - 0.5) * 10,
        t: 0, life: 0.45 + Math.random() * 0.3, size: 12 + Math.random() * 9,
        ch: CHARS[(Math.random() * CHARS.length) | 0], color: Math.random() < 0.62 ? red : ink,
      });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  // a click or a tap: down and up close together, in time and place (a drag or a scroll is neither)
  let down = null;
  addEventListener("pointerdown", (e) => { down = e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; }, { passive: true });
  addEventListener("pointerup", (e) => {
    if (!down) return;
    const near = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && performance.now() - down.t < 600;
    down = null;
    if (near) fire(e.clientX, e.clientY);
  }, { passive: true });
  addEventListener("pointercancel", () => { down = null; });
}
