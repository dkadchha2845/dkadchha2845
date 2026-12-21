import{a as wt}from"./chunk-TYIVFX6D.js";import{a as He,b as oe}from"./chunk-I5TZ2U2V.js";import{b as C}from"./chunk-EK7ODJWE.js";var B=C(He(),1),nt=C(wt(),1);var _=C(He(),1);var Te=C(oe(),1),Ve=8,re=4,pe=24,$e=1.2,Ke=.7,We=.015,St=2.4,ne=60,H=100,Ft=16,_t=.78,Ye=["#1e3fd8","#f6f8ff","#a5d8ff","#38bdf8"],Je=" =+xX0S8#@",Qe='"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',Mt={horizon:0,pinch:1,rise:2,eclipse:3},Ct={none:0,wave:1,burst:2},Lt=`#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,tt=`
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`,Ut=`#version 300 es
precision highp float;
precision highp int;
uniform float uAspect;
uniform float uTime;
uniform int uShape;
uniform vec3 uRamp[8];
uniform int uCount;
uniform float uScale;
uniform float uSoftness;
uniform float uFlow;
uniform vec2 uSeed;
uniform vec4 uTrail[24];
uniform float uRadius;
uniform vec4 uClicks[4];
uniform int uClickEffect;
uniform float uIntro;
uniform float uFrame;
uniform vec3 uBeat;
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAux;
${tt}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(i), f);
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 labToRgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 horizon(vec2 p, float time, out float order) {
  float span = 0.5 * max(uAspect, 1.0);
  float x = p.x / span;
  float arch = -0.17 - 0.2 * x * x + 0.02 * sin(time * 0.6);
  float soft = mix(0.05, 0.22, uSoftness);
  float edge = p.y - arch;
  float rim = 0.38 * smoothstep(-soft, 0.42, edge);
  vec2 sun = vec2(0.08 * sin(time * 0.31) * span, 0.58);
  float spread = length((p - sun) / vec2(0.95 * span, 0.75));
  float sky = mix(0.55, 1.0, smoothstep(0.2, 0.95, spread));
  order = clamp(edge * 1.3, 0.0, 1.0);
  return vec3(rim, sky, smoothstep(0.18, 0.62, edge));
}

