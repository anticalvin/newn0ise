/* The drawing side of "n0 make": runs in a local headless Chrome page and turns a list of steps into pictures, frame by frame.
   Every step has a canvas; later steps read earlier ones. The same frame function draws stills and movies, so both always match. */
import {effects} from '/studio-app/effects.mjs';
import * as E from '/src/engine.js';
import {GLSL_LIB} from '/studio-app/glsl-lib.mjs';
import {renderMp4} from '/studio-app/mp4.mjs';
import * as MS from '/src/modstack.js';
import {build as shape,raster} from '/src/meshgen.js';
const make = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
const clear = g => g.clearRect(0,0,g.canvas.width,g.canvas.height);
const img = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
const place = (g,src,fit,scale = 1,x = .5,y = .5) => { const W = g.canvas.width, H = g.canvas.height, w = src.width, h = src.height, k = (fit === 'contain' ? Math.min(W/w,H/h) : Math.max(W/w,H/h))*scale; g.drawImage(src,W*x-w*k/2,H*y-h*k/2,w*k,h*k); };

/* ---- p5 sketch: its own origin-less frame without network; it draws one frame each time it is asked ---- */
async function sketch(s,W,H,seed) {
  const cv = make(W,H), g = cv.getContext('2d'), f = document.createElement('iframe'), close = '<\/script>', lines = new Map(); let n = 0;
  f.setAttribute('sandbox','allow-scripts'); f.style.cssText = `position:fixed;left:0;top:0;border:0;width:${W}px;height:${H}px`;
  const hear = e => { if (e.source !== f.contentWindow) return; const w = lines.get(e.data?.id); if (e.data?.err) { for (const [,v] of lines) v[1](Error('sketch: '+String(e.data.err).slice(0,300))); lines.clear(); } else if (w) { lines.delete(e.data.id); w[0](e.data); } };
  addEventListener('message',hear);
  const ask = (msg,move = []) => new Promise((ok,no) => { const id = ++n, t = setTimeout(() => { lines.delete(id); no(Error('sketch: no answer in 20 seconds. Check for an endless loop, or whether p5 can load.')); },20000); lines.set(id,[v => { clearTimeout(t); ok(v); },e => { clearTimeout(t); no(e); }]); if (msg) f.contentWindow.postMessage({...msg,id},'*',move); });
  const ready = ask(null);   /* id 1: posted by the frame once setup has run */
  const params = {speed:1,density:90,scale:2,hue:95,sat:75,bright:95,trail:0,...s.params};
  f.srcdoc = `<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data: blob:; font-src data:"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.11/p5.min.js">${close}<script>
let params=${JSON.stringify(params)};const __up=(t,id)=>parent.postMessage({err:t,id},'*');addEventListener('error',e=>__up(e.message));addEventListener('unhandledrejection',e=>__up(String(e.reason)));
window.srcImg=null;window.rgbc=c=>color(c[0],c[1],c[2]);window.rgbc=function(c){return color('rgb('+c[0]+','+c[1]+','+c[2]+')')};
window.px=(u,v)=>{const p=window.__px;if(!p)return null;const x=Math.min(p.width-1,Math.max(0,Math.floor(u*p.width))),y=Math.min(p.height-1,Math.max(0,Math.floor(v*p.height))),i=(y*p.width+x)*4;return[p.data[i],p.data[i+1],p.data[i+2]]};
window.lum=(u,v)=>{const c=px(u,v);return c?(.3*c[0]+.59*c[1]+.11*c[2])/255:.5+.5*Math.sin(Math.hypot(u-.5,v-.5)*14-frameCount*.03)};
window.publishMesh=window.publishPath=()=>{};
${close}<script>${s.code.replace(/<\/script/gi,'<\\/script')}
${close}<script>{const u=window.setup;window.setup=function(){pixelDensity(1);let s=${seed};Math.random=()=>{s=s+1831565813|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};randomSeed(${seed});noiseSeed(${seed});
resizeCanvas(${W},${H},true);const c=window.createCanvas,r=window.resizeCanvas;window.createCanvas=(a,b,...x)=>c(${W},${H},...x);window.resizeCanvas=(a,b,...x)=>r(${W},${H},...x);if(typeof u==='function')u();window.createCanvas=c;window.resizeCanvas=r;pixelDensity(1);noLoop();setTimeout(()=>parent.postMessage({id:1},'*'),30)};
addEventListener('message',async e=>{const m=e.data;if(!m||!m.id)return;if(m.pic){const o=new OffscreenCanvas(m.pic.width,m.pic.height),q=o.getContext('2d');q.drawImage(m.pic,0,0);window.__px=q.getImageData(0,0,o.width,o.height);const im=createImage(o.width,o.height);im.drawingContext.drawImage(m.pic,0,0);im.loadPixels();window.srcImg=im;m.pic.close()}
if(typeof window.draw==='function')for(let i=0;i<m.steps;i++)redraw();const c=document.querySelector('canvas'),b=await createImageBitmap(c);parent.postMessage({id:m.id,b},'*',[b])})}${close}`;
  document.body.append(f); await ready; let first = true;
  return {canvas:cv,async frame(t,at) { const steps = first ? (s.frames ?? 90) : Math.max(1,Math.round(60*at.dt)), src = s.on && at.get(s.on), pic = src ? await createImageBitmap(src,{resizeWidth:240,resizeHeight:Math.round(240*src.height/src.width)}) : null; first = false;
    const {b} = await ask({steps,...(pic ? {pic} : {})},pic ? [pic] : []); clear(g); g.drawImage(b,0,0,W,H); b.close(); },stop() { removeEventListener('message',hear); f.remove(); }};
}

