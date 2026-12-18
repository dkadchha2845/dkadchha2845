/* ============================================================
   Theme: two modes only, "Lights off" (dark) and "Lights on"
   (light). The choice is saved and applied before first paint by
   the inline script in <head>. Switching plays an aperture that
   opens from the toggle (View Transitions where supported, an
   instant swap otherwise) and announces "dk:theme" so canvases
   (the darkroom safelight, the lens) can recolour.
   ============================================================ */
const KEY = "dk-theme";
const META = { dark: "#080808", light: "#ffffff" };

export const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function paint(theme) {
  const d = document.documentElement;
  d.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META[theme]);
  try { localStorage.setItem(KEY, theme); } catch (e) {}
  window.dispatchEvent(new CustomEvent("dk:theme", { detail: { theme } }));
}

function sync(btn) {
  if (!btn) return;
  const light = getTheme() === "light";
  btn.setAttribute("aria-pressed", light ? "true" : "false");
  const state = btn.querySelector("#themeState");
  if (state) state.textContent = light ? "[On]" : "[Off]";
  const label = btn.querySelector("#themeLabel");
  if (label) label.textContent = light ? "Switch to dark theme" : "Switch to light theme";
}

export function initTheme({ reduced = false } = {}) {
  const btn = document.getElementById("themeToggle");
  sync(btn);
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    const next = getTheme() === "light" ? "dark" : "light";
    const r = btn.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2;
    const y = e.clientY || r.top + r.height / 2;
    const swap = () => { paint(next); sync(btn); };
    if (reduced || !document.startViewTransition) { swap(); return; }
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(swap);
    vt.ready.then(() => {
      // a six-sided aperture growing from the switch
      const hex = (s) => {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i + Math.PI / 6 + (s ? 0.5 : 0);
          pts.push(`${x + Math.cos(a) * s}px ${y + Math.sin(a) * s}px`);
        }
        return `polygon(${pts.join(",")})`;
      };
      document.documentElement.animate(
        { clipPath: [hex(0), hex(radius * 1.25)] },
        { duration: 750, easing: "cubic-bezier(0.76, 0, 0.24, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  });
}
