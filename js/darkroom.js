/* ============================================================
   02 · DARKROOM: the story on top of the safelight.

   The light itself is the ScrollGradientReveal component (React
   island, js/islands/darkroom.js). This file drives everything
   that sits over it, on the same scroll range (track top -> track
   bottom):
     - the lamp read-out switches on with the first glow
     - each print develops (its image comes up in the paper) in the
       order the rising light reaches it: the prints multiply
       against the light, so they are only visible where it is
     - a develop timer and a print counter
     - fast scrolling makes the prints swing on their pegs
     - at the end, two ways on: interfaces (work) and photographs
       (archive)
   Without the island (no WebGL / script blocked), a plain red
   layer fades in instead, so the chapter still reads.
   ============================================================ */
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the light reaches the prints in this order (the hill is centred at 62%)
const WINDOWS = [
  [0.42, 0.68], // print 0, far left: last
  [0.36, 0.6],
  [0.22, 0.46],
  [0.18, 0.42], // print 3, right of centre: first
  [0.3, 0.55],
  [0.55, 0.84], // the tray print: last, the finale
];

export function initDarkroom({ reduced = false } = {}) {
  const section = document.getElementById("darkroom");
  if (!section || !window.gsap || !window.ScrollTrigger) return;
  const track = section.querySelector(".darkroom__track");
  const prints = [...section.querySelectorAll(".print, .tray-print")];
  const imgs = prints.map((p) => p.querySelector(".print__paper img"));
  // only the prints on the line swing; the tray print lies in the liquid
  const papers = prints.filter((p) => p.classList.contains("print")).map((p) => p.querySelector(".print__paper"));
  const lamp = document.getElementById("drLamp");
  const timer = document.getElementById("drTimer");
  const count = document.getElementById("drCount");
  const end = document.getElementById("drEnd");
  const fallbackWrap = section.querySelector(".darkroom__fallback");

  /* fallback light, only if the island never arrives */
  let fallbackRed = null;
  setTimeout(() => {
    if (document.documentElement.classList.contains("has-safelight") || !fallbackWrap) return;
    fallbackRed = document.createElement("b");
    Object.assign(fallbackRed.style, { position: "sticky", top: "0", display: "block", height: "100vh", marginTop: "-100vh", background: "#e52525", opacity: "0" });
    fallbackWrap.appendChild(fallbackRed);
    update(lastP);
  }, 2600);

  const visibleCount = () => prints.filter((p) => p.offsetParent !== null).length || prints.length;
  let total = visibleCount();
  window.addEventListener("resize", () => { total = visibleCount(); update(lastP); });

  gsap.set(papers, { transformOrigin: "50% 0%" });
  const swing = papers.map((p) => gsap.quickTo(p, "rotation", { duration: 1.6, ease: "elastic.out(1, 0.35)" }));

  let lastP = 0;
  const pad = (n) => String(n).padStart(2, "0");
  function update(p) {
    lastP = p;
    section.classList.toggle("is-on", p > 0.035);
    // read-outs turn white once the light is behind them: the bottom
    // ones early, the top ones only when the room is nearly full
    section.classList.toggle("is-lit-low", p > 0.3);
    section.classList.toggle("is-lit", p > 0.72);
    if (lamp) lamp.querySelector("b").textContent = p > 0.035 ? "On" : "Off";
    if (timer) { const s = Math.round(p * 90); timer.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; }
    let developed = 0;
    imgs.forEach((img, i) => {
      const [a, b] = WINDOWS[i] || [0.3, 0.6];
      const v = smooth(a, b, p);
      img.style.opacity = (0.08 + v * 0.92).toFixed(3);
      if (v > 0.98 && prints[i].offsetParent !== null) developed++;
    });
    if (count) count.textContent = `${pad(Math.min(developed, total))} / ${pad(total)}`;
    if (end) {
      const e = smooth(0.8, 0.9, p);
      end.style.opacity = e.toFixed(3);
      end.classList.toggle("is-on", e > 0.5);
    }
    if (fallbackRed) fallbackRed.style.opacity = smooth(0.05, 0.75, p).toFixed(3);
  }

  ScrollTrigger.create({
    trigger: track,
    start: "top top",
    end: "bottom bottom",
    onUpdate(self) {
      update(self.progress);
      if (reduced) return;
      const v = Math.max(-1, Math.min(1, self.getVelocity() / 2600));
      swing.forEach((s, i) => s(v * (i % 2 ? -5 : 6)));
      clearTimeout(swing.t);
      swing.t = setTimeout(() => swing.forEach((s) => s(0)), 120);
    },
    onRefresh(self) { update(self.progress); },
  });
  update(0);
}
