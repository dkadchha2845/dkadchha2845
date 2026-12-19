/* ============================================================
   The metal. A small WebGL renderer for the bars of the chrome DK
   mark, behind the nav logo's hover (nav-logo.js). Each bar is a
   textured quad with a few numbers to animate:
     x y w h   where it is, in CSS px of the canvas
     melt      0 solid .. 1 molten (flow noise bends the artwork)
     heat      0 cold .. 1 white-hot
     alpha
   ============================================================ */
const VERT = `
precision highp float;
attribute vec2 p; uniform vec2 uRes; uniform vec4 uBox; uniform float uMelt, uUnit; varying vec2 q; varying vec2 vPx;
void main(){
  vec2 g = 0.06 + uMelt * uUnit * 0.26 / uBox.zw;   // room around the artwork for the melt to run into
  q = p * (1.0 + 2.0 * g) - g;
  vPx = uBox.xy + q * uBox.zw;
  gl_Position = vec4(vPx / uRes * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;
const NOISE = `
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
const PIECE = `
precision highp float;
uniform sampler2D uTex; uniform vec4 uReg, uBox;
uniform float uTime, uMelt, uHeat, uAlpha, uSheen, uSeed, uUnit;
varying vec2 q; varying vec2 vPx;
${NOISE}
void main(){
  vec2 w = q * uBox.zw / uUnit * 3.2 + uSeed;        // same grain of melt at any size
  vec2 d = vec2(n(w + uTime * 0.9), n(w.yx - uTime * 0.8 + 9.0)) - 0.5;
  d += 0.5 * (vec2(n(w * 2.3 - uTime), n(w.yx * 2.1 + uTime + 4.0)) - 0.5);
  vec2 s = q + d * uMelt * uUnit * 0.34 / uBox.zw;
  vec4 c = vec4(0.0);
  if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) c = texture2D(uTex, uReg.xy + s * uReg.zw);
  float l = dot(c.rgb, vec3(0.4, 0.35, 0.25)) / max(c.a, 0.001);
  vec3 hot = mix(vec3(0.75, 0.05, 0.03), vec3(1.0, 0.93, 0.88), smoothstep(0.12, 0.75, l + d.x * 0.7 + uHeat * 0.18));
  c.rgb = mix(c.rgb, hot * c.a, uHeat);
  // a light passes over the metal
  float b = (vPx.x + vPx.y * 0.45) / uUnit - uSheen;
  c.rgb += c.a * vec3(1.0, 0.86, 0.84) * exp(-b * b * 22.0) * (0.2 + 0.7 * l);
  gl_FragColor = c * uAlpha;
}`;

/* Geometry of the mark, in logo pixels: the eight bars it is built from.
   [x, y, w, h, the way it flies off dx, dy] */
export const DK = { w: 1544, h: 1332 };
const BARS = [
  [0, 0, 770, 271, -1, -0.5], [0, 271, 388, 787, -1, 0], [388, 271, 382, 787, 0, 1], [0, 1058, 770, 274, -0.5, 1],
  [770, 0, 250, 656, 0, -1], [1020, 0, 524, 656, 1, -0.7], [770, 656, 250, 676, 0, 1], [1020, 656, 524, 676, 1, 0.7],
];

export const loadImage = (src) => new Promise((ok, no) => {
  const im = new Image();
  im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
  im.onerror = no;
  im.src = src;
});

/* unit: the length the melt and the light are measured in, from the canvas size.
   null without WebGL. */
export function foundry(canvas, { unit }) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, PIECE]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (let i = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(prog, i); U[name] = gl.getUniformLocation(prog, name); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const pieces = [], light = { v: -2 }, t0 = performance.now();
  let W = 1, H = 1, u = 1, raf = 0, before = () => {};
  const size = () => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; u = unit(W, H);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    before();
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uTime, (now - t0) / 1000); gl.uniform1f(U.uUnit, u); gl.uniform1f(U.uSheen, light.v);
    for (const p of pieces) {
      if (p.alpha <= 0.003) continue;
      gl.bindTexture(gl.TEXTURE_2D, p.tex);
      gl.uniform4fv(U.uReg, p.reg); gl.uniform4f(U.uBox, p.x, p.y, p.w, p.h);
      gl.uniform1f(U.uMelt, p.melt); gl.uniform1f(U.uHeat, p.heat); gl.uniform1f(U.uAlpha, p.alpha); gl.uniform1f(U.uSeed, p.seed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
  return {
    light, size, unit: () => u,
    texture(img) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      return t;
    },
    /* the mark's bars at a place and scale; hx / hy remember home */
    mark(tex, x, y, k) {
      return BARS.map(([bx, by, bw, bh, dx, dy], i) => {
        const p = { tex, reg: [bx / DK.w, by / DK.h, bw / DK.w, bh / DK.h], x: x + bx * k, y: y + by * k, w: bw * k, h: bh * k, hx: x + bx * k, hy: y + by * k, dx, dy, melt: 0, heat: 0, alpha: 0, seed: i * 3.7 };
        pieces.push(p);
        return p;
      });
    },
    onFrame(fn) { before = fn; },
    start() { if (!raf) raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
