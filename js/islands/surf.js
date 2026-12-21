import{a as Dt,b as Wt,c as G,d as Nt,g as $t,h as jt,i as Ht,j as Xt,k as Vt,m as zt,n as Yt,o as dt}from"./chunk-NOQ2HTQI.js";import{a as kt,c as Bt,d as V}from"./chunk-VYI3ZTK7.js";import{a as Ce}from"./chunk-TYIVFX6D.js";import{a as ut,b as X}from"./chunk-I5TZ2U2V.js";import{a as Gt}from"./chunk-GJJNLUVK.js";import{Y as Ft,c as lt,g as Ut,s as O}from"./chunk-V34YKDWZ.js";import{b as L}from"./chunk-EK7ODJWE.js";var we=L(Ce(),1);var E=L(X(),1);var Kt=L(X(),1);var N=L(ut(),1);var Y=new WeakMap,z=()=>Ft().layout?.Lifecycle?.prototype,pt=class extends N.Component{componentDidMount(){Y.set(this.props.visualElement,this),this.attach(),this.release()}attach(){z()?.attach.call(this)}getSnapshotBeforeUpdate(e){return z()?.getSnapshotBeforeUpdate.call(this,e)||null}componentDidUpdate(){z()?.componentDidUpdate.call(this),this.release()}release(){this.node||this.props.isPresent||queueMicrotask(()=>this.safeToRemove())}componentWillUnmount(){Y.delete(this.props.visualElement),z()?.componentWillUnmount.call(this)}safeToRemove(){this.props.safeToRemove?.()}render(){return null}};function K(t){let[e,r]=Bt(),o=(0,N.useContext)(kt);return(0,Kt.jsx)(pt,{...t,layoutGroup:o,switchLayoutGroup:(0,N.useContext)(V),isPresent:e,safeToRemove:r})}var ft=L(ut(),1);var qt=new WeakMap,q=new Set;function ht(t,e,r){let{projection:o}=t||{};if(!t||o&&!o.isMeasureOnly)return;ht(t.parent,e,r);let{current:n}=t;t.current=r?null:n,e.create(t,t.props,qt.get(t)?.promotion),t.current=n,t.projection!==o&&(r?r.push(t):Jt(t))}var Jt=t=>{t.current&&t.projection.mount(t.current),Y.get(t)?.attach()},J=(t,e)=>{let{visualElement:r}=t.context,{layout:o,drag:n}=G(),c=o?.ProjectionNode||n?.ProjectionNode;r&&qt.set(r,t),c&&ht(r,c,e)},Qt=t=>{let e=G(),r=[];for(let o of q)J(o,r);r.forEach(Jt);for(let{context:o}of q){let n=o.visualElement;n.current&&t.some(c=>e[c]?.isEnabled(n.props))&&n.updateFeatures()}},ke=()=>{let t={mount:()=>(q.add(t),J(t),()=>q.delete(t))};return t},De=5e3,We=(t,e)=>{let r=t[e];if(r.promise)return r.promise;let o=r.whileLoading?.();return r.promise=r.load().then(n=>{Nt(n),r.isLoaded=!0},n=>{throw r.promise=void 0,r.failedAt=Date.now(),Ut(!1,`${e} failed to load. A page reload may be needed: ${n}`),n}),r.promise.then(()=>Qt(r.keys),lt).finally(o),r.promise};function Zt(t,e,r){let o=Dt(ke),n=(0,ft.useContext)($t);o.promotion=(0,ft.useContext)(V),e.visualElement||(e.visualElement=o.context?.visualElement),o.context=e,e.project||(e.project=()=>J(o)),Wt(o.mount,[]);let c=G();for(let f in r){let d=r[f],g=c[d.keys[0]];if(g.Feature||g.ProjectionNode){d.isLoaded||(d.isLoaded=!0,queueMicrotask(()=>Qt(d.keys)));continue}d.promise||d.failedAt>Date.now()-De||!d.keys.some(A=>c[A]?.isEnabled(t))||We(r,f).catch(lt)}let i=c.layout?.ProjectionNode||c.drag?.ProjectionNode;return n.project?n.project():i&&ht(n.visualElement,i),J(o),K}var te={layout:{keys:["layout"],load:()=>import("./layout-fetched-O5UUO5ZV.js").then(t=>t.layout)},drag:{keys:["drag","pan"],whileLoading:Gt,load:()=>import("./drag-measure-G7FMHHQR.js").then(t=>t.dragMeasure)}};var D=jt(Object.assign({animation:{Feature:Xt},layout:{MeasureLayout:K}},Vt),Ht,(t,e)=>Zt(t,e,te));var l=L(ut(),1);var b={path:"climb",blur:1,speed:1,height:1,slope:1,twist:1,density:1},ie=130,Fe=5,Ne=13,Be=.85,$e=768,je=2,He=3.5,Xe=.05,Ge=.28,gt=.4,Ve=1.1,ze=-26,ue=-24,Ye=2.1,ee=.32,Ke=.4,qe=.1,Je=.78,Qe=16,Ze=8,tr=.3,er=3,B=.45,rr=1600,or=75,nr=.8,re=.4,sr=.06,ar=.5,cr=.85,ir=6,Q=or*Math.PI/180,ur=.5/Math.sin(Q),le=6,de=1,lr=2,dr=96,pr=12,$=[0,1,2,3,5,8,13,21,34,55,89],fr=le-de,hr=400,mr=.002,_=[0,2,4,9,25,64,169],gr=4,wr=16/10,oe=[.19,1,.22,1],yr=1,Er=.22,Mr=4,Sr=.02,_r=.1,vr=.01,Rr=10,Ar=4,ne=1e3/60,pe=48,fe=(t,e,r)=>t+(e-t)*r,Pr=(t,e)=>(t%e+e)%e,mt=(t,e,r)=>Math.min(r,Math.max(e,t)),se={climb(t){let e=mt(t,0,1);return{shift:0,rise:Ge*(.5-t),scale:gt+(Ve-gt)*e,turn:ze*(1-t)+ue,depth:2*t-1,front:0}},sweep(t){let e=mt(1-t,0,1),r=Math.max(0,tr-t);return{shift:-er*r*r,rise:qe-Je*(t-Ke)**2,scale:ee+(Ye-ee)*e**3,turn:Qe+Ze*t,depth:t<B?(B-t)/B:-(t-B)/(1-B),front:-t}},orbit(t){let e=t-.5,r=Math.sign(e),o=mt(e*2,-1,1)*Q,n=Math.max(0,Math.abs(e)-.5),c=(Math.cos(o)-Math.cos(Q))/(1-Math.cos(Q));return{shift:.5+ur*Math.sin(o)+r*ir*n*n-t,rise:sr-ar*e*e,scale:re+(nr-re)*c,turn:o*180/Math.PI*cr,depth:-Math.abs(e*2),front:-Math.abs(e)}}},br={climb:!1,sweep:!0,orbit:!0};function Tr(t){if(t<=0)return 0;let e=$.length-1;if(t>=e)return $[e];let r=Math.floor(t);return fe($[r],$[r+1],t-r)}function xr(t,e){let r=Math.abs(t)*le-de+e;if(r<=0)return 0;let o=(Tr(r)/$[fr])**2;return(t>0?dr:pr)*o}function Lr(t,e){e.fill(0);let r=_.length-1;if(t>=_[r])return e[r]=1,e;let o=0;for(;t>=_[o+1];)o++;let n=(t-_[o])/(_[o+1]-_[o]);return e[o]=Math.round(Math.min(1,2-2*n)*64)/64,e[o+1]=Math.round(Math.min(1,2*n)*64)/64,e}var Ir=640,ae=new Map;function Or(t){let e=ae.get(t);return e||(e=(async()=>{let r=new Image;r.decoding="async",r.src=t;try{await r.decode()}catch{return null}let o=Math.min(1,Ir/Math.max(r.naturalWidth,r.naturalHeight)),n=Math.max(1,Math.round(r.naturalWidth*o)),c=Math.max(1,Math.round(r.naturalHeight*o));try{return await createImageBitmap(r,{resizeWidth:n,resizeHeight:c,resizeQuality:"medium"})}catch{let i=document.createElement("canvas");return i.width=n,i.height=c,i.getContext("2d")?.drawImage(r,0,0,n,c),i}})(),ae.set(t,e)),e}var he=t=>Math.ceil(t*3),Cr=t=>Math.max(1,t/1.5);function kr(t,e,r,o,n){let c=he(n),i=Cr(n);t.width=Math.max(1,Math.ceil((r+2*c)/i)),t.height=Math.max(1,Math.ceil((o+2*c)/i));let f=t.getContext("2d");if(!f)return!1;let d=e.width,g=e.height;if(!d||!g)return!1;let A=0,P=0,y=d,h=g;return d/g>r/o?(y=g*(r/o),A=(d-y)/2):(h=d/(r/o),P=(g-h)/2),f.filter=`blur(${n/i}px)`,f.drawImage(e,A,P,y,h,c/i,c/i,r/i,o/i),!0}var ce=new Map;function Dr(t,e,r){let o=`${t} ${Math.round(e)}x${Math.round(r)}`,n=ce.get(o);return n||(n=Or(t).then(async c=>{if(!c)return null;let i=[];for(let f of _.slice(1)){let d=document.createElement("canvas");if(!kr(d,c,e,r,f))return null;i.push(await createImageBitmap(d).catch(()=>d))}return i}),ce.set(o,n)),n}function Wr(t,e){(t.width!==e.width||t.height!==e.height)&&(t.width=e.width,t.height=e.height);let r=t.getContext("2d");return r?(r.clearRect(0,0,t.width,t.height),r.drawImage(e,0,0),!0):!1}function Ur(t,e,r){let o=Math.min(Ne,Math.max(Fe,Math.round(t/ie)))*Math.max(.1,r),n=t/o,c=Math.min(e,t*Be),i=Math.min(Math.ceil(t/n)+Ar,pe),f=n*gr;return{w:t,gap:n,baseH:c,amplitude:c*Xe,drag:t<=$e?He:je,stripWidth:i*n,slotCount:i,cardWidth:f,cardHeight:f/wr}}var me="(prefers-reduced-motion: reduce)";function Fr(t){let e=window.matchMedia(me);return e.addEventListener("change",t),()=>e.removeEventListener("change",t)}var Nr=()=>window.matchMedia(me).matches,Br=()=>!1;function $r(t){return t instanceof HTMLElement&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))}function ge({items:t,className:e,style:r,path:o=b.path,blur:n=b.blur,speed:c=b.speed,height:i=b.height,slope:f=b.slope,twist:d=b.twist,density:g=b.density,onSelect:A,onHover:P,initialIndex:y=0}){let h=(0,l.useSyncExternalStore)(Fr,Nr,Br),M=(0,l.useRef)(null),[v,Z]=(0,l.useState)({w:0,h:0}),w=(0,l.useMemo)(()=>v.w>0&&v.h>0?Ur(v.w,v.h,g):null,[v.w,v.h,g]),Ee=se[o]??se.climb,tt=br[o]??!1,et=n>0,[rt]=(0,l.useState)(()=>Array.from({length:pe},(a,s)=>({key:`surf-slot-${s}`,transform:O(`translate3d(0px, 0px, 0) rotateY(${ue}deg) scale(${gt})`),opacity:O(0),z:O(0),levels:_.map((u,p)=>O(p===0?1:0)),sharp:O(1),shows:_.map((u,p)=>O(p===0?"block":"none"))}))),wt=(0,l.useRef)([]),Me=(0,l.useCallback)((a,s)=>{wt.current[a]=s},[]),Se=(0,l.useRef)(_.map(()=>0)),yt=(0,l.useRef)([]),[ot,_e]=(0,l.useState)([]),nt=(0,l.useRef)([]),W=(0,l.useRef)(null),C=(0,l.useRef)({target:0,current:0,prev:0}),Et=(0,l.useRef)(0),S=(0,l.useRef)(null),st=(0,l.useRef)({id:null,startX:0,startScroll:0,moved:0,item:-1}),U=zt(h?1:0),Mt=(0,l.useRef)(P);(0,l.useEffect)(()=>{Mt.current=P},[P]),(0,l.useEffect)(()=>{let a=M.current;if(!a)return;let s=new ResizeObserver(([u])=>{let{width:p,height:m}=u.contentRect;Z(I=>I.w===p&&I.h===m?I:{w:p,h:m})});return s.observe(a),()=>s.disconnect()},[]),(0,l.useEffect)(()=>{if(!w)return;let a=W.current;W.current=w;let s=C.current;if(!a){s.target=s.current=s.prev=y*w.gap-w.stripWidth/2;return}S.current?.stop(),S.current=null;let u=(s.current+a.stripWidth/2)/a.gap,p=(s.target-s.current)/a.gap;s.current=s.prev=u*w.gap-w.stripWidth/2,s.target=s.current+p*w.gap},[w,y]),(0,l.useEffect)(()=>{if(h){U.set(1);return}U.set(0);let a=dt(U,1,{duration:yr,ease:oe});return()=>a.stop()},[U,h]),(0,l.useEffect)(()=>{function a(s){let u=W.current;if(!u||s.key!=="ArrowLeft"&&s.key!=="ArrowRight"||s.defaultPrevented||s.metaKey||s.ctrlKey||s.altKey||$r(s.target))return;let p=C.current,m=p.target+(s.key==="ArrowRight"?1:-1)*Mr*u.gap;if(p.target=m,h){p.current=m;return}S.current?.stop(),S.current=dt(p.current,m,{duration:Er,ease:oe,onUpdate:I=>{p.current=I},onComplete:()=>{S.current=null}})}return window.addEventListener("keydown",a),()=>{window.removeEventListener("keydown",a),S.current?.stop()}},[h]),Yt((a,s)=>{let u=W.current;if(!u)return;let p=s>0?Math.min(s/ne,4):1;h||(Et.current+=Sr*p*c);let m=C.current;S.current?m.target=m.current:m.current=fe(m.current,m.target,Math.min(_r*p,1));let I=m.current-m.prev;m.prev=m.current;let{w:j,baseH:Ae,gap:at,amplitude:Pe,stripWidth:ct,slotCount:_t}=u,be=h?1:1+Math.abs(I)*vr,Te=U.get()*d,vt=et?at/ie:0,xe=(n-1)*lr,Rt=t.length,F=[];for(let R=0;R<_t&&Rt>0;R++){let T=rt[R],Pt=R*at-m.current,bt=Math.floor(Pt/ct),Tt=Pt-bt*ct-(ct-j)/2,xt=Pr(R-bt*_t,Rt);F.push(xt);let Lt=Tt/j,Le=.5-Lt,x=Ee(Lt),Ie=h?0:Math.sin(Et.current+Le*Math.PI*2)*Pe*i*be,It=Tt+x.shift*j,Ot=Ae*x.rise*f+Ie,Ct=x.turn*Te;T.transform.set(tt?`translate3d(${It}px, ${Ot}px, 0) perspective(${rr}px) rotateY(${Ct}deg) scale(${x.scale})`:`translate3d(${It}px, ${Ot}px, 0) rotateY(${Ct}deg) scale(${x.scale})`),T.opacity.set(1),T.z.set(tt?Math.round((x.front+2)*j/at):0);let it=vt>0&&wt.current[R]===t[xt]?.src?Math.min(1,(yt.current[R]??0)+p*ne/hr):0;yt.current[R]=it;let Oe=it>0?xr(x.depth,xe)*vt*it/x.scale:0,H=Lr(Oe,Se.current);for(let k=0;k<H.length;k++)T.levels[k].set(H[k]),T.shows[k].set(H[k]>0?"block":"none");T.sharp.set(Math.max(mr,H[0]))}let At=nt.current;(F.length!==At.length||F.some((R,T)=>R!==At[T]))&&(nt.current=F,_e(F))});function ve(a){S.current?.stop(),S.current=null;let s=a.target instanceof Element?a.target.closest("[data-surf-slot]"):null,u=st.current;u.id=a.pointerId,u.startX=a.clientX,u.startScroll=C.current.target,u.moved=0,u.item=s?nt.current[Number(s.dataset.surfSlot)]??-1:-1,a.currentTarget.setPointerCapture?.(a.pointerId),a.currentTarget.dataset.dragging="true"}function Re(a){let s=st.current,u=W.current;if(s.id!==a.pointerId||!u)return;let p=a.clientX-s.startX;s.moved=Math.max(s.moved,Math.abs(p)),C.current.target=s.startScroll-p*u.drag}function St(a,s){let u=st.current;u.id===a.pointerId&&(u.id=null,a.currentTarget.releasePointerCapture?.(a.pointerId),delete a.currentTarget.dataset.dragging,s&&u.moved<Rr&&u.item>=0&&A?.(u.item))}return(0,E.jsxs)("div",{ref:M,className:e?`surf-wave ${e}`:"surf-wave",style:r,"data-path":o,"data-layered":tt?"":void 0,"data-blur":et?"":void 0,role:"region","aria-label":"Project wave. Drag, scroll, or use the left and right arrow keys to move.",onPointerDown:ve,onPointerMove:Re,onPointerUp:a=>St(a,!0),onPointerCancel:a=>St(a,!1),onWheel:a=>{S.current?.stop(),S.current=null,C.current.target+=a.deltaY+a.deltaX},children:[(0,E.jsx)("style",{children:Hr}),(0,E.jsx)("div",{className:"surf-wave-stage","data-ready":ot.length>0,children:w&&ot.map((a,s)=>{let u=t[a];if(!u)return null;let p=w.cardHeight,m=u.aspect&&u.aspect>0?p*u.aspect:w.cardWidth;return(0,E.jsx)(jr,{slot:rt[s],at:s,index:a,item:u,first:ot.indexOf(a)===s,w:m,h:p,blur:et,onDrawn:Me,onHover:Mt},rt[s].key)})})]})}var jr=(0,l.memo)(function({slot:e,at:r,index:o,item:n,first:c,w:i,h:f,blur:d,onDrawn:g,onHover:A}){let P=(0,l.useRef)([]);return(0,l.useEffect)(()=>{if(!d)return;let y=!0;return g(r,""),Dr(n.src,i,f).then(h=>{if(!y||!h)return;let M=!0;h.forEach((v,Z)=>{let w=P.current[Z+1];M=!!w&&Wr(w,v)&&M}),M&&y&&g(r,n.src)}),()=>{y=!1,g(r,"")}},[d,n.src,i,f,r,g]),(0,E.jsx)(D.div,{"data-surf-slot":r,className:"surf-wave-card",style:{width:i,height:f,marginLeft:-i/2,marginTop:-f/2,transform:e.transform,opacity:e.opacity,zIndex:e.z},"aria-hidden":c?void 0:!0,onMouseEnter:()=>A.current?.(o),onMouseLeave:()=>A.current?.(null),children:(0,E.jsxs)("div",{className:"surf-wave-media",children:[(0,E.jsx)(D.div,{className:"surf-wave-sharp",style:{opacity:e.sharp},children:n.video&&c?(0,E.jsx)("video",{src:n.video,poster:n.src,"aria-label":n.alt,autoPlay:!0,loop:!0,muted:!0,playsInline:!0,preload:"metadata"}):(0,E.jsx)("img",{src:n.src,alt:c?n.alt:"",draggable:!1,decoding:"async"})}),d&&_.map((y,h)=>{if(h===0)return null;let M=he(y);return(0,E.jsx)(D.canvas,{ref:v=>{P.current[h]=v},className:"surf-wave-blur","aria-hidden":!0,style:{left:-M,top:-M,width:i+2*M,height:f+2*M,opacity:e.levels[h],display:e.shows[h]}},y)})]})})}),Hr=`
.surf-wave {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  perspective: 1600px;
  perspective-origin: 50% 50%;
  /* Sideways is the wave's; up and down still scrolls the page. */
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
}
.surf-wave[data-dragging="true"] {
  cursor: grabbing;
}
.surf-wave-stage {
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  height: 0;
  transform-style: preserve-3d;
  opacity: 0;
  transition: opacity 250ms cubic-bezier(0.19, 1, 0.22, 1);
}
/* On a layered path each card has its own lens and the cards stack by nearness,
   so the stage is flat and they never cut into each other. */
.surf-wave[data-layered] .surf-wave-stage {
  transform-style: flat;
}
.surf-wave-stage[data-ready="true"] {
  opacity: 1;
}
.surf-wave-card {
  position: absolute;
  left: 0;
  top: 0;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  will-change: transform;
  cursor: pointer;
}
.surf-wave-media {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 750ms cubic-bezier(0.19, 1, 0.22, 1);
}
.surf-wave-sharp {
  width: 100%;
  height: 100%;
  will-change: opacity;
}
.surf-wave-media img,
.surf-wave-media video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  user-select: none;
  -webkit-user-drag: none;
  backface-visibility: hidden;
}
/* The blurred copies fade on the compositor. */
.surf-wave-blur {
  position: absolute;
  display: block;
  pointer-events: none;
  will-change: opacity;
}
/* Hovered, a card slides out of the row like a book off a shelf. */
@media (hover: hover) and (pointer: fine) {
  .surf-wave-card:hover .surf-wave-media {
    transform: translate(25%, 8%) rotate(8deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .surf-wave-stage,
  .surf-wave-media {
    transition: none;
  }
  .surf-wave-card:hover .surf-wave-media {
    transform: none;
  }
}
`;var ye=L(X(),1),Po={...b};function bo(t,{items:e,settings:r,initialIndex:o=0,onSelect:n,onHover:c}){let i=(0,we.createRoot)(t),f=d=>i.render((0,ye.jsx)(ge,{items:e,...d,initialIndex:o,onSelect:n,onHover:c}));return f(r),{set:f,unmount:()=>i.unmount()}}export{Po as defaults,bo as mount};
