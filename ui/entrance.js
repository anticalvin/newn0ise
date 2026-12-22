/* n0ise entrance: one raymarched object (a ribbon with three half twists) drawn in the medium of whichever tool you point at.
   Plain WebGL, no library. It pauses when hidden or left, lowers its own resolution on slow GPUs, and the page works without it. */
(() => {
const splash = document.getElementById('splash'), canvas = document.getElementById('enGl');
if (!splash || !canvas) return;
const $ = id => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion:reduce)');
const MODES = {
  home:['Make anything.','Design, 3D, photo and code. All in your browser.'],
  studio:['Studio','Layers, type, vector and retouching.'], '3d':['3D','Model, sculpt and light. Real materials.'],
  effects:['Effects','Photo and video looks, live.'], camera:['Camera','Shoot through a real camera body.'],
  lab:['Lab','Generative sketches you can edit.'], board:['Board','Everything you make, on one canvas.'],
  character:['Character','Build a person, head to toe.'], room:['The room','Walk in. Skate, spray, switch on the TV.']
};
const IDS = Object.keys(MODES);
let mode = 0, from = 0, k = 1, dead = false, t = 3.4, pressed = false;
const ptr = {x:0,y:0,tx:0,ty:0}, spin = {x:0,y:0,vx:0,vy:0};

/* ---- words ---- */
const title = document.querySelector('.en-title');
let homeTimer = 0;
function setMode(name) {
  clearTimeout(homeTimer);
  const next = IDS.indexOf(name); if (next < 0 || next === mode || !$('enTitle')) return;
  from = mode; mode = next; k = reduced.matches ? 1 : 0;
  splash.dataset.mode = name;
  $('enTitle').textContent = MODES[name][0]; $('enLine').textContent = MODES[name][1];
  title.classList.remove('swap'); void title.offsetWidth; title.classList.add('swap');
  $('editSignal').hidden = name !== 'studio';
  for (const a of splash.querySelectorAll('.en-dock a')) a.classList.toggle('on',a.dataset.mode === name);
  request();
}
const leave = () => { clearTimeout(homeTimer); homeTimer = setTimeout(() => setMode('home'),900); };
for (const el of splash.querySelectorAll('[data-mode]')) {
  el.addEventListener('pointerenter',() => setMode(el.dataset.mode)); el.addEventListener('focusin',() => setMode(el.dataset.mode));
  el.addEventListener('pointerleave',leave); el.addEventListener('focusout',leave);
}
$('editSignal').addEventListener('pointerenter',() => clearTimeout(homeTimer)); $('editSignal').addEventListener('focus',() => clearTimeout(homeTimer));
$('editSignal').addEventListener('pointerleave',leave);
const settings = splash.querySelector('.en-set');
document.addEventListener('pointerdown',e => { if (!settings.contains(e.target)) settings.open = false; });
settings.addEventListener('keydown',e => { if (e.key === 'Escape') { settings.open = false; settings.querySelector('summary').focus(); } });

/* ---- the dock leans toward the pointer ---- */
const dock = splash.querySelector('.en-dock'), icons = [...dock.querySelectorAll('i')].map(el => ({el,v:0,s:0,to:0}));
dock.addEventListener('pointermove',e => { if (e.pointerType === 'touch' || reduced.matches) return; for (const d of icons) { const r = d.el.parentNode.getBoundingClientRect(); d.to = Math.max(0,1-Math.abs(e.clientX-r.left-r.width/2)/150)**1.5; } request(); });
dock.addEventListener('pointerleave',() => { for (const d of icons) d.to = 0; request(); });

/* ---- the object ---- */
const gl = canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!/[?&]gl=soft/.test(location.search)});
const FRAG = `precision highp float;
uniform vec2 R;uniform float T,K,S;uniform int A,B;uniform mat3 M;uniform sampler2D X;uniform float XO;
const float PI=3.14159265;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 band(vec3 p,out float an){an=atan(p.z,p.x);return rot(an*1.5+T*.22)*vec2(length(p.xz)-1.,p.y);}
int shape;
float map(vec3 p){
 if(shape==1)return (length(vec2(length(p.xz)-.94,p.y-.32*sin(2.*atan(p.z,p.x))))-.22)*.65;
 if(shape==2){vec3 b=abs(p)-.8;return length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.12;}
 if(shape==3)return abs(length(vec2(length(p.xy)-.91,p.z))-.36)-.045;
 if(shape==5)return (length(p)-1.06+.11*sin(6.*p.x+T)*sin(6.*p.y)*sin(6.*p.z))*.47;
 if(shape==8)return (length(vec2(length(p.xz)-.89,p.y))-.36);
 float an;vec2 q=band(p,an);vec2 d=abs(q)-vec2(.44,.006);float g=1.5*length(q)/max(length(p.xz),.05);return (length(max(d,0.))+min(max(d.x,d.y),0.)-.052)*.94/sqrt(1.+g*g);}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float box(vec2 p,vec2 b,float s){vec2 d=abs(p)-b;return 1.-smoothstep(-s,s,max(d.x,d.y));}
/* a dark photo studio: one big overhead softbox, two strips, a floor bounce */
float env(vec3 d){float v=.02+.05*smoothstep(-.1,-.9,d.y);
 if(d.y>.02)v+=1.7*box(d.xz/(d.y+.12),vec2(1.15,.5),.13);
 v+=1.25*box(vec2(atan(d.x,-d.z)-1.15,d.y-.05),vec2(.13,.62),.06);
 v+=.7*box(vec2(atan(d.x,-d.z)+1.5,d.y),vec2(.3,.5),.2);
 v+=.35*box(vec2(atan(d.x,d.z),d.y+.35),vec2(.9,.05),.05);return v;}
vec3 film(float c){return .5+.5*cos(6.2832*(c*1.5+vec3(0.,.33,.67)));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bayer(vec2 a){a=floor(a);float r=0.,w=.25;for(int i=0;i<3;i++){vec2 m=mod(a,2.);r+=w*mod(2.*m.x+3.*m.y,4.);a=floor(a*.5);w*=.25;}return r+.008;}
void main(){
 vec2 px=gl_FragCoord.xy,uv0=(px-.5*R)/R.y;
 float edge=(K*1.5-.75)*R.x/R.y,side=uv0.x+uv0.y*.35;int m=side<edge?B:A;shape=m;
 float cell=1.;vec2 fc=px;float gap=1.;
 if(m==3){cell=max(3.*S,R.y/300.);fc=(floor(px/cell)+.5)*cell;}
 vec2 uv=(fc-.5*R)/R.y;
 if(m==6){vec2 g=vec2(.25,.2),id=floor(uv/g);vec2 f=fract(uv/g)-.5;gap=box(f,vec2(.485,.481),.006);float h=hash(id+3.);uv=(id+.5)*g+f*g*(h>.55?.62:h>.25?1.:1.45)+(vec2(h,hash(id+9.))-.5)*.09;}
 uv.y+=.062;
 vec3 ro=M*vec3(0.,0.,-5.5),rd=M*normalize(vec3(uv,1.62));
 float b=dot(ro,rd),h=b*b-dot(ro,ro)+2.4,t=-b-sqrt(max(h,0.)),tm=-b+sqrt(max(h,0.)),pix=1.25/(R.y*1.62),near=1e3,tn=t;bool hit=false;
 if(h>0.)for(int i=0;i<96;i++){float d=map(ro+rd*t);if(d/t<near){near=d/t;tn=t;}if(d<.0007*t){hit=true;break;}t+=d;if(t>tm)break;}
 float cov=hit?1.:h>0.?1.-smoothstep(0.,pix*1.6,near):0.;
 vec3 col=vec3(0.);
 if(cov>0.){
  vec3 p=ro+rd*(hit?t:tn),n=nrm(p);float an;vec2 q=band(p,an);float nv=clamp(-dot(n,rd),0.,1.);
  vec3 rl=reflect(rd,n);mat3 W=M; /* lights stay with the camera */
  vec3 rc=vec3(dot(W[0],rl),dot(W[1],rl),dot(W[2],rl)),nc=vec3(dot(W[0],n),dot(W[1],n),dot(W[2],n));
  float e=env(rc),fr=.05+.95*pow(1.-nv,5.);
  vec3 chrome=vec3(e)*mix(.72,1.,fr)*(vec3(.95,.97,1.));
  float lum=clamp(e*.62+.10+.22*max(nc.y,0.)+.3*pow(1.-nv,2.),0.,1.);
  if(m==1){float w=t*pix*20./max(nv,.12),f=abs(fract(q.x*20.)-.5);float l=1.-smoothstep(.5*w,1.4*w+.02,abs(f-.0));col=vec3(l*(.35+.65*nv));}
  else if(m==2)col=chrome;
  else if(m==3)col=vec3(step(bayer(fc/cell),lum*lum*1.15));
  else if(m==4){float g=hash(px+fract(T)*91.)-.5;float s=pow(1.-nv,1.5);col=vec3(1.-smoothstep(.0,.9,e*.7+.12))*(.35+.75*s)+g*.22;}
  else if(m==5){vec2 c=vec2(an*17.,q.x*16.);vec2 f=(fract(c)-.5)/vec2(17.,16.);float r=.009+.018*lum;float a=t*pix/max(nv,.2);col=vec3(1.-smoothstep(r-a,r+a,length(f)));}
  else if(m==7){float d=max(dot(nc,normalize(vec3(.5,.75,-.55))),0.);col=vec3(.93,.92,.91)*(.05+.85*d+.1*max(nc.y,0.))+.35*pow(1.-nv,3.);}
  else if(m==8){vec3 a=texture2D(X,clamp(rc.xy*vec2(.42,-.42)+.5,0.,1.)).rgb,f=texture2D(X,clamp(nc.xy*vec2(.3,-.3)+vec2(.5)+uv*vec2(.35,-.35),0.,1.)).rgb;col=mix(chrome,(a*a*.8+f*f*.22)+e*.1,XO);}
  else if(m==6)col=chrome*.95;
  else{ /* black glass with a breath of thin film */
   vec3 th=refract(rd,n,.72);vec3 tc=vec3(dot(W[0],th),dot(W[1],th),dot(W[2],th));
   col=vec3(e)*(.3+.9*fr)+vec3(env(-tc))*.13*nv;vec3 fi=film(nv*.9+an*.16+T*.02);col*=mix(vec3(1.),fi*1.55,.30*(1.-nv)+.06);col+=.05*pow(1.-nv,2.);}
  col*=cov;
 }
 if(m==6)col=mix(vec3(.0),col+vec3(.006),gap);
 float lr=1.-smoothstep(0.,.006,abs(side-edge));col+=lr*.5*step(.001,K)*step(K,.999)*cov;
 if(m!=1&&m!=3&&m!=5)col=pow(col/(1.+col*.28),vec3(1./2.05));
 col+=(hash(px+T)-.5)/255.;
 gl_FragColor=vec4(col,1.);
}`;
let prog, loc = {}, scale = Math.min(devicePixelRatio || 1,2), slow = 0, W = 0, H = 0, texOn = 0;
function build() {
  const sh = (type,src) => { const s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram(); gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FRAG));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw new Error('link');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog,'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for (const u of ['R','T','K','S','A','B','M','X','XO']) loc[u] = gl.getUniformLocation(prog,u);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,20,22,255]));
  for (const [n,v] of [['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR']]) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+n],gl[v]);
  const img = splash.querySelector('.room-frame img');
  const upload = () => { try { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img); texOn = 1; request(); } catch {} };
  if (img.complete && img.naturalWidth) upload(); else img.addEventListener('load',upload,{once:true});
}
function matrix() {   /* camera to object */
  const ax = .52+ptr.y*.22+spin.x, ay = t*.16+ptr.x*.4+spin.y, cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
  return [cy,0,-sy, sy*sx,cx,cy*sx, sy*cx,-sx,cy*cx];
}
const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; const k = Math.min(scale,Math.sqrt(3.2e6/Math.max(1,W*H))); canvas.width = Math.round(W*k); canvas.height = Math.round(H*k); gl?.viewport(0,0,canvas.width,canvas.height); request(); };
let raf = 0, last = 0, shown = false, lazy = false;
function request() { if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; if (dead) return;
  const dt = Math.min(.05,(now-(last || now-16))/1000), raw = now-last; last = now;
  const still = reduced.matches || lazy;
  let moving = false;
  for (const d of icons) { d.s += ((d.to-d.v)*260-d.s*24)*dt; d.v += d.s*dt; if (Math.abs(d.to-d.v)+Math.abs(d.s) > .002) moving = true; else { d.v = d.to; d.s = 0; } d.el.style.setProperty('--m',d.v.toFixed(3)); }
  if (prog) {
    if (!still) t += dt;
    const e = still ? 1 : 1-Math.exp(-dt*4); ptr.x += (ptr.tx-ptr.x)*e; ptr.y += (ptr.ty-ptr.y)*e;
    if (!pressed) { spin.x += spin.vx*dt; spin.y += spin.vy*dt; const f = Math.exp(-dt*1.6); spin.vx *= f; spin.vy *= f; spin.x *= Math.exp(-dt*.5); }
    k = Math.min(1,k+dt/.75); const ease = k < .5 ? 4*k*k*k : 1-(-2*k+2)**3/2;
    gl.uniform2f(loc.R,canvas.width,canvas.height); gl.uniform1f(loc.T,t); gl.uniform1f(loc.K,k >= 1 ? 2 : ease); gl.uniform1f(loc.S,canvas.width/Math.max(1,W));
    gl.uniform1i(loc.A,from); gl.uniform1i(loc.B,mode); gl.uniformMatrix3fv(loc.M,false,matrix()); gl.uniform1i(loc.X,0); gl.uniform1f(loc.XO,texOn);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!shown) { shown = true; canvas.classList.add('on'); }
    /* keep it fluid: drop resolution in steps, and if the smallest is still slow, hold a still frame */
    if (raw > 24 && raw < 2000) { slow += raw > 90 ? 8 : 1; if (slow > 24) { slow = 0; if (scale > .6) { scale = Math.max(.6,scale*.8); resize(); } else if (raw > 60) lazy = true; } } else slow = Math.max(0,slow-.5);
  }
  if (moving || prog && (!still || k < 1)) request(); else last = 0;
}
try { if (!gl) throw new Error('no webgl'); build(); new ResizeObserver(resize).observe(canvas); resize(); canvas.addEventListener('webglcontextlost',e => { e.preventDefault(); prog = null; canvas.classList.remove('on'); }); canvas.addEventListener('webglcontextrestored',() => { try { build(); shown = false; resize(); } catch {} }); }
catch (e) { prog = null; console.warn('Entrance art is off:',e.message); }

