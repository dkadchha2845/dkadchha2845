/* ============================================================
   Prism glass: a hill of clear, thick glass that rises over the page
   between two sections, blurs it for a moment and runs off at the top.
   It has no colour of its own: the page shows through it, blurred, and
   along its edges the light comes apart into a spectrum, the way it
   does at the edge of a prism.

   The layers share one outline. Three .flow__glass layers blur the live
   page behind it (backdrop-filter, each cut a little further inside the
   outline and blurring more, so the blur comes on gradually instead of
   along a line), and a WebGL canvas adds the light: the spectral
   fringes along both edges (and a fainter echo inside them), a thin-film
   sheen that moves with the folds of the glass, and the highlights.
   Without WebGL it is the blur alone.

   Between sections it answers the scroll: the faster the page moves, the
   more the hill swells and sloshes, the further it leans, the faster the
   liquid inside turns, the stronger the blur, and the more its trailing
   edge smears, like a photograph of something moving.
   ============================================================ */
const CREST = 0.62; // where the hill is highest, across the window
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

const FRAG = `
precision highp float;
uniform vec2 uRes, uF; uniform vec4 uEdge; uniform float uT, uS, uW, uK, uLight, uA, uGlow, uV, uC;
vec3 spec(float h){ return clamp(abs(mod(h*6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); } // red, yellow, green, cyan, blue, violet
float wob(float x, float k){ x *= uK; return sin(x*3.1 + uT*.9 + k)*.5 + sin(x*5.7 - uT*1.25 + k*1.7)*.3 + sin(x*9.3 + uT*1.8 + k*2.3)*.14 + uV*sin(x*15.7 - uT*3.3 + k*3.1)*.2; }
float bell(float x){ float a = (x - uC) / uW; return exp(-a*a); }
float front(float x){ return uEdge.x + uEdge.y*bell(x) + uS*wob(x, 0.); }
float back(float x){ return uEdge.z + uEdge.w*bell(x) + uS*(1. + uV*.8)*wob(x, 2.1); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y, e = .004;
  float sf = (front(uv.x+e) - front(uv.x-e)) / (2.*e) / asp, sb = (back(uv.x+e) - back(uv.x-e)) / (2.*e) / asp;
  float df = (front(uv.x) - uv.y) / sqrt(1. + sf*sf), db = (uv.y - back(uv.x)) / sqrt(1. + sb*sb);
  vec2 nf = normalize(vec2(-sf, 1.)), nb = normalize(vec2(sb, -1.));
  float d = min(df, db);

  // the liquid inside moves slowly and travels with the hill
  vec2 p = vec2(uv.x*asp, uv.y - uEdge.x*.55) * 2.1;
  p += .36 * vec2(sin(p.y*2.1 + uT*.5), cos(p.x*1.8 - uT*.4));
  p += .20 * vec2(sin(p.y*4.3 - uT*.7), cos(p.x*3.7 + uT*.6));
  vec2 g = vec2(cos(p.x*2.6 + p.y*1.1), sin(p.y*2.9 - p.x*.8));
  float fold = pow(1. - abs(sin(p.x*1.5 + sin(p.y*1.7))), 5.);

  // thick glass: flat in the middle, rounded towards both edges, broadly, so no bright line runs along them
  float bf = 1. - clamp(df / (.2 + uF.x*1.5), 0., 1.), bb = 1. - clamp(db / (.2 + uF.y*1.5), 0., 1.);
  vec3 n = normalize(vec3((nf*bf*bf + nb*bb*bb) * 1.15 + g*.24, 1.));
  float s1 = pow(max(dot(n, normalize(vec3(-.42, .70, 1.5))), 0.), 16.);
  float s2 = pow(max(dot(n, normalize(vec3(.55, -.62, 1.3))), 0.), 11.);
  float lamp = exp(-pow((df - .07 - uF.x*.6) / (.06 + uF.x*.8), 2.)) * (.22 + .78*bell(uv.x));

  // the prism: across a band inside each edge the light splits, red at the edge through to violet further in
  float wf = .05 + uF.x*.9, wb = .04 + uF.y*.9, kf = df / wf, kb = db / wb;
  float hf = clamp(kf, 0., 1.), hb = clamp(kb, 0., 1.);
  float bandF = pow(max(sin(3.14159*hf), 0.), 1.5) * step(0., df), bandB = pow(max(sin(3.14159*hb), 0.), 1.5) * step(0., db);
  // a fainter second fringe further in: the light bouncing once inside the glass
  float hf2 = clamp(kf - 1.3, 0., 1.), hb2 = clamp(kb - 1.3, 0., 1.);
  float echoF = pow(max(sin(3.14159*hf2), 0.), 2.) * .38, echoB = pow(max(sin(3.14159*hb2), 0.), 2.) * .3;
  float drift = sin(uv.x*4.1 + uT*.35)*.05 + g.x*.035;
  vec3 prism = spec(hf*.8 + drift) * bandF + spec(hf2*.8 + .08 + drift) * echoF
             + (spec(hb*.8 + drift) * bandB + spec(hb2*.8 + .08 + drift) * echoB) * .8;
  prism = mix(prism, vec3(dot(prism, vec3(.333))), .22); // a touch softer than a pure spectrum
  // the thin film: a faint rainbow moving with the folds of the glass
  vec3 film = spec(p.x*.16 + p.y*.12 + uT*.04) * (fold*.7 + .06);
  // highlights: two lights on the curved surface, and a line of light along the crest
  vec3 shine = vec3(s1*.5 + s2*.2 + lamp*.14) + spec(uv.x*.7 + uT*.05) * lamp * .2;
  // soft edges: each one fades out over its own width (uF), reaching a little past the outline
  float soft = smoothstep(-uF.x*.5, uF.x, df) * smoothstep(-uF.y*.5, uF.y, db);
  vec3 light = (prism * mix(.5, .46, uLight) + film * mix(.16, .1, uLight) + shine * (1. - uLight*.6)) * soft;
  // ahead of the glass, a faint haze of colour
  float haze = df < 0. ? exp(df / (.05 + uF.x)) * .16 * uGlow : 0.;
  light += spec(.02 - df*2.5) * haze * (1. - soft);
  // the body is all but clear: a breath of white on a dark page, of shade on a light one; the blur behind does the rest
  float body = mix(.05, .035, uLight) * soft;
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 90.; // hides the steps in the gradients
  float a = clamp(max(max(light.r, light.g), light.b) + body + noise*.5, 0., 1.);
  vec3 col = clamp(light + vec3(1. - uLight) * body, 0., 1.);
  gl_FragColor = vec4(min(col, vec3(a)), a) * uA;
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
  const u = {}; ["uRes", "uF", "uEdge", "uT", "uS", "uW", "uK", "uLight", "uA", "uGlow", "uV", "uC"].forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
  return { gl, u };
}

let one = null;
export function getFlow() {
  if (one) return one;
  const el = document.createElement("div");
  el.className = "flow"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<div class="flow__glass"></div><div class="flow__glass"></div><div class="flow__glass"></div><canvas class="flow__light"></canvas>';
  document.body.append(el);
  const canvas = el.lastChild;
  /* the blur layers, outermost first: where each is cut, in widths of the soft edge inside the outline, and how much of the blur it has */
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches; // a phone gets two layers, not three
  const layers = [...el.querySelectorAll(".flow__glass")].map((node, i) => ({ node, at: [-0.3, 0.2, 0.75][i], part: [0.2, 0.5, 1][i], px: -1 }));
  if (!fine) { layers[0].node.remove(); layers.shift(); }
  let view = shader(canvas), shown = false;
  if (!view) el.classList.add("is-plain");
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); view = null; el.classList.add("is-plain"); });

  const hill = (w, h) => 0.26 * clamp(1.6 / (w / h), 1, 1.9), waves = (w, h) => clamp(w / h / 1.6, 0.4, 1.15);
  /* one edge of the glass, as points from left to right in pixels from the top; the same sums as in the shader */
  const edge = (base, rise, slosh, time, k, crest, v) => {
    const w = innerWidth, h = innerHeight, wide = hill(w, h), f = waves(w, h), out = [];
    for (let i = 0; i <= 32; i++) {
      const x = i / 32, a = (x - crest) / wide, q = x * f;
      const wob = Math.sin(q * 3.1 + time * 0.9 + k) * 0.5 + Math.sin(q * 5.7 - time * 1.25 + k * 1.7) * 0.3 + Math.sin(q * 9.3 + time * 1.8 + k * 2.3) * 0.14 + v * Math.sin(q * 15.7 - time * 3.3 + k * 3.1) * 0.2;
      out.push(`${(x * w).toFixed(1)}px ${((1 - (base + rise * Math.exp(-a * a) + slosh * wob)) * h).toFixed(1)}px`);
    }
    return out;
  };

  one = {
    el, busy: false,
    /* front and back: where its two edges are, 0 the foot of the window and 1 the top; rise: how far the hill stands above them.
       speed (0 to 1): how fast the page moves; lean (-1 to 1): which way, and how far the crest leans with it;
       feather: how wide the soft front and back edges are, as parts of the window's height.
       Returns a line just inside the back edge, where the glass is solid, for cutting what it uncovers. */
    draw({ front, rise, back, backRise, slosh = 0.014, time = 0, alpha = 1, glow = 1, speed = 0, lean = 0, feather }) {
      if (!shown) { el.style.display = "block"; shown = true; }
      const w = innerWidth, h = innerHeight, crest = CREST + lean * 0.13, sb = slosh * (1 + speed * 0.8);
      const soft = 0.035 + 0.075 * speed, [ff, fb] = feather || [soft, soft];
      const blur = Math.round(18 + 22 * speed);
      for (const l of layers) {
        const top = front - l.at * ff, foot = back + l.at * fb;
        if (top - foot < 0.002) { l.node.style.clipPath = "inset(50%)"; continue; }
        const tail = edge(foot, backRise, sb, time, 2.1, crest, speed);
        l.node.style.clipPath = `polygon(${edge(top, rise, slosh, time, 0, crest, speed).join(",")},${tail.reverse().join(",")})`;
        l.node.style.opacity = alpha;
        const px = Math.max(1, Math.round(blur * l.part));
        if (px !== l.px) { l.px = px; l.node.style.backdropFilter = l.node.style.webkitBackdropFilter = `blur(${px}px) saturate(1.35) brightness(1.04)`; }
      }
      if (view) {
        const { gl, u } = view, dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (w * h)));
        const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
        gl.uniform2f(u.uRes, cw, ch); gl.uniform2f(u.uF, ff, fb); gl.uniform4f(u.uEdge, front, rise, back, backRise);
        gl.uniform1f(u.uT, time); gl.uniform1f(u.uS, slosh); gl.uniform1f(u.uW, hill(w, h)); gl.uniform1f(u.uK, waves(w, h));
        gl.uniform1f(u.uLight, document.documentElement.dataset.theme === "light" ? 1 : 0);
        gl.uniform1f(u.uA, alpha); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uV, speed); gl.uniform1f(u.uC, crest);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      return edge(back + fb * 0.9, backRise, sb, time, 2.1, crest, speed);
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
  let was = -1, on = false, alpha = 0, slosh = 0, pace = 0, time = 0, speed = 0, lean = 0;
  /* where the sections start on the page, measured when the layout changes, never while scrolling (the Lenis guide: no layout reads in a scroll callback) */
  let tops = [], full = 0;
  const measure = () => { const y = scrollY; tops = sections.map((s) => s.getBoundingClientRect().top + y); full = root.scrollHeight; was = -1; };
  measure();
  if (window.ScrollTrigger) ScrollTrigger.addEventListener("refresh", measure);
  new ResizeObserver(measure).observe(document.body);
  gsap.ticker.add((_, ms) => {
    if (flow.busy) return;
    const y = scrollY, h = innerHeight, dt = Math.min(0.05, ms / 1000);
    if (y === was && !on) return;
    const v = was < 0 ? 0 : (y - was) / h / Math.max(0.008, dt); // windows per second, down is more
    was = y;
    let t = 0;
    for (const at of tops) {
      const top = at - y, up = 1 - top / h;
      if (up > 0 && up < 1) t = up / clamp((full - y - top) / h, 0.2, 1); // the last section may be shorter than the window
    }
    const at = pose(t);
    if (t <= 0.004 || at.back > 1.07) { // not there yet, or all of it is above the window
      if (on) { flow.hide(); on = false; alpha = 0; speed = lean = 0; }
      return;
    }
    on = true;
    pace += (Math.abs(v) - pace) * Math.min(1, dt * 9);
    speed += (ease(pace / 2.2) - speed) * Math.min(1, dt * 6);   // 0 at rest, 1 at a quick flick
    lean += (Math.sign(v) * speed - lean) * Math.min(1, dt * 4);
    time += dt * (1 + 2.4 * speed);                                // the liquid inside turns faster
    slosh += (0.012 + 0.04 * speed - slosh) * Math.min(1, dt * 5);
    // a jump across several sections (the menu) must not flash the glass once for each of them
    alpha += (1 - ease((pace - 2.6) / 2.4) - alpha) * Math.min(1, dt * 14);
    // the edge that trails the movement smears the most
    const soft = 0.035 + 0.075 * speed, drag = soft * (1 + 1.4 * Math.abs(lean));
    flow.draw({
      ...at, rise: at.rise * (1 + 0.5 * speed), backRise: at.backRise * (1 + 0.7 * speed),
      slosh, time, alpha, speed, lean, feather: lean >= 0 ? [soft, drag] : [drag, soft],
    });
  });
}
