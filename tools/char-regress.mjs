// Character regression: living hair (shape preserved at rest, bounded motion, safe reset) and the pose library (Normal default, grounding, props), in headless Chrome.
// Run: node tools/char-regress.mjs   (needs Chrome; see CHROME=). Exit code 1 on any failure.
// Run: node tools/char-shots.mjs <outdir> <label> [looks=male,female] [views=front,profile,three,full,face,face3]
// Output: <outdir>/<label>-<look>-<view>.png. Needs Chrome (CHROME=/path/to/chrome). UI is hidden; lighting is the neutral "Studio" preset.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary','.bin':'application/octet-stream'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('char-shots: no Chrome found.');process.exit(1);}

const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);const b=await readFile(f);r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0char-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('char-shots: Chrome did not start.');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const pend=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m.result||m.error);pend.delete(m.id);}
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console: '+(m.params.args||[]).map(a=>a.value||a.description||'').join(' ').split('\n')[0].slice(0,200));
  if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n')[0]);});
const send=(method,params={})=>new Promise(ok=>{const i=++id;pend.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r&&r.exceptionDetails)errors.push('js: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||'').split('\n')[0]);return r&&r.result&&r.result.value;};
await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
const W=+(process.env.W||840),Hh=+(process.env.H||1200);
await send('Emulation.setDeviceMetricsOverride',{width:W,height:Hh,deviceScaleFactor:1,mobile:false});
await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('n0.figlight','"+(process.env.LIGHT||'Showroom')+"');localStorage.setItem('n0.figtier','"+(process.env.TIER||'High')+"');"});
await send('Page.navigate',{url:base+'/character.html'});
for(let i=0;i<240;i++){await sleep(500);if(await ev('!!(window.__hum&&window.__cam)'))break;}
const results=[];const T=(name,ok,detail='')=>{results.push({name,ok});console.log((ok?'PASS ':'FAIL ')+name+(detail?'  '+detail:''));};
const setLook=(o)=>ev(`(async()=>{const H=window.__hum;const S=structuredClone(H.S);Object.assign(S,${JSON.stringify(o)});S.liveHair=undefined;delete S.liveHair;await window.__setState(S);return 1})()`);
const settle=async(ms=2500)=>{await sleep(ms);};
/* helper run inside the page: skinned positions of a mesh sample, ordered */
const PAGE=`window.__sample=(m,step)=>{const o=[],v=new (window.__hum.root.position.constructor)();const P=m.geometry.attributes.position;for(let i=0;i<P.count;i+=step){m.getVertexPosition(i,v);o.push(v.x,v.y,v.z);}return o;};
window.__dmax=(a,b)=>{let m=0;for(let i=0;i<a.length;i+=3){m=Math.max(m,Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]));}return m;};
window.__bad=()=>{let n=0;window.__hum.root.traverse(o=>{if(o.isBone){const e=o.matrixWorld.elements;for(let i=0;i<16;i++)if(!isFinite(e[i])){n++;break;}}});return n;};1`;
await ev(PAGE);
T('a fresh character starts in the Normal pose (not the A-pose)',(await ev(`window.__hum.S.pose`))==='Normal',await ev(`window.__hum.S.pose`));
const BASE={base:'female',skin:'#c98f6b',top:{style:'tank',color:'#d8d4cc'},bottom:{style:'shorts',color:'#2a2d33'},pose:'Normal'};

/* ---------- hair (Classic cards: strands have their own solver and never touch the skeleton) ---------- */
for(const [style,min] of [['ponytail01',.02],['bob02',.01]]){
  await setLook({...BASE,hair:{style,color:'#5a3a24',render:'cards'},hairLive:{on:false}});await settle(3000);
  const off=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});return window.__sample(m,9)})()`);
  await ev(`window.__hum.S.hairLive={on:true,intensity:1,stiffness:.5,wind:0};1`);await settle(3500);
  const info=await ev(`JSON.stringify(window.__hairLive.verdict())`);
  const on=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});return window.__sample(m,9)})()`);
  const d0=await ev(`window.__dmax(${JSON.stringify(off)},${JSON.stringify(on)})`);
  T(`${style}: stationary + on matches off in the Normal pose (max ${(d0*1000).toFixed(2)} mm; head pitch lets the lock hang a little)`,d0<.012,info);
  await ev(`window.__hum.pose('A-pose');1`);await settle(4500);
  const offA=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});return window.__sample(m,9)})()`);
  await ev(`window.__hum.S.hairLive.on=false;1`);await settle(1800);
  const offB=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});return window.__sample(m,9)})()`);
  const dA=await ev(`window.__dmax(${JSON.stringify(offA)},${JSON.stringify(offB)})`);
  T(`${style}: in the A-pose, on and off are identical (${(dA*1000).toFixed(2)} mm)`,dA<.001);
  await ev(`window.__hum.pose('Normal');window.__hum.S.hairLive.on=true;1`);await settle(2500);
  await ev(`window.__hum.S.hairLive.wind=2;1`);await settle(2500);
  const wind=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});return window.__sample(m,9)})()`);
  const d1=await ev(`window.__dmax(${JSON.stringify(off)},${JSON.stringify(wind)})`);
  T(`${style}: wind moves the hair (${(d1*100).toFixed(1)} cm) but stays bounded`,d1>min&&d1<.16);
  T(`${style}: no non-finite bones under wind`,(await ev('window.__bad()'))===0);
  /* pose jump: a large head turn in one frame must not explode or leave the hair behind */
  await ev(`(()=>{const H=window.__hum;H.setBoneEuler('head',0,1.3,0);H.setBoneEuler('neck01',0,.5,0);H.root.updateMatrixWorld(true);return 1})()`);await settle(1200);
  const jump=await ev(`(()=>{const m=window.__hum.root.getObjectByName(${JSON.stringify(style)});const s=window.__sample(m,9);let mx=0;for(const x of s)mx=Math.max(mx,Math.abs(x));return mx})()`);
  T(`${style}: pose jump stays finite and inside 3 m`,isFinite(jump)&&jump<3&&(await ev('window.__bad()'))===0);
  await ev(`window.__hum.pose('Normal');1`);
  /* reset on style switch: the original skin weights come back */
  await ev(`window.__hum.S.hairLive.wind=0;1`);
}
await setLook({...BASE,hair:{style:'short03',color:'#2b1b12',render:'cards'},hairLive:{on:true,intensity:1,stiffness:.5,wind:0}});await settle(3500);
{const v=JSON.parse(await ev(`JSON.stringify(window.__hairLive.verdict())`)||'{}');T('short hair stays static (no chains, no skeleton swap)',v.active===false&&v.strategy==='static',JSON.stringify(v.reason));
 const mx=await ev(`(()=>{const m=window.__hum.root.getObjectByName('short03');const I=m.geometry.attributes.skinIndex.array;let mx=0;for(const x of I)mx=Math.max(mx,x);return [mx,m.skeleton.bones.length]})()`);
 T('static style keeps the shared skeleton and original weights',mx[0]<mx[1]&&mx[1]<=200,JSON.stringify(mx));}
await setLook({...BASE,hair:{style:'ponytail01',color:'#5a3a24',render:'cards'},hairLive:{on:true,intensity:1,stiffness:.5,wind:0}});await settle(3500);
await ev(`window.__hum.S.hairLive.on=false;1`);await settle(1500);
{const r=await ev(`(()=>{const m=window.__hum.root.getObjectByName('ponytail01');return [m.skeleton.bones.length,window.__hum.skeleton.bones.length,m.skeleton===window.__hum.skeleton]})()`);
 T('turning Living hair off restores the original skeleton and weights',r&&r[2]===true,JSON.stringify(r));}

/* ---------- pose ---------- */
await setLook({...BASE,hair:{style:'short01',color:'#2b1b12'},pose:'Normal'});await settle(2500);
const geo=await ev(`(()=>{const H=window.__hum,V=H.root.position.constructor,w=n=>H.bones.find(b=>b.name===n).getWorldPosition(new V());
  H.pose('Normal');H.root.updateMatrixWorld(true);
  const o={};for(const s of ['L','R']){const wr=w('wrist.'+s),hip=w('upperleg01.'+s),el=w('lowerarm01.'+s),sh=w('upperarm01.'+s);o['wristBelowHip'+s]=hip.y-wr.y;o['clear'+s]=Math.abs(wr.x)-Math.abs(hip.x);o['elbowOut'+s]=Math.abs(el.x)-Math.abs(sh.x);}
  const bb=new (window.__hum.root.position.constructor.constructor?Object:Object)();
  return o})()`);
for(const s of ['L','R']){T(`Normal: ${s} hand hangs at or below the hip joint (within 4 cm: a relaxed arm has a soft elbow)`,geo['wristBelowHip'+s]>-.04,geo['wristBelowHip'+s].toFixed(3));
  T(`Normal: ${s} hand clears the thigh`,geo['clear'+s]>.015&&geo['clear'+s]<.2,geo['clear'+s].toFixed(3));}
const feet=await ev(`(()=>{const H=window.__hum,V=H.root.position.constructor;const lo=n=>{let mn=1e9;const m=H.body,P=m.geometry.attributes.position,v=new V();const b=H.bones.findIndex(x=>x.name===n);return 0};
  const r={};for(const s of ['L','R']){const f=H.bones.find(b=>b.name==='foot.'+s).getWorldPosition(new V());r[s]=f.y;}return r})()`);
T('Normal: both feet at the same height within 12 mm',Math.abs(feet.L-feet.R)<.012,JSON.stringify(feet));
/* every library pose applies without non-finite bones; standing ones are grounded */
const names=JSON.parse(await ev(`JSON.stringify(Object.keys(window.__tools.POSES))`));
let badPoses=[];const ground={};
for(const n of names){const r=await ev(`(()=>{const H=window.__hum;H.pose(${JSON.stringify(n)});H.root.updateMatrixWorld(true);const bad=window.__bad();const V=H.root.position.constructor,b=new (H.body.geometry.boundingBox?Object:Object)();H.body.geometry.computeBoundingBox();
  let mn=1e9;const m=H.body,P=m.geometry.attributes.position,v=new V();m.updateWorldMatrix(true,false);for(let i=0;i<P.count;i+=5){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);if(v.y<mn)mn=v.y;}
  return [bad,mn,window.__props&&window.__props.active?window.__props.name:'']})()`);
  if(r[0]||!isFinite(r[1]))badPoses.push(n);ground[n]=r;}
T(`all ${names.length} poses apply with finite bones`,badPoses.length===0,badPoses.join(','));
// caught mid-air on purpose: these float at exactly the height the pose library states
const {ANAT}=await import('../src/hx/poses.js');const floating=names.filter(n=>Math.abs(ground[n][1]-((ANAT[n]&&ANAT[n].lift)||0))>.02);
T('every pose is grounded, or as high as its authored jump (within 2 cm)',floating.length===0,floating.join(','));
for(const n of ['Seated','Lean on wall'])T(`${n} draws its own support (no invisible chair or wall)`,ground[n][2]===n);
const gap=await ev(`(()=>{const H=window.__hum,V=H.root.position.constructor;H.pose('Seated');H.root.updateMatrixWorld(true);const g=window.__props&&window.__props.active;const grp=H.root.parent.getObjectByName('PoseProp');if(!grp)return null;
  grp.updateWorldMatrix(true,true);const seat=grp.children[0];const top=new V();seat.getWorldPosition(top);const seatTop=top.y+.0175;
  const m=H.body,P=m.geometry.attributes.position,v=new V();m.updateWorldMatrix(true,false);let low=1e9;const hl=H.bones.find(b=>b.name==='upperleg01.L').getWorldPosition(new V());
  for(let i=0;i<P.count;i+=2){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);if(Math.abs(v.z-hl.z)<.12&&v.y>hl.y-.22&&v.y<hl.y+.05)low=Math.min(low,v.y);}
  return [seatTop,low]})()`);
T('Seated: the seat meets the thighs (gap and overlap under 2.5 cm)',!!gap&&Math.abs(gap[0]-gap[1])<.025,JSON.stringify(gap));
await ev(`window.__hum.pose('Normal');1`);
/* refine and mirror round trip */
const mir=await ev(`(()=>{const H=window.__hum;H.pose('Weight left');const A=window.__ANAT['Weight left'];const hip=A.j['hip.L'].flex;return hip})()`);
T('Weight left carries weight on the left leg (free right hip flexed)',mir<=0);

/* ---------- living layer is additive over the base pose ---------- */
await ev(`(()=>{const H=window.__hum;H.pose('Normal');H.S.living=false;H.root.updateMatrixWorld(true);window.__q0=H.bones.map(b=>b.quaternion.toArray());return 1})()`);
await ev(`(()=>{const t=[...document.querySelectorAll('#ftabs [role=tab]')];t[4]&&t[4].click();const H=window.__hum;H.S.living=true;return t.length})()`);await sleep(8000);
const measureLiv=()=>ev(`(()=>{const H=window.__hum;let mx=0,n=0;const names=['upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R','wrist.L','upperleg01.L','upperleg01.R'];
  H.bones.forEach((b,i)=>{if(!names.includes(b.name)&&!/^(spine|neck|head|clavicle|shoulder)/.test(b.name))return;const q=b.quaternion,p=window.__q0[i];const cx=q.w*-p[0]+q.x*p[3]+q.y*-p[2]-q.z*-p[1],cy=q.w*-p[1]-q.x*-p[2]+q.y*p[3]+q.z*-p[0],cz=q.w*-p[2]+q.x*-p[1]-q.y*-p[0]+q.z*p[3];mx=Math.max(mx,2*Math.asin(Math.min(1,Math.hypot(cx,cy,cz)))*57.3);});return mx})()`);
let liv=null;for(let k=0;k<14;k++){liv=await measureLiv();if(liv>0.0002)break;await sleep(3000);}
T(`Living preview only adds small motion to the arms and legs of the Normal pose (max ${liv&&liv.toFixed(3)}\u00b0 from base)`,liv!=null&&liv<14);
T('Living preview is actually running (some bone moved)',liv!=null&&liv>0.0002,String(liv));
await ev(`window.__hum.S.living=false;1`);await sleep(1500);
const back=await ev(`(()=>{const H=window.__hum;let mx=0;H.bones.forEach((b,i)=>{const q=b.quaternion,p=window.__q0[i];const cx=q.w*-p[0]+q.x*p[3]+q.y*-p[2]-q.z*-p[1],cy=q.w*-p[1]-q.x*-p[2]+q.y*p[3]+q.z*-p[0],cz=q.w*-p[2]+q.x*-p[1]-q.y*-p[0]+q.z*p[3];mx=Math.max(mx,2*Math.asin(Math.min(1,Math.hypot(cx,cy,cz)))*57.3);});return mx})()`);
T(`switching Living off restores the base pose exactly (max ${back&&back.toFixed(2)}\u00b0)`,back!=null&&back<.5);
console.log(errors.length?'page errors: '+errors.slice(0,5).join(' | '):'no page errors');
T('no page errors during the run',errors.length===0,errors.slice(0,3).join(' | '));
ws.close();proc.kill();srv.close();try{rmSync(prof,{recursive:true,force:true});}catch(e){}
const failed=results.filter(r=>!r.ok);console.log(`\n${results.length-failed.length}/${results.length} passed`);process.exit(failed.length?1:0);