vec3 pinch(vec2 p, float time, out float order) {
  float span = 0.5 * max(uAspect, 0.75);
  float x = p.x / span;
  float sway = 0.02 * sin(x * 1.7 + time * 0.55);
  float breathe = 1.0 + 0.06 * sin(time * 0.8);
  float width = (0.13 + 0.22 * x * x) * breathe * mix(0.85, 1.2, uSoftness);
  float y = abs(p.y - sway) / width;
  float t = exp(-pow(y, 2.2)) * (0.42 + 0.58 * exp(-x * x * 1.8));
  order = clamp(abs(p.y - sway) * 2.4 + abs(x) * 0.3, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec3 rise(vec2 p, float time, out float order) {
  float wide = max(uAspect, 0.9);
  vec2 center = vec2(0.05 * sin(time * 0.45) * wide, -0.7);
  vec2 radius = vec2(0.82 * wide, 0.64 * (1.0 + 0.04 * sin(time * 0.8)));
  float d = length((p - center) / radius);
  float soft = mix(0.6, 1.15, uSoftness);
  float t = clamp(pow(clamp(1.0 - d, 0.0, 1.0), soft) * 1.35, 0.0, 1.0);
  order = clamp((d - 0.2) * 1.3, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec3 eclipse(vec2 p, float time, out float order) {
  float fit = min(1.0, uAspect * 1.25);
  float r = 0.23 * fit * (1.0 + 0.015 * sin(time * 0.9));
  float angle = atan(p.y, p.x);
  float rays = noise(vec2(cos(angle), sin(angle)) * 2.2 + time * 0.08) * 0.8 + 0.6;
  float d = length(p) - r;
  float reach = mix(0.07, 0.15, uSoftness) * rays * fit;
  float t = smoothstep(-0.006, 0.006 + 0.02 * uSoftness, d) * exp(-max(d, 0.0) / reach);
  order = clamp(d * 2.0, 0.0, 1.0);
  return vec3(t, t, 0.0);
}

vec4 tone(float t) {
  float x = smoothstep(0.3, 1.0, t) * float(uCount - 1);
  int index = int(floor(x));
  return vec4(mix(uRamp[index], uRamp[min(index + 1, uCount - 1)], fract(x)), smoothstep(0.0, 0.38, t));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float time = uTime;
  vec2 q = p / (uScale * (1.0 + uBeat.x * 0.06)); // dk: the light swells with the bass
  vec2 warp = vec2(
    noise(q * 1.6 + uSeed + vec2(0.0, time * 0.3)),
    noise(q * 1.6 + uSeed.yx + vec2(4.3, -time * 0.24))
  ) - 0.5;
  q += warp * uFlow * (uShape == 3 ? 0.04 : 0.18);
  float order = 0.0;
  vec3 shape;
  if (uShape == 0) shape = horizon(q, time, order);
  else if (uShape == 1) shape = pinch(q, time, order);
  else if (uShape == 2) shape = rise(q, time, order);
  else shape = eclipse(q, time, order);

  float reveal = clamp((uIntro * 1.45 - order) / 0.45, 0.0, 1.0);
  reveal = reveal * reveal * (3.0 - 2.0 * reveal);

  float scramble = 0.0;
  for (int i = 0; i < 24; i++) {
    vec4 point = uTrail[i];
    if (point.z <= 0.0) continue;
    vec2 d = p - point.xy;
    scramble = max(scramble, point.z * exp(-dot(d, d) / (uRadius * uRadius)));
  }
  for (int i = 0; i < 4; i++) {
    vec4 c = uClicks[i];
    if (c.w <= 0.0) continue;
    float d = length(p - c.xy);
    if (uClickEffect == 1) {
      scramble = max(scramble, exp(-pow((d - c.z * 0.75) / 0.06, 2.0)) * c.w);
    } else if (uClickEffect == 2) {
      float size = 0.08 + 0.22 * (1.0 - exp(-c.z * 5.0));
      scramble = max(scramble, (1.0 - smoothstep(size * 0.6, size, d)) * c.w);
    }
  }
  // dk: the highs make patches of characters glitch
  scramble = max(scramble, uBeat.z * smoothstep(0.6, 0.86, noise(q * 4.0 + uSeed + vec2(time * 1.7, -time * 1.1))));
  vec2 t = clamp(shape.xy * mix(0.7, 1.0, reveal) * (1.0 + uBeat.x * 0.45), 0.0, 1.0); // dk: brighter on the bass
  vec4 mixed = mix(tone(t.x), tone(t.y), shape.z);
  vec3 color = encode(labToRgb(mixed.rgb));
  float alpha = mixed.a * reveal;
  float dither = (hash12(gl_FragCoord.xy + uFrame * 13.7) - 0.5) / 255.0;
  outColor = clamp(vec4(color * alpha + dither, alpha + dither), 0.0, 1.0);
  outAux = vec4(reveal, scramble, 0.0, 1.0);
}`,ot=`
uniform sampler2D uField;
uniform sampler2D uAux;
uniform sampler2D uAtlas;
uniform vec2 uResolution;
uniform vec2 uCell;
uniform vec2 uOffset;
uniform vec2 uAtlasGrid;
uniform float uCount;
uniform float uDensity;
uniform float uOpacity;
uniform float uFlicker;
uniform float uDepth;
uniform float uGlyphTime;
uniform float uSeedValue;
uniform float uLight;
uniform float uRain;
uniform float uRainTime;
uniform vec3 uInk;
uniform vec3 uHead;
${tt}
float sampleGlyph(float index, vec2 local, vec2 coord, float soft) {
  float column = mod(index, uAtlasGrid.x);
  float row = floor(index / uAtlasGrid.x);
  vec2 atlasUv = vec2((column + local.x) / uAtlasGrid.x, (row + 1.0 - local.y) / uAtlasGrid.y);
  vec2 continuous = coord / uAtlasGrid;
  float scale = exp2(soft);
  return textureGrad(uAtlas, atlasUv, dFdx(continuous) * scale, dFdy(continuous) * scale).a;
}

// dk: rain. Every column has its own speed, drop length and gap; the head is the lowest
// character of a drop, and the trail fades out above it. Scrambled characters (the cursor,
// a click, the music) light up in the head colour.
vec4 rainAt(vec2 cell, vec2 local, vec2 coord, vec4 field, vec4 aux) {
  float lit = smoothstep(0.03, 0.45, field.a);
  float col = cell.x + 0.5;
  float on = step(hash12(vec2(col, 9.7) + uSeedValue), uDensity);
  float speed = mix(4.0, 11.0, hash12(vec2(col, 7.1) + uSeedValue));
  float len = mix(6.0, 18.0, hash12(vec2(col, 3.3) + uSeedValue));
  float cycle = len + mix(6.0, 30.0, hash12(vec2(col, 5.9) + uSeedValue));
  float d = mod(cell.y + uRainTime * speed + hash12(vec2(col, 1.7) + uSeedValue) * cycle, cycle);
  float trail = on * (1.0 - smoothstep(0.0, len, d));
  float head = on * (1.0 - smoothstep(0.0, 1.2, d));
  float scramble = aux.g;
  float decode = max(scramble, 1.0 - aux.r);
  float tick = floor(uGlyphTime * mix(2.5, 14.0, head) + hash12(cell * 1.9) * 7.0);
  float index = 1.0 + floor(hash12(cell + tick * 1.37 + uSeedValue) * (uCount - 1.0));
  if (decode > 0.02) {
    float frame = floor(uGlyphTime * 20.0);
    if (hash12(cell * 3.7 + frame * 5.3) < decode * 1.25) index = 1.0 + floor(hash12(cell + frame * 1.37) * (uCount - 1.0));
  }
  float shown = max(pow(trail, 1.5), scramble * 0.9);
  float alpha = uOpacity * lit * shown * sampleGlyph(index, local, coord, 0.0);
  vec3 color = mix(uInk, uHead, clamp(max(head, scramble), 0.0, 1.0));
  return vec4(color * alpha, alpha);
}

vec4 glyphAt(vec2 px) {
  vec2 coord = (px - uOffset) / uCell;
  vec2 cell = floor(coord);
  vec2 local = coord - cell;
  vec2 uv = clamp(((cell + 0.5) * uCell + uOffset) / uResolution, vec2(0.0), vec2(1.0));
  vec4 field = texture(uField, uv);
  vec4 aux = texture(uAux, uv);
  if (uRain > 0.5) return rainAt(cell, local, coord, field, aux);
  vec3 visible = uLight > 0.5 ? field.rgb + (1.0 - field.a) : field.rgb;
  float luma = dot(visible, vec3(0.2126, 0.7152, 0.0722));
  float value = uLight > 0.5 ? clamp((1.0 - luma) * 1.5, 0.0, 1.0) : luma;
  float pick = hash12(cell + uSeedValue * 7.31);
  float level = hash12(cell * 1.73 + 4.1 + uSeedValue);
  float tick = floor(uGlyphTime * 9.0 + level * 9.0);
  float wobble = (hash12(cell * 2.31 + tick * 17.7) - 0.5) * uFlicker * 0.4 + (level - 0.5) * 0.1;
  float tone = clamp(pow(value, 0.75) + wobble, 0.0, 1.0);
  float index = floor(tone * (uCount - 1.0) + 0.5);
  float decode = max(aux.g, 1.0 - aux.r);
  if (decode > 0.02) {
    float frame = floor(uGlyphTime * 20.0);
    if (hash12(cell * 3.7 + frame * 5.3) < decode * 1.25) index = 1.0 + floor(hash12(cell + frame * 1.37) * (uCount - 1.0));
  }
  float present = step(pick, uDensity * mix(1.0, 0.3 + tone * 1.1, 0.55));
  float cutoff = smoothstep(0.03, 0.1, value);
  float focus = step(hash12(cell * 0.71 + 9.2 + uSeedValue), uDepth);
  float coverage = sampleGlyph(index, local, coord, focus * 1.2);
  float alpha = uOpacity * present * cutoff * coverage * mix(1.0, 0.35 + 0.65 * level, 0.55) * (1.0 - focus * 0.5);
  if (uLight < 0.5) {
    vec3 light = field.rgb * 0.55 + vec3(0.03) * field.a;
    return vec4(light * alpha, 0.6 * field.a * alpha);
  }
  vec3 ink = visible * 0.8;
  return vec4(ink * alpha, alpha);
}
`,kt=`#version 300 es
precision highp float;
uniform float uDownscale;
in vec2 vUv;
out vec4 outColor;
${ot}
void main() {
  outColor = glyphAt(gl_FragCoord.xy * uDownscale);
}`,Dt=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 sum = texture(uSource, vUv) * 0.2270270270;
  sum += texture(uSource, vUv + uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv - uStep * 1.3846153846) * 0.3162162162;
  sum += texture(uSource, vUv + uStep * 3.2307692308) * 0.0702702703;
  sum += texture(uSource, vUv - uStep * 3.2307692308) * 0.0702702703;
  outColor = sum;
}`,It=`#version 300 es
precision highp float;
uniform sampler2D uHalo;
uniform float uGlow;
uniform float uGradient;
uniform float uGrain;
uniform float uFrame;
in vec2 vUv;
out vec4 outColor;
${ot}
void main() {
  vec4 base = texture(uField, vUv) * uGradient;
  vec4 glyph = glyphAt(gl_FragCoord.xy);
  vec4 halo = texture(uHalo, vUv) * uGlow;
  vec4 color;
  if (uLight < 0.5) {
    color = base + glyph + halo;
  } else {
    color = glyph + base * (1.0 - glyph.a);
    color += halo * 0.6 * (1.0 - color.a);
  }
  float grain = (hash12(gl_FragCoord.xy + uFrame * vec2(17.0, 59.0)) + hash12(gl_FragCoord.xy * 1.31 + uFrame * 7.0) - 1.0) * uGrain;
  float body = clamp(color.a, 0.0, 1.0);
  color.rgb += grain * (0.25 + body) * 0.5;
  color.a = clamp(color.a, 0.0, 1.0);
  color.rgb = clamp(color.rgb, 0.0, color.a);
  outColor = color;
}`,h=(t,s,l)=>Math.min(l,Math.max(s,t)),ve=t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4,Gt=([t,s,l])=>{let n=ve(t),u=ve(s),m=ve(l),w=Math.cbrt(.4122214708*n+.5363325363*u+.0514459929*m),R=Math.cbrt(.2119034982*n+.6806995451*u+.1073969566*m),E=Math.cbrt(.0883024619*n+.2817188376*u+.6299787005*m);return[.2104542553*w+.793617785*R-.0040720468*E,1.9779984951*w-2.428592205*R+.4505937099*E,.0259040371*w+.7827717662*R-.808675766*E]},Ze=(t,s,l)=>{let n=t.createShader(s);return n?(t.shaderSource(n,l),t.compileShader(n),n):null},ae=(t,s)=>{let l=Ze(t,t.VERTEX_SHADER,Lt),n=Ze(t,t.FRAGMENT_SHADER,s),u=t.createProgram();return!l||!n||!u?null:(t.attachShader(u,l),t.attachShader(u,n),t.linkProgram(u),t.deleteShader(l),t.deleteShader(n),{program:u,uniforms:{}})},je=(t,s)=>{if(!t.getProgramParameter(s.program,t.LINK_STATUS))return!1;let l=t.getProgramParameter(s.program,t.ACTIVE_UNIFORMS);for(let n=0;n<l;n++){let u=t.getActiveUniform(s.program,n);if(!u)continue;let m=u.name.replace(/\[0\]$/,"");s.uniforms[m]=t.getUniformLocation(s.program,m)}return!0},xe=(t,s)=>({textures:Array.from({length:s},()=>{let n=t.createTexture();return t.bindTexture(t.TEXTURE_2D,n),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),n}),framebuffer:t.createFramebuffer(),width:0,height:0}),Ee=(t,s,l,n)=>{s.width===l&&s.height===n||(s.width=l,s.height=n,t.bindFramebuffer(t.FRAMEBUFFER,s.framebuffer),s.textures.forEach((u,m)=>{t.bindTexture(t.TEXTURE_2D,u),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,l,n,0,t.RGBA,t.UNSIGNED_BYTE,null),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+m,t.TEXTURE_2D,u,0)}),t.bindFramebuffer(t.FRAMEBUFFER,null))},et=(t,s,l)=>{let n=[...new Set([...s].filter(L=>L!==`
`&&L!=="\r"))];n.length||n.push(" ");let u=`300 ${Math.round(H*_t)}px ${l}`,m=Math.min(Ft,n.length),w=Math.ceil(n.length/m),R=document.createElement("canvas");R.width=ne*m,R.height=H*w;let E=R.getContext("2d");E&&(E.font=u,E.textAlign="center",E.textBaseline="middle",E.fillStyle="#fff",n.forEach((L,$)=>{let ie=$%m,ce=Math.floor($/m);E.fillText(L,ie*ne+ne/2,ce*H+H/2+3)}));let V=t.createTexture();return t.bindTexture(t.TEXTURE_2D,V),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,t.RGBA,t.UNSIGNED_BYTE,R),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),{texture:V,count:n.length,grid:[m,w]}},Ot=({colors:t=Ye,shape:s="horizon",characters:l=Je,cellSize:n=18,density:u=.8,glyphOpacity:m=.85,glow:w=.2,depthOfField:R=0,flicker:E=.2,softness:V=.5,scale:L=1,flow:$=.5,speed:ie=1,gradientOpacity:ce=.9,grain:it=.08,variation:ct=0,mouseInteraction:st=!0,scrambleRadius:lt=.1,clickEffect:ut="wave",intro:ft=!0,lightMode:mt=!1,fontFamily:dt=Qe,dpr:ht,audio:pt,hold:vt=!1,rain:xt=!1,rainColors:Et=["#5c5c5c","#e52525"],className:be="",style:Tt,...yt})=>{let ge=(0,_.useRef)(null),Re=(0,_.useRef)(null),se=(0,_.useRef)(null),K=(Array.isArray(t)&&t.length?t:Ye).slice(0,Ve),Ae={colors:K.length>1?K:[K[0],K[0]],shape:Mt[s]??0,characters:l||Je,cellSize:h(n,6,64),density:h(u,0,1),glyphOpacity:h(m,0,1),glow:h(w,0,2),depthOfField:h(R,0,1),flicker:h(E,0,1),softness:h(V,0,1),scale:h(L,.4,2.5),flow:h($,0,2),speed:Math.max(0,ie),gradientOpacity:h(ce,0,1),grain:h(it,0,.4),variation:Math.max(0,ct),mouseInteraction:st,scrambleRadius:h(lt,.02,.4),clickEffect:Ct[ut]??1,intro:ft,lightMode:mt,fontFamily:dt||Qe,dpr:ht,audio:pt,hold:vt,rain:xt,rainColors:Et},b=(0,_.useRef)(Ae);return b.current=Ae,(0,_.useEffect)(()=>{let U=ge.current,d=Re.current,e=d?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!U||!d||!e)return;let W=e.getExtension("KHR_parallel_shader_compile"),Y=ae(e,Ut),N=ae(e,kt),k=ae(e,Dt),z=ae(e,It);if(!Y||!N||!k||!z)return;let D=[Y,N,k,z];if(!W&&!D.every(r=>je(e,r))){D.forEach(r=>e.deleteProgram(r.program));return}let we=e.createVertexArray(),M=xe(e,2),g=xe(e,1),J=xe(e,1),I=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),Se=new Map,Fe=r=>{let a=String(r),o=Se.get(a);if(o)return o;let c=[0,0,0];if(I){I.clearRect(0,0,1,1),I.fillStyle="#000000",I.fillStyle=a,I.fillRect(0,0,1,1);let[i,A,F]=I.getImageData(0,0,1,1).data;c=[i/255,A/255,F/255]}return Se.set(a,c),c},S=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,T={width:1,height:1,ratio:1},_e=new Float32Array(Ve*3),le=new Float32Array(re*4),v=[],ue=new Float32Array(pe*4),y=[],x={x:0,y:0,inside:!1},f={bass:0,mid:0,high:0,last:0,rest:0},p=null,fe="",Me="",Ce=0,Le=0,Ue=0,G=b.current.intro&&!S?0:1,Q=0,me=0,O=0,P=0,Z=!0,q=!1,j=!W,ke=()=>!W||D.every(r=>e.getProgramParameter(r.program,W.COMPLETION_STATUS_KHR)),De=()=>{if(!e.isContextLost()){if(!j&&!ke()){requestAnimationFrame(De);return}D.forEach(r=>e.deleteProgram(r.program))}},bt=()=>{let r=b.current,a=`${r.fontFamily}|${r.characters}`;a===fe&&p||(fe=a,p&&e.deleteTexture(p.texture),p=et(e,r.characters,r.fontFamily),document.fonts?.load?.(`300 64px ${r.fontFamily}`,r.characters).then(()=>{q||fe!==a||(p&&e.deleteTexture(p.texture),p=et(e,r.characters,r.fontFamily),de())},()=>{}))},gt=()=>{let r=b.current,a=r.colors.join(",");a!==Me&&(Me=a,r.colors.forEach((o,c)=>_e.set(Gt(Fe(o)),c*3)))},Ie=(r,a,o)=>{if(!p)return;let c=b.current,i=r.uniforms,A=c.cellSize*T.ratio,F=A*(ne/H);e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,M.textures[0]),e.uniform1i(i.uField,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,M.textures[1]),e.uniform1i(i.uAux,1),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,p.texture),e.uniform1i(i.uAtlas,2),e.uniform2f(i.uResolution,a,o),e.uniform2f(i.uCell,F,A),e.uniform2f(i.uOffset,(a-Math.ceil(a/F)*F)/2,(o-Math.ceil(o/A)*A)/2),e.uniform2f(i.uAtlasGrid,p.grid[0],p.grid[1]),e.uniform1f(i.uCount,p.count),e.uniform1f(i.uDensity,c.density),e.uniform1f(i.uOpacity,c.glyphOpacity),e.uniform1f(i.uFlicker,S?0:c.flicker),e.uniform1f(i.uDepth,c.depthOfField),e.uniform1f(i.uGlyphTime,Le),e.uniform1f(i.uSeedValue,c.variation),e.uniform1f(i.uLight,c.lightMode?1:0);let[ee,te]=(c.rainColors||[]).map(Fe);e.uniform1f(i.uRain,c.rain?1:0),e.uniform1f(i.uRainTime,Ue),ee&&e.uniform3f(i.uInk,ee[0],ee[1],ee[2]),te&&e.uniform3f(i.uHead,te[0],te[1],te[2])},de=()=>{if(!j)return;let r=b.current,a=T.width/T.height;bt(),gt(),e.bindVertexArray(we),e.disable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,M.framebuffer),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]),e.viewport(0,0,M.width,M.height),e.useProgram(Y.program);let o=Y.uniforms;e.uniform1f(o.uAspect,a),e.uniform1f(o.uTime,Ce),e.uniform1i(o.uShape,r.shape),e.uniform3fv(o.uRamp,_e),e.uniform1i(o.uCount,r.colors.length),e.uniform1f(o.uScale,r.scale),e.uniform1f(o.uSoftness,r.softness),e.uniform1f(o.uFlow,r.flow),e.uniform2f(o.uSeed,r.variation*3.17,r.variation*1.91),e.uniform4fv(o.uTrail,ue),e.uniform1f(o.uRadius,r.scrambleRadius),e.uniform4fv(o.uClicks,le),e.uniform1i(o.uClickEffect,r.clickEffect),e.uniform1f(o.uIntro,G),e.uniform1f(o.uFrame,Q),e.uniform3f(o.uBeat,f.bass,f.mid,f.high),e.drawArrays(e.TRIANGLES,0,3);let c=r.glow>.001;c&&(e.bindFramebuffer(e.FRAMEBUFFER,g.framebuffer),e.drawBuffers([e.COLOR_ATTACHMENT0]),e.viewport(0,0,g.width,g.height),e.useProgram(N.program),Ie(N,d.width,d.height),e.uniform1f(N.uniforms.uDownscale,d.width/g.width),e.drawArrays(e.TRIANGLES,0,3),e.useProgram(k.program),e.activeTexture(e.TEXTURE0),e.uniform1i(k.uniforms.uSource,0),e.bindFramebuffer(e.FRAMEBUFFER,J.framebuffer),e.bindTexture(e.TEXTURE_2D,g.textures[0]),e.uniform2f(k.uniforms.uStep,1/g.width,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,g.framebuffer),e.bindTexture(e.TEXTURE_2D,J.textures[0]),e.uniform2f(k.uniforms.uStep,0,1/g.height),e.drawArrays(e.TRIANGLES,0,3)),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,d.width,d.height),e.useProgram(z.program),Ie(z,d.width,d.height);let i=z.uniforms;e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,g.textures[0]),e.uniform1i(i.uHalo,3),e.uniform1f(i.uGlow,c?r.glow:0),e.uniform1f(i.uGradient,r.gradientOpacity),e.uniform1f(i.uGrain,r.grain),e.uniform1f(i.uFrame,Q),e.drawArrays(e.TRIANGLES,0,3)},Ge=()=>{let r=b.current;T.width=Math.max(1,U.clientWidth),T.height=Math.max(1,U.clientHeight),T.ratio=Math.min(r.dpr||window.devicePixelRatio||1,2),d.width=Math.max(1,Math.round(T.width*T.ratio)),d.height=Math.max(1,Math.round(T.height*T.ratio)),Ee(e,M,Math.max(1,Math.round(d.width/2)),Math.max(1,Math.round(d.height/2)));let a=Math.max(1,Math.round(d.width/4)),o=Math.max(1,Math.round(d.height/4));Ee(e,g,a,o),Ee(e,J,a,o),de(),X()},Rt=r=>{for(y.forEach(a=>{a.age+=r});y.length&&y[y.length-1].age>Ke;)y.pop();for(let a=0;a<pe;a++){let o=y[a];if(!o){ue[a*4+2]=0;continue}let c=1-o.age/Ke;ue.set([o.x,o.y,c*c,0],a*4)}for(v.forEach(a=>{a.age+=r});v.length&&v[v.length-1].age>$e;)v.pop();for(let a=0;a<re;a++){let o=v[a];if(!o){le[a*4+3]=0;continue}let c=o.age/$e,i=Math.min(1,o.age/.08)*(1-c)*(1-c);le.set([o.x,o.y,o.age,i],a*4)}},At=r=>{let a=b.current.audio;if(f.bass=a?h(a.bass||0,0,1):0,f.mid=a?h(a.mid||0,0,1):0,f.high=a?h(a.high||0,0,1):0,f.rest-=r,f.bass>.3&&f.bass-f.last>.05&&f.rest<=0&&G>=1){f.rest=.3;let o=.5*Math.max(T.width/T.height,1),c=(Math.random()-.5)*1.4*o;v.unshift({x:c,y:-.17-.2*(c/o)**2,age:0}),v.length>re&&v.pop()}f.last=f.bass},he=r=>{if(O=0,q||!Z||document.hidden)return;if(!j){if(!e.isContextLost()&&!ke()){O=requestAnimationFrame(he);return}if(!D.every(i=>je(e,i))){qe();return}j=!0}let a=b.current,o=P?h((r-P)/1e3,.001,.05):1/60;P=r,S||At(o),S||(Ce+=o*a.speed*.5*(1+f.mid*1.4),Le+=o*Math.max(a.speed,.15)*(1+f.high),Ue+=o*(1+f.mid*1.2+f.bass*.6)),G<1&&!a.hold&&(G=Math.min(1,G+o/St)),me+=o,!S&&me>1/24&&(me=0,Q=(Q+1)%97),Rt(o),de(),!S||G<1||v.length>0||y.length>0?O=requestAnimationFrame(he):P=0};function X(){!O&&!q&&Z&&!document.hidden&&(O=requestAnimationFrame(he))}let Oe=r=>{let a=U.getBoundingClientRect(),o=(r.clientX-a.left)/Math.max(1,a.width),c=1-(r.clientY-a.top)/Math.max(1,a.height),i=a.width/Math.max(1,a.height);x.inside=o>=0&&o<=1&&c>=0&&c<=1,x.x=(o-.5)*i,x.y=c-.5},Pe=r=>{Oe(r);let a=b.current;if(!x.inside||!a.mouseInteraction||S)return;let o=y[0],c=o?Math.hypot(x.x-o.x,x.y-o.y):1/0;if(!(c<We)){if(o&&o.age<.1){let i=Math.min(6,Math.floor(c/(We*2)));for(let A=1;A<=i;A++){let F=A/(i+1);y.unshift({x:o.x+(x.x-o.x)*F,y:o.y+(x.y-o.y)*F,age:0})}}y.unshift({x:x.x,y:x.y,age:0}),y.length=Math.min(y.length,pe),X()}},Xe=r=>{Oe(r);let a=b.current;!x.inside||!a.clickEffect||S||(v.unshift({x:x.x,y:x.y,age:0}),v.length>re&&v.pop(),X())},Be=()=>{P=0,X()},Ne=new ResizeObserver(Ge);Ne.observe(U);let ze=new IntersectionObserver(r=>{Z=r.some(a=>a.isIntersecting),Z&&(P=0,X())});ze.observe(U),window.addEventListener("pointermove",Pe,{passive:!0}),window.addEventListener("pointerdown",Xe,{passive:!0}),document.addEventListener("visibilitychange",Be),Ge(),se.current=X;let qe=()=>{q||(q=!0,cancelAnimationFrame(O),se.current=null,Ne.disconnect(),ze.disconnect(),window.removeEventListener("pointermove",Pe),window.removeEventListener("pointerdown",Xe),document.removeEventListener("visibilitychange",Be),[M,g,J].forEach(r=>{r.textures.forEach(a=>e.deleteTexture(a)),e.deleteFramebuffer(r.framebuffer)}),p&&e.deleteTexture(p.texture),e.deleteVertexArray(we),d.isConnected?De():(D.forEach(r=>e.deleteProgram(r.program)),e.getExtension("WEBGL_lose_context")?.loseContext()))};return qe},[]),(0,_.useEffect)(()=>{se.current?.()}),(0,Te.jsx)("div",{ref:ge,className:`gradient-ascii-container${be?` ${be}`:""}`,style:Tt,...yt,children:(0,Te.jsx)("canvas",{ref:Re,className:"gradient-ascii-canvas","aria-hidden":"true"})})},rt=Ot;var ye=C(oe(),1),Pt=document.documentElement,Xt=()=>Pt.dataset.theme==="light"?"light":"dark",Bt=t=>(window.addEventListener("dk:theme",t),()=>window.removeEventListener("dk:theme",t)),Nt=()=>window.dkAudio||null,zt={rain:["#9b9b9b","#e52525"],ink:.8},qt={rain:["#5c5c5c","#e52525"],ink:.9},Ht='"Space Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',Vt=()=>new Promise(t=>{if(!document.getElementById("boot"))return t();window.addEventListener("dk:page-open",()=>t(),{once:!0}),setTimeout(t,7e3)});function $t(){let t=(0,B.useSyncExternalStore)(Bt,Xt)==="light",[s,l]=(0,B.useState)(!0);(0,B.useEffect)(()=>void Vt().then(()=>l(!1)),[]);let n=t?zt:qt;return(0,ye.jsx)(rt,{colors:[n.rain[1],n.rain[0]],shape:"horizon",characters:" =+xX0S8#@",cellSize:18,density:.8,gradientOpacity:0,glyphOpacity:n.ink,rain:!0,rainColors:n.rain,lightMode:t,fontFamily:Ht,audio:Nt(),hold:s})}var at=document.getElementById("heroBg");at&&(0,nt.createRoot)(at).render((0,ye.jsx)($t,{}));
