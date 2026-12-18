/* ============================================================
   DHRUMIL KADCHHA — Portfolio · main
   GSAP + ScrollTrigger + Lenis, vanilla modules, one React island
   (the darkroom safelight, js/islands/darkroom.js).

   Boot -> hero intro -> scroll story. Hardened like before: the
   page can never stay blank (html failsafe + wall clocks), every
   overlay closes on a wall clock too, and reduced motion gets the
   same content without the motion.
   ============================================================ */
import { runBoot, irisTo } from "./boot.js?v=2";
import { initTheme } from "./theme.js?v=2";
import { initLens } from "./lens.js?v=2";
import { initDarkroom } from "./darkroom.js?v=2";
import { PROJECTS, PROJECT_ORDER, BUILDS, GH } from "./data.js?v=2";

gsap.registerPlugin(ScrollTrigger);

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = window.matchMedia("(hover: none)").matches;
const EASE = "expo.out";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* main.js is running, so the page can't be stuck blank: drop the
   HTML-level CSS failsafe (runtime errors are still caught inline). */
if (window.__failsafe) { clearTimeout(window.__failsafe); window.__failsafe = null; }

initTheme({ reduced: REDUCED });

/* ------------------------------------------------------------
   Smooth scroll
------------------------------------------------------------ */
let lenis = null;
if (!REDUCED && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
}
const scrollToEl = (el) => {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.5 });
  else el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
};
$$('a[href^="#"]').forEach((a) => {
  if (a.closest("#menu")) return; // the menu closes first (initMenu)
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2) { e.preventDefault(); if (lenis) lenis.scrollTo(0, { duration: 1.5 }); else window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    scrollToEl(t);
  });
});

/* ------------------------------------------------------------
   Type utilities
------------------------------------------------------------ */
function splitChars(el) {
  if (el.dataset.splitDone) return $$(".char", el);
  const text = el.textContent;
  el.textContent = "";
  el.dataset.splitDone = "1";
  const frag = document.createDocumentFragment();
  for (const ch of text) {
    const s = document.createElement("span");
    s.className = "char";
    s.textContent = ch === " " ? "\u00a0" : ch;
    frag.appendChild(s);
  }
  el.appendChild(frag);
  return $$(".char", el);
}

/* split a paragraph into masked visual lines (re-run on resize) */
function splitLines(el) {
  if (!el.dataset.source) el.dataset.source = el.innerHTML;
  else el.innerHTML = el.dataset.source;
  const words = [];
  [...el.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split(/\s+/).filter(Boolean).forEach((w) => {
        const s = document.createElement("span"); s.className = "word"; s.style.display = "inline-block"; s.textContent = w; words.push(s);
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // keep emphasis, but split its words too so lines can break inside it
      node.textContent.split(/\s+/).filter(Boolean).forEach((w) => {
        const c = node.cloneNode(false); c.textContent = w;
        const s = document.createElement("span"); s.className = "word"; s.style.display = "inline-block"; s.appendChild(c); words.push(s);
      });
    }
  });
  el.textContent = "";
  words.forEach((w, i) => { el.appendChild(w); if (i < words.length - 1) el.appendChild(document.createTextNode(" ")); });
  const lines = []; let cur = []; let top = null;
  words.forEach((w) => { const t = w.offsetTop; if (top !== null && Math.abs(t - top) > 4) { lines.push(cur); cur = []; } cur.push(w); top = t; });
  if (cur.length) lines.push(cur);
  el.textContent = "";
  return lines.map((ws) => {
    const wrap = document.createElement("span"); wrap.className = "line-wrap";
    const line = document.createElement("span"); line.className = "line";
    ws.forEach((w, i) => { line.appendChild(w); if (i < ws.length - 1) line.appendChild(document.createTextNode(" ")); });
    wrap.appendChild(line); el.appendChild(wrap);
    return line;
  });
}

/* names never clip: shrink a line's font if it would overflow */
function fitName() {
  const name = $(".hero__name");
  if (!name) return;
  name.style.fontSize = "";
  const words = $$(".hero__word", name);
  const avail = name.clientWidth;
  let worst = 1;
  words.forEach((w) => {
    const line = w.parentElement;
    const pad = parseFloat(getComputedStyle(line).paddingLeft) || 0;
    const need = w.scrollWidth + pad;
    if (need > avail) worst = Math.min(worst, avail / need);
  });
  if (worst < 1) name.style.fontSize = parseFloat(getComputedStyle(name).fontSize) * worst * 0.98 + "px";
}
function fitContact() {
  const t = $(".contact__title");
  if (!t) return;
  t.style.fontSize = "";
  const avail = t.clientWidth;
  let worst = 1;
  $$(".contact__line", t).forEach((l) => {
    const inner = l.firstElementChild || l;
    const pad = parseFloat(getComputedStyle(l).paddingLeft) || 0;
    const need = inner.scrollWidth + pad;
    if (need > avail) worst = Math.min(worst, avail / need);
  });
  if (worst < 1) t.style.fontSize = parseFloat(getComputedStyle(t).fontSize) * worst * 0.98 + "px";
}