/* ---- 3D: the GLB from the model kit, lit like a product shot ---- */
const LOOKS = {clay:{color:'#e9e4dc',roughness:.85,metalness:0},chrome:{color:'#ffffff',roughness:.04,metalness:1},gold:{color:'#f0b64a',roughness:.18,metalness:1},black:{color:'#0c0c0e',roughness:.22,metalness:.1,clearcoat:1,clearcoatRoughness:.08},
  plastic:{roughness:.35,metalness:0,clearcoat:.6,clearcoatRoughness:.2},glass:{color:'#ffffff',roughness:.04,metalness:0,transmission:1,thickness:.6,ior:1.45},rubber:{roughness:1,metalness:0}};
async function model(s,W,H) { const T = await import('three'); return lit(T,s,W,H,await glb(T,s.glb)); }
async function glb(T,b64) { const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js'), bytes = Uint8Array.from(atob(b64),c => c.charCodeAt(0)); return (await new GLTFLoader().parseAsync(bytes.buffer,'')).scene; }
async function lit(T,s,W,H,obj,step) {
  const look0 = ['chrome','gold','black','glass'].includes(s.look);
  const r = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); r.setPixelRatio(1); r.setSize(W,H,false); r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = (s.exposure ?? 1)*1.25; r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap;
  /* a photo studio for reflections: dark room, one big softbox above, two strips and a bright floor */
  const scene = new T.Scene(), pm = new T.PMREMGenerator(r), room = new T.Scene();
  const panel = (w,h,x,y,z,v) => { const m = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v,v),side:T.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20,32,16),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y;gl_FragColor=vec4(vec3(mix(.32,.06,smoothstep(-.5,.05,h))+.22*smoothstep(.1,.9,h)),1.);}'})));
  panel(9,6,1,9,3,9); panel(2.4,9,9,2,3,7); panel(1.6,9,-9,2.5,1,5); panel(8,1.2,0,2,-10,4); panel(5,.7,-3,5,8,3);
  scene.environment = pm.fromScene(room,.012).texture; scene.environmentIntensity = look0 ? 1.15 : .9;
  if (s.background && s.background !== 'transparent') scene.background = new T.Color(s.background);
  const pivot = new T.Group(), look = LOOKS[s.look];
  if (!step) obj.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const old = o.material; if (look || s.color) o.material = new T.MeshPhysicalMaterial({color:old.color,roughness:old.roughness,metalness:old.metalness,...(look || {}),...(s.color ? {color:s.color} : {}),side:T.DoubleSide}); });
  const box = new T.Box3().setFromObject(obj), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), R = size.length()/2 || 1; obj.position.sub(mid); pivot.add(obj); scene.add(pivot);
  const key = new T.DirectionalLight('#fff4e6',2.6); key.position.set(R*2.2,R*3.4,R*2.4); key.castShadow = true; key.shadow.mapSize.set(2048,2048); key.shadow.radius = 9; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; Object.assign(key.shadow.camera,{left:-R*2.2,right:R*2.2,top:R*2.2,bottom:-R*2.2,near:.01,far:R*10}); scene.add(key);
  const rim = new T.DirectionalLight('#cfe0ff',1.6); rim.position.set(-R*3,R*1.5,-R*3); scene.add(rim);
  if (s.shadow !== false) { const floor = new T.Mesh(new T.CircleGeometry(R*1.7,48),new T.ShadowMaterial({opacity:.32})); floor.rotation.x = -Math.PI/2; floor.position.y = -size.y/2-R*.002; floor.receiveShadow = true; scene.add(floor); }
  const cam = new T.PerspectiveCamera(s.fov ?? 28,W/H,R*.01,R*60), yaw = (s.yaw ?? 35)*Math.PI/180, pitch = (s.pitch ?? Math.min(46,16+34*Math.max(0,1-size.y/(Math.max(size.x,size.z)*.55 || 1))))*Math.PI/180;
  const half = Math.tan(cam.fov*Math.PI/360), d = R/Math.sin(Math.atan(half*Math.min(1,W/H)))/(s.zoom ?? 1.15);
  cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d); cam.lookAt(0,0,0);
  return {canvas:r.domElement,async frame(t,at) { if (step) step(at.duration ? t/at.duration : 0); pivot.rotation.y = at.duration ? (s.turns ?? 1)*Math.PI*2*t/at.duration : 0; r.render(scene,cam); },async glb() { const {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js'); return new Uint8Array(await new GLTFExporter().parseAsync(obj,{binary:true})); },stop() { r.dispose(); r.forceContextLoss(); }};
}

/* ---- a scene of made shapes, primitives and model scripts, each with its own modifiers. Settings can move through a movie. ---- */
async function scene(s,W,H) {
  const T = await import('three'), group = new T.Group(), env = {raster,cap:(o,h) => { const v = r => r.map(p => new T.Vector2(p[0],p[1])); return T.ShapeUtils.triangulateShape(v(o),h.map(v)); }}, moving = [], rad = Math.PI/180;
  const PRIM = {cube:() => new T.BoxGeometry(1,1,1),sphere:() => new T.SphereGeometry(.5,48,32),cylinder:() => new T.CylinderGeometry(.5,.5,1,64),cone:() => new T.ConeGeometry(.5,1,64),torus:() => new T.TorusGeometry(.35,.15,32,96),plane:() => new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2)};
  const read = g => MS.fromBuffers(g.attributes.position.array,g.index ? g.index.array : null,g.attributes.uv ? g.attributes.uv.array : null);
  const base = async o => { if (o.make) return shape({t:o.make,p:o.params},env); if (o.shape) return read(PRIM[o.shape]()); const root = await glb(T,o.glb), parts = []; root.updateMatrixWorld(true); root.traverse(q => { if (q.isMesh) { const g = q.geometry.clone().applyMatrix4(q.matrixWorld); g.deleteAttribute('uv'); parts.push(read(g)); } }); return MS.merge(parts); };
  const fill = (mesh,m,shade) => { const b = MS.toBuffers(m,shade), g = new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(b.pos,3)); g.setAttribute('normal',new T.BufferAttribute(b.nor,3)); if (b.uv) g.setAttribute('uv',new T.BufferAttribute(b.uv,2)); mesh.geometry?.dispose(); mesh.geometry = g; };
  const size = (m,v) => { if (!v) return m; const b = MS.bounds(m), k = b.size.map((x,i) => x > 1e-9 ? v[i]/x : 1); return {...m,P:m.P.map((x,i) => (x-b.mid[i%3])*k[i%3])}; }, solve = (o,b,list,cache) => { const r = MS.evaluate(b,list,cache); if (r.errors.length) throw Error(`"${o.name}": ${r.errors[0]}`); return r.mesh; };
  const made = new Map();
  for (const o of s.objects) {
    let mesh = new T.Mesh(undefined,new T.MeshPhysicalMaterial({color:'#cfc9bf',roughness:.5,metalness:0,side:T.DoubleSide,...(LOOKS[o.look] || {}),...(o.color ? {color:o.color} : {}),...(o.roughness === undefined ? {} : {roughness:o.roughness}),...(o.metalness === undefined ? {} : {metalness:o.metalness})})); mesh.name = o.name; mesh.castShadow = mesh.receiveShadow = true;
    const b = o.scatter ? MS.scatter(made.get(o.scatter.on),made.get(o.scatter.item),o.scatter) : size(await base(o),o.size), cache = [], m = solve(o,b,o.modify,cache); made.set(o.name,m); fill(mesh,m,o.shade); if (o.hidden) continue;
    mesh.scale.setScalar(o.scale); mesh.rotation.set(...o.turn.map(v => v*rad)); mesh.updateMatrixWorld(true); const lo = new T.Box3().setFromObject(mesh).min.y; mesh.position.set(o.at[0],o.at[1]-(o.scatter ? 0 : lo),o.at[2]); if (o.scatter) { const h = group.getObjectByName(o.scatter.on); if (h) { mesh.position.copy(h.position); mesh.rotation.copy(h.rotation); mesh.scale.copy(h.scale); } } group.add(mesh);
    if (o.animate.length) moving.push(k => { const list = structuredClone(o.modify); let p = o.params, again = false; for (const a of o.animate) { const e = a.ease === 'loop' ? .5-.5*Math.cos(k*Math.PI*2) : k, v = a.from+(a.to-a.from)*e; if (a.step === undefined) { if (!again) p = {...p}; p[a.key] = a.whole ? Math.round(v) : v; again = true; } else list[a.step].p[a.key] = a.whole ? Math.round(v) : v; } fill(mesh,solve(o,again ? size(shape({t:o.make,p},env),o.size) : b,list,again ? [] : cache),o.shade); });
  }
  if (!group.children.length) throw Error('Every object in the scene is hidden.');
  return lit(T,s,W,H,group,k => { for (const f of moving) f(k); });
}

