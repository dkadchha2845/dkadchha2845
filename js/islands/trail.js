import{a as Me}from"./chunk-TYIVFX6D.js";import{a as Ee,b as k}from"./chunk-I5TZ2U2V.js";import{b as y}from"./chunk-EK7ODJWE.js";var Ae=y(Ee(),1),Fe=y(Me(),1);var N=y(Ee(),1),be=y(k(),1),K=2.4,ge=1800,Pe=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Z=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`,Le=`${Z}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`,Ce=`${Z}
uniform sampler2D uTexture;
uniform vec2 uDelta;
void main() {
  vec4 c = texture(uTexture, vUv) * 0.1633;
  vec2 d = uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.1531; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.12245; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.0918; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.051;
  o = c;
}`,De=`${Z}
uniform sampler2D uLow, uPrev;
uniform vec2 uTexel;
uniform vec4 uFrom, uTo; // xy: pixels, z: radius, w: weight
uniform float uPush;
uniform vec3 uFade; // velocity, weight 1, weight 2
uniform vec2 uVel;
vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
void main() {
  vec2 s = segment(gl_FragCoord.xy, uFrom.xy, uTo.xy);
  vec2 rw = mix(uFrom.zw, uTo.zw, s.y);
  float d = (1.0 - smoothstep(-0.01, max(rw.x, 1e-4), s.x)) * step(1e-4, rw.x);
  vec2 push = (0.5 - texture(uLow, vUv).xy) * uPush;
  vec4 data = texture(uPrev, vUv + push * uTexel);
  data.xy -= 0.5;
  vec4 delta = (uFade.xxyz - 1.0) * data;
  delta += vec4(uVel * d, rw.yy * d);
  delta.zw = sign(delta.zw) * max(vec2(0.004), abs(delta.zw));
  data += delta;
  data.xy += 0.5;
  o = clamp(data, 0.0, 1.0);
}`,Ie=`#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uCell;
uniform float uTime;
uniform sampler2D uPaint;
uniform sampler2D uLow;
uniform sampler2D uAtlas;
uniform float uCount;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
out vec4 outColor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
  return v;
}