/* ------------------------------------------------------------
   Hero: chars, echoes, intro
------------------------------------------------------------ */
const heroWords = $$(".hero__word");
const heroChars = heroWords.flatMap((w) => splitChars(w));
const echoes = [];
heroWords.forEach((w) => {
  const line = w.parentElement;
  ["", "echo--o"].forEach((mod, i) => {
    const e = document.createElement("span");
    e.className = "echo " + mod;
    e.setAttribute("aria-hidden", "true");
    e.textContent = w.dataset.echo;
    e.dataset.depth = String(i + 1);
    line.appendChild(e);
    echoes.push(e);
  });
});
// offset the echoes to their word (lines can carry padding)
const placeEchoes = () => echoes.forEach((e) => { const w = e.parentElement.querySelector(".hero__word"); e.style.left = w.offsetLeft + "px"; });

if (!REDUCED) {
  gsap.set(heroChars, { yPercent: 115 });
  $$(".hero__word").forEach((w) => (w.style.overflow = "hidden"));
}

let introDone = false;
let lens = null;
function heroFinal() {
  gsap.set(heroChars, { yPercent: 0 });
  gsap.set(echoes, { opacity: 0, y: 0 });
  gsap.set(".hero__kicker, .hero__intro > *, .hero__keys > *, .hero__scroll, .monitor, .hero__osd .osd", { opacity: 1, y: 0, clipPath: "none" });
  gsap.set(".monitor .flag", { clipPath: "inset(0 0% 0 0)" });
  gsap.set(".monitor__screen", { clipPath: "none" });
  gsap.set(".monitor__cap", { opacity: 1 });
}
function finishIntro() {
  if (introDone) return;
  introDone = true;
  window.__introDone = true;
  heroFinal();
  $$(".hero__word").forEach((w) => (w.style.overflow = ""));
  if (lenis) lenis.start();
  startRoles();
  ScrollTrigger.refresh();
}
function heroIntro() {
  if (REDUCED) { finishIntro(); return; }
  placeEchoes();
  const tl = gsap.timeline({ defaults: { ease: EASE }, onComplete: finishIntro });
  tl.to(heroChars, { yPercent: 0, duration: 1.25, stagger: 0.035 }, 0)
    // the VHS echoes collapse into the name (Arc)
    .fromTo(echoes, { opacity: (i, el) => (el.dataset.depth === "1" ? 0.85 : 0.6), y: (i, el) => `${0.16 * +el.dataset.depth}em` },
      { opacity: 0, y: 0, duration: 1.3, ease: "power3.out", stagger: 0.05 }, 0.25)
    .to(".hero__kicker", { opacity: 1, duration: 0.6 }, 0.1)
    .to(".hero__osd .osd", { opacity: 1, duration: 0.8, stagger: 0.08 }, 0.3)
    .set(".monitor", { opacity: 1 }, 0.35)
    .fromTo(".monitor__screen", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.1, ease: "expo.inOut" }, 0.35)
    .fromTo(".monitor__cap", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.1)
    .to(".monitor .flag", { clipPath: "inset(0 0% 0 0)", duration: 0.45, ease: "steps(8)", stagger: 0.16 }, 1.15)
    .fromTo(".hero__intro > *", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 0.7)
    .fromTo(".hero__keys > *", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08 }, 0.9)
    .to(".hero__scroll", { opacity: 1, duration: 0.8 }, 1.3);
  setTimeout(finishIntro, 3200); // wall clock
}

/* "Now showing": channel-flip through the roles */
const ROLES = ["UI/UX Designer", "Product Designer", "Full-Stack Developer (SDE)", "Generative AI Engineer", "AI/ML & Agentic AI Engineer", "Photographer"];
function startRoles() {
  const slot = $("#roleSlot");
  if (!slot || REDUCED || slot.dataset.on) return;
  slot.dataset.on = "1";
  let i = 0;
  const glyphs = "▓▒░█▚▞";
  setInterval(() => {
    if (document.hidden) return;
    i = (i + 1) % ROLES.length;
    const target = ROLES[i];
    let n = 0;
    const scramble = setInterval(() => {
      n++;
      const keep = Math.floor((n / 6) * target.length);
      slot.textContent = target.slice(0, keep) + [...target.slice(keep)].map((c) => (c === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0])).join("").slice(0, Math.max(0, target.length - keep));
      if (n >= 6) { clearInterval(scramble); slot.textContent = target; }
    }, 45);
  }, 2600);
}

