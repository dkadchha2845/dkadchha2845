/* Dhrumil Kadchha — a 50-second film, drawn on one canvas (2D for type and effects, WebGL for the 3D screens).
   Every frame is a pure function of time: window.renderFrame(t). tools/film/render.mjs steps t at 60 fps and
   captures each frame; window.CUES lists every sound (time, kind) for tools/film/sound.py, so picture and sound
   come from one timeline. 100 BPM: a beat is 0.6 s and every cut lands on the grid.
   The footage is real: the portfolio as it runs (dhrumilkadchha.in), Traffic AI and AegisAI as deployed. */
"use strict";

/* ---------------- constants ---------------- */
const W = 1920, H = 1080, B = 0.6, STORY = 50.4;
const BG = "#080808", INK = "#ffffff", RED = "#e52525", REDT = "#ff4a45", DIM = "#9b9b9b", CREAM = "#f2efe8"; // CREAM: the border of a print
const DISPLAY = '"CS Bridger Mix L", "CS Bridger Mix"', BODY = '"Urbanist"', HAND = '"Shadows Into Light"';
const PAD = 96;
/* work: three projects with live sites, 1.2 s each, ending at 22.8 (the numbers section is gone; stats = the end of the work) */
const T0 = { open: 0, name: 7.2, site: 14.4, work: 19.2, stats: 22.8, archive: 22.8, what: 31.2, montage: 38.4, finale: 40.8, end: STORY };
/* Real time and story time. The scenes keep the times written in them (story time); renderFrame and the timeline map them:
   - the name plays NAME_K times faster, so its 7.2 s take 4.8 (CUT saved);
   - then the work; then the archive, the first film's from its print pile on (its 22.8 to 28.8, 6 s); then What I do onward. */
const NAME_K = 1.5, NAME_R = (T0.site - T0.name) / NAME_K, CUT = T0.site - T0.name - NAME_R;
const ARC = { a: T0.stats - CUT, b: T0.stats - CUT + 6.0, v1: 22.8 }; // where it starts and ends now, and where that is in the first film
const DUR = ARC.b + (STORY - T0.what);
const realOf = (s) => (s < T0.name ? s : s < T0.site ? T0.name + (s - T0.name) / NAME_K : s < T0.what ? s - CUT : s - T0.what + ARC.b); // story to real
const storyOf = (t) => (t < T0.name ? t : t < T0.name + NAME_R ? T0.name + (t - T0.name) * NAME_K : t < ARC.a ? t + CUT : t - ARC.b + T0.what); // real to story (not in the archive)
const T0R = Object.fromEntries(Object.entries(T0).map(([k, v]) => [k, k === "end" ? DUR : k === "archive" || k === "stats" ? ARC.a : +realOf(v).toFixed(4)]));

/* ---------------- math ---------------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out2: (p) => 1 - (1 - p) * (1 - p), in2: (p) => p * p, io2: (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
  out3: (p) => 1 - Math.pow(1 - p, 3), in3: (p) => p * p * p, io3: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outExpo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)), inExpo: (p) => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
  outBack: (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
};
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (n) => rng(Math.floor(n) * 9301 + 49297)();
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const deg = (d) => (d * Math.PI) / 180;
const GLYPHS = "x0S8@#=+*%/<>";   // the site's burst characters, and a few more
const RAIN = " .:-=+x08S#@";
const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function decode(s, p, seed = 0, t = 0, set = GLYPHS) {
  const n = s.length, k = Math.floor(clamp(p) * n); let o = s.slice(0, k);
  for (let i = k; i < n; i++) o += s[i] === " " ? " " : set[Math.floor(hash(seed * 97 + i * 13 + Math.floor(t * 30)) * set.length)];
  return o;
}

/* ---------------- canvases ---------------- */
const OUT = document.getElementById("film"), X = OUT.getContext("2d");
const SC = mk(W, H), S = SC.getContext("2d");
const TMP = mk(W, H), T = TMP.getContext("2d");
const MKC = mk(W, H), MK = MKC.getContext("2d");          // word-sized masks
const FRC = mk(W, H), FR = FRC.getContext("2d");          // the front faces of the name
const CH = [mk(W, H), mk(W, H), mk(W, H)];
const GLYPH = mk(900, 900), G = GLYPH.getContext("2d");
const SMALL = mk(160, 90), SM = SMALL.getContext("2d");
const LUMC = mk(120, 68), LUM = LUMC.getContext("2d", { willReadFrequently: true });
const BWC = mk(1920, 1140), BW = BWC.getContext("2d");    // a browser window, composed every frame it is seen

/* ---------------- assets ---------------- */
const IMG = {};
const SCREENS = ["site-hero", "site-about", "site-about2", "site-dev", "site-ai", "site-design", "site-photo", "site-facts", "site-kit", "site-workin",
  "site-work", "site-archives", "site-scatter", "site-grid", "site-exhibit", "site-exhibit2",
  "tr-hero", "tr-intel", "tr-inside", "tr-neural", "tr-cta", "ae-hero", "ae-fraud", "ae-evidence", "ae-cards", "ae-run", "ae-app", "ae-live"];
const PHOTOS = ["p021", "p047", "p033", "p011", "p056", "p038"];
/* the first film's archive: the pile of prints, all sixty in a grid; and the photographs inside the name at the end */
const ARCH = Array.from({ length: 60 }, (_, i) => "p" + String(i + 1).padStart(3, "0"));
const PILE_IMG = ["p021", "p047", "p012", "p026", "p033", "p007", "p011", "p038", "p020", "p055", "p043", "p053", "p057", "p039", "p001", "p025", "p036", "p044", "p022", "p030", "p046", "p014"];
const PILE_T = [22.8, 23.4, 24.0, 24.3, 24.6, 24.9, 25.2, 25.35, 25.5, 25.65, 25.8, 25.95, 26.1, 26.25, 26.4, 26.475, 26.55, 26.625, 26.7, 26.775, 26.85, 26.925];
const GRID_C = 12, GRID_R = 5, EYE = 15; // p016 sits at col 3, row 1
const FIN_IMG = ["p021", "p047", "p012", "p026", "p033", "p020", "p007", "p005", "p056", "p034", "p018", "p011", "p038", "p053", "p055", "p043", "p039", "p001", "p057", "p025"];
async function loadAll() {
  const full = [...new Set([...PHOTOS, ...PILE_IMG, ...FIN_IMG, "p007", "p016"])], thumbs = ARCH.map((n) => n + "-t");
  await Promise.all([...SCREENS, ...full, ...thumbs].map(async (n) => {
    const im = new Image(); im.src = "assets/" + n + ".jpg"; IMG[n] = im;
    try { await im.decode(); } catch (e) { console.error("missing " + n); }
  }));
  await Promise.all([
    document.fonts.load(`400 100px ${DISPLAY}`, "DHRUMILKADCHHA"), document.fonts.load(`400 100px "CS Bridger Mix L"`, "L"),
    document.fonts.load(`500 40px ${BODY}`), document.fonts.load(`600 40px ${BODY}`), document.fonts.load(`800 40px ${BODY}`), document.fonts.load(`400 40px ${HAND}`),
  ]);
}
/* screens drawn as ASCII art need their brightness, 120 x 68 */
const LUMS = {};
function lumOf(name) {
  if (LUMS[name]) return LUMS[name];
  LUM.clearRect(0, 0, 120, 68); cover(LUM, IMG[name], 0, 0, 120, 68);
  const d = LUM.getImageData(0, 0, 120, 68).data, l = new Float32Array(120 * 68);
  for (let i = 0; i < l.length; i++) l[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  return (LUMS[name] = l);
}

/* ---------------- WebGL: screens as planes in space ---------------- */
const GLC = mk(W, H);
const gl = GLC.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, alpha: true });
const M4 = {
  mul: (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  tr: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  sc: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  persp: (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; },
};
let PROG = null, QUAD = null;
const TEX = new Map();
function glInit() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  PROG = gl.createProgram();
  gl.attachShader(PROG, sh(gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; uniform mat4 MVP; out vec2 uv; out float w;
    void main(){ uv = a + 0.5; gl_Position = MVP * vec4(a, 0.0, 1.0); w = gl_Position.w; }`));
  gl.attachShader(PROG, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 uv; in float w; uniform sampler2D tex; uniform float alpha, gray, bright, rad, fog0, fogL, refl; uniform vec2 size; out vec4 o;
    void main(){
      vec4 c = texture(tex, uv); float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); c.rgb = mix(c.rgb, vec3(l), gray) * bright;
      vec2 px = uv * size; vec2 q = min(px, size - px); float d = 0.0; if (q.x < rad && q.y < rad) d = length(vec2(rad) - q) - rad;
      float m = clamp(0.5 - d, 0.0, 1.0) * alpha; if (refl > 0.0) m *= pow(uv.y, 4.0) * refl;
      float f = clamp(1.0 - (w - fog0) / fogL, 0.12, 1.0);
      o = vec4(c.rgb * f * m, m); }`));
  gl.linkProgram(PROG);
  QUAD = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, QUAD);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
}
function texOf(src, dynamic) {
  let tx = TEX.get(src);
  if (!tx) { tx = gl.createTexture(); TEX.set(src, tx); dynamic = true; }
  gl.bindTexture(gl.TEXTURE_2D, tx);
  if (dynamic) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  return tx;
}
/* planes: {src, w, h, x, y, z, rx, ry, rz, alpha, gray, bright, rad, dyn, refl}; world in pixels, y down, z away from the camera.
   A plane at z = 0 the size of the frame fills the frame. */
