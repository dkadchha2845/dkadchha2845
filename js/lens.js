/* ============================================================
   The lens. One full-screen WebGL canvas for the loading screen
   (boot.js): a picture that can be racked in and out of focus, on
   grainy film. Everything is one image, so nothing has a hard edge
   unless it is in focus. The numbers to animate:

     blur    px of defocus (0 = pin sharp)
     gain    how strongly the blurred light exposes the film
     flood   0..1 light over the whole frame (1 = fully exposed, opaque)
     swap    0 the DK mark .. 1 the hero title
     ink     0 the title glows red .. 1 its own colour
     scale   of the mark; breathe: of the title (1 = exactly in place)
     sheen   position of the light running over the mark
     grain   film grain; snow / cell: pixel static and its pixel size
     room    the dark behind it all; paper: 1 when the page behind is white
     alpha   the whole canvas

   Defocus: the picture is halved again and again into small textures;
   a smooth (bicubic) read between two of them is a soft, wide blur for
   the price of a few taps at any radius.
   ============================================================ */
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`; // v: 0,0 is the bottom left
const PICTURE = `
uniform sampler2D uLogo, uWord; uniform vec4 uLogoBox, uWordBox; uniform vec3 uTint; uniform float uSwap, uSheen;
vec4 inBox(sampler2D t, vec4 b, vec2 px){ vec2 k = (px - b.xy) / b.zw; return k.x < 0.0 || k.x > 1.0 || k.y < 0.0 || k.y > 1.0 ? vec4(0.0) : texture2D(t, k); }
vec4 picture(vec2 px){
  vec4 c = vec4(0.0);
  if (uSwap < 1.0) {
    vec4 l = inBox(uLogo, uLogoBox, px);
    float b = ((px.x - uLogoBox.x) + (px.y - uLogoBox.y) * 0.45) / uLogoBox.z - uSheen;
    l.rgb += l.a * vec3(1.0, 0.84, 0.82) * exp(-b * b * 26.0) * (0.2 + 0.6 * l.r);
    c += l * (1.0 - uSwap);
  }
  if (uSwap > 0.0) { float a = inBox(uWord, uWordBox, px).a; c += vec4(uTint, 1.0) * a * uSwap; }
  return c;
}`;
const SCENE = `precision highp float; varying vec2 v; uniform vec2 uRes; ${PICTURE}
void main(){ gl_FragColor = picture(vec2(v.x, 1.0 - v.y) * uRes); }`;
const HALVE = `precision highp float; varying vec2 v; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ gl_FragColor = texture2D(uTex, v) * 0.5 + 0.125 * (texture2D(uTex, v + uPx) + texture2D(uTex, v - uPx) + texture2D(uTex, v + vec2(uPx.x, -uPx.y)) + texture2D(uTex, v - vec2(uPx.x, -uPx.y))); }`;
const FILM = `precision highp float; varying vec2 v; uniform vec2 uRes; ${PICTURE}
uniform sampler2D uA, uB; uniform vec2 uSa, uSb;
uniform float uTime, uTick, uDpr, uBlur, uMix, uGain, uFlood, uGrain, uSnow, uCell, uRoom, uPaper, uAlpha;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
vec4 cubic(sampler2D t, vec2 uv, vec2 s){           // B-spline read in four taps: no visible texels
  vec2 p = uv * s - 0.5, f = fract(p), i = p - f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0, w3 = f3 / 6.0;
  vec2 a = w0 + w1, b = w2 + w3, o0 = (i + w1 / a - 0.5) / s, o1 = (i + 1.5 + w3 / b) / s;
  return (texture2D(t, vec2(o0.x, o0.y)) * a.x + texture2D(t, vec2(o1.x, o0.y)) * b.x) * a.y + (texture2D(t, vec2(o0.x, o1.y)) * a.x + texture2D(t, vec2(o1.x, o1.y)) * b.x) * b.y;
}
void main(){
  vec2 px = vec2(v.x, 1.0 - v.y) * uRes, dev = floor(gl_FragCoord.xy);
  float far = smoothstep(3.0, 34.0, uBlur);          // how far out of focus: 0 the picture, 1 only its light
  vec2 q = px;
  if (far > 0.0) {                                   // the light drifts, and the grain scatters it
    vec2 w = px / min(uRes.x, uRes.y) * 1.5;
    q += (vec2(n(w + uTime * 0.23), n(w.yx - uTime * 0.19 + 7.0)) - 0.5) * 130.0 * far;
  }
  vec2 sand = h2(dev / max(uDpr * 0.62, 1.0) + uTick * 17.0) - 0.5;
  q += sand * uBlur * 0.85 * uGrain;
  vec2 k = vec2(q.x / uRes.x, 1.0 - q.y / uRes.y);
  vec4 soft = mix(cubic(uA, k, uSa), cubic(uB, k, uSb), uMix);
  vec4 pic = uBlur < 1.6 ? mix(picture(px), soft, smoothstep(0.0, 1.6, uBlur)) : soft;
  // the mark's white highlights average to pink when they blur: keep it signal red
  float lum = dot(pic.rgb, vec3(0.3, 0.4, 0.3)) / max(pic.a, 0.001);
  pic.rgb = mix(pic.rgb, vec3(1.0, 0.13, 0.12) * pic.a * (0.5 + 0.95 * lum), smoothstep(0.5, 14.0, uBlur) * 0.8 * (1.0 - uSwap));

  // exposure: blurred light burns into the film, red first, then hot
  float g = h1(floor(dev / max(uDpr * 0.62, 1.0)) + uTick * 31.0) - 0.5;
  vec2 c = v - 0.5; c.x *= uRes.x / uRes.y;
  float I = soft.a * uGain + uFlood * (1.75 - 1.05 * length(c));
  I *= 1.0 + g * 0.85 * uGrain;
  float a = 1.0 - exp(-max(I, 0.0) * 1.9);
  a = mix(a, 1.0, smoothstep(0.55, 1.0, uFlood));
  vec3 burn = mix(mix(vec3(0.36, 0.012, 0.018), vec3(0.95, 0.16, 0.15), uPaper), vec3(0.898, 0.125, 0.125), smoothstep(0.12, 1.05, I));
  burn = mix(burn, vec3(1.0, 0.47, 0.40), smoothstep(1.25, 3.1, I) * 0.85);
  burn += g * 0.16 * uGrain;
  vec4 light = vec4(clamp(burn, 0.0, 1.0) * a, a);
  vec4 o = mix(pic, light, far);

  // the dark room, with pixel static that gets finer and finer until it is film grain
  float s = h1(floor(dev / (uCell * uDpr)) + uTick * 13.0);
  float edge = 1.0 - 0.55 * smoothstep(0.35, 1.05, length(c));
  vec3 dark = vec3(0.016) + (s * s) * uSnow * edge;
  o += vec4(dark, 1.0) * (1.0 - o.a) * uRoom;
  gl_FragColor = o * uAlpha;
}`;

/* logo: {img, box}, word: {paint(ctx), box, ink} or null (title off screen).
   Boxes are [x, y, w, h] in CSS px. null when there is no WebGL. */
export function lens(canvas, logo, word) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = (frag) => {
    const prog = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, "p"); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const U = {};
    for (let i = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(prog, i); U[name] = gl.getUniformLocation(prog, name); }
    return { prog, U };
  };
  const scene = program(SCENE), halve = program(HALVE), film = program(FILM);
  if (!scene || !halve || !film) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1;
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H))); // keep 4K screens smooth
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);

  const params = () => [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
  const picture = (src) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); params();
    return t;
  };
  const c = document.createElement("canvas"), g = c.getContext("2d");
  let wordBox = [0, 0, 1, 1];
  if (word) {
    const [x, y, w, h] = word.box;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    wordBox = [x, y, c.width / dpr, c.height / dpr];
    g.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr); word.paint(g);
  } else c.width = c.height = 1;
  const logoTex = picture(logo.img), wordTex = picture(c), ink = word ? word.ink : [1, 1, 1];

  // the halved copies; half floats keep faint light smooth, 8 bits will do without them
  const hf = gl.getExtension("OES_texture_half_float");
  const fine = hf && gl.getExtension("OES_texture_half_float_linear") && (gl.getExtension("EXT_color_buffer_half_float"), true);
  const build = (type) => {
    const out = [];
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (let i = 0, w = Math.ceil(W / 2), h = Math.ceil(H / 2); i < 7; i++, w = Math.max(2, Math.ceil(w / 2)), h = Math.max(2, Math.ceil(h / 2))) {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null); params();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
      out.push({ tex, fb, w, h });
    }
    return out;
  };
  const steps = (fine && build(hf.HALF_FLOAT_OES)) || build(gl.UNSIGNED_BYTE);
  if (!steps) return null;

  const state = { blur: 0, gain: 1, flood: 0, swap: 0, ink: 0, scale: 1, breathe: 1, sheen: -1, grain: 1, snow: 0, cell: 1, room: 1, paper: 0, alpha: 1 };
  const RED = [0.898, 0.145, 0.145], t0 = performance.now();
  let raf = 0, alive = true;
  const at = ([x, y, w, h], k, cx, cy) => [cx + (x - cx) * k, cy + (y - cy) * k, w * k, h * k];
  const bind = (unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };
  const paint = (U) => { // the picture's own uniforms
    const s = state, l = at(logo.box, s.scale, W / 2, H / 2), w = at(wordBox, s.breathe, W / 2, H / 2);
    bind(0, logoTex, U.uLogo); bind(1, wordTex, U.uWord);
    gl.uniform4fv(U.uLogoBox, l); gl.uniform4fv(U.uWordBox, w); gl.uniform2f(U.uRes, W, H);
    gl.uniform3f(U.uTint, ...RED.map((r, i) => r + (ink[i] - r) * s.ink)); gl.uniform1f(U.uSwap, s.swap); gl.uniform1f(U.uSheen, s.sheen);
  };
  const frame = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const s = state, time = (now - t0) / 1000;
    // which two copies hold this much blur (copy i reads as about 1.5 * 2^i px)
    const L = Math.max(0, Math.min(steps.length - 1.001, Math.log2(Math.max(s.blur, 0.01) / 1.5))), lo = Math.floor(L), need = lo + 1;
    if (s.blur > 0) {
      gl.useProgram(scene.prog);
      gl.bindFramebuffer(gl.FRAMEBUFFER, steps[0].fb); gl.viewport(0, 0, steps[0].w, steps[0].h);
      paint(scene.U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(halve.prog);
      for (let i = 1; i <= need; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, steps[i].fb); gl.viewport(0, 0, steps[i].w, steps[i].h);
        bind(0, steps[i - 1].tex, halve.U.uTex); gl.uniform2f(halve.U.uPx, 1 / steps[i - 1].w, 1 / steps[i - 1].h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    const U = film.U;
    gl.useProgram(film.prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    paint(U);
    bind(2, steps[lo].tex, U.uA); bind(3, steps[need].tex, U.uB);
    gl.uniform2f(U.uSa, steps[lo].w, steps[lo].h); gl.uniform2f(U.uSb, steps[need].w, steps[need].h); gl.uniform1f(U.uMix, L - lo);
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uTick, Math.floor(time * 24) % 97); gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uBlur, s.blur); gl.uniform1f(U.uGain, s.gain); gl.uniform1f(U.uFlood, s.flood); gl.uniform1f(U.uGrain, s.grain);
    gl.uniform1f(U.uSnow, s.snow); gl.uniform1f(U.uCell, Math.max(1, Math.round(s.cell))); gl.uniform1f(U.uRoom, s.room); gl.uniform1f(U.uPaper, s.paper); gl.uniform1f(U.uAlpha, s.alpha);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  raf = requestAnimationFrame(frame);
  return {
    state,
    destroy() {
      if (!alive) return;
      alive = false; cancelAnimationFrame(raf);
      const ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext();
    },
  };
}