/* move to look around it, drag to spin it */
splash.addEventListener('pointermove',e => {
  if (reduced.matches && !pressed) return;
  if (pressed) { const dx = e.movementX/H, dy = e.movementY/H; spin.y -= dx*3.4; spin.x += dy*2.2; spin.vy = spin.vy*.6-dx*3.4*24; spin.vx = spin.vx*.6+dy*2.2*24; }
  else { ptr.tx = e.clientX/innerWidth*2-1; ptr.ty = e.clientY/innerHeight*2-1; }
  request();
});
canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';
canvas.addEventListener('pointerdown',e => { pressed = true; spin.vx = spin.vy = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
for (const n of ['pointerup','pointercancel']) canvas.addEventListener(n,() => { pressed = false; canvas.style.cursor = 'grab'; request(); });

/* the lines Studio draws are real curves: hand the same 27 to Studio as editable paths */
$('editSignal').onclick = () => {
  const w = W || innerWidth, h = H || innerHeight, m = matrix(), rings = [];
  for (let i = 0; i < 27; i++) {
    const s = .47*(i+.5)/27, ring = [];
    for (let j = 0; j < 180; j++) {
      const a = j/180*Math.PI*4, tw = -(a*1.5+t*.22), r = 1+s*Math.cos(tw), p = [r*Math.cos(a),s*Math.sin(tw),r*Math.sin(a)];
      const c = [0,3,6].map(o => m[o]*p[0]+m[o+1]*p[1]+m[o+2]*p[2]), f = 1.62*h/(c[2]+5.5);
      ring.push([+(c[0]*f).toFixed(2),+(-c[1]*f).toFixed(2)]);
    }
    rings.push(ring);
  }
  try { sessionStorage.setItem('n0ise.signal',JSON.stringify({w,h,rings})); location.href = 'studio-app.html#signal'; }
  catch { $('editSignal').textContent = 'This browser is blocking storage, so the drawing could not be sent'; }
};
document.addEventListener('visibilitychange',() => { last = 0; request(); });
new MutationObserver((_,o) => { if (splash.isConnected && !splash.classList.contains('out')) return; o.disconnect(); setTimeout(() => { dead = true; cancelAnimationFrame(raf); gl?.getExtension('WEBGL_lose_context')?.loseContext(); },1000); }).observe(splash,{attributes:true,attributeFilter:['class']});
request();
})();
