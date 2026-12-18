/* ============================================================
   01 · The monitor: the portrait as a dithered signal.

   A single WebGL quad. Outside the loupe the photo is an ordered
   (Bayer 8x8) dither in white on black, like a halftone on a CRT.
   The cursor is a loupe: inside it the real photograph develops,
   slightly magnified, with a red chromatic rim. Every few seconds
   a tracking glitch rolls through. As the hero scrolls away the
   dither coarsens (the signal degrades).

   Draws only when something changes (hover, glitch, scroll).
   Without WebGL the <img> stays, in grayscale (see CSS).
   ============================================================ */
const VERT = "attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;        // canvas size, px
uniform float uImgAspect; // image w / h
uniform vec2 uMouse;      // px, origin bottom-left
uniform float uLens;      // loupe radius, px
uniform float uPix;       // dither cell, px
uniform float uGlitch;    // 0..1
uniform float uTime;
uniform float uDegrade;   // 0..1

float bayer8(vec2 p){
  // 8x8 ordered dither threshold built from 2x2 recursion
  vec2 a = mod(p, 2.0);
  vec2 b = mod(floor(p / 2.0), 2.0);
  vec2 c = mod(floor(p / 4.0), 2.0);
  float t1 = mod(a.x * 2.0 + a.y * 3.0, 4.0);
  float t2 = mod(b.x * 2.0 + b.y * 3.0, 4.0);
  float t3 = mod(c.x * 2.0 + c.y * 3.0, 4.0);
  return (t1 * 16.0 + t2 * 4.0 + t3 + 0.5) / 64.0;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// object-fit: cover, object-position: 50% 30%
vec2 coverUv(vec2 uv){
  float ca = uRes.x / uRes.y;
  vec2 s = vec2(1.0);
  if (ca > uImgAspect) s.y = uImgAspect / ca; else s.x = ca / uImgAspect;
  vec2 off = vec2(0.5, 0.7) * (1.0 - s);  // y flipped: 30% from top
  return uv * s + off;
}
vec3 tex(vec2 uv){ return texture2D(uTex, clamp(coverUv(uv), 0.001, 0.999)).rgb; }

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = vUv;

  // tracking glitch: a band of rows slides sideways
  float row = floor(frag.y / 6.0);
  float band = step(0.82, hash(vec2(row, floor(uTime * 9.0)))) * uGlitch;
  uv.x += (hash(vec2(row, uTime)) - 0.5) * 0.06 * band;

  // the loupe
  float d = distance(frag, uMouse);
  float inLens = 1.0 - smoothstep(uLens - 1.5, uLens + 0.5, d);

  // dithered signal
  float cell = uPix * (1.0 + uDegrade * 4.0);
  vec2 cellId = floor(frag / cell);
  vec2 cuv = (cellId + 0.5) * cell / uRes;
  vec3 c = tex(cuv);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  // burn the edges in, like printing under the enlarger: the face holds,
  // the bright ceiling and the busy arches fall away
  vec2 q = (cuv - vec2(0.5, 0.6)) * vec2(uRes.x / uRes.y, 1.0);
  float burn = 1.0 - smoothstep(0.18, 0.62, length(q));
  lum *= mix(0.42, 1.12, burn);
  lum = clamp((lum - 0.05) * 1.6, 0.0, 1.0);
  lum = mix(lum, lum * lum * (3.0 - 2.0 * lum), 0.7);  // S-curve: fewer mid-tones
  lum += (hash(cellId + floor(uTime * 6.0)) - 0.5) * 0.18 * uDegrade;
  // tri-tone ordered dither: black shadows, red mid-tones, white highlights
  float th = bayer8(cellId);
  float lv = floor(lum * 2.0 + th);
  vec3 sig = lv < 0.5 ? vec3(0.02) : (lv < 1.5 ? vec3(0.898, 0.145, 0.145) : vec3(0.97));

  // the developed photo inside the loupe (magnified, chromatic rim)
  vec2 toC = (frag - uMouse) / max(uLens, 1.0);
  float rr = clamp(length(toC), 0.0, 1.0);
  vec2 mag = (uMouse + (frag - uMouse) * (0.8 + 0.2 * rr * rr)) / uRes;
  vec2 ab = toC * pow(rr, 3.0) * 0.012;
  vec3 photo = vec3(tex(mag + ab).r, tex(mag).g, tex(mag - ab).b);
  photo = mix(vec3(dot(photo, vec3(0.299, 0.587, 0.114))), photo, 0.88);

  vec3 col = mix(sig, photo, inLens);
  // the rim: a red ring
  float ring = (1.0 - smoothstep(0.0, 1.6, abs(d - uLens))) * step(2.0, uLens);
  col = mix(col, vec3(0.898, 0.145, 0.145), ring);

  // the glitch band brightens a little
  col += band * 0.12;
  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
  return s;
}