/* ---- any single-pass Effects look, or a chain of them, on an earlier step ---- */
let GL = null;
function glsl(W,H) {
  if (GL && (GL.W !== W || GL.H !== H)) { GL.g.canvas.width = W; GL.g.canvas.height = H; GL.W = W; GL.H = H; }
  if (GL) return GL;
  const g = make(W,H).getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false}); if (!g) throw Error('effect: WebGL2 is not available');
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer()); g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW); g.bindTexture(g.TEXTURE_2D,g.createTexture()); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,1);
  for (const [a,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D,a,v);
  return GL = {g,W,H,programs:new Map()};
}
function program(id) {
  const {g,programs} = GL; if (programs.has(id)) return programs.get(id); const d = effects.get(id); if (!d?.frag) throw Error(`effect: "${id}" cannot run here`);
  const sh = (t,x) => { const o = g.createShader(t); g.shaderSource(o,x); g.compileShader(o); if (!g.getShaderParameter(o,g.COMPILE_STATUS)) throw Error('effect '+id+': '+g.getShaderInfoLog(o).slice(0,200)); return o; };
  const decl = d.params.map(p => `uniform ${p.t === 'color' ? 'vec3' : 'float'} u_${p.k};`).join('\n'), P = g.createProgram();
  g.attachShader(P,sh(g.VERTEX_SHADER,'#version 300 es\nin vec2 p;out vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  g.attachShader(P,sh(g.FRAGMENT_SHADER,E.HEAD+GLSL_LIB+'uniform sampler2D uSrc,uAux;uniform vec2 uRes;uniform float uTime,uSeed,uCut,uMix;\n'+decl+'\n'+d.frag+'\nvoid main(){vec4 a=texture(uSrc,vUv);vec3 c=clamp(fx(vUv).rgb,0.,1.);o=vec4(mix(a.rgb,c,uMix),uCut>.5?a.a:1.);}'));
  g.linkProgram(P); if (!g.getProgramParameter(P,g.LINK_STATUS)) throw Error('effect '+id+': '+g.getProgramInfoLog(P).slice(0,200)); const r = {P,d}; programs.set(id,r); return r;
}
function effect(s,W,H,seed) {
  const cv = make(W,H), c = cv.getContext('2d'), list = s.chain;
  return {canvas:cv,async frame(t,at) {
    let src = at.get(s.on); const G = glsl(W,H), g = G.g, cut = s.cutout ? 1 : 0;
    clear(c); c.drawImage(src,0,0,W,H); src = cv;
    for (const e of list) {
      const {P,d} = program(e.id); g.useProgram(P); g.viewport(0,0,W,H); g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);
      const l = g.getAttribLocation(P,'p'), U = n => g.getUniformLocation(P,n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
      g.uniform1i(U('uSrc'),0); g.uniform2f(U('uRes'),W,H); g.uniform1f(U('uTime'),1.3+t); g.uniform1f(U('uSeed'),seed%100); g.uniform1f(U('uCut'),cut); g.uniform1f(U('uMix'),(e.strength ?? 100)/100);
      for (const p of d.params) { const v = e.params?.[p.k] ?? p.def; if (p.t === 'color') g.uniform3fv(U('u_'+p.k),hex(v)); else g.uniform1f(U('u_'+p.k),+v); }
      g.drawArrays(g.TRIANGLES,0,3); clear(c); c.drawImage(g.canvas,0,0);
    }
  },stop() {}};
}
async function picture(s,W,H) { const cv = make(W,H); place(cv.getContext('2d'),await img(s.src),s.fit); return {canvas:cv,async frame() {},stop() {}}; }
function stack(s,W,H) {
  const cv = make(W,H), g = cv.getContext('2d');
  return {canvas:cv,async frame(t,at) { clear(g); if (s.background) { g.fillStyle = s.background; g.fillRect(0,0,W,H); } for (const l of s.layers) { g.globalAlpha = (l.opacity ?? 100)/100; g.globalCompositeOperation = l.blend || 'source-over'; place(g,at.get(l.from),'contain',l.scale ?? 1,l.x ?? .5,l.y ?? .5); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },stop() {}};
}
const KINDS = {sketch,model,scene,effect,picture,stack};

/* steps are already checked by make.mjs. Returns {images:{id:dataURL}, movie?} */
window.n0make = async ({steps,width:W,height:H,seed,seconds,fps,want,glb:solid}) => {
  const nodes = new Map(), at = {get:id => nodes.get(id).canvas,duration:seconds,dt:1/fps};
  try {
    for (const s of steps) nodes.set(s.id,await KINDS[s.kind](s,W,H,seed));
    const frame = async t => { for (const [,n] of nodes) await n.frame(t,at); };
    await frame(0); const images = {}; for (const id of want) images[id] = nodes.get(id).canvas.toDataURL('image/png');
    if (solid) { const n = nodes.get(solid), u = await n.glb(); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return JSON.stringify({images,glb:btoa(b)}); }
    let movie = null;
    if (seconds) {
      const last = nodes.get(steps.at(-1).id).canvas, out = make(W,H), g = out.getContext('2d'), frames = Math.round(seconds*fps); let i = 0;
      const blob = await renderMp4({plan:{width:W,height:H,fps,frames},canvas:out,draw() { g.fillStyle = '#000'; g.fillRect(0,0,W,H); g.drawImage(last,0,0); },yieldFrame:async () => { if (++i < frames) await frame(i/fps); }});
      if (!blob) throw Error('This Chrome cannot encode H.264 video. Use Google Chrome (set CHROME to its path), or leave out seconds.');
      movie = await new Promise((ok,no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
    }
    return JSON.stringify({images,movie});
  } catch (e) { return JSON.stringify({error:String(e.message || e)}); }
  finally { for (const [,n] of nodes) try { n.stop(); } catch (e) {} }
};