void main() {
  // The grid starts at the top left, like text.
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(fc / uCell);
  vec2 local = fract(fc / uCell);
  vec2 centre = (cell + 0.5) * uCell / uRes;
  vec2 uv = vec2(centre.x, 1.0 - centre.y);

  // How much trail is here, from the sharp paint; its flow, from the blurred copy so it reads as soft bands.
  vec4 paint = texture(uPaint, uv);
  float weight = (paint.z + paint.w) * 0.5;
  float reveal = smoothstep(0.003, 0.05, weight);
  if (reveal < 0.02) discard;
  vec4 low = texture(uLow, uv);
  vec2 flow = (0.5 - low.xy) * 2.0 * (low.z + low.w) * 0.5;
  float age = clamp(low.z - low.w, 0.0, 1.0);

  vec2 q = (centre - flow * vec2(0.08, -0.08)) * vec2(uRes.x / uRes.y, 1.0) * 2.6;
  float light = fbm(q + vec2(uTime * 0.04, -uTime * 0.03) + age * 0.8 + fbm(q * 1.4 - uTime * 0.02));
  light = smoothstep(0.2, 0.85, light);

  float tick = floor(uTime * 1.5 + hash(cell) * 7.0);
  float jitter = hash(cell + tick * 17.31) - 0.5;
  float blank = step(hash(cell * 1.7 + tick * 3.13), 0.22);
  float level = clamp(light * 0.8 + reveal * 0.35 + jitter * 0.3, 0.0, 0.999);
  float glyph = texture(uAtlas, vec2((floor(level * uCount) + local.x) / uCount, local.y)).a;

  // The faint colour in the dim cells, the middle one next, the dense one where it's brightest.
  vec3 ink = mix(uC0, uC1, smoothstep(0.2, 0.6, level));
  ink = mix(ink, uC2, smoothstep(0.65, 0.95, level));
  float a = glyph * (1.0 - blank) * reveal * (0.25 + 0.55 * light);
  outColor = vec4(ink * a, a);
}
`,Q=x=>{let E=x.replace("#",""),T=parseInt(E.length===3?[...E].map(_=>_+_).join(""):E,16);return[(T>>16&255)/255,(T>>8&255)/255,(T&255)/255]};function Be({colors:x=["#2942ff","#8c5cff","#dbd1ff"],characters:E=" .:-+x*#%@",cell:T=10,wander:_=!0,sweep:G=!0,font:te="ui-monospace, SFMono-Regular, Menlo, monospace",className:ye=""}){let re=(0,N.useRef)(null),[oe,ne,ae]=x;return(0,N.useEffect)(()=>{let s=re.current;if(!s||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;let e=s.getContext("webgl2",{premultipliedAlpha:!0,antialias:!1});if(!e||e.isContextLost()||!e.getExtension("EXT_color_buffer_float"))return;let ie=(t,o)=>{let r=e.createShader(t);return e.shaderSource(r,o),e.compileShader(r),r},ue=ie(e.VERTEX_SHADER,Pe),le=[ue],L=t=>{let o=ie(e.FRAGMENT_SHADER,t);le.push(o);let r=e.createProgram();e.attachShader(r,ue),e.attachShader(r,o),e.bindAttribLocation(r,0,"aPos"),e.linkProgram(r);let l={},i=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let h=0;h<i;h++){let v=e.getActiveUniform(r,h).name;l[v]=e.getUniformLocation(r,v)}return{p:r,u:l}},n={copy:L(Le),blur:L(Ce),paint:L(De),text:L(Ie)},se=e.createVertexArray();e.bindVertexArray(se);let ce=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,ce),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(n.text.p),e.uniform1f(n.text.u.uCount,E.length),e.uniform3f(n.text.u.uC0,...Q(oe)),e.uniform3f(n.text.u.uC1,...Q(ne)),e.uniform3f(n.text.u.uC2,...Q(ae));let z=[],C=(t,o)=>{let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,t,o,0,e.RGBA,e.HALF_FLOAT,null);let l=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.viewport(0,0,t,o),e.clearColor(.5,.5,0,0),e.clear(e.COLOR_BUFFER_BIT);let i={tex:r,fbo:l,w:t,h:o};return z.push(i),i},fe=()=>{z.forEach(t=>{e.deleteTexture(t.tex),e.deleteFramebuffer(t.fbo)}),z.length=0},D=t=>{t?(e.viewport(0,0,t.w,t.h),e.bindFramebuffer(e.FRAMEBUFFER,t.fbo)):(e.viewport(0,0,s.width,s.height),e.bindFramebuffer(e.FRAMEBUFFER,null)),e.drawArrays(e.TRIANGLES,0,3)},g=(t,o)=>(e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,o),t),W=e.createTexture(),A=1,R=1,c=null,U=null,d=null,I=null,V=()=>{A=Math.max(1,s.clientWidth),R=Math.max(1,s.clientHeight);let t=Math.min(window.devicePixelRatio||1,1.5);s.width=Math.round(A*t),s.height=Math.round(R*t),e.useProgram(n.text.p),e.uniform2f(n.text.u.uRes,s.width,s.height),e.uniform2f(n.text.u.uCell,T*t,T*1.6*t);let o=Math.round(T*t*2),r=Math.round(T*1.6*t*2),l=document.createElement("canvas");l.width=o*E.length,l.height=r;let i=l.getContext("2d");i.fillStyle="#fff",i.font=`500 ${r*.62}px ${te}`,i.textAlign="center",i.textBaseline="middle",[...E].forEach((h,v)=>i.fillText(h,v*o+o/2,r/2)),e.bindTexture(e.TEXTURE_2D,W),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,l),fe(),c=C(Math.max(16,Math.round(A/4)),Math.max(16,Math.round(R/4))),U=C(c.w,c.h),d=C(Math.max(8,Math.round(A/8)),Math.max(8,Math.round(R/8))),I=C(d.w,d.h),b[0]=b[1]=0,M=!0},a={x:0,y:0,px:0,py:0},m=[0,0,0,0],u=[0,0,0,0],b=[0,0],M=!0,H=0,me="",_e=(t,o,r,l)=>{if(!c||!U||!d||!I)return;let i=t*60,h=Math.hypot(a.x-a.px,a.y-a.py);H=h>.5?0:H+t;let v=o?Math.max(70*Math.min(h/90,1),r):0;v=v/R*c.h;let F=Math.min(Math.max((H-.25)*2,0),1),p=1/l;m[0]=u[0],m[1]=u[1],m[2]=u[2],m[3]=u[3],u[0]=a.x/A*c.w,u[1]=(1-a.y/R)*c.h,u[2]=v,u[3]=1,M&&o&&(m[0]=u[0],m[1]=u[1],m[2]=u[2],m[3]=u[3],M=!1),o||(M=!0);let S=Math.pow(.8,i);b[0]=b[0]*S+(u[0]-m[0])*t*.8,b[1]=b[1]*S+(u[1]-m[1])*t*.8,a.px=a.x,a.py=a.y,[c,U]=[U,c],e.disable(e.BLEND),e.useProgram(n.paint.p);let w=n.paint.u;e.uniform1i(w.uPrev,g(0,U.tex)),e.uniform1i(w.uLow,g(1,d.tex)),e.uniform2f(w.uTexel,1/c.w,1/c.h),e.uniform4f(w.uFrom,m[0],m[1],m[2],m[3]),e.uniform4f(w.uTo,u[0],u[1],u[2],u[3]),e.uniform1f(w.uPush,22),e.uniform3f(w.uFade,Math.pow(.96-F*.06,i),Math.pow(.92-F*.1,i*p),Math.pow(.75-F*.1,i*p)),e.uniform2f(w.uVel,b[0],b[1]),D(c),e.useProgram(n.copy.p),e.uniform1i(n.copy.u.uTexture,g(0,c.tex)),D(d),e.useProgram(n.blur.p);for(let pe=0;pe<2;pe++)e.uniform1i(n.blur.u.uTexture,g(0,d.tex)),e.uniform2f(n.blur.u.uDelta,1/d.w,0),D(I),e.uniform1i(n.blur.u.uTexture,g(0,I.tex)),e.uniform2f(n.blur.u.uDelta,0,1/d.h),D(d)},Ue=t=>{!c||!d||(e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,s.width,s.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.useProgram(n.text.p),e.uniform1f(n.text.u.uTime,t),e.uniform1i(n.text.u.uPaint,g(0,c.tex)),e.uniform1i(n.text.u.uLow,g(1,d.tex)),e.uniform1i(n.text.u.uAtlas,g(2,W)),e.drawArrays(e.TRIANGLES,0,3))},$=!1;V(),document.fonts?.ready.then(()=>!$&&V());let ve=new ResizeObserver(()=>{V(),J()});ve.observe(s);let f={x:0,y:0,on:!1,movedAt:-1/0},de=t=>{if(t.pointerType!=="mouse")return;let o=s.getBoundingClientRect();f.x=t.clientX-o.left,f.y=t.clientY-o.top,f.on=f.x>=0&&f.y>=0&&f.x<=o.width&&f.y<=o.height,f.movedAt=performance.now(),f.on&&J()},he=()=>f.on=!1;window.addEventListener("pointermove",de,{passive:!0}),document.addEventListener("pointerleave",he);let P={level:0},B=0,X=!1,O=!1,q=0,Y=performance.now(),j=-1,xe=t=>{let o=Math.min(.05,Math.max(.004166666666666667,(t-Y)/1e3));Y=t,j<0&&(j=t);let r=(t-j)/1e3,l=!1,i=0,h=1,v="",F=f.on&&t-f.movedAt<ge;if(F)[a.x,a.y,l,v]=[f.x,f.y,!0,"mouse"];else if(G&&r<K){let p=r/K,S=1-(1-p)**2;[a.x,a.y]=[A*(-.1+1.2*S),R*(.42+.1*Math.sin(p*Math.PI*2))],[l,i,h,v]=[r>.05,40,3,"sweep"]}else if(_){P.level+=((t-f.movedAt>ge?1:0)-P.level)*(1-Math.exp(-o*.8));let p=r*2.2;[a.x,a.y]=[A*(.5+.42*Math.sin(p*.21)*Math.cos(p*.07)),R*(.5+.34*Math.sin(p*.29+1.3))],[l,i,h,v]=[P.level>.05,34*P.level,3,"wander"]}F&&(P.level=0),v!==me&&(M=!0,a.px=a.x,a.py=a.y,me=v),l&&(q=t+3e3),t<q?(_e(o,l,i,h),Ue(r)):(e.bindFramebuffer(e.FRAMEBUFFER,null),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)),O&&(t<q||_&&!F||G&&r<K)?B=requestAnimationFrame(xe):X=!1},J=()=>{X||!O||$||(X=!0,Y=performance.now(),B=requestAnimationFrame(xe))},Te=new IntersectionObserver(([t])=>{O=t.isIntersecting,O?J():(cancelAnimationFrame(B),X=!1)});return Te.observe(s),()=>{$=!0,cancelAnimationFrame(B),ve.disconnect(),Te.disconnect(),window.removeEventListener("pointermove",de),document.removeEventListener("pointerleave",he),fe(),e.deleteTexture(W),e.deleteBuffer(ce),e.deleteVertexArray(se),Object.values(n).forEach(t=>e.deleteProgram(t.p)),le.forEach(t=>e.deleteShader(t))}},[oe,ne,ae,E,T,_,G,te]),(0,be.jsx)("canvas",{ref:re,"aria-hidden":"true",className:`pointer-events-none absolute inset-0 block h-full w-full ${ye}`})}var Re=Be;var ee=y(k(),1),Xe=document.documentElement,Oe=()=>Xe.dataset.theme==="light"?"light":"dark",Se=x=>(window.addEventListener("dk:theme",x),()=>window.removeEventListener("dk:theme",x)),ke={dark:["#4a4a4a","#8a8a8a","#e52525"],light:["#c2c2c2","#878787","#e52525"]},Ne='"Urbanist", ui-sans-serif, system-ui, sans-serif';function Ge(){let x=(0,Ae.useSyncExternalStore)(Se,Oe);return(0,ee.jsx)(Re,{colors:ke[x],characters:" .:-=+x08S#@",cell:11,wander:!1,sweep:!1,font:Ne},x)}var we=document.getElementById("asciiTrail"),ze=matchMedia("(hover: hover) and (pointer: fine)").matches,We=matchMedia("(prefers-reduced-motion: reduce)").matches;we&&ze&&!We&&(0,Fe.createRoot)(we).render((0,ee.jsx)(Ge,{}));