export function initLens({ reduced = false, touch = false } = {}) {
  const monitor = document.getElementById("monitor");
  const canvas = document.getElementById("lensGl");
  const img = document.getElementById("lensImg");
  if (!monitor || !canvas || !img) return null;

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uTex", "uRes", "uImgAspect", "uMouse", "uLens", "uPix", "uGlitch", "uTime", "uDegrade"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  const texture = gl.createTexture();
  let ready = false;
  const upload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uTex, 0);
    gl.uniform1f(U.uImgAspect, (img.naturalWidth || 1200) / (img.naturalHeight || 1600));
    ready = true;
    monitor.classList.add("has-gl");
    dirty = true; kick();
  };

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const state = { mx: 0, my: 0, tx: 0, ty: 0, lens: 0, lensT: 0, glitch: 0, degrade: 0, t0: performance.now() };
  let dirty = true, raf = 0, visible = true, w = 1, h = 1;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    if (!state.tx) { state.tx = state.mx = w * 0.5; state.ty = state.my = h * 0.62; }
    dirty = true; kick();
  };

  const draw = (now) => {
    gl.uniform2f(U.uRes, w, h);
    gl.uniform2f(U.uMouse, state.mx, state.my);
    gl.uniform1f(U.uLens, state.lens);
    gl.uniform1f(U.uPix, Math.max(3, Math.round(3 * dpr)));
    gl.uniform1f(U.uGlitch, state.glitch);
    gl.uniform1f(U.uTime, (now - state.t0) / 1000);
    gl.uniform1f(U.uDegrade, state.degrade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const tick = (now) => {
    raf = 0;
    if (!ready || !visible) return;
    const k = reduced ? 1 : 0.2;
    state.mx += (state.tx - state.mx) * k;
    state.my += (state.ty - state.my) * k;
    state.lens += (state.lensT - state.lens) * (reduced ? 1 : 0.14);
    const moving = Math.abs(state.tx - state.mx) > 0.3 || Math.abs(state.ty - state.my) > 0.3 || Math.abs(state.lensT - state.lens) > 0.3;
    if (moving || dirty || state.glitch > 0) { draw(now); dirty = false; }
    if (moving || state.glitch > 0) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  /* pointer: the loupe follows; touch shows it while the finger is down */
  const R = () => Math.min(w, h) * (touch ? 0.3 : 0.24);
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    state.tx = (e.clientX - r.left) * dpr;
    state.ty = (r.bottom - e.clientY) * dpr;
  };
  monitor.addEventListener("pointerenter", (e) => { toLocal(e); if (e.pointerType === "mouse") { state.mx = state.tx; state.my = state.ty; } state.lensT = R(); kick(); });
  monitor.addEventListener("pointermove", (e) => { toLocal(e); state.lensT = R(); kick(); });
  monitor.addEventListener("pointerleave", () => { state.lensT = 0; kick(); });
  monitor.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") { setTimeout(() => { state.lensT = 0; kick(); }, 700); } });
  monitor.addEventListener("pointercancel", () => { state.lensT = 0; kick(); });

  /* a tracking glitch now and then (not while reduced) */
  let glitchTimer = 0;
  const scheduleGlitch = () => {
    clearTimeout(glitchTimer);
    if (reduced) return;
    glitchTimer = setTimeout(() => {
      if (visible && !document.hidden && window.gsap) {
        gsap.fromTo(state, { glitch: 1 }, { glitch: 0, duration: 0.28, ease: "steps(4)", onUpdate: () => { dirty = true; kick(); } });
      }
      scheduleGlitch();
    }, 3800 + Math.random() * 3200);
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { dirty = true; kick(); } }).observe(monitor);
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; monitor.classList.remove("has-gl"); });

  resize();
  if (img.complete && img.naturalWidth) upload(); else img.addEventListener("load", upload, { once: true });
  scheduleGlitch();

  return {
    /* 0..1: the signal degrades as the hero leaves */
    setDegrade(v) { if (Math.abs(v - state.degrade) < 0.004) return; state.degrade = v; dirty = true; kick(); },
    glitch() { if (window.gsap && !reduced) gsap.fromTo(state, { glitch: 1 }, { glitch: 0, duration: 0.45, ease: "steps(5)", onUpdate: () => { dirty = true; kick(); } }); },
  };
}
