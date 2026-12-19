/* ============================================================
   Liquid glass: a hill of thick red glass that rises over the page,
   covers it for a moment and runs off at the top. One element does it
   everywhere: between two sections, driven by the scroll, and at the
   end of the loading screen (js/boot.js), driven by the clock.

   Two layers share one outline: .flow__glass blurs the live page behind
   it (backdrop-filter, cut to the outline), and a WebGL canvas adds the
   light: the body of the glass, its wet edges, and the glow of the
   darkroom lamp along the crest. Without WebGL the glass is plain red.
   ============================================================ */
const CREST = 0.62; // where the hill is highest, across the window
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform vec4 uEdge; uniform float uT, uS, uW, uK, uLight, uA, uGlow;
float wob(float x, float k){ x *= uK; return sin(x*3.1 + uT*.9 + k)*.5 + sin(x*5.7 - uT*1.25 + k*1.7)*.3 + sin(x*9.3 + uT*1.8 + k*2.3)*.14; }
float bell(float x){ float a = (x - ${CREST}) / uW; return exp(-a*a); }
float front(float x){ return uEdge.x + uEdge.y*bell(x) + uS*wob(x, 0.); }
float back(float x){ return uEdge.z + uEdge.w*bell(x) + uS*wob(x, 2.1); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y, e = .004;
  float sf = (front(uv.x+e) - front(uv.x-e)) / (2.*e) / asp, sb = (back(uv.x+e) - back(uv.x-e)) / (2.*e) / asp;
  float df = (front(uv.x) - uv.y) / sqrt(1. + sf*sf), db = (uv.y - back(uv.x)) / sqrt(1. + sb*sb);
  vec2 nf = normalize(vec2(-sf, 1.)), nb = normalize(vec2(sb, -1.));
  float d = min(df, db), px = 1. / uRes.y;
  vec3 red = vec3(.898, .145, .145), hot = vec3(1., .90, .88), deep = mix(vec3(.30, .012, .022), vec3(.80, .045, .06), uLight);

  // the liquid inside moves slowly and travels with the hill
  vec2 p = vec2(uv.x*asp, uv.y - uEdge.x*.55) * 2.1;
  p += .36 * vec2(sin(p.y*2.1 + uT*.5), cos(p.x*1.8 - uT*.4));
  p += .20 * vec2(sin(p.y*4.3 - uT*.7), cos(p.x*3.7 + uT*.6));
  vec2 g = vec2(cos(p.x*2.6 + p.y*1.1), sin(p.y*2.9 - p.x*.8));
  float fold = pow(1. - abs(sin(p.x*1.5 + sin(p.y*1.7))), 5.);

  // thick glass: flat in the middle, rounded towards both edges
  float bf = 1. - clamp(df / .15, 0., 1.), bb = 1. - clamp(db / .15, 0., 1.);
  vec3 n = normalize(vec3((nf*bf*bf + nb*bb*bb) * 1.7 + g*.2, 1.));
  float s1 = pow(max(dot(n, normalize(vec3(-.42, .70, 1.5))), 0.), 34.);
  float s2 = pow(max(dot(n, normalize(vec3(.55, -.62, 1.3))), 0.), 20.);
  float lamp = exp(-pow((df - .045) / .030, 2.)) * (.22 + .78*bell(uv.x));

  vec3 col = mix(deep, red, clamp(smoothstep(.40, .0, d) + fold*.30, 0., 1.));
  col = mix(col, hot, clamp(lamp*.62 + s1*.34 + fold*s1*.3, 0., .9));
  col += red * s2 * .35;
  float body = mix(.90, mix(.66, .60, uLight), smoothstep(0., .34, d));
  float a = clamp(body + lamp*.1 + s1*.14, 0., 1.) * smoothstep(-px, px, d);

  // the glow it throws ahead of itself, and a fainter one behind
  float out_ = (exp(min(df, 0.) / .060) * step(df, 0.) * .55 + exp(min(db, 0.) / .035) * step(db, 0.) * .28) * uGlow;
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 90.; // hides the steps in the gradients
  a = clamp(max(a, out_ * (1. - smoothstep(-px, px, d))) + noise * .6, 0., 1.);
  gl_FragColor = vec4(clamp(mix(red, col, smoothstep(-px, px, d)) + noise, 0., 1.) * a, a) * uA;
}`;

function shader(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }"));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = {}; ["uRes", "uEdge", "uT", "uS", "uW", "uK", "uLight", "uA", "uGlow"].forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
  return { gl, u };
}

let one = null;
export function getFlow() {
  if (one) return one;
  const el = document.createElement("div");
  el.className = "flow"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<div class="flow__glass"></div><canvas class="flow__light"></canvas>';
  document.body.append(el);
  const glass = el.firstChild, canvas = el.lastChild;
  let view = shader(canvas), shown = false;
  if (!view) el.classList.add("is-plain");
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); view = null; el.classList.add("is-plain"); });

  const hill = (w, h) => 0.26 * clamp(1.6 / (w / h), 1, 1.9), waves = (w, h) => clamp(w / h / 1.6, 0.4, 1.15);
  /* one edge of the glass, as points from left to right in pixels from the top; the same sums as in the shader */
  const edge = (base, rise, slosh, time, k) => {
    const w = innerWidth, h = innerHeight, wide = hill(w, h), f = waves(w, h), out = [];
    for (let i = 0; i <= 32; i++) {
      const x = i / 32, a = (x - CREST) / wide, q = x * f;
      const wob = Math.sin(q * 3.1 + time * 0.9 + k) * 0.5 + Math.sin(q * 5.7 - time * 1.25 + k * 1.7) * 0.3 + Math.sin(q * 9.3 + time * 1.8 + k * 2.3) * 0.14;
      out.push(`${(x * w).toFixed(1)}px ${((1 - (base + rise * Math.exp(-a * a) + slosh * wob)) * h).toFixed(1)}px`);
    }
    return out;
  };

  one = {
    el, busy: false,
    /* front and back: where its two edges are, 0 the foot of the window and 1 the top; rise: how far the hill stands above them.
       Returns the line of the back edge, for cutting what it uncovers. */
    draw({ front, rise, back, backRise, slosh = 0.014, time = 0, alpha = 1, glow = 1 }) {
      if (!shown) { el.style.display = "block"; shown = true; }
      const w = innerWidth, h = innerHeight, tail = edge(back, backRise, slosh, time, 2.1);
      glass.style.clipPath = `polygon(${edge(front, rise, slosh, time, 0).join(",")},${[...tail].reverse().join(",")})`;
      glass.style.opacity = alpha;
      if (view) {
        const { gl, u } = view, dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (w * h)));
        const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
        gl.uniform2f(u.uRes, cw, ch); gl.uniform4f(u.uEdge, front, rise, back, backRise);
        gl.uniform1f(u.uT, time); gl.uniform1f(u.uS, slosh); gl.uniform1f(u.uW, hill(w, h)); gl.uniform1f(u.uK, waves(w, h));
        gl.uniform1f(u.uLight, document.documentElement.dataset.theme === "light" ? 1 : 0);
        gl.uniform1f(u.uA, alpha); gl.uniform1f(u.uGlow, glow);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      return tail;
    },
    hide() { if (shown) { el.style.display = "none"; shown = false; } },
  };
  return one;
}

/* How the glass stands at one moment of its way over the window, t from 0 (not there yet) to 1 (gone). */
export function pose(t, lead = 0.62) {
  const a = ease(t / lead), b = ease((t - (1 - lead)) / lead);
  return { front: -0.09 + 1.2 * a, rise: 0.3 * Math.sin(Math.PI * a), back: -0.09 + 1.2 * b, backRise: 0.3 * Math.sin(Math.PI * b), glow: ease(Math.min(t, 1 - t) / 0.07) };
}

/* Between sections: while the line between two of them crosses the window, the glass crosses with it. */
export function initFlow({ sections, reduced = false }) {
  if (reduced || !sections.length) return;
  const flow = getFlow(), root = document.documentElement;
  let was = -1, on = false, alpha = 0, slosh = 0, pace = 0, time = 0;
  gsap.ticker.add((_, ms) => {
    if (flow.busy) return;
    const y = scrollY, h = innerHeight, dt = Math.min(0.05, ms / 1000);
    if (y === was && !on) return;
    const moved = was < 0 ? 0 : Math.abs(y - was) / h / Math.max(0.008, dt); // windows per second
    was = y;
    let t = 0;
    for (const s of sections) {
      const top = s.getBoundingClientRect().top, up = 1 - top / h;
      if (up > 0 && up < 1) t = up / clamp((root.scrollHeight - y - top) / h, 0.2, 1); // the last section may be shorter than the window
    }
    const at = pose(t);
    if (t <= 0.004 || at.back > 1.07) { // not there yet, or all of it is above the window
      if (on) { flow.hide(); on = false; alpha = 0; }
      return;
    }
    on = true; time += dt;
    pace += (moved - pace) * Math.min(1, dt * 9);
    slosh += (Math.min(0.03, pace * 0.012) - slosh) * Math.min(1, dt * 5);
    // a jump across several sections (the menu) must not flash red once for each of them
    alpha += (1 - ease((pace - 2.6) / 2.4) - alpha) * Math.min(1, dt * 14);
    flow.draw({ ...at, slosh: 0.012 + slosh, time, alpha });
  });
}