/* ------------------------------------------------------------
   Bar: active channel, sliding ink, tape progress, REC timecode
------------------------------------------------------------ */
(function initBar() {
  const bar = $("#bar");
  const ink = $("#tabInk");
  const tabs = $$("#tabs a[data-nav]");
  const tape = $("#tapeBar");
  const ids = ["#work", "#about", "#experience", "#archive", "#contact"];
  const moveInk = (a) => {
    if (!ink) return;
    if (!a) { ink.style.opacity = "0"; return; }
    ink.style.opacity = "1";
    ink.style.width = a.offsetWidth - 24 + "px";
    ink.style.transform = `translateX(${a.offsetLeft + 12}px)`;
  };
  const setActive = (id) => {
    let hit = null;
    $$("[data-nav], [data-menu]").forEach((a) => {
      const on = a.getAttribute("href") === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      if (on && a.matches("[data-nav]")) hit = a;
    });
    moveInk(hit);
  };
  const sections = ids.map((s) => $(s)).filter(Boolean);
  const check = () => {
    const y = innerHeight * 0.45;
    let cur = null;
    sections.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = "#" + s.id; });
    setActive(cur);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (tape) tape.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;
    bar.classList.toggle("is-scrolled", scrollY > 30);
  };
  if (lenis) lenis.on("scroll", check);
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", () => { const a = $("#tabs a.is-active"); moveInk(a); });
  check();

  // REC: running time since the tape started (HH:MM:SS:FF at 25 fps)
  const tcEls = [$("#recTc"), $("#eotTc")].filter(Boolean);
  const t0 = performance.now();
  const p = (n) => String(n).padStart(2, "0");
  setInterval(() => {
    if (document.hidden) return;
    const s = (performance.now() - t0) / 1000;
    const tc = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(Math.floor(s) % 60)}:${p(Math.floor((s % 1) * 25))}`;
    tcEls.forEach((e) => (e.textContent = tc));
  }, 80);
})();

/* ------------------------------------------------------------
   Menu (small screens)
------------------------------------------------------------ */
(function initMenu() {
  const btn = $("#menuBtn");
  const menu = $("#menu");
  if (!btn || !menu) return;
  const field = $(".menu__field", menu);
  const inner = $(".menu__inner", menu);
  const items = $$(".menu__list a", menu);
  let open = false, tl = null;
  const finishClose = () => { if (open) return; menu.classList.remove("is-open"); menu.setAttribute("aria-hidden", "true"); if (lenis) lenis.start(); };
  function show() {
    if (open) return;
    open = true;
    document.documentElement.classList.add("is-menu-open");
    menu.classList.add("is-open"); menu.setAttribute("aria-hidden", "false");
    btn.setAttribute("aria-expanded", "true");
    if (lenis) lenis.stop();
    if (tl) tl.kill();
    if (REDUCED) { gsap.set(field, { scaleY: 1 }); gsap.set(inner, { opacity: 1 }); return; }
    tl = gsap.timeline({ defaults: { ease: EASE } })
      .set(field, { transformOrigin: "top" })
      .to(field, { scaleY: 1, duration: 0.6, ease: "expo.inOut" })
      .set(inner, { opacity: 1 }, 0.3)
      .fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: 0.8, stagger: 0.06 }, 0.32);
    setTimeout(() => items[0] && items[0].focus({ preventScroll: true }), 400);
  }
  function hide(after) {
    if (!open) return;
    open = false;
    document.documentElement.classList.remove("is-menu-open");
    btn.setAttribute("aria-expanded", "false");
    if (tl) tl.kill();
    if (REDUCED) { gsap.set(field, { scaleY: 0 }); gsap.set(inner, { opacity: 0 }); finishClose(); if (after) after(); return; }
    tl = gsap.timeline({ onComplete: () => { finishClose(); if (after) after(); } })
      .to(inner, { opacity: 0, duration: 0.25 })
      .set(field, { transformOrigin: "bottom" })
      .to(field, { scaleY: 0, duration: 0.55, ease: "expo.inOut" }, 0.1);
    setTimeout(finishClose, 1100);
  }
  btn.addEventListener("click", () => (open ? hide() : show()));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { hide(); btn.focus(); } });
  window.addEventListener("resize", () => { if (open && innerWidth > 900) hide(); });
  items.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const t = $(a.getAttribute("href"));
    hide(() => scrollToEl(t));
  }));
})();

/* ------------------------------------------------------------
   Build log (rendered from data.js) + accordion
------------------------------------------------------------ */
(function renderBuilds() {
  const list = $("#buildList");
  if (!list) return;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  list.innerHTML = BUILDS.map((b, i) => {
    const id = `build-${i}`;
    const facts = b.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    const tags = b.tags.map((t) => `<span class="mono">${esc(t)}</span>`).join("");
    const links = [
      `<a class="link-btn" href="${GH}/${b.repo}" target="_blank" rel="noopener" data-hover>GitHub <span aria-hidden="true">↗</span></a>`,
      b.live ? `<a class="link-btn" href="${b.live}" target="_blank" rel="noopener" data-hover>Live <span aria-hidden="true">↗</span></a>` : "",
      b.caseId ? `<button class="link-btn link-btn--red" type="button" data-open="${b.caseId}" data-hover>Case study</button>` : "",
    ].join("");
    return `<li class="build reveal">
      <button class="build__row" type="button" aria-expanded="false" aria-controls="${id}" data-hover>
        <span class="build__n mono">${String(i + 1).padStart(2, "0")}</span>
        <span class="build__name">${esc(b.name)}</span>
        <span class="build__kicker">${esc(b.kicker)}</span>
        <span class="build__year mono">${b.year}</span>
        <span class="build__plus" aria-hidden="true"></span>
      </button>
      <div class="build__more" id="${id}"><div class="build__in"><div class="build__body">
        <p class="build__desc">${esc(b.desc)}</p>
        <dl class="build__facts">${facts}</dl>
        <div class="build__foot"><p class="build__tags">${tags}</p><p class="build__links">${links}</p></div>
      </div></div></div>
    </li>`;
  }).join("");
  $$(".build", list).forEach((li) => {
    const row = $(".build__row", li);
    row.addEventListener("click", () => {
      const on = !li.classList.contains("is-open");
      li.classList.toggle("is-open", on);
      row.setAttribute("aria-expanded", on ? "true" : "false");
      setTimeout(() => ScrollTrigger.refresh(), 650);
    });
  });
})();

/* ------------------------------------------------------------
   Case study overlay
------------------------------------------------------------ */
(function initCase() {
  const box = $("#case");
  const inner = $("#caseInner");
  const scroll = $("#caseScroll");
  const backdrop = $("#caseBackdrop");
  const closeBtn = $("#caseClose");
  if (!box || !inner) return;
  let lastFocus = null;

  function render(id) {
    const p = PROJECTS[id];
    if (!p) return;
    const nextId = PROJECT_ORDER[(PROJECT_ORDER.indexOf(id) + 1) % PROJECT_ORDER.length];
    const stats = p.stats.map(([n, l]) => `<div class="case__stat"><b>${n}</b><span>${l}</span></div>`).join("");
    const caps = p.caps.map(([h, d]) => `<div class="case__cap"><h4>${h}</h4><p>${d}</p></div>`).join("");
    const tags = p.tags.map((t) => `<span>${t}</span>`).join("");
    const links = (p.links || []).map(([l, u]) => `<a class="link-btn" href="${u}" target="_blank" rel="noopener" data-hover>${l} <span aria-hidden="true">↗</span></a>`).join("");
    inner.innerHTML = `
      <div class="case__eyebrow"><span class="mono">${p.eyebrow}</span>${p.badge ? `<span class="flag flag--solid case__badge"><i></i>${p.badge}</span>` : ""}</div>
      <h2 class="case__title">${p.title}<span class="case__kind">${p.kind}</span></h2>
      <p class="case__lead">${p.lead}</p>
      <div class="case__hero"><img src="${p.image}" alt="${p.title} — ${p.kind}" /></div>
      <div class="case__stats">${stats}</div>
      <p class="case__label">Core capabilities</p>
      <div class="case__caps">${caps}</div>
      <div class="case__foot">
        <div class="case__tags">${tags}</div>
        ${links ? `<div class="case__links">${links}</div>` : ""}
        <button class="case__next" type="button" data-hover>Next case <b>→ ${PROJECTS[nextId].title}</b></button>
      </div>`;
    $(".case__next", inner).addEventListener("click", () => show(nextId));
    bindHover(inner);
  }
  function show(id) {
    if (!box.classList.contains("is-open")) lastFocus = document.activeElement;
    render(id);
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();
    scroll.scrollTop = 0;
    gsap.killTweensOf([backdrop, scroll]);
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: REDUCED ? 0 : 0.5, ease: "power2.out" });
    gsap.fromTo(scroll, { opacity: 0, y: REDUCED ? 0 : 40 }, { opacity: 1, y: 0, duration: REDUCED ? 0 : 0.8, ease: EASE });
    closeBtn.focus({ preventScroll: true });
  }
  function hide() {
    // DOM-derived guard + wall clock (a throttled rAF must not strand it)
    if (!box.classList.contains("is-open")) return;
    const finish = () => {
      if (!box.classList.contains("is-open")) return;
      box.classList.remove("is-open");
      box.setAttribute("aria-hidden", "true");
      if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    gsap.killTweensOf([backdrop, scroll]);
    gsap.to(scroll, { opacity: 0, y: 24, duration: 0.35, ease: "power2.in" });
    gsap.to(backdrop, { opacity: 0, duration: 0.4, delay: 0.05, onComplete: finish });
    setTimeout(finish, 650);
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open]");
    if (!t) return;
    e.preventDefault();
    show(t.dataset.open);
  });
  closeBtn.addEventListener("click", hide);
  backdrop.addEventListener("click", hide);
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-open")) hide(); });
  window.__openCase = show;
})();

/* ------------------------------------------------------------
   Scroll story (built once fonts are in, in page order)
------------------------------------------------------------ */
function buildScroll() {
  /* hero leaves: the monitor's signal degrades, the name drifts */
  ScrollTrigger.create({
    trigger: ".hero", start: "top top", end: "bottom top",
    onUpdate: (s) => { if (lens) lens.setDegrade(s.progress); },
  });
  if (!REDUCED) {
    gsap.to(".hero__line--a", { xPercent: -6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__line--b", { xPercent: 5, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".monitor", { yPercent: -10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* 02 darkroom */
  initDarkroom({ reduced: REDUCED });

  /* section titles: chars rise out of their mask */
  $$(".sec-title [data-split], .contact__line [data-split]").forEach((el) => {
    const chars = splitChars(el);
    if (REDUCED) return;
    el.style.display = "inline-block";
    el.style.overflow = "hidden";
    el.style.verticalAlign = "top";
    gsap.from(chars, { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.035, scrollTrigger: { trigger: el, start: "top 88%" } });
  });
  if (!REDUCED) {
    $$(".sec-title__l--i em, .contact__line--i em").forEach((em) => {
      gsap.from(em, { yPercent: 60, rotate: -6, opacity: 0, duration: 1.2, ease: EASE, scrollTrigger: { trigger: em, start: "top 90%" } });
    });
    $$(".sec-head__label, .sec-head__meta").forEach((el) => gsap.from(el, { opacity: 0, y: 14, duration: 0.8, ease: EASE, scrollTrigger: { trigger: el, start: "top 90%" } }));
  }

  /* work slots: the image wipes in through stepped bands (Agentcard) */
  $$(".slot").forEach((slot) => {
    const media = $(".slot__media", slot);
    const img = $(".slot__img img", slot);
    const body = $$(".slot__body > *", slot);
    if (REDUCED) return;
    const bars = document.createElement("span");
    bars.className = "wipe-bars";
    bars.innerHTML = "<i></i>".repeat(6);
    $(".slot__img", slot).appendChild(bars);
    const tl = gsap.timeline({ scrollTrigger: { trigger: slot, start: "top 78%" } });
    tl.to($$("i", bars), { scaleX: 0, duration: 0.9, ease: "expo.inOut", stagger: { each: 0.06, from: "random" } }, 0)
      .from(img, { scale: 1.18, duration: 1.6, ease: EASE }, 0)
      .from(body, { opacity: 0, y: 24, duration: 0.9, ease: EASE, stagger: 0.06 }, 0.2)
      .set(bars, { display: "none" });
    gsap.to(img, { yPercent: -4, ease: "none", scrollTrigger: { trigger: media, start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* generic reveals */
  if (!REDUCED) {
    ScrollTrigger.batch(".reveal", {
      start: "top 92%",
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.05, overwrite: true }),
    });
  } else {
    gsap.set(".reveal", { opacity: 1, y: 0 });
  }

  /* about: the manifesto rises line by line */
  const man = $(".manifesto");
  if (man) {
    const lines = splitLines(man);
    if (!REDUCED) gsap.from(lines, { yPercent: 105, duration: 1.2, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: man, start: "top 80%" } });
  }
  if (!REDUCED) {
    gsap.from(".about__bio", { opacity: 0, y: 24, duration: 1, ease: EASE, scrollTrigger: { trigger: ".about__bio", start: "top 88%" } });
    const circles = $$(".venn__c");
    circles.forEach((c) => { const L = 2 * Math.PI * 78; c.style.strokeDasharray = L; c.style.strokeDashoffset = L; });
    gsap.timeline({ scrollTrigger: { trigger: ".venn", start: "top 85%" } })
      .to(circles, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.15 })
      .from(".venn__core", { scale: 0, transformOrigin: "50% 58%", duration: 0.8, ease: "back.out(2)" }, "-=0.5")
      .from(".venn__t, .venn__k", { opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.4");
    gsap.from(".spec__cell", { opacity: 0, y: 20, duration: 0.8, ease: EASE, stagger: 0.07, scrollTrigger: { trigger: ".spec", start: "top 85%" } });
    gsap.from(".spec__x", { scale: 0, rotate: 90, duration: 0.8, ease: EASE, stagger: 0.05, scrollTrigger: { trigger: ".spec", start: "top 85%" } });
    gsap.from(".tenet", { opacity: 0, y: 30, duration: 0.9, ease: EASE, stagger: 0.1, scrollTrigger: { trigger: ".blocks", start: "top 85%" } });
    gsap.from(".interests li", { opacity: 0, x: -14, duration: 0.7, ease: EASE, stagger: 0.04, scrollTrigger: { trigger: ".interests", start: "top 85%" } });
  }

  /* experience: rows, and a red rail that fills as you read (AKAI) */
  const rows = $$(".xp-row");
  if (!REDUCED) gsap.from(rows, { opacity: 0, y: 28, duration: 0.9, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: "#xpList", start: "top 80%" } });
  const rail = $("#xpRail");
  if (rail) {
    ScrollTrigger.create({
      trigger: "#xpList", start: "top 60%", end: "bottom 60%",
      onUpdate: (s) => {
        rail.style.transform = `scaleY(${s.progress})`;
        const list = $("#xpList").getBoundingClientRect();
        const railTop = list.top + 30, railH = list.height - 60;
        const yHead = railTop + railH * s.progress;
        rows.forEach((r) => r.classList.toggle("is-past", r.getBoundingClientRect().top + 50 <= yHead + 1));
      },
    });
  }

  /* numbers count up once */
  $$(".num__v[data-count]").forEach((el) => {
    const to = +el.dataset.count, suf = el.dataset.suffix || "";
    if (REDUCED) return;
    const o = { v: to > 1000 ? to - 40 : 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 90%", once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v) + suf) }),
    });
    el.textContent = Math.round(o.v) + suf;
  });

  /* capabilities */
  if (!REDUCED) {
    $$(".cap").forEach((cap) => {
      gsap.timeline({ scrollTrigger: { trigger: cap, start: "top 88%" } })
        .from(cap, { opacity: 0, y: 24, duration: 0.8, ease: EASE })
        .from($$(".cap__tools span", cap), { opacity: 0, y: 8, duration: 0.5, ease: EASE, stagger: 0.03 }, 0.15);
    });
  }

  /* archive: the contact sheet scatters, then develops into rows */
  const cells = $$("#sheetGrid .sheet__cell");
  if (cells.length && !REDUCED && innerWidth > 640) {
    const rand = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
    gsap.timeline({ scrollTrigger: { trigger: "#sheet", start: "top top", end: "+=130%", pin: true, scrub: 0.8, invalidateOnRefresh: true } })
      .fromTo(cells, {
        x: (i) => (rand(i, 1) - 0.5) * innerWidth * 0.8,
        y: (i) => (rand(i, 2) - 0.5) * innerHeight * 0.85,
        rotation: (i) => (rand(i, 3) - 0.5) * 46,
        scale: (i) => 0.6 + rand(i, 4) * 0.2,
        filter: "grayscale(1) contrast(1.4) brightness(1.3)",
      }, {
        x: 0, y: 0, rotation: 0, scale: 1, filter: "grayscale(0.2) contrast(1.05) brightness(1)",
        ease: "power2.out", duration: 1, stagger: { each: 0.05, from: "random" },
      })
      .from("#sheetCaption", { opacity: 0, y: 16, duration: 0.3 }, ">-0.15");
  }
  if (!REDUCED) gsap.from(".ex-card", { opacity: 0, y: 40, duration: 1, ease: EASE, scrollTrigger: { trigger: ".ex-card", start: "top 88%" } });

  /* contact */
  if (!REDUCED) {
    gsap.from(".contact__cta > *", { opacity: 0, y: 24, duration: 0.9, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: ".contact__cta", start: "top 90%" } });
    gsap.from(".contact__cell", { opacity: 0, y: 20, duration: 0.8, ease: EASE, stagger: 0.06, scrollTrigger: { trigger: ".contact__grid", start: "top 92%" } });
    gsap.from(".eot__bars i", { scaleY: 0, transformOrigin: "bottom", duration: 0.6, ease: "steps(6)", stagger: 0.05, scrollTrigger: { trigger: ".eot", start: "top 95%" } });
  }
  // refresh in page order, so the contact-sheet pin offsets everything below it
  ScrollTrigger.sort();
}

/* ------------------------------------------------------------
   Lightbox (contact-sheet frames)
------------------------------------------------------------ */
(function initLightbox() {
  const lb = $("#lightbox");
  if (!lb) return;
  const cells = $$(".sheet__cell[data-frame]");
  const sources = cells.map((cell) => {
    const thumb = $("img", cell);
    return { img: (thumb?.getAttribute("src") || "").replace("/thumb/", "/"), title: thumb?.alt || "", num: "A·" + String(+cell.dataset.frame + 1).padStart(2, "0") };
  });
  const img = $("#lightboxImg"), backdrop = $("#lightboxBackdrop"), stage = $(".lightbox__stage", lb);
  const numEl = $("#lightboxNum"), titleEl = $("#lightboxTitle"), placeEl = $("#lightboxPlace");
  let idx = 0, lastFocus = null;
  const fill = (i) => { const s = sources[i]; img.src = s.img; img.alt = s.title; numEl.textContent = s.num; titleEl.textContent = s.title; placeEl.textContent = "Photo archive · @photos.labyrinth"; };
  const preload = (i) => { const s = sources[(i + sources.length) % sources.length]; if (s) { const im = new Image(); im.src = s.img; } };

  function open(i, origin) {
    idx = i; lastFocus = document.activeElement; fill(i);
    lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();
    gsap.killTweensOf([backdrop, stage]);
    $$(".lightbox__flip").forEach((n) => n.remove());
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: REDUCED ? 0 : 0.45 });
    if (origin && !REDUCED) {
      // FLIP: a clone flies from the thumbnail while the full image loads
      const r = origin.getBoundingClientRect();
      const clone = document.createElement("img");
      clone.src = origin.currentSrc || origin.src; clone.className = "lightbox__flip"; clone.alt = "";
      Object.assign(clone.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      document.body.appendChild(clone);
      const natR = origin.naturalWidth && origin.naturalHeight ? origin.naturalWidth / origin.naturalHeight : r.width / r.height;
      let h = Math.min(innerHeight * 0.7, 900), w = h * natR;
      if (w > innerWidth * 0.9) { w = innerWidth * 0.9; h = w / natR; }
      gsap.set(stage, { opacity: 0 });
      gsap.to(clone, { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 - 30, width: w, height: h, duration: 0.8, ease: EASE });
      gsap.to(stage, { opacity: 1, duration: 0.4, delay: 0.6 });
      const clear = () => gsap.to(clone, { opacity: 0, duration: 0.3, onComplete: () => clone.remove() });
      const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      Promise.race([ready, new Promise((r2) => setTimeout(r2, 1200))]).then(() => setTimeout(clear, 650));
    } else {
      gsap.fromTo(stage, { opacity: 0, y: REDUCED ? 0 : 20 }, { opacity: 1, y: 0, duration: REDUCED ? 0 : 0.6, ease: EASE });
    }
    $("#lightboxClose").focus({ preventScroll: true });
    preload(i + 1); preload(i - 1);
  }
  function close() {
    if (!lb.classList.contains("is-open")) return;
    $$(".lightbox__flip").forEach((n) => n.remove());
    const finish = () => {
      if (!lb.classList.contains("is-open")) return;
      lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true");
      if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    gsap.to(stage, { opacity: 0, duration: 0.3 });
    gsap.to(backdrop, { opacity: 0, duration: 0.35, delay: 0.05, onComplete: finish });
    setTimeout(finish, 600);
  }
  function go(d) {
    idx = (idx + d + sources.length) % sources.length; fill(idx);
    if (!REDUCED) gsap.fromTo(img, { opacity: 0, x: d * 50 }, { opacity: 1, x: 0, duration: 0.6, ease: EASE });
    preload(idx + d);
  }
  cells.forEach((cell) => {
    const openIt = () => open(+cell.dataset.frame, $("img", cell));
    cell.addEventListener("click", openIt);
    cell.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openIt(); } });
  });
  img.addEventListener("click", () => { if (img.src) window.open(img.src, "_blank", "noopener"); });
  $("#lightboxClose").addEventListener("click", close);
  backdrop.addEventListener("click", close);
  $("#lightboxPrev").addEventListener("click", () => go(-1));
  $("#lightboxNext").addEventListener("click", () => go(1));
  window.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
  });
})();

/* ------------------------------------------------------------
   Exhibition: the floating pill + leaving through the aperture
------------------------------------------------------------ */
(function initExhibition() {
  const pill = $("#exPill");
  const card = $("#exCard");
  const archive = $("#archive");
  if (pill && archive) {
    let shown = false;
    const check = () => {
      const vh = innerHeight;
      const reached = archive.getBoundingClientRect().top < vh * 0.5;
      let cardIn = false;
      if (card) { const c = card.getBoundingClientRect(); cardIn = c.top < vh * 0.9 && c.bottom > vh * 0.1; }
      // step aside for the footer (it has its own way out)
      const foot = $(".eot");
      const footIn = foot ? foot.getBoundingClientRect().top < vh : false;
      const on = reached && !cardIn && !footIn;
      if (on === shown) return;
      shown = on;
      pill.classList.toggle("is-shown", on);
      pill.setAttribute("aria-hidden", on ? "false" : "true");
      pill.tabIndex = on ? 0 : -1;
    };
    window.addEventListener("scroll", check, { passive: true });
    if (lenis) lenis.on("scroll", check);
    check();
  }
  const prefetch = document.createElement("link");
  prefetch.rel = "prefetch"; prefetch.href = "/archive/";
  document.head.appendChild(prefetch);
  $$('a[href="/archive"], a[href="/archive/"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      if (lenis) lenis.stop();
      try { sessionStorage.setItem("dk-wipe", "archive"); } catch (err) {}
      irisTo(a.getAttribute("href"), { reduced: REDUCED, from: { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 } });
    });
  });
})();

/* ------------------------------------------------------------
   Cursor, magnetic mail button, copy
------------------------------------------------------------ */
function bindHover(root) {
  const cursor = $("#cursor");
  const label = $("#cursorLabel");
  if (!cursor || TOUCH) return;
  $$("[data-hover]", root).forEach((el) => {
    if (el.dataset.hoverBound) return;
    el.dataset.hoverBound = "1";
    el.addEventListener("mouseenter", () => cursor.classList.add("is-link"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("is-link"));
  });
  $$("[data-hover-label]", root).forEach((el) => {
    if (el.dataset.labelBound) return;
    el.dataset.labelBound = "1";
    el.addEventListener("mouseenter", () => { label.textContent = el.dataset.hoverLabel; cursor.classList.add("is-label"); });
    el.addEventListener("mouseleave", () => cursor.classList.remove("is-label"));
  });
}
(function initCursor() {
  const cursor = $("#cursor");
  if (!cursor || TOUCH) return;
  const dot = $(".cursor__dot", cursor), ring = $(".cursor__ring", cursor);
  const p = { x: -100, y: -100 }, r = { x: -100, y: -100 };
  window.addEventListener("pointermove", (e) => { p.x = e.clientX; p.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
  document.addEventListener("pointerenter", () => cursor.classList.remove("is-hidden"));
  gsap.ticker.add(() => {
    r.x += (p.x - r.x) * (REDUCED ? 1 : 0.18);
    r.y += (p.y - r.y) * (REDUCED ? 1 : 0.18);
    dot.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
    ring.style.transform = `translate3d(${r.x}px,${r.y}px,0)`;
  });
  bindHover(document);
})();
(function initContactBits() {
  const btn = $("#mailBtn");
  if (btn && !TOUCH && !REDUCED) {
    const xTo = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3" });
    const yTo = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3" });
    btn.addEventListener("pointermove", (e) => {
      const b = btn.getBoundingClientRect();
      xTo((e.clientX - (b.left + b.width / 2)) * 0.06);
      yTo((e.clientY - (b.top + b.height / 2)) * 0.25);
    });
    btn.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  }
  const copy = $("#copyMail");
  const live = $("#liveRegion");
  if (copy) copy.addEventListener("click", async () => {
    const v = copy.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(v); ok = true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = v; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      ta.remove();
    }
    copy.textContent = ok ? "Copied ✓" : "Press ⌘C";
    copy.classList.toggle("is-done", ok);
    if (live) live.textContent = ok ? "Email address copied" : "";
    setTimeout(() => { copy.textContent = "Copy address"; copy.classList.remove("is-done"); }, 2200);
  });
})();

/* ------------------------------------------------------------
   Clocks (IST)
------------------------------------------------------------ */
(function clocks() {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const els = ["#clock", "#menuClock", "#clockGrid", "#heroClock"].map((s) => $(s)).filter(Boolean);
  const tick = () => { const t = fmt.format(new Date()) + " IST"; els.forEach((e) => (e.textContent = t)); };
  tick(); setInterval(tick, 1000);
})();

/* ------------------------------------------------------------
   Boot: fonts first (measurements), then the tape, then the page
------------------------------------------------------------ */
(function boot() {
  let started = false;
  if (lenis) lenis.stop();
  const go = () => {
    if (started) return;
    started = true;
    fitName();
    fitContact();
    placeEchoes();
    buildScroll();
    lens = initLens({ reduced: REDUCED, touch: TOUCH });
    runBoot({ reduced: REDUCED, onOpen: heroIntro, onDone: () => { if (lenis) lenis.start(); ScrollTrigger.refresh(); } });
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    setTimeout(go, 1600);
  } else go();
})();

let resizeT;
window.addEventListener("resize", () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    fitName(); fitContact(); placeEchoes();
    const man = $(".manifesto");
    if (man && man.dataset.source) { const lines = splitLines(man); gsap.set(lines, { yPercent: 0 }); }
    ScrollTrigger.refresh();
  }, 220);
});
window.addEventListener("load", () => { fitName(); fitContact(); ScrollTrigger.refresh(); });
window.addEventListener("dk:darkroom-ready", () => setTimeout(() => ScrollTrigger.refresh(), 60));