function gl3d(c, planes, cam = {}) {
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  const fov = deg(cam.fov ?? 35), D = H / 2 / Math.tan(fov / 2);
  const P = M4.persp(fov, W / H, 20, 60000);
  const V = M4.mul(M4.rz(-(cam.rz || 0)), M4.mul(M4.rx(-(cam.rx || 0)), M4.mul(M4.ry(-(cam.ry || 0)), M4.tr(-(cam.x || 0), -(cam.y || 0), -((cam.z || 0) - D)))));
  const PV = M4.mul(P, M4.mul(M4.sc(1, -1, -1), V));
  gl.useProgram(PROG); gl.bindBuffer(gl.ARRAY_BUFFER, QUAD);
  const loc = gl.getAttribLocation(PROG, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(PROG, n);
  const list = planes.filter((p) => p.src && (p.alpha ?? 1) > 0.004).map((p) => {
    const M = M4.mul(M4.tr(p.x || 0, p.y || 0, p.z || 0), M4.mul(M4.rz(p.rz || 0), M4.mul(M4.ry(p.ry || 0), M4.mul(M4.rx(p.rx || 0), M4.sc(p.w, p.h, 1)))));
    const m = M4.mul(PV, M); return { p, m, w: m[15] };
  }).sort((a, b) => b.w - a.w);
  for (const { p, m } of list) {
    gl.activeTexture(gl.TEXTURE0); texOf(p.src, p.dyn); gl.uniform1i(U("tex"), 0);
    gl.uniformMatrix4fv(U("MVP"), false, new Float32Array(m));
    gl.uniform1f(U("alpha"), p.alpha ?? 1); gl.uniform1f(U("gray"), p.gray ?? 0); gl.uniform1f(U("bright"), p.bright ?? 1);
    gl.uniform1f(U("rad"), (p.rad ?? 0) * (p.src.width / p.w)); gl.uniform2f(U("size"), p.src.width, p.src.height);
    gl.uniform1f(U("fog0"), D * (cam.fog0 ?? 1.05)); gl.uniform1f(U("fogL"), cam.fogL ?? 4200); gl.uniform1f(U("refl"), p.refl || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(GLC, 0, 0); c.restore();
}
/* a browser window round a screen: chrome bar, address bar with the url typed in, the page under it */
function browser(url, typed, page, o = {}) {
  const b = BW; b.setTransform(1, 0, 0, 1, 0, 0);
  b.fillStyle = "#0c0c0c"; b.fillRect(0, 0, 1920, 1140);
  b.fillStyle = "#161616"; b.fillRect(0, 0, 1920, 60); b.fillStyle = "#262626"; b.fillRect(0, 59, 1920, 1);
  ["#3b3b3b", "#3b3b3b", "#3b3b3b"].forEach((col, i) => { b.fillStyle = col; b.beginPath(); b.arc(30 + i * 26, 30, 7, 0, 7); b.fill(); });
  rrect(b, 660, 12, 600, 36, 18); b.fillStyle = "#232323"; b.fill();
  b.save(); b.translate(686, 30); b.strokeStyle = "#8a8a8a"; b.lineWidth = 1.8; b.strokeRect(-6, -2, 12, 9); b.beginPath(); b.arc(0, -3, 4, Math.PI, 0); b.stroke(); b.restore();
  const shown = url.slice(0, Math.round(url.length * clamp(typed)));
  txt(b, shown, 704, 31, { size: 19, w: 500, color: "#d6d6d6", base: "middle" });
  if (typed < 1.2 && Math.floor((o.t || 0) * 4) % 2 === 0) { const cw = measure(b, shown, BODY, 19, 500); b.fillStyle = "#d6d6d6"; b.fillRect(706 + cw, 20, 2, 22); }
  b.save(); b.beginPath(); b.rect(0, 60, 1920, 1080); b.clip();
  if (typeof page === "function") page(b, 60); else if (page) b.drawImage(page, 0, 60, 1920, 1080);
  b.restore();
  b.strokeStyle = "rgba(255,255,255,0.28)"; b.lineWidth = 6; b.strokeRect(3, 3, 1914, 1134);
  return BWC;
}

/* ---------------- 2D helpers ---------------- */
function cover(c, im, x, y, w, h, o = {}) {
  if (!im || !im.width) return;
  const fx = o.fx ?? 0.5, fy = o.fy ?? 0.5, z = Math.max(1, o.z ?? 1);
  const s = Math.max(w / im.width, h / im.height) * z, sw = w / s, sh = h / s;
  const sx = clamp((im.width - sw) * fx, 0, im.width - sw), sy = clamp((im.height - sh) * fy, 0, im.height - sh);
  c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}
function setFont(c, fam, size, weight = 400) { c.font = `${weight} ${size}px ${fam}`; }
function txt(c, s, x, y, o = {}) {
  c.save(); setFont(c, o.fam || BODY, o.size || 32, o.w || 500); c.fillStyle = o.color || INK;
  c.textAlign = o.align || "left"; c.textBaseline = o.base || "alphabetic"; c.letterSpacing = (o.ls || 0) + "px";
  c.globalAlpha *= o.alpha ?? 1; c.fillText(s, x, y); c.restore();
}
function measure(c, s, fam, size, weight = 400, ls = 0) { c.save(); setFont(c, fam, size, weight); c.letterSpacing = ls + "px"; const w = c.measureText(s).width; c.restore(); return w; }
function hand(c, s, x, y, size, p, o = {}) {
  if (p <= 0) return;
  c.save(); setFont(c, HAND, size, 400);
  const w = c.measureText(s).width, x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
  const reveal = (w + 24) * clamp(p);
  c.beginPath(); c.rect(x0 - 12, y - size * 1.4, reveal, size * 2.2); c.clip();
  c.fillStyle = o.color || REDT; c.globalAlpha *= o.alpha ?? 1; c.textAlign = "left"; c.fillText(s, x0, y);
  c.restore();
  if (o.tip && p > 0 && p < 1) { const tx = x0 + reveal - 12; glow(c, tx, y - size * 0.3, 70, `rgba(255,80,70,${0.5 * (o.alpha ?? 1)})`); }
}
function words(c, list, t, x, y, o = {}) {
  const shown = list.filter(([, at]) => t >= at).map(([w]) => w).join(" ");
  if (shown) txt(c, shown, x, y, { size: o.size || 38, w: o.w || 500, align: o.align || "center", color: o.color || INK, alpha: o.alpha ?? 1 });
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function pin(c, cx, cy, s, color) {
  c.save(); c.translate(cx - s / 2, cy - s / 2); c.scale(s / 24, s / 24); c.strokeStyle = color; c.lineWidth = 1.9; c.lineJoin = "round";
  c.stroke(new Path2D("M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z")); c.beginPath(); c.arc(12, 10, 2.4, 0, Math.PI * 2); c.stroke(); c.restore();
}
function arrowOut(c, cx, cy, s, color) { c.save(); c.translate(cx - s / 2, cy - s / 2); c.scale(s / 24, s / 24); c.strokeStyle = color; c.lineWidth = 2; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(new Path2D("M7 17 17 7M8.5 7H17v8.5")); c.restore(); }
/* the site's section label: a pill with the red number, then a rule drawn across */
function label(c, x, y, no, name, p, total = "04") {
  if (p <= 0) return;
  c.save(); c.globalAlpha *= clamp(p * 3);
  const h = 46, size = 19, wNo = measure(c, no, BODY, size, 700), wName = measure(c, name, BODY, size, 600);
  const w = 18 + wNo + 14 + 1 + 14 + wName + 20;
  rrect(c, x, y, w, h, h / 2); c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 1.5; c.stroke();
  txt(c, no, x + 18, y + h / 2 + 1, { size, w: 700, color: REDT, base: "middle" });
  c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(x + 18 + wNo + 14, y, 1.5, h);
  txt(c, decode(name, p * 1.6, name.length, p * 3), x + 18 + wNo + 29, y + h / 2 + 1, { size, w: 600, base: "middle" });
  const rx = x + w + 18, rEnd = W - PAD - 70;
  c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(rx, y + h / 2, (rEnd - rx) * E.outExpo(clamp(p * 1.3)), 1.5);
  txt(c, `${no} / ${total}`, W - PAD, y + h / 2 + 1, { size: 16, w: 500, color: DIM, align: "right", base: "middle", ls: 1, alpha: clamp(p * 2 - 1) });
  c.restore();
}
function pillW(label, size, icon, padX = 26) { return measure(S, label, BODY, size, 600) + padX * 2 + (icon ? size * 1.05 + 10 : 0); }
function pill(c, x, y, label, o = {}) {
  const size = o.size || 24, h = o.h || 58, padX = o.padX || 26, icon = o.icon ? size * 1.05 : 0;
  const w = pillW(label, size, o.icon, padX), x0 = o.align === "right" ? x - w : o.align === "center" ? x - w / 2 : x;
  c.save(); c.globalAlpha *= o.alpha ?? 1;
  const s = o.scale ?? 1; c.translate(x0 + w / 2, y + h / 2); c.scale(s, s); c.translate(-(x0 + w / 2), -(y + h / 2));
  rrect(c, x0, y, w, h, h / 2);
  if (o.fill) { c.fillStyle = o.fill; c.fill(); }
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = 1.5; c.stroke(); }
  txt(c, label, x0 + padX, y + h / 2 + 1, { size, w: 600, color: o.color || INK, base: "middle" });
  c.restore();
  return w;
}
function rain(c, t, alpha = 1, red = 0.2) {
  if (alpha <= 0) return;
  c.save(); setFont(c, BODY, 20, 500); c.textAlign = "center";
  const step = 26, cols = Math.ceil(W / step);
  for (let i = 0; i < cols; i++) {
    const r = rng(i * 7 + 3), speed = 90 + r() * 240, off = r() * 3000, len = 6 + Math.floor(r() * 16), isRed = r() < red;
    const span = H + len * 24 + 240, head = ((t * speed + off) % span) - 120;
    for (let k = 0; k < len; k++) {
      const y = head - k * 24; if (y < -24 || y > H + 24) continue;
      const a = (1 - k / len) * alpha, ch = RAIN[Math.floor(hash(i * 131 + Math.floor(t * 10 + k * 0.7)) * RAIN.length)];
      c.fillStyle = isRed && k < 4 ? `rgba(229,37,37,${a * 0.85})` : `rgba(150,150,150,${a * (k === 0 ? 0.55 : 0.28)})`;
      c.fillText(ch, i * step + step / 2, y);
    }
  }
  c.restore();
}
function grid(c, alpha = 1, drift = 0) {
  c.save(); c.globalAlpha *= alpha;
  const o = (drift * 40) % 40;
  c.fillStyle = "rgba(255,255,255,0.04)";
  for (let x = -o; x < W; x += 40) c.fillRect(Math.round(x), 0, 1, H);
  for (let y = -o; y < H; y += 40) c.fillRect(0, Math.round(y), W, 1);
  c.restore();
}
/* everything outside an aperture of radius r is black: seven blades, turning as they close */
function iris(c, cx, cy, r, rot = 0) {
  const R = Math.hypot(W, H);
  c.save(); c.beginPath(); c.rect(-10, -10, W + 20, H + 20);
  const n = 7, pts = [];
  for (let k = 0; k < n; k++) { const a = rot + (k / n) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  if (r > 0.5) { c.moveTo(pts[0][0], pts[0][1]); for (let k = n - 1; k >= 0; k--) c.lineTo(pts[k][0], pts[k][1]); c.closePath(); }
  c.fillStyle = "#050505"; c.fill("evenodd");
  if (r > 0.5) { c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 1.5; for (let k = 0; k < n; k++) { const [x, y] = pts[k], a = rot + (k / n) * Math.PI * 2 + Math.PI / 2 + 0.35; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke(); } }
  c.restore();
}
/* a camera viewfinder: corner brackets, a centre mark, the frame number, a blinking REC */
function viewfinder(c, t, o = {}) {
  c.save(); c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2.5;
  const m = o.m || 70, L = 70;
  [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => { c.beginPath(); c.moveTo(x, y + sy * L); c.lineTo(x, y); c.lineTo(x + sx * L, y); c.stroke(); });
  c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2 - 22, H / 2); c.lineTo(W / 2 + 22, H / 2); c.moveTo(W / 2, H / 2 - 22); c.lineTo(W / 2, H / 2 + 22); c.stroke();
  if (o.focus != null) { const s = lerp(220, 120, o.focus); c.strokeStyle = o.focus >= 1 ? REDT : "rgba(255,255,255,0.7)"; c.strokeRect(W / 2 - s / 2, H / 2 - s * 0.35, s, s * 0.7); }
  if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = RED; c.beginPath(); c.arc(m + 30, m + 44, 9, 0, 7); c.fill(); }
  txt(c, "REC", m + 50, m + 52, { size: 22, w: 700, color: INK, ls: 2 });
  if (o.no) txt(c, o.no, W - m - 10, m + 52, { size: 22, w: 600, color: INK, align: "right", ls: 2 });
  c.restore();
}

/* ---------------- words as shapes ---------------- */
function fitWord(word, maxW = W - 280, maxSize = 420) {
  const w100 = measure(S, word, DISPLAY, 100), size = Math.min((maxW / w100) * 100, maxSize);
  setFont(S, DISPLAY, size); const capH = S.measureText("H").actualBoundingBoxAscent;
  return { size, capH, width: measure(S, word, DISPLAY, size) };
}
/* a word filled with moving characters: the mask in MK, the characters through it */
function asciiWord(c, word, x, base, size, t, o = {}) {
  MK.setTransform(1, 0, 0, 1, 0, 0); MK.globalCompositeOperation = "source-over"; MK.clearRect(0, 0, W, H);
  setFont(MK, DISPLAY, size); MK.fillStyle = "#fff"; MK.fillText(word, x, base);
  MK.globalCompositeOperation = "source-in"; MK.fillStyle = o.bg || "#111"; MK.fillRect(0, 0, W, H);
  MK.globalCompositeOperation = "source-atop";
  const cell = o.cell || 13, w = measure(S, word, DISPLAY, size), capH = size * 0.71;
  setFont(MK, BODY, cell + 2, 700); MK.textAlign = "center"; MK.textBaseline = "middle";
  for (let y = base - capH - cell; y < base + cell; y += cell) for (let xx = x; xx < x + w; xx += cell * 0.8) {
    const hsh = hash(Math.floor(xx) * 7 + Math.floor(y) * 131 + Math.floor(t * (o.speed || 14)));
    const v = hash(Math.floor(xx) * 3 + Math.floor(y) * 17);
    MK.fillStyle = v < (o.red ?? 0.14) ? RED : `rgba(255,255,255,${0.45 + 0.55 * hsh})`;
    MK.fillText(GLYPHS[Math.floor(hsh * GLYPHS.length)], xx + cell * 0.4, y);
  }
  MK.globalCompositeOperation = "source-over"; MK.textAlign = "left"; MK.textBaseline = "alphabetic";
  c.drawImage(MKC, 0, 0);
}

/* ---------------- the name ---------------- */
let NAME = null, PTS = [];
function layoutName() {
  const c = S; setFont(c, DISPLAY, 100, 400); c.letterSpacing = "0px";
  const lines = ["DHRUMIL", "KADCHHA"], maxW = W - 2 * 84, maxH = 720;
  const w100 = Math.max(...lines.map((l) => c.measureText(l).width)), capH100 = c.measureText("H").actualBoundingBoxAscent, gap = 0.1;
  let size = (maxW / w100) * 100;
  if (capH100 * (size / 100) * (2 + gap) > maxH) size = maxH / ((capH100 / 100) * (2 + gap));
  setFont(c, DISPLAY, size, 400);
  const capH = c.measureText("H").actualBoundingBoxAscent, total = capH * (2 + gap), top = (H - total) / 2 - 10;
  const wide = Math.max(...lines.map((l) => c.measureText(l).width));
  const out = { size, capH, chars: [], top, bottom: top + total };
  lines.forEach((str, li) => {
    const lw = c.measureText(str).width, x0 = li === 0 ? (W - wide) / 2 : (W + wide) / 2 - lw, base = top + capH + li * capH * (1 + gap);
    for (let i = 0; i < str.length; i++) out.chars.push({ ch: str[i], x: x0 + c.measureText(str.slice(0, i)).width, base, w: c.measureText(str[i]).width, line: li });
  });
  out.left = Math.min(...out.chars.map((L) => L.x)); out.right = Math.max(...out.chars.map((L) => L.x + L.w));
  NAME = out;
  // sample the letters into points, for the characters that build the name and later blow it apart
  const cv = mk(W, H), x = cv.getContext("2d", { willReadFrequently: true }); setFont(x, DISPLAY, size); x.fillStyle = "#fff";
  out.chars.forEach((L) => x.fillText(L.ch, L.x, L.base));
  const d = x.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y += 9) for (let xx = 0; xx < W; xx += 9) if (d[(y * W + xx) * 4 + 3] > 140) pts.push([xx, y]);
  const r = rng(11); for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  PTS = pts.slice(0, 3400).map(([px, py], i) => { const q = rng(i * 31 + 7); return { x: px, y: py, a: q() * Math.PI * 2, R: 500 + q() * 1600, z: 400 + q() * 3200, d: q() * 0.3, ch: GLYPHS[Math.floor(q() * GLYPHS.length)], red: q() < 0.16, v: 300 + q() * 900, va: q() * Math.PI * 2 }; });
  // the hole in the D, where the camera dives in
  const D0 = out.chars[0], yy = Math.round(D0.base - capH / 2); let run = 0, best = [0, 0], inside = false, start = 0;
  for (let xx = Math.floor(D0.x); xx < D0.x + D0.w; xx++) {
    const on = d[(yy * W + xx) * 4 + 3] > 140;
    if (on && !inside && run) { if (xx - start > best[1] - best[0]) best = [start, xx]; }
    if (!on && inside) { start = xx; run = 1; }
    inside = on;
  }
  out.hole = [(best[0] + best[1]) / 2 || D0.x + D0.w * 0.5, yy];
}
/* one face of a letter: white, red, an outline, filled with characters, or a photograph seen through it ("photo:p021") */
function face(c, i, kind, t) {
  const L = NAME.chars[i], size = NAME.size, capH = NAME.capH;
  setFont(c, DISPLAY, size);
  if (kind.startsWith("photo:")) {
    const pad = 20, gw = Math.ceil(L.w + pad * 2), gh = Math.ceil(capH + pad * 2);
    G.setTransform(1, 0, 0, 1, 0, 0); G.globalCompositeOperation = "source-over"; G.clearRect(0, 0, gw, gh);
    setFont(G, DISPLAY, size); G.fillStyle = "#fff"; G.fillText(L.ch, pad, pad + capH);
    G.globalCompositeOperation = "source-in";
    cover(G, IMG[kind.slice(6)], 0, 0, gw, gh, { fx: 0.5 + 0.2 * Math.cos(t * 0.6 + i), fy: 0.5 + 0.3 * Math.sin(t * 0.8 + i * 1.7), z: 1.3 });
    G.globalCompositeOperation = "source-over";
    c.drawImage(GLYPH, 0, 0, gw, gh, L.x - pad, L.base - capH - pad, gw, gh);
    return;
  }
  if (kind === "red") { c.fillStyle = RED; c.fillText(L.ch, L.x, L.base); return; }
  if (kind === "outline") { c.strokeStyle = INK; c.lineWidth = 3; c.strokeText(L.ch, L.x, L.base); return; }
  if (kind === "ascii") {
    const pad = 20, gw = Math.ceil(L.w + pad * 2), gh = Math.ceil(capH + pad * 2);
    G.setTransform(1, 0, 0, 1, 0, 0); G.globalCompositeOperation = "source-over"; G.clearRect(0, 0, gw, gh);
    setFont(G, DISPLAY, size); G.fillStyle = "#fff"; G.fillText(L.ch, pad, pad + capH);
    G.globalCompositeOperation = "source-in"; G.fillStyle = "#121212"; G.fillRect(0, 0, gw, gh);
    G.globalCompositeOperation = "source-atop"; setFont(G, BODY, 15, 700); G.textAlign = "center"; G.textBaseline = "middle";
    for (let y = 8; y < gh; y += 13) for (let x = 6; x < gw; x += 11) {
      const h = hash(i * 7919 + x * 13 + y * 101 + Math.floor(t * 16));
      G.fillStyle = hash(i * 31 + x * 7 + y) < 0.18 ? RED : `rgba(255,255,255,${0.5 + 0.5 * h})`;
      G.fillText(GLYPHS[Math.floor(h * GLYPHS.length)], x, y);
    }
    G.globalCompositeOperation = "source-over"; G.textAlign = "left"; G.textBaseline = "alphabetic";
    c.drawImage(GLYPH, 0, 0, gw, gh, L.x - pad, L.base - capH - pad, gw, gh);
    return;
  }
  c.fillStyle = INK; c.fillText(L.ch, L.x, L.base);
}
/* the name, with depth: the sides go back toward a vanishing point; a light can pass across the faces */
function drawName(c, t, st = {}) {
  const depth = st.depth || 0, vp = st.vp || [W / 2, H * 0.2], ex = st.ex ?? 0.0032, sc = st.scale || (() => 1), al = st.alpha || (() => 1);
  const ctr = (L) => [L.x + L.w / 2, L.base - NAME.capH / 2];
  const each = (cx, i, fn) => { const L = NAME.chars[i], [x, y] = ctr(L), s = sc(i), a = al(i); if (a <= 0 || s <= 0) return; cx.save(); cx.globalAlpha *= a; cx.translate(x, y); cx.scale(s, s); cx.translate(-x, -y); fn(L, x, y); cx.restore(); };
  if (depth > 0) {
    setFont(c, DISPLAY, NAME.size);
    for (let k = Math.ceil(depth); k >= 1; k--) {
      const f = k / depth; c.fillStyle = `rgb(${Math.round(lerp(120, 22, f))},${Math.round(lerp(18, 4, f))},${Math.round(lerp(18, 4, f))})`;
      for (let i = 0; i < 14; i++) each(c, i, (L, x, y) => c.fillText(L.ch, L.x + (vp[0] - x) * k * ex, L.base + (vp[1] - y) * k * ex));
    }
  }
  FR.save(); FR.setTransform(1, 0, 0, 1, 0, 0); FR.clearRect(0, 0, W, H); FR.restore();
  FR.setTransform(c.getTransform());
  for (let i = 0; i < 14; i++) each(FR, i, () => face(FR, i, st.kind ? st.kind(i) : "white", t));
  if (st.sweep != null && st.sweep > 0 && st.sweep < 1) {
    FR.save(); FR.setTransform(1, 0, 0, 1, 0, 0); FR.globalCompositeOperation = "source-atop";
    const x = lerp(-500, W + 500, st.sweep); FR.translate(x, H / 2); FR.rotate(deg(18));
    const g = FR.createLinearGradient(-200, 0, 200, 0); g.addColorStop(0, "rgba(255,74,69,0)"); g.addColorStop(0.42, "rgba(255,74,69,0.55)"); g.addColorStop(0.5, "rgba(255,255,255,0.95)"); g.addColorStop(0.58, "rgba(255,74,69,0.55)"); g.addColorStop(1, "rgba(255,74,69,0)");
    FR.fillStyle = g; FR.fillRect(-200, -H, 400, H * 2); FR.restore();
  }
  FR.setTransform(1, 0, 0, 1, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(FRC, 0, 0); c.restore();
}
/* light pouring out from behind */
function rays(c, cx, cy, t, a) {
  if (a <= 0) return;
  c.save(); c.globalCompositeOperation = "lighter";
  for (let k = 0; k < 28; k++) {
    const r = rng(k * 13 + 1), ang = r() * Math.PI * 2 + t * (0.05 + r() * 0.08) * (r() < 0.5 ? -1 : 1), spread = 0.012 + r() * 0.03, len = 1500;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, len); const al = a * (0.12 + 0.2 * r()) * (0.6 + 0.4 * Math.sin(t * 3 + k));
    g.addColorStop(0, `rgba(255,${r() < 0.5 ? 60 : 200},${r() < 0.5 ? 50 : 190},${al})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, len, ang - spread, ang + spread); c.closePath(); c.fill();
  }
  c.restore();
}
function shock(c, x, y, p, o = {}) {
  if (p <= 0 || p >= 1) return;
  const r = lerp(20, o.R || 1400, E.outExpo(p));
  c.save(); c.strokeStyle = o.color || `rgba(255,255,255,${0.9 * (1 - p)})`; c.lineWidth = lerp(o.w || 26, 1, p); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = `rgba(229,37,37,${0.7 * (1 - p)})`; c.lineWidth = lerp(8, 1, p); c.beginPath(); c.arc(x, y, r * 0.82, 0, 7); c.stroke(); c.restore();
}
/* the characters that fly in and lock into the name (and, at the end, blow it apart) */
function converge(c, t, t0, t1) {
  c.save(); setFont(c, BODY, 13, 700); c.textAlign = "center"; c.textBaseline = "middle";
  const f = 900;
  for (const p of PTS) {
    const u = E.io3(seg(t, t0 + p.d, t1)), z = p.z * (1 - u);
    const sx0 = p.x + Math.cos(p.a) * p.R, sy0 = p.y + Math.sin(p.a) * p.R * 0.6;
    const x = lerp(sx0, p.x, u), y = lerp(sy0, p.y, u), s = f / (f + z);
    const px = W / 2 + (x - W / 2) * s, py = H / 2 + (y - H / 2) * s;
    c.globalAlpha = clamp(0.15 + u) * clamp((t - t0 + 0.4) / 0.4);
    c.fillStyle = p.red ? RED : INK;
    c.save(); c.translate(px, py); c.scale(s * (1 + 0.4 * (1 - u)), s * (1 + 0.4 * (1 - u))); c.fillText(GLYPHS[Math.floor(hash(p.x * 7 + p.y + Math.floor(t * 20)) * GLYPHS.length)], 0, 0); c.restore();
  }
  c.restore();
}
function debris(c, t, t0, every = 2) {
  const d = t - t0; if (d < 0 || d > 1.6) return;
  c.save(); setFont(c, BODY, 18, 700); c.textAlign = "center"; c.textBaseline = "middle";
  const cx = W / 2, cy = (NAME.top + NAME.bottom) / 2;
  for (let i = 0; i < PTS.length; i += every) {
    const p = PTS[i], dx = p.x - cx, dy = p.y - cy, n = Math.hypot(dx, dy) || 1;
    const vx = (dx / n) * p.v * 1.6 + Math.cos(p.va) * 160, vy = (dy / n) * p.v * 1.2 + Math.sin(p.va) * 160 - 200;
    const x = p.x + vx * d, y = p.y + vy * d + 700 * d * d;
    c.globalAlpha = clamp(1 - d / 1.3) * 0.9; c.fillStyle = p.red ? RED : INK;
    c.save(); c.translate(x, y); c.rotate(p.va + d * 4); c.fillText(p.ch, 0, 0); c.restore();
  }
  c.restore();
}
/* a callout: a ping on a letter, a line drawn out, a label that decodes */
function callout(c, ax, ay, lx, ly, text, no, p, t, o = {}) {
  if (p <= 0) return;
  const al = o.alpha ?? 1; c.save(); c.globalAlpha *= al;
  const ping = seg(p, 0, 0.35);
  if (ping < 1) { c.strokeStyle = `rgba(255,74,69,${1 - ping})`; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, 6 + 60 * E.out3(ping), 0, 7); c.stroke(); }
  c.fillStyle = REDT; c.beginPath(); c.arc(ax, ay, 6, 0, 7); c.fill(); glow(c, ax, ay, 40, "rgba(255,74,69,0.5)");
  const size = 26, bw = measure(c, text, BODY, size, 600) + 40, left = lx < ax, end = left ? lx + bw : lx - bw;
  const ex = ax, ey = ly, lp = E.out3(seg(p, 0.08, 0.45));
  const L1 = Math.abs(ey - ay), L2 = Math.abs(end - ex), drawn = (L1 + L2) * lp;
  c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax, ay);
  if (drawn <= L1) c.lineTo(ax, ay + Math.sign(ey - ay) * drawn); else { c.lineTo(ex, ey); c.lineTo(ex + Math.sign(end - ex) * (drawn - L1), ey); }
  c.stroke();
  const tp = seg(p, 0.35, 0.9);
  if (tp > 0) {
    const right = !left, w = bw, bx = left ? lx : lx - bw, by = ly - 24;
    rrect(c, bx, by, w, 48, 24); c.fillStyle = `rgba(8,8,8,${0.85 * clamp(tp * 3)})`; c.fill(); c.strokeStyle = `rgba(255,255,255,${0.35 * clamp(tp * 3)})`; c.stroke();
    txt(c, decode(text, tp * 1.3, text.length + no.length, t), bx + 20, ly + 1, { size, w: 600, base: "middle" });
    txt(c, no, right ? bx + w : bx, by - 12, { size: 15, w: 700, color: REDT, ls: 2, align: right ? "right" : "left", alpha: clamp(tp * 3) });
  }
  c.restore();
}

/* ---------------- the cursor and the click, as on the site ---------------- */
function cursorDot(c, x, y, s = 1, badge = 0) {
  c.save(); c.translate(x, y); c.scale(1.8, 1.8);
  if (badge > 0) { c.save(); c.translate(9, 9); c.scale(badge, badge); c.fillStyle = INK; c.beginPath(); c.arc(15, 15, 15, 0, 7); c.fill(); c.strokeStyle = BG; c.lineWidth = 1.5; c.stroke(); arrowOut(c, 15, 15, 15, BG); c.restore(); }
  c.scale(s, s); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.strokeStyle = BG; c.lineWidth = 1.5; c.stroke();
  c.restore();
}
function clickBurst(c, x, y, t, t0, k = 2) { // js/cursor.js initBurst, scaled up for the frame
  const d = t - t0; if (d < 0 || d > 1) return;
  if (d < 0.38) { const q = d / 0.38; c.save(); c.globalAlpha = 0.7 * (1 - q); c.strokeStyle = RED; c.lineWidth = 1.5 * k; c.beginPath(); c.arc(x, y, (4 + 30 * (1 - (1 - q) ** 3)) * k, 0, 7); c.stroke(); c.restore(); }
  const r = rng(Math.floor(t0 * 1000)), n = 13, ln = Math.log(0.18);
  c.save(); c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.5, v = (170 + r() * 230) * k, rr = (r() - 0.5) * 1.2, vr = (r() - 0.5) * 10, life = 0.45 + r() * 0.3, size = (12 + r() * 9) * k;
    const ch = "x0S8@#=+*%"[Math.floor(r() * 10)], col = r() < 0.62 ? RED : INK;
    if (d > life) continue;
    const vx = Math.cos(a) * v, vy = Math.sin(a) * v - 150 * k, q = d / life;
    const px = x + (vx * (Math.pow(0.18, d) - 1)) / ln, py = y + vy * d + 450 * k * d * d;
    c.globalAlpha = 1 - q * q; c.fillStyle = col; setFont(c, BODY, size * (1 - 0.35 * q), 700);
    c.save(); c.translate(px, py); c.rotate(rr + vr * d); c.fillText(ch, 0, 0); c.restore();
  }
  c.restore();
}
/* a ring of characters that runs out across the whole frame from a point */
function asciiWave(c, x, y, t, t0) {
  const d = t - t0; if (d < 0 || d > 1.4) return;
  const R = d * 2400, band = 140, cell = 26;
  c.save(); setFont(c, BODY, 18, 700); c.textAlign = "center"; c.textBaseline = "middle";
  for (let gy = cell / 2; gy < H; gy += cell) for (let gx = cell / 2; gx < W; gx += cell) {
    const dist = Math.hypot(gx - x, gy - y), off = Math.abs(dist - R); if (off > band) continue;
    const h = hash(gx * 7 + gy * 131 + Math.floor(t * 24)), a = (1 - off / band) * (1 - d / 1.4);
    c.fillStyle = h < 0.3 ? `rgba(229,37,37,${a})` : `rgba(255,255,255,${a * 0.8})`;
    c.fillText(GLYPHS[Math.floor(h * GLYPHS.length)], gx, gy);
  }
  c.restore();
}
/* a button that builds itself: its outline runs round, it fills, its label decodes */
function fxPill(c, x, y, label, t, t0, o = {}) {
  if (t < t0) return null;
  const size = o.size || 26, h = o.h || 66, padX = 30, iconW = o.icon ? size * 1.05 + 10 : 0;
  const w = measure(c, label, BODY, size, 600) + padX * 2 + iconW, x0 = o.align === "right" ? x - w : x, r = h / 2;
  const trace = E.io2(seg(t, t0, t0 + 0.32)), fill = E.io2(seg(t, t0 + 0.24, t0 + 0.46)), dec = seg(t, t0 + 0.3, t0 + 0.7), hov = o.hover || 0;
  const pop = 1 + 0.08 * Math.sin(Math.PI * seg(t, t0 + 0.4, t0 + 0.62));
  c.save(); c.translate(x0 + w / 2, y + h / 2); c.scale(pop, pop); c.translate(-(x0 + w / 2), -(y + h / 2));
  const L = 2 * (w - h) + Math.PI * h;
  rrect(c, x0, y, w, h, r); c.setLineDash([L * trace, L]); c.strokeStyle = hov > 0.5 ? RED : INK; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
  const col = hov > 0 ? `rgb(${Math.round(lerp(255, 229, hov))},${Math.round(lerp(255, 37, hov))},${Math.round(lerp(255, 37, hov))})` : INK;
  c.save(); rrect(c, x0, y, w, h, r); c.clip(); c.fillStyle = col; c.fillRect(x0, y, w * fill, h); c.restore();
  const text = decode(label, dec * 1.15, label.length, t), tx = x0 + padX + iconW, ty = y + h / 2 + 1;
  const onFill = hov > 0.5 ? INK : BG;
  c.save(); c.beginPath(); c.rect(x0 + w * fill, y - 4, w, h + 8); c.clip(); txt(c, text, tx, ty, { size, w: 600, base: "middle", color: INK }); if (o.icon) o.icon(c, x0 + padX + size * 0.5, y + h / 2, size * 1.05, INK, 0); c.restore();
  c.save(); c.beginPath(); c.rect(x0 - 4, y - 4, w * fill + 4, h + 8); c.clip(); txt(c, text, tx, ty, { size, w: 600, base: "middle", color: onFill }); if (o.icon) o.icon(c, x0 + padX + size * 0.5, y + h / 2, size * 1.05, onFill, hov); c.restore();
  // sparks of characters thrown off while the outline runs round
  if (trace > 0 && trace < 1) {
    c.save(); setFont(c, BODY, 16, 700);
    for (let k = 0; k < 10; k++) { const hh = hash(t0 * 100 + k * 7 + Math.floor(t * 30)), a = hh * Math.PI * 2; c.fillStyle = k % 3 ? `rgba(255,255,255,0.7)` : RED; c.fillText(GLYPHS[k % GLYPHS.length], x0 + w / 2 + Math.cos(a) * (w / 2 + 14 + hh * 30), y + h / 2 + Math.sin(a) * (h / 2 + 10 + hh * 20)); }
    c.restore();
  }
  c.restore();
  return { x: x0, y, w, h, cx: x0 + w / 2, cy: y + h / 2 };
}

/* ---------------- timeline ---------------- */
const HITS = [], CUES = [];
const hit = (t, o) => HITS.push({ t, shake: 0, flash: 0, rgb: 0, glitch: 0, zoom: 0, flare: 0, red: false, ...o });
const cue = (t, k, o = {}) => CUES.push({ t: +t.toFixed(4), k, ...o });

const ROLES = ["Full-Stack Dev (SDE)", "Product Designer", "AI/ML and Agentic AI Engineer", "Generative AI Engineer"];
const FLICK = [3, 9, 1, 12, 5, 7, 0, 11, 4, 13, 2, 8, 6, 10].map((i, k) => ({ i, at: 8.4 + k * 0.3, kind: ["ascii", "red", "outline"][k % 3] }));
const SCROLL = ["site-hero", "site-about2", "site-dev", "site-facts", "site-exhibit2"];
const WALL = [["site-about", "tr-intel", "site-design", "ae-evidence", "site-photo"], ["site-ai", "ae-hero", "site-hero", "site-workin", "tr-hero"], ["site-kit", "tr-inside", "site-facts", "ae-app", "site-grid"]];
const WORK = [
  { a: 19.2, b: 20.4, name: "TRAFFIC AI", no: "01", tags: ["AI", "Dashboard", "DataViz"], line: "Orchestrating city traffic with autonomous agentic AI", url: "traffic-ai-two.vercel.app", screens: ["tr-hero", "tr-intel", "tr-inside", "tr-neural"] },
  { a: 20.4, b: 21.6, name: "AEGISAI", no: "02 · In progress", tags: ["AI agents", "Cyber fraud"], line: "AI agents that investigate cyber fraud", url: "aegisai.co.in", screens: ["ae-hero", "ae-fraud", "ae-evidence", "ae-run", "ae-app"] },
  // the line is the site's own description (index.html, meta description)
  { a: 21.6, b: 22.8, name: "PORTFOLIO", no: "03", tags: ["Design", "GSAP", "Three.js"], line: "Crafting interfaces, capturing light", url: "dhrumilkadchha.in", screens: ["site-hero", "site-ai", "site-design", "site-photo"] },
];
const WHAT = [
  { w: "DEVELOPER", hand: "Interfaces, APIs and the data behind them." },
  { w: "AI ENGINEER", hand: "Agents that have to show their evidence." },
  { w: "DESIGNER", hand: "Clarity, aesthetics and usability." },
  { w: "PHOTOGRAPHER", hand: "The best frames are never planned." },
];
const MONT = [
  { s: "site-hero" }, { ascii: "site-dev" }, { word: "CODE" }, { s: "tr-hero" }, { ascii: "ae-hero" }, { word: "DESIGN" }, { s: "site-facts" },
  { s: "p056", photo: true }, { word: "AGENTS" }, { s: "ae-run" }, { ascii: "site-exhibit" }, { word: "FRAMES" }, { s: "site-work" }, { s: "site-about" },
];

function buildTimeline() {
  HITS.length = 0; CUES.length = 0;
  /* open */
  cue(0.0, "drone", { d: 6.6 });
  [0.95, 1.12, 1.29, 1.46, 1.63].forEach((at) => cue(at, "clack"));
  cue(0.2, "swell", { d: 2.2, g: 0.6 });
  cue(2.4, "cut"); cue(2.4, "data", { d: 0.55 }); hit(2.4, { rgb: 0.45, shake: 0.3, glitch: 0.6 });
  cue(3.0, "cut"); cue(3.0, "scribble", { d: 0.4, g: 0.8 }); hit(3.0, { rgb: 0.35, shake: 0.25 }); cue(3.42, "pop", { g: 0.7 });
  cue(3.6, "cut"); cue(3.85, "tick", { g: 0.8 }); cue(4.05, "shutter", { g: 1.2 }); cue(4.06, "iris"); hit(3.6, { rgb: 0.3, shake: 0.2 });
  cue(4.35, "clack"); cue(4.55, "clack");
  cue(4.8, "scribble", { d: 1.1 }); cue(4.8, "riser", { d: 1.8 });
  cue(6.5, "reverse", { d: 0.6 }); cue(6.7, "swarm", { d: 0.5 });
  /* name */
  cue(7.2, "boom"); hit(7.2, { shake: 1.2, flash: 0.95, rgb: 1.3, zoom: 1, glitch: 1, flare: 1 });
  FLICK.forEach((f) => cue(f.at, f.kind === "ascii" ? "data" : f.kind === "red" ? "tick" : "snap", { d: 0.12, g: 0.7 }));
  ROLES.forEach((_, k) => { cue(7.8 + k * 1.2, "ping"); cue(7.86 + k * 1.2, "data", { d: 0.35, g: 0.6 }); });
  [7.6, 10.0, 12.4].forEach((at) => cue(at, "swish", { g: 0.45 }));
  cue(12.9, "swish", { g: 0.6 });
  cue(13.2, "hit", { g: 0.7 }); hit(13.2, { zoom: 0.7, shake: 0.4, rgb: 0.5, flare: 0.5 });
  cue(13.4, "riser", { d: 1.0, g: 0.9 }); cue(13.7, "whoosh", { d: 0.7, g: 1.2 });
  /* the site */
  cue(14.4, "hit"); hit(14.4, { flash: 0.4, rgb: 0.6, shake: 0.4, flare: 0.6 });
  cue(14.4, "whoosh", { d: 0.9, g: 0.8, pan: 0.4 });
  for (let k = 0; k < 17; k++) cue(14.62 + k * 0.034, "type", { g: 0.6 });
  cue(15.2, "enter"); cue(15.2, "scan", { d: 0.3 }); hit(15.2, { rgb: 0.5, flash: 0.25, glitch: 0.4 });
  [16.2, 16.5, 16.8, 17.1].forEach((at, k) => { cue(at, "swish", { g: 0.55, pan: k % 2 ? 0.4 : -0.4 }); if (k) cue(at, "ping", { g: 0.6 }); });
  cue(17.4, "hit"); hit(17.4, { flash: 0.35, rgb: 0.6, shake: 0.4 });
  for (let k = 0; k < 15; k++) cue(17.4 + k * 0.05, "tick", { g: 0.5 });
  cue(17.5, "whoosh", { d: 1.0, g: 0.7, pan: -0.3 });
  cue(18.5, "riser", { d: 0.7, g: 0.8 }); cue(18.75, "whoosh", { d: 0.45, g: 1.1 });
  /* work */
  WORK.forEach((p, k) => {
    cue(p.a, k ? "hit" : "boom", { g: k ? 0.85 : 0.75 }); hit(p.a, { shake: 0.6, rgb: 0.7, glitch: 0.5, flare: 0.5, flash: k ? 0 : 0.35 });
    cue(p.a + 0.05, "whoosh", { d: 0.35, g: 0.6, pan: 0.5 });
    const n = Math.min(p.line.length, 70); for (let j = 0; j < n; j += 3) cue(p.a + 0.22 + j * 0.008, "type", { g: 0.4 });
    cue(p.a + 0.4, "data", { d: 0.25, g: 0.45 });
    if (p.kind === "meteor") { cue(p.a, "whoosh", { d: 0.3, g: 1, pan: -0.8 }); cue(p.a + 0.22, "boom", { g: 0.6 }); hit(p.a + 0.22, { shake: 1, flash: 0.4, flare: 0.8 }); }
    if (p.screens) for (let j = 1; j < 4; j++) cue(p.a + j * 0.3, "swish", { g: 0.35 });
  });
  /* what I do */
  WHAT.forEach((wd, k) => {
    const t0 = T0.what + k * 1.8;
    cue(t0, k === 0 ? "boom" : "hit", { g: k === 0 ? 0.85 : 1 }); hit(t0, { shake: 0.7, rgb: 0.8, zoom: 0.7, glitch: 0.5, flash: k === 0 ? 0.45 : 0.15, flare: 0.6 });
    if (k === 0) cue(t0 + 0.05, "data", { d: 0.55, g: 0.8 });
    if (k === 1) { for (let j = 0; j < 8; j++) cue(t0 + 0.08 + j * 0.05, "ping", { g: 0.35 }); }
    if (k === 2) cue(t0 + 0.05, "scribble", { d: 0.5, g: 0.8 });
    if (k === 3) { cue(t0 + 0.6, "tick"); cue(t0 + 1.5, "shutter", { g: 1.2 }); cue(t0 + 1.5, "iris"); }
    cue(t0 + 0.45, "scribble", { d: 0.6, g: 0.55 }); cue(t0 + 1.55, "swish", { g: 0.5 });
  });
  /* montage */
  MONT.forEach((m, k) => { const at = T0.montage + k * 0.15; cue(at, m.word ? "hit" : k % 2 ? "glitch" : "cut", { d: 0.08, g: m.word ? 0.6 : 0.55 + k * 0.03 }); hit(at, { rgb: 0.3 + k * 0.04, glitch: 0.6, shake: 0.25, flash: m.word ? 0.15 : 0 }); });
  cue(38.4, "riser", { d: 2.1, g: 1 }); cue(40.45, "reverse", { d: 0.3, g: 1 });
  /* finale */
  cue(40.8, "boom", { g: 1.2 }); hit(40.8, { shake: 1.4, flash: 1, red: true, rgb: 1.5, zoom: 1.3, glitch: 1, flare: 1 });
  for (let k = 0; k < 6; k++) cue(41.4 + k * 0.3, "tick", { g: 0.5 }); // the photographs in the letters change
  for (let i = 0; i < 14; i++) cue(43.2 + i * 0.035, "snap", { g: 0.55 });
  cue(43.2, "hit", { g: 0.7 }); hit(43.2, { rgb: 0.5, zoom: 0.5, flare: 0.5 });
  cue(43.4, "data", { d: 0.6, g: 0.6 });
  cue(44.0, "trace", { d: 0.35 }); cue(44.3, "data", { d: 0.4, g: 0.5 }); cue(44.45, "pop", { g: 0.7 });
  cue(44.3, "trace", { d: 0.35, pan: 0.5 }); cue(44.6, "data", { d: 0.4, g: 0.5, pan: 0.5 }); cue(44.75, "pop", { g: 0.8, pan: 0.5 });
  cue(44.95, "swish", { g: 0.35, pan: 0.4 }); cue(45.3, "hover", { pan: 0.6 });
  cue(45.6, "mouse", { pan: 0.6 }); cue(45.6, "end"); hit(45.6, { shake: 0.8, rgb: 0.9, flare: 0.9, zoom: 0.5 });
  cue(45.62, "data", { d: 0.8, g: 0.7 });
  for (let i = 0; i < 14; i++) cue(48.4 + i * 0.04, "snap", { g: 0.35 });
  cue(48.6, "dissolve", { d: 1.6 });
  /* into real time: the name runs faster (its sounds shorter to match), everything after it moves */
  for (const L of [HITS, CUES]) for (const h of L) { if (h.d && h.t >= T0.name && h.t < T0.site) h.d = +(h.d / NAME_K).toFixed(3); h.t = +realOf(h.t).toFixed(4); }
  /* the first film's archive, moved to where it starts now */
  const v = (x) => x + ARC.a - ARC.v1, cv = (x, k, o) => cue(v(x), k, o), hv = (x, o) => hit(v(x), o);
  cv(22.8, "hit", { g: 0.9 }); cv(22.8, "iris", { g: 1 }); hv(22.8, { rgb: 0.7, shake: 0.5, zoom: 0.6, flare: 0.5 });
  PILE_T.forEach((at, k) => { cv(at, "shutter", { g: k < 6 ? 1 : 0.75 }); cv(at + 0.02, "thud", { g: 0.45 }); if (k < 6 || k % 3 === 0) hv(at, { flash: k < 6 ? 0.22 : 0.12, zoom: 0.25 }); });
  ["Sixty", "of", "them", "live", "in", "the", "archive."].forEach((_, k) => cv(23.0 + k * 0.15, "clack", { g: 0.7 }));
  cv(25.2, "riser", { d: 1.8, g: 0.6 });
  hv(22.8, { flash: 0.3, rgb: 0.3 });
  cv(27.0, "whoosh", { d: 0.8, g: 1 }); cv(27.0, "hit", { g: 0.7 }); hv(27.0, { shake: 0.4, rgb: 0.5 });
  cv(28.0, "riser", { d: 0.8, g: 0.9 });
}

/* ---------------- scenes ---------------- */
function warp(c, t, alpha) { // characters streaming at the camera, faster and faster
  const dist = 240 * t + 430 * t * t * t, speed = 240 + 1290 * t * t, f = 700;
  c.save(); setFont(c, BODY, 22, 600); c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 1100; i++) {
    const r = rng(i * 17 + 5), ang = r() * Math.PI * 2, rad = 90 + r() * 1500, z0 = r() * 4000, ch = GLYPHS[Math.floor(r() * GLYPHS.length)], red = r() < 0.12;
    const z = (((z0 - dist) % 4000) + 4000) % 4000 + 40, x = Math.cos(ang) * rad, y = Math.sin(ang) * rad * 0.6, s = f / z;
    const sx = W / 2 + x * s, sy = H / 2 + y * s; if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    const a = alpha * clamp((4000 - z) / 1600) * clamp(z / 120);
    if (speed > 700) { const s2 = f / (z + speed * 0.035); c.strokeStyle = red ? `rgba(229,37,37,${a * 0.6})` : `rgba(220,220,220,${a * 0.35})`; c.lineWidth = Math.max(1, s * 2); c.beginPath(); c.moveTo(W / 2 + x * s2, H / 2 + y * s2); c.lineTo(sx, sy); c.stroke(); }
    c.fillStyle = red ? `rgba(229,37,37,${a})` : `rgba(230,230,230,${a * 0.85})`;
    c.save(); c.translate(sx, sy); c.scale(s, s); c.fillText(ch, 0, 0); c.restore();
  }
  c.restore();
  glow(c, W / 2, H / 2, 520, `rgba(229,37,37,${0.16 * alpha})`);
}
function sOpen(c, t) {
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
  if (t < 2.4) {
    warp(c, t, E.out2(seg(t, 0.3, 1.4)));
    words(c, [["Most", 0.95], ["people", 1.12], ["pick", 1.29], ["one", 1.46], ["thing.", 1.63]], t, W / 2, H - 138 - 64, { size: 40 });
  } else if (t < 3.0) {
    rain(c, t, 0.35, 0.1);
    const L = fitWord("CODE", W - 340, 470), x = (W - L.width) / 2, base = H / 2 + L.capH / 2;
    asciiWord(c, "CODE", x, base, L.size, t, { cell: 14, speed: 18 });
    const sl = (t - 2.4) / 0.6; c.fillStyle = "rgba(255,74,69,0.35)"; c.fillRect(0, lerp(base - L.capH, base, sl), W, 3);
    if (Math.floor(t * 6) % 2 === 0) { c.fillStyle = RED; c.fillRect(x + L.width + 24, base - L.capH * 0.22, L.capH * 0.32, L.capH * 0.22); }
  } else if (t < 3.6) {
    const L = fitWord("DESIGN", W - 340, 440), x = (W - L.width) / 2, base = H / 2 + L.capH / 2, p = seg(t, 3.0, 3.42);
    c.strokeStyle = "rgba(255,255,255,0.14)"; c.lineWidth = 1;
    [base, base - L.capH, base - L.capH / 2].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(W * E.out3(seg(t, 3.0, 3.25)), y); c.stroke(); });
    setFont(c, DISPLAY, L.size); let xx = x;
    for (const ch of "DESIGN") { const w = c.measureText(ch).width; c.strokeStyle = "rgba(255,74,69,0.6)"; c.strokeRect(xx, base - L.capH, w, L.capH); c.fillStyle = REDT; [[xx, base - L.capH], [xx + w, base - L.capH], [xx, base], [xx + w, base]].forEach(([a, b]) => c.fillRect(a - 5, b - 5, 10, 10)); xx += w; }
    c.save(); setFont(c, DISPLAY, L.size); c.setLineDash([2600 * p, 2600]); c.strokeStyle = INK; c.lineWidth = 3; c.strokeText("DESIGN", x, base); c.restore();
    if (t >= 3.42) { c.save(); c.globalAlpha = E.out2(seg(t, 3.42, 3.5)); setFont(c, DISPLAY, L.size); c.fillStyle = INK; c.fillText("DESIGN", x, base); c.restore(); }
    txt(c, `W ${Math.round(L.width)}  ·  H ${Math.round(L.capH)}`, x, base + 60, { size: 20, w: 600, color: REDT, ls: 3, alpha: seg(t, 3.15, 3.25) });
  } else if (t < 4.2) {
    const L = fitWord("PHOTOGRAPHS", W - 300, 380), x = (W - L.width) / 2, base = H / 2 + L.capH / 2, f = E.out3(seg(t, 3.6, 3.85));
    c.save(); c.filter = `blur(${Math.round(lerp(26, 0, f))}px)`; setFont(c, DISPLAY, L.size); c.fillStyle = INK; c.fillText("PHOTOGRAPHS", x, base); c.restore();
    viewfinder(c, t, { focus: f, no: "001 / 060", m: 170 });
    if (t > 4.02) iris(c, W / 2, H / 2, lerp(1300, 0, E.in3(seg(t, 4.02, 4.18))), t * 3);
  } else {
    const out = 1 - E.in2(seg(t, 6.0, 6.5));
    for (let k = 0; k < 70; k++) { const r = rng(k * 3 + 9), x = r() * W, y = (r() * H - t * (8 + r() * 20)) % H; c.fillStyle = `rgba(255,255,255,${0.15 * r() * out})`; c.fillRect(x, (y + H) % H, 2, 2); }
    words(c, [["One", 4.35], ["obsession:", 4.55]], t, W / 2, H / 2 - 30, { size: 46, alpha: out });
    hand(c, "noticing what others miss.", W / 2, H / 2 + 70, 92, E.io2(seg(t, 4.8, 5.85)), { align: "center", alpha: out, tip: true });
    if (t > 6.65) converge(c, t, 6.7, 7.2);
  }
}

function sName(c, t) {
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  const dive = E.inExpo(seg(t, 13.55, 14.4)), [hx, hy] = NAME.hole;
  const Z = lerp(1 + 0.05 * seg(t, 7.2, 13.5), 160, dive), m = Math.min(1, dive * 5);
  c.save(); c.translate(W / 2, H / 2); c.scale(Z, Z); c.translate(-lerp(W / 2, hx, m), -lerp(H / 2, hy, m));
  rain(c, t, 0.55 * seg(t, 7.2, 7.6));
  rays(c, W / 2, (NAME.top + NAME.bottom) / 2, t, (0.8 * Math.exp(-(t - 7.2) * 2.2) + 0.12) * (1 - clamp(dive * 6)));
  const sweepAt = [7.6, 10.0, 12.4].find((a) => t >= a && t < a + 0.7);
  drawName(c, t, { // flat: no 3D depth on the name
    scale: (i) => lerp(1.18, 1, E.outExpo(seg(t, 7.2 + i * 0.012, 7.55 + i * 0.012))),
    kind: (i) => { if (t >= 13.2 && t < 13.32) return "red"; const f = FLICK.find((q) => q.i === i && t >= q.at && t < q.at + 0.6); return f ? f.kind : "white"; },
    sweep: sweepAt != null ? seg(t, sweepAt, sweepAt + 0.7) : null,
  });
  shock(c, W / 2, (NAME.top + NAME.bottom) / 2, seg(t, 7.2, 7.9), { R: 1500 });
  debris(c, t, 7.2, 4);
  c.restore();
  // the roles, called out from the letters (and pulled back in before the dive)
  const spots = [[1, PAD, 74, "R/01"], [4, W - PAD, 74, "R/02"], [8, PAD, H - 74, "R/03"], [12, W - PAD, H - 74, "R/04"]];
  if (dive < 0.02) ROLES.forEach((r, k) => {
    const at = 7.8 + k * 1.2, L = NAME.chars[spots[k][0]], ax = L.x + L.w * 0.5, ay = k < 2 ? L.base - NAME.capH + 30 : L.base - 30;
    const back = seg(t, 12.9, 13.2);
    callout(c, ax, ay, spots[k][1], spots[k][2], r, spots[k][3], seg(t, at, at + 0.9) * (1 - back), t, { alpha: 1 - back });
  });
  if (dive > 0.7) { c.fillStyle = `rgba(0,0,0,${seg(dive, 0.7, 1)})`; c.fillRect(0, 0, W, H); }
}

function wallPlanes(t) {
  const list = [], R = 2900;
  WALL.forEach((row, ri) => row.forEach((name, ci) => {
    const j = ci - 2, i = ri - 1, th = j * 0.33, order = Math.abs(j) + Math.abs(i) * 2 + (j > 0 ? 0.5 : 0);
    const fl = j === 0 && i === 0 ? 1 : E.outBack(seg(t, 17.4 + order * 0.09, 17.4 + order * 0.09 + 0.35));
    list.push({ src: IMG[name], w: 900, h: 506, x: Math.sin(th) * R, y: i * 560, z: R - Math.cos(th) * R, ry: -th + (1 - fl) * deg(95), alpha: clamp(fl * 1.5), rad: 14, gray: name.startsWith("site") ? 0 : 0.35, bright: 1.25 });
  }));
  return list;
}
function sSite(c, t) {
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  if (t < 17.4) {
    glow(c, W / 2, H * 0.55, 1000, "rgba(229,37,37,0.22)");
    grid(c, 0.8, t * 0.4);
    const p = E.outExpo(seg(t, 14.4, 15.6)), q = E.io2(seg(t, 15.4, 17.4));
    const typed = seg(t, 14.62, 14.62 + 17 * 0.034);
    const page = (b, y0) => {
      if (t < 15.2) {
        b.fillStyle = "#080808"; b.fillRect(0, y0, 1920, 1080); const lp = E.io2(seg(t, 14.7, 15.15));
        b.fillStyle = "rgba(255,255,255,0.15)"; b.fillRect(560, y0 + 600, 800, 4); b.fillStyle = RED; b.fillRect(560, y0 + 600, 800 * lp, 4);
        txt(b, String(Math.round(lp * 100)).padStart(3, "0"), 960, y0 + 540, { size: 120, w: 800, align: "center", color: INK });
        return;
      }
      if (t < 16.2) {
        const rv = E.io2(seg(t, 15.2, 15.5)); b.drawImage(IMG["site-hero"], 0, y0, 1920, 1080);
        if (rv < 1) { b.fillStyle = "#080808"; b.fillRect(0, y0 + 1080 * rv, 1920, 1080); b.fillStyle = RED; b.fillRect(0, y0 + 1080 * rv - 3, 1920, 4); }
        return;
      }
      const k = Math.min(4, Math.floor((t - 16.2) / 0.3)), lt = t - 16.2 - k * 0.3, mv = k < 4 ? E.io3(seg(lt, 0.12, 0.3)) : 0, off = (k + mv) * 1080;
      for (let j = 0; j < SCROLL.length; j++) { const y = y0 + j * 1080 - off; if (y > -1080 && y < 1140) b.drawImage(IMG[SCROLL[j]], 0, y, 1920, 1080); }
    };
    const tex = browser("dhrumilkadchha.in", typed, page, { t });
    const pose = { x: 0, y: lerp(420, 30, p), z: lerp(2200, 260, p) - q * 160, rx: lerp(deg(-50), deg(-6), p) + q * deg(5), ry: lerp(deg(40), deg(-14), p) + q * deg(22), rz: lerp(deg(-10), 0, p) };
    const w = 1600, h = (w * 1140) / 1920;
    gl3d(c, [
      { src: tex, dyn: true, w, h, ...pose, rad: 18 },
      { src: tex, w, h: -h, ...pose, y: pose.y + h + 24, rx: -pose.rx, alpha: 0.5, refl: 1, rad: 18 },
    ], { fov: 34 });
    if (t >= 16.2) {
      const k = Math.min(4, Math.floor((t - 16.2) / 0.3)), names = [["01", "Home"], ["01", "About"], ["01", "What I do"], ["01", "Achievements"], ["03", "Archive"]];
      label(c, PAD, 60, names[k][0], names[k][1], seg(t, 16.2 + k * 0.3, 16.2 + k * 0.3 + 0.35), "04");
    }
    return;
  }
  // every screen at once, on a curved wall; then the camera dives into Work
  glow(c, W / 2, H / 2, 1100, "rgba(229,37,37,0.1)");
  const pull = E.outExpo(seg(t, 17.4, 18.3)), dv = E.inExpo(seg(t, 18.6, 19.2));
  const R = 2900, th = 0.33, tx = Math.sin(th) * R, tz = R - Math.cos(th) * R;
  const cam = { x: lerp(0, tx, dv), y: 0, z: lerp(lerp(880, -1500, pull), tz + 1200, dv), ry: lerp(Math.sin(t * 0.7) * 0.08 * pull, -th, dv), rx: deg(3) * pull * (1 - dv), fov: 36, fogL: 14000 };
  gl3d(c, wallPlanes(t), cam);
  label(c, PAD, 60, "02", "Selected Work", seg(t, 18.3, 18.9));
  if (dv > 0.6) { c.fillStyle = `rgba(229,37,37,${0.9 * seg(dv, 0.6, 1)})`; c.fillRect(0, 0, W, H); }
}

function typeLine(c, s, t, t0, x, y, o = {}) {
  const n = Math.floor(clamp((t - t0) / 0.008, 0, s.length)); if (t < t0) return;
  const shown = s.slice(0, n), size = o.size || 34, maxW = o.maxW || 760;
  c.save(); setFont(c, BODY, size, 500); const words_ = shown.split(" "), lines = [""];
  for (const wd of words_) { const tryL = lines[lines.length - 1] ? lines[lines.length - 1] + " " + wd : wd; if (c.measureText(tryL).width > maxW && lines[lines.length - 1]) lines.push(wd); else lines[lines.length - 1] = tryL; }
  c.restore();
  lines.forEach((ln, i) => txt(c, ln + (i === lines.length - 1 && n < s.length ? "▌" : ""), x, y + i * size * 1.3, { size, w: 500, color: o.color || "#d8d8d8" }));
}
function tagRow(c, tags, x, y, t, t0) {
  let xx = x;
  tags.forEach((tg, k) => { const p = seg(t, t0 + k * 0.06, t0 + k * 0.06 + 0.25); if (p <= 0) return; xx += pill(c, xx, y, decode(tg, p * 1.4, k + 3, t), { size: 24, h: 54, padX: 22, stroke: "rgba(255,255,255,0.3)", alpha: clamp(p * 3), scale: lerp(0.7, 1, E.outBack(p)) }) + 10; });
}
function sWork(c, t) {
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  const pj = WORK.find((p) => t >= p.a && t < p.b) || WORK[WORK.length - 1], lt = t - pj.a;
  grid(c, 0.7, t * 0.3);
  if (pj.screens) {
    glow(c, W * 0.7, H * 0.5, 800, "rgba(229,37,37,0.12)");
    const fly = E.outExpo(seg(lt, 0, 0.45)), k = Math.min(pj.screens.length - 1, Math.floor(lt / 0.3)), mv = E.io3(seg(lt - k * 0.3, 0.14, 0.3));
    const page = (b, y0) => { for (let j = 0; j < pj.screens.length; j++) { const y = y0 + (j - k - (k < pj.screens.length - 1 ? mv : 0)) * 1080; if (y > -1080 && y < 1140) b.drawImage(IMG[pj.screens[j]], 0, y, 1920, 1080); } };
    const tex = browser(pj.url, 1, page, { t: 0.1 });
    const w = 1500, h = (w * 1140) / 1920;
    const pose = { x: lerp(1700, 420, fly), y: 10, z: lerp(900, 380, fly) - lt * 80, ry: lerp(deg(-70), deg(-24), fly) - lt * deg(4), rx: deg(-3), rz: 0 };
    gl3d(c, [{ src: tex, dyn: true, w, h, ...pose, rad: 18, bright: 1.3 }, { src: tex, w, h: -h, ...pose, y: pose.y + h + 20, rx: -pose.rx, alpha: 0.4, refl: 1, rad: 18 }], { fov: 34, fogL: 9000 });
    const nm = fitWord(pj.name, 820, 230), np = E.outExpo(seg(lt, 0.02, 0.4));
    txt(c, pj.no, PAD, 330, { size: 26, w: 700, color: REDT, ls: 3, alpha: seg(lt, 0.05, 0.15) });
    c.save(); c.beginPath(); c.rect(0, 340, W * 0.5, nm.capH + 40); c.clip(); setFont(c, DISPLAY, nm.size); c.fillStyle = INK; c.fillText(pj.name, PAD - 4, 360 + nm.capH + (1 - np) * (nm.capH + 40)); c.restore();
    typeLine(c, pj.line, t, pj.a + 0.22, PAD, 360 + nm.capH + 80, { size: 34, maxW: 700 });
    tagRow(c, pj.tags, PAD, 360 + nm.capH + 190, t, pj.a + 0.35);
    txt(c, pj.url, PAD, H - 110, { size: 20, w: 600, color: DIM, ls: 2, alpha: seg(lt, 0.4, 0.5) });
  } else {
    const nm = fitWord(pj.name, W - 2 * PAD, 400), base = H * 0.52 + nm.capH / 2;
    // the number, huge and faint, behind
    c.save(); setFont(c, BODY, 620, 800); c.textAlign = "right"; c.lineWidth = 2; c.strokeStyle = `rgba(255,255,255,${0.1 * seg(lt, 0, 0.2)})`; c.strokeText(pj.no, W - PAD + (1 - E.outExpo(seg(lt, 0, 0.6))) * 200, H * 0.62); c.restore();
    if (pj.kind === "meteor") {
      const m = E.in2(seg(lt, 0, 0.22)), sx = lerp(W + 200, W * 0.55, m), sy = lerp(-200, base - nm.capH * 0.5, m);
      if (lt < 0.22) { const g = c.createLinearGradient(sx, sy, sx + 700, sy - 520); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.1, "rgba(255,74,69,0.9)"); g.addColorStop(1, "rgba(229,37,37,0)"); c.strokeStyle = g; c.lineWidth = 10; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 700, sy - 520); c.stroke(); glow(c, sx, sy, 120, "rgba(255,120,100,0.8)"); }
      shock(c, W * 0.55, base - nm.capH * 0.5, seg(lt, 0.22, 0.85), { R: 1200, w: 30 });
    }
    if (pj.kind === "phone") {
      const p = E.outExpo(seg(lt, 0, 0.35)); c.save(); c.globalAlpha = 0.9 * p; c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2; rrect(c, W - PAD - 290, H * 0.5 - 300 + (1 - p) * 80, 290, 600, 44); c.stroke();
      const sy = lerp(H * 0.5 - 300, H * 0.5 + 300, seg(lt, 0.1, 0.5)); c.fillStyle = RED; c.fillRect(W - PAD - 290, sy, 290, 3); c.restore();
    }
    const L = pj.name.length;
    setFont(c, DISPLAY, nm.size); let xx = PAD;
    for (let i = 0; i < L; i++) {
      const ch = pj.name[i], w = c.measureText(ch).width, d = pj.kind === "meteor" ? 0.22 + i * 0.018 : i * 0.02, p = E.outExpo(seg(lt, d, d + 0.35));
      c.save(); c.beginPath(); c.rect(xx - 4, base - nm.capH - 6, w + 8, nm.capH + 12); c.clip();
      c.fillStyle = INK; c.fillText(ch, xx, base + (1 - p) * (pj.kind === "phone" ? -1 : 1) * (nm.capH + 20)); c.restore();
      xx += w;
    }
    const bw = (W - 2 * PAD) * E.outExpo(seg(lt, 0.15, 0.6));
    c.fillStyle = REDT; c.fillRect(PAD, base + 34, Math.min(bw, xx - PAD), 2); c.fillRect(PAD, base + 26, 2, 18); if (bw > 10) c.fillRect(PAD + Math.min(bw, xx - PAD), base + 26, 2, 18);
    txt(c, pj.no, PAD, base - nm.capH - 30, { size: 26, w: 700, color: REDT, ls: 3, alpha: seg(lt, 0.05, 0.15) });
    typeLine(c, pj.line, t, pj.a + 0.22, PAD, base + 110, { size: 34, maxW: 1100 });
    tagRow(c, pj.tags, PAD, base + 190, t, pj.a + 0.3);
  }
  label(c, PAD, 60, "02", "Selected Work", 1);
}


/* ---------------- the first film's archive ---------------- */
function blurBg(c, im, dark = 0.6, fx = 0.5, fy = 0.5) {
  if (!im) return; SM.clearRect(0, 0, 160, 90); cover(SM, im, 0, 0, 160, 90, { fx, fy });
  c.save(); c.imageSmoothingQuality = "high"; c.drawImage(SMALL, -40, -30, W + 80, H + 60); c.fillStyle = `rgba(8,8,8,${dark})`; c.fillRect(0, 0, W, H); c.restore();
}
/* a print, cream border and a deep shadow */
function polaroid(c, im, cx, cy, rot, s, alpha = 1) {
  if (!im) return;
  const land = im.width >= im.height, pw = land ? 660 : 470, ph = land ? 440 : 627, b = 24, bb = 92;
  const fw = pw + b * 2, fh = ph + b + bb;
  c.save(); c.globalAlpha *= alpha; c.translate(cx, cy); c.rotate(rot); c.scale(s, s);
  c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 50; c.shadowOffsetY = 22;
  c.fillStyle = CREAM; c.fillRect(-fw / 2, -fh / 2, fw, fh); c.shadowColor = "transparent";
  cover(c, im, -fw / 2 + b, -fh / 2 + b, pw, ph);
  c.restore();
}
function sArchiveV1(c, t) { // in the first film's time, from the print pile (22.8) to 28.8
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  if (t < 27.0) {
    const k = PILE_T.filter((x) => t >= x).length - 1, top = IMG[PILE_IMG[Math.max(0, k)]];
    blurBg(c, top, 0.62);
    for (let j = Math.max(0, k - 8); j <= k; j++) {
      const at = PILE_T[j], p = E.outBack(seg(t, at, at + 0.2));
      polaroid(c, IMG[PILE_IMG[j]], W / 2 + (hash(j + 50) - 0.5) * 140, H / 2 + 20 + (hash(j + 90) - 0.5) * 80, deg((hash(j) - 0.5) * 18), lerp(1.4, 1, p), seg(t, at, at + 0.05));
    }
    words(c, ["Sixty", "of", "them", "live", "in", "the", "archive."].map((w, i) => [w, 23.0 + i * 0.15]), t, PAD, 150, { align: "left", size: 40 });
    if (k >= 0) txt(c, PILE_IMG[k].slice(1) + " / 060", W - PAD, 150, { size: 22, w: 600, color: DIM, align: "right", ls: 2 });
  } else {
    // the pile spreads into all sixty, then the camera dives into the eye
    const cw = W / GRID_C, ch = H / GRID_R, dive = E.inExpo(seg(t, 28.0, 28.8));
    const ex = (EYE % GRID_C + 0.5) * cw, ey = (Math.floor(EYE / GRID_C) + 0.5) * ch, Z = lerp(1, Math.max(W / cw, H / ch) * 1.02, dive);
    c.save(); c.translate(W / 2, H / 2); c.scale(Z, Z); c.translate(-lerp(W / 2, ex, Math.min(1, dive * 1.6)), -lerp(H / 2, ey, Math.min(1, dive * 1.6)));
    for (let i = 0; i < 60; i++) {
      const col = i % GRID_C, row = Math.floor(i / GRID_C), gx = col * cw, gy = row * ch;
      const dist = Math.hypot(gx + cw / 2 - W / 2, gy + ch / 2 - H / 2) / Math.hypot(W / 2, H / 2), at = 27.0 + dist * 0.45;
      const p = E.outExpo(seg(t, at, at + 0.45));
      const x = lerp(W / 2 - cw / 2, gx, p), y = lerp(H / 2 - ch / 2, gy, p), s = lerp(0.3, 1, p);
      c.save(); c.globalAlpha = seg(t, at, at + 0.08); c.translate(x + cw / 2, y + ch / 2); c.scale(s, s);
      cover(c, i === EYE && dive > 0.2 ? IMG.p016 : IMG[ARCH[i] + "-t"], -cw / 2 + 2, -ch / 2 + 2, cw - 4, ch - 4);
      c.restore();
    }
    c.restore();
  }
  if (t < 27.0) pill(c, PAD, H - 128, "Archive", { size: 26, h: 62, fill: INK, color: "#080808", alpha: seg(t, 22.9, 23.0), scale: lerp(0.6, 1, E.outBack(seg(t, 22.9, 23.2))) });
  // it opens like a camera: the aperture blades pull back off the first print
  if (t < 23.05) iris(c, W / 2, H / 2, lerp(0, 1300, E.out3(seg(t, 22.8, 23.05))), t * 4);
}

function nodes(t, k0) { const r = rng(k0), list = []; for (let i = 0; i < 46; i++) list.push([120 + r() * (W - 240), 120 + r() * (H - 240), r() < 0.18]); return list; }
const NET = nodes(0, 77);
function sWhat(c, t) {
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  const k = Math.min(3, Math.floor((t - T0.what) / 1.8)), t0 = T0.what + k * 1.8, lt = t - t0, wd = WHAT[k];
  const L = fitWord(wd.w, W - 2 * 120, 400), x = (W - L.width) / 2, base = H * 0.47 + L.capH / 2;
  const leave = E.inExpo(seg(lt, 1.55, 1.8));
  if (k === 0) { // code going past
    c.save(); setFont(c, BODY, 20, 500);
    const code = ["const events = await api.get('/events')", "app.use(auth()); app.use(rateLimit())", "POST /payments  200 OK  142ms", "SELECT * FROM clubs WHERE active = true", "render(<EventCard {...event} />)", "git commit -m \"fix: 20 security issues\"", "GET /api/campus/events?week=now  200", "await db.tx(async (q) => q.insert(order))"];
    for (let i = 0; i < 40; i++) { const y = ((i * 34 - lt * 260) % (H + 60) + H + 60) % (H + 60) - 30; c.fillStyle = i % 7 === 3 ? "rgba(229,37,37,0.55)" : "rgba(255,255,255,0.12)"; c.fillText(code[i % code.length], 80 + (i % 3) * 620, y); }
    c.restore();
  } else if (k === 1) { // a network of agents, pulses running along it
    const on = E.outExpo(seg(lt, 0, 0.5));
    c.save(); c.lineWidth = 1.2;
    NET.forEach(([ax, ay], i) => { for (let j = i + 1; j < NET.length; j++) { const [bx, by] = NET[j], d = Math.hypot(ax - bx, ay - by); if (d < 330) { c.strokeStyle = `rgba(255,255,255,${0.12 * on})`; c.beginPath(); c.moveTo(ax, ay); c.lineTo(lerp(ax, bx, on), lerp(ay, by, on)); c.stroke(); const pp = (lt * 1.6 + i * 0.13) % 1; c.fillStyle = "rgba(255,74,69,0.8)"; c.fillRect(lerp(ax, bx, pp) - 2, lerp(ay, by, pp) - 2, 4, 4); } } });
    NET.forEach(([ax, ay, red], i) => { const s = E.outBack(seg(lt, i * 0.006, i * 0.006 + 0.3)); c.fillStyle = red ? RED : INK; c.beginPath(); c.arc(ax, ay, 7 * s, 0, 7); c.fill(); if (red) glow(c, ax, ay, 40 * s, "rgba(229,37,37,0.5)"); });
    c.restore();
  } else if (k === 2) { grid(c, 1.4, 0); }
  // the word
  c.save(); c.globalAlpha = 1 - leave;
  if (k === 0) {
    setFont(c, DISPLAY, L.size); let xx = x;
    for (let i = 0; i < wd.w.length; i++) { const ch = wd.w[i], w = c.measureText(ch).width, lock = lt > 0.08 + i * 0.045; c.fillStyle = lock ? INK : i % 3 ? "rgba(255,255,255,0.6)" : REDT; c.fillText(lock || ch === " " ? ch : CAPS[Math.floor(hash(i * 31 + Math.floor(t * 30)) * 26)], xx, base); xx += w; }
    if (Math.floor(t * 5) % 2 === 0) { c.fillStyle = RED; c.fillRect(xx + 20, base - L.capH * 0.2, L.capH * 0.3, L.capH * 0.2); }
  } else if (k === 1) {
    setFont(c, DISPLAY, L.size); let xx = x;
    for (let i = 0; i < wd.w.length; i++) { const ch = wd.w[i], w = c.measureText(ch).width, p = E.outBack(seg(lt, 0.05 + i * 0.04, 0.35 + i * 0.04)); const cx = xx + w / 2, cy = base - L.capH / 2; c.save(); c.translate(cx, cy); c.scale(p, p); c.translate(-cx, -cy); c.fillStyle = INK; c.fillText(ch, xx, base); c.restore(); if (ch !== " " && p > 0.2) { const [nx, ny] = NET[i * 3 % NET.length]; c.strokeStyle = `rgba(255,74,69,${0.5 * (1 - seg(lt, 0.4, 0.9))})`; c.beginPath(); c.moveTo(nx, ny); c.lineTo(cx, cy); c.stroke(); } xx += w; }
  } else if (k === 2) {
    const p = seg(lt, 0.02, 0.5); setFont(c, DISPLAY, L.size);
    c.strokeStyle = "rgba(255,255,255,0.16)"; c.lineWidth = 1; [base, base - L.capH].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(W * E.out3(seg(lt, 0, 0.3)), y); c.stroke(); });
    let xx = x; for (const ch of wd.w) { const w = c.measureText(ch).width; c.strokeStyle = "rgba(255,74,69,0.45)"; c.strokeRect(xx, base - L.capH, w, L.capH); c.fillStyle = REDT; c.fillRect(xx - 4, base - L.capH - 4, 8, 8); c.fillRect(xx + w - 4, base - 4, 8, 8); xx += w; }
    c.save(); c.setLineDash([2400 * p, 2400]); c.strokeStyle = INK; c.lineWidth = 3; c.strokeText(wd.w, x, base); c.restore();
    if (lt > 0.5) { c.globalAlpha *= E.out2(seg(lt, 0.5, 0.6)); c.fillStyle = INK; c.fillText(wd.w, x, base); }
  } else {
    const f = E.out3(seg(lt, 0.05, 0.6));
    c.save(); c.filter = `blur(${Math.round(lerp(30, 0, f))}px)`; setFont(c, DISPLAY, L.size); c.fillStyle = INK; c.fillText(wd.w, x, base); c.restore();
  }
  c.restore();
  hand(c, wd.hand, W / 2, base + 140, 64, E.out2(seg(lt, 0.45, 1.1)), { align: "center", alpha: 1 - leave, tip: true });
  if (k === 3) { viewfinder(c, t, { focus: E.out3(seg(lt, 0.05, 0.6)), no: "PHOTO", m: 140 }); if (lt > 1.48) iris(c, W / 2, H / 2, lerp(1300, 0, E.in3(seg(lt, 1.48, 1.64))), t * 4); }
  label(c, PAD, 60, "01", "What I do", seg(t, T0.what, T0.what + 0.8));
  txt(c, `0${k + 1} / 04`, W - PAD, H - 90, { size: 18, w: 600, color: DIM, align: "right", ls: 2 });
}

function asciiArt(c, name, t, o = {}) {
  const l = lumOf(name), cw = W / 120, ch = H / 68;
  c.save(); setFont(c, BODY, Math.round(ch * 1.05), 700); c.textAlign = "center"; c.textBaseline = "middle";
  for (let y = 0; y < 68; y++) for (let x = 0; x < 120; x++) {
    const v = l[y * 120 + x]; if (v < 0.06) continue;
    const idx = Math.min(RAIN.length - 1, Math.floor(v * RAIN.length * 1.3)), h = hash(x * 7 + y * 131 + Math.floor(t * 20));
    c.fillStyle = h < 0.08 ? RED : `rgba(255,255,255,${0.35 + 0.65 * v})`;
    c.fillText(RAIN[idx], x * cw + cw / 2, y * ch + ch / 2);
  }
  c.restore();
}
function sMontage(c, t) {
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
  if (t >= 40.5) return;
  const k = Math.min(MONT.length - 1, Math.floor((t - T0.montage) / 0.15)), lt = (t - T0.montage) % 0.15, m = MONT[k];
  if (m.s) { c.save(); if (k % 3 === 0) c.filter = "grayscale(1) contrast(1.3)"; cover(c, IMG[m.s], 0, 0, W, H, { z: 1.1 + hash(k + 7) * 0.4 + lt * 0.9, fx: hash(k + 3), fy: 0.3 + hash(k + 5) * 0.4 }); c.filter = "none"; c.restore(); c.fillStyle = "rgba(8,8,8,0.25)"; c.fillRect(0, 0, W, H); }
  if (m.ascii) asciiArt(c, m.ascii, t);
  if (m.word) { rain(c, t, 0.5); const L = fitWord(m.word, W - 200, 460); asciiWord(c, m.word, (W - L.width) / 2, H / 2 + L.capH / 2, L.size, t, { cell: 15, red: k % 2 ? 0.5 : 0.12 }); }
  if (k % 4 === 1 && m.s) { c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
}

function sFinale(c, t) {
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  rain(c, t, 0.45);
  const cy = (NAME.top + NAME.bottom) / 2;
  rays(c, W / 2, cy, t, 1.1 * Math.exp(-(t - 40.8) * 1.6) + 0.18);
  const z = lerp(1.12, 0.9, E.outExpo(seg(t, 40.8, 42.0)));
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  drawName(c, t, { // flat: no 3D depth on the name
    scale: (i) => lerp(1.5, 1, E.outExpo(seg(t, 40.8 + i * 0.008, 41.2 + i * 0.008))),
    // photographs inside the letters, changing every 0.3 s, as in the first film; they turn white one by one,
    // flash back now and then, and fill the name again as everything else turns to characters
    kind: (i) => {
      const photo = "photo:" + FIN_IMG[(i + (t >= 41.4 ? Math.floor((t - 41.4) / 0.3 + hash(i) * 2) : 0)) % FIN_IMG.length];
      if (t < 43.2 + i * 0.035 || t >= 48.4 + i * 0.04) return photo;
      if (t > 46.2) { const step = Math.floor((t - 46.2) / 0.3); if (hash(i * 29 + step * 13) < 0.08) return photo; }
      return "white";
    },
    sweep: t > 43.2 && t < 44.0 ? seg(t, 43.2, 44.0) : t > 46.6 && t < 47.4 ? seg(t, 46.6, 47.4) : null,
  });
  c.restore();
  shock(c, W / 2, cy, seg(t, 40.8, 41.6), { R: 1700, w: 34 });
  debris(c, t, 40.8, 2);
  // the sign-off: what he does, top left; where, and the site, as buttons
  const title = "Full-Stack · AI/ML · Design · Photography", tp = seg(t, 43.4, 44.0);
  if (tp > 0) { txt(c, decode(title, tp * 1.2, 5, t), PAD, 112, { size: 30, w: 600, color: INK }); c.fillStyle = RED; c.fillRect(PAD, 132, measure(c, title, BODY, 30, 600) * E.outExpo(seg(t, 43.6, 44.2)), 2); }
  const hov = E.out2(seg(t, 45.25, 45.4)), press = t >= 45.55 && t < 45.72 ? 0.55 : 1;
  fxPill(c, PAD, H - 150, "Bangalore, KA, IN", t, 44.0, { size: 26, icon: (cx, x, y, s, col, hv) => pin(cx, x, y - (hv > 0 ? 3 : 0), s, col) });
  const url = fxPill(c, W - PAD, H - 150, "dhrumilkadchha.in", t, 44.3, { size: 26, align: "right", hover: t < 46.4 ? hov : 1 - seg(t, 46.4, 46.7) });
  // the cursor comes in, the button turns red, a click
  if (url && t >= 44.9) {
    const mv = E.io3(seg(t, 44.9, 45.3)), x0 = W * 0.52, y0 = H * 0.6, cxp = W * 0.86, cyp = H * 0.5;
    const u = 1 - mv, px = u * u * x0 + 2 * u * mv * cxp + mv * mv * url.cx, py = u * u * y0 + 2 * u * mv * cyp + mv * mv * url.cy;
    // the ASCII trail behind it
    c.save(); setFont(c, BODY, 20, 700); c.textAlign = "center"; c.textBaseline = "middle";
    for (let s = 0; s < 30; s++) { const ts = t - s / 60; if (ts < 44.9) break; const m2 = E.io3(seg(ts, 44.9, 45.3)), uu = 1 - m2; const qx = uu * uu * x0 + 2 * uu * m2 * cxp + m2 * m2 * url.cx, qy = uu * uu * y0 + 2 * uu * m2 * cyp + m2 * m2 * url.cy; if (s && Math.hypot(qx - px, qy - py) < 4) continue; c.fillStyle = s % 4 === 0 ? `rgba(229,37,37,${1 - s / 30})` : `rgba(180,180,180,${0.7 * (1 - s / 30)})`; c.fillText(GLYPHS[Math.floor(hash(s * 7 + Math.floor(ts * 60)) * GLYPHS.length)], qx + (hash(s + 3) - 0.5) * 20, qy + (hash(s + 9) - 0.5) * 20); }
    c.restore();
    if (t < 47.5) cursorDot(c, px, py, (hov > 0.5 ? 1.5 : 1) * press, E.outBack(seg(t, 45.25, 45.45)) * (1 - seg(t, 47.0, 47.3)));
    clickBurst(c, url.cx, url.cy, t, 45.6, 2.2);
    asciiWave(c, url.cx, url.cy, t, 45.62);
    shock(c, url.cx, url.cy, seg(t, 45.6, 46.3), { R: 900, w: 12 });
  }
  // everything but the name goes back to characters, and out; the name keeps its photographs
  const dis = seg(t, 48.6, 50.0);
  if (dis > 0) {
    LUM.globalCompositeOperation = "source-over"; LUM.drawImage(SC, 0, 0, 120, 68);
    LUM.globalCompositeOperation = "destination-out"; LUM.drawImage(FRC, 0, 0, 120, 68); LUM.globalCompositeOperation = "source-over";
    const d = LUM.getImageData(0, 0, 120, 68).data;
    c.save(); c.globalAlpha = dis; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore();
    c.save(); setFont(c, BODY, 17, 700); c.textAlign = "center"; c.textBaseline = "middle";
    for (let y = 0; y < 68; y++) for (let x = 0; x < 120; x++) { if (d[(y * 120 + x) * 4 + 3] < 250) continue; const v = (d[(y * 120 + x) * 4] * 0.3 + d[(y * 120 + x) * 4 + 1] * 0.59 + d[(y * 120 + x) * 4 + 2] * 0.11) / 255; if (v < 0.08) continue; const red = d[(y * 120 + x) * 4] > d[(y * 120 + x) * 4 + 1] * 1.6; c.fillStyle = red ? `rgba(229,37,37,${dis})` : `rgba(255,255,255,${v * dis})`; c.fillText(RAIN[Math.min(RAIN.length - 1, Math.floor(v * RAIN.length))], x * 16 + 8, y * 15.9 + 8); }
    c.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(FRC, 0, 0); c.restore();
  }
}

const SCENES = [
  [0, T0.name, sOpen], [T0.name, T0.site, sName], [T0.site, T0.work, sSite], [T0.work, T0.stats, sWork],
  [T0.what, T0.montage, sWhat], [T0.montage, T0.finale, sMontage], [T0.finale, STORY + 1, sFinale], // story time
];

/* ---------------- the lens ---------------- */
let GRAIN = [], VIG = null;
function makeLens() {
  for (let g = 0; g < 4; g++) {
    const c = mk(960, 540), x = c.getContext("2d"), d = x.createImageData(960, 540), r = rng(g * 99 + 1);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() + r() + r() - 1.5) * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); GRAIN.push(c);
  }
  VIG = mk(W, H); const v = VIG.getContext("2d"), g = v.createRadialGradient(W / 2, H / 2, H * 0.62, W / 2, H / 2, H * 1.2);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)"); v.fillStyle = g; v.fillRect(0, 0, W, H);
}
function lensAt(t) {
  const f = { shake: 0, flash: 0, rgb: 0, glitch: 0, zoom: 0, flare: 0, red: false };
  for (const h of HITS) {
    const d = t - h.t; if (d < 0 || d > 1.5) continue;
    f.shake += h.shake * Math.exp(-d * 7); f.rgb += h.rgb * Math.exp(-d * 9); f.zoom += h.zoom * Math.exp(-d * 6); f.flare = Math.max(f.flare, h.flare * Math.exp(-d * 5));
    const fl = h.flash * Math.exp(-d * 11); if (fl > f.flash) { f.flash = fl; f.red = h.red; }
    if (d < 0.11) f.glitch = Math.max(f.glitch, h.glitch);
  }
  return f;
}
function bars(t) { return t < 7.2 ? 138 : 138 * (1 - E.outExpo(seg(t, 7.2, 7.45))); }
function splitChannels(off) {
  const cols = ["#ff0000", "#00ff00", "#0000ff"];
  CH.forEach((cv, i) => { const c = cv.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(SC, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = cols[i]; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; });
  X.globalCompositeOperation = "source-over"; X.drawImage(CH[0], -off, 0);
  X.globalCompositeOperation = "lighter"; X.drawImage(CH[1], 0, 0); X.drawImage(CH[2], off, off * 0.3);
  X.globalCompositeOperation = "source-over";
}
function renderFrame(t) {
  const fi = Math.round(t * 60);
  S.save(); S.setTransform(1, 0, 0, 1, 0, 0); S.globalAlpha = 1; S.globalCompositeOperation = "source-over"; S.filter = "none"; S.fillStyle = BG; S.fillRect(0, 0, W, H);
  if (t >= ARC.a && t < ARC.b) { S.save(); sArchiveV1(S, t - ARC.a + ARC.v1); S.restore(); }
  else { const st = storyOf(t); for (const [a, b, fn] of SCENES) if (st >= a && st < b) { S.save(); fn(S, st); S.restore(); } }
  S.restore();
  const f = lensAt(t), r = rng(fi * 13 + 7);
  X.save(); X.fillStyle = "#000"; X.fillRect(0, 0, W, H);
  const sh = f.shake * 26, zx = 1 + f.zoom * 0.055;
  X.translate(W / 2 + (r() - 0.5) * sh, H / 2 + (r() - 0.5) * sh); X.scale(zx, zx); X.translate(-W / 2, -H / 2);
  if (f.rgb > 0.03) splitChannels(Math.min(30, f.rgb * 16)); else X.drawImage(SC, 0, 0);
  X.restore();
  if (f.glitch > 0) {
    T.globalCompositeOperation = "copy"; T.drawImage(OUT, 0, 0); T.globalCompositeOperation = "source-over";
    const n = 4 + Math.floor(f.glitch * 8);
    for (let k = 0; k < n; k++) { const y = r() * H, h = 6 + r() * 70, dx = (r() - 0.5) * 140 * f.glitch; X.drawImage(TMP, 0, y, W, h, dx, y, W, h); if (r() < 0.25) { X.fillStyle = `rgba(229,37,37,${0.35 * f.glitch})`; X.fillRect(0, y, W, h * 0.3); } }
  }
  if (f.flare > 0.02) { // an anamorphic streak across the frame
    X.save(); X.globalCompositeOperation = "lighter"; const y = H / 2 + (r() - 0.5) * 30, g = X.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, "rgba(229,37,37,0)"); g.addColorStop(0.5, `rgba(255,220,215,${0.55 * f.flare})`); g.addColorStop(1, "rgba(229,37,37,0)");
    X.fillStyle = g; X.fillRect(0, y - 2, W, 4); X.globalAlpha = 0.35 * f.flare; X.fillRect(0, y - 14, W, 28); X.restore();
  }
  X.save(); X.globalCompositeOperation = "overlay"; X.globalAlpha = t < 7.2 ? 0.2 : 0.11;
  const g = GRAIN[fi % 4], ox = Math.floor(r() * 64), oy = Math.floor(r() * 64); X.drawImage(g, -ox, -oy, W + 64, H + 64); X.restore();
  X.drawImage(VIG, 0, 0);
  if (f.flash > 0.01) { X.fillStyle = f.red ? `rgba(229,37,37,${Math.min(0.9, f.flash)})` : `rgba(255,255,255,${Math.min(0.95, f.flash)})`; X.fillRect(0, 0, W, H); }
  const b = bars(t); if (b > 0.5) { X.fillStyle = "#000"; X.fillRect(0, 0, W, b); X.fillRect(0, H - b, W, b); }
  const fade = Math.max(1 - seg(t, 0, 0.5), seg(t, DUR - 0.5, DUR)); if (fade > 0) { X.fillStyle = `rgba(0,0,0,${fade})`; X.fillRect(0, 0, W, H); }
}

/* ---------------- start ---------------- */
window.renderFrame = renderFrame;
window.FILM = { W, H, DUR, B, T0: T0R }; // the sound follows real time
(async () => {
  await loadAll(); glInit(); layoutName(); makeLens(); buildTimeline();
  window.CUES = CUES; window.READY = true;
  renderFrame(9.6);
  let playing = false, start = 0;
  addEventListener("keydown", (e) => { if (e.code === "Space") { playing = !playing; start = performance.now() / 1000 - (window.__t || 0); } });
  const loop = () => { if (playing) { window.__t = performance.now() / 1000 - start; if (window.__t > DUR) window.__t = 0; renderFrame(window.__t); } requestAnimationFrame(loop); };
  loop();
})();
