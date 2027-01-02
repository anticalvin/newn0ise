// Actual fitted Human seated anchor and lightweight proxy in native WebGL.
// CHROME=/path/to/chromium node tools/mz-seat-anchor-browser.mjs
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {execFile,execFileSync} from 'node:child_process';import {promisify} from 'node:util';import {createHash} from 'node:crypto';
import {build} from 'esbuild';import {launch} from './cdp.mjs';
const run=promisify(execFile),sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(execFileSync('git',['ls-tree','-r','HEAD','assets/human'],{encoding:'utf8'}).trim().split('\n').map(l=>{const [m,p]=l.split('\t');return[p,m.split(' ')[2]];}));
const caches=[process.env.HUMAN_ASSETS,'../n0-skyline-latest/assets/human','/tmp/n0-blank-movement/assets/human','/tmp/n0-capsule-stacked/assets/human','/tmp/n0-741-fixtures/assets/human'].filter(Boolean);
const pending=new Map();let verified=0;
async function asset(p){
 if(!tree.has(p))throw Error('untracked Human asset '+p);
 if(!pending.has(p))pending.set(p,(async()=>{for(const root of caches)try{const b=await readFile(root+'/'+p.slice('assets/human/'.length));if(sha(b)===tree.get(p)){verified++;return b;}}catch{}
  const b=(await run('git',['show','HEAD:'+p],{encoding:'buffer',maxBuffer:32*1024*1024})).stdout;if(sha(b)!==tree.get(p))throw Error('asset hash mismatch '+p);verified++;return b;})());
 return pending.get(p);
}
const entry=`
import * as T from 'three';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';import {Phys,loadRapier} from './src/core/phys.js';import {Combat} from './src/core/combat.js';import {holdSeatAnchor,releaseSeatAnchor} from './src/core/soma/seat-anchor.js';import {WorldRig} from './projects/templates/open-world/rig.js';import {Sim} from './projects/templates/open-world/sim.js';import {RoadGraph} from './projects/templates/open-world/roads.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);const scene=new T.Scene();scene.background=new T.Color(0x78858c);scene.add(new T.HemisphereLight(0xffffff,0x73717a,2));const sun=new T.DirectionalLight(0xffe8d0,2.3);sun.position.set(-2,6,4);scene.add(sun);
const mesh=(x,y,z,w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);scene.add(m);};mesh(0,-.08,0,10,.16,10,0x55595a);mesh(0,.40,0,1.8,.12,.55,0x6a4833);mesh(0,.85,-.28,1.8,.65,.12,0x6a4833);mesh(-.7,.18,0,.12,.36,.42,0x3b3b3b);mesh(.7,.18,0,.12,.36,.42,0x3b3b3b);
const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.05,40);cam.position.set(2,1.3,3);cam.lookAt(0,.8,0);const shared=makeShared(),app={scene,camera:cam,shared,terrain:{hAt:()=>0},water:{level:-3},fx:{},ground:{heightAt:()=>0}};const R=await loadRapier(),P=app.phys=new Phys(app);P.R=R;P.world=new R.World({x:0,y:-9.81,z:0});P.ready=true;P.cc=P.world.createCharacterController(.02);P.world.createCollider(R.ColliderDesc.cuboid(.9,.23,.30).setTranslation(0,.23,0));app.combat=new Combat(app);
const sim=new Sim(new RoadGraph());sim.time=10;sim.fx=100;sim.fz=100;sim.origin={x:100,z:100};scene.add(sim.group);const w={a:app,sim,origin:sim.origin},rig=new WorldRig(w),s={id:'seated-human',kind:'ped',tier:'near',seed:12,hue:.3,x:100,z:100,yaw:0,still:{x:100,z:100,yaw:0,pose:'bench',seat:.46}};sim.actors.set(s.id,s);let ac,ch,drv;
function draw(){sim.render(100,100,()=>0,cam);renderer.render(scene,cam);return {proxy:sim.parts.head.count,triangles:renderer.info.render.triangles};}
window.Q={async setup(){const before=draw();ac=app.combat.add('civilian',0,0,0,{y:0});ac.brain=null;ch=ac.character;const b=new BuilderChars({shared,character:ch,player:{character:ch,isPlayer:true,hp:100}});b.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});b.h.setTier('low');const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna),living:false,hairLive:{on:false}};const tpl=await b.makeTemplate(look,'seat-Sienna');drv=instantiate(tpl,ch);ch.useModel(drv);ac.character.poser=rig.busyWith(s,ac);s.rig=ac;ac.plain=false;holdSeatAnchor(ac,0,0,0,0,P);ac.render(1,1/60);return {before,after:draw(),rigged:drv.rigged,bones:Object.keys(drv.bones).length};},hold(){const root0=ch.root.position.clone(),hip0=drv.boneOf('hips').getWorldPosition(new T.Vector3());let root=0,hip=0;for(let i=0;i<120;i++){sim.time+=1/60;ac.step(1/60,-3);P.world.step();holdSeatAnchor(ac,0,0,0,0,P);ac.render((i%5)/4,1/60);root=Math.max(root,ch.root.position.distanceTo(root0));hip=Math.max(hip,drv.boneOf('hips').getWorldPosition(new T.Vector3()).distanceTo(hip0));}return {root,hip,pose:draw(),frozen:ac.frozen};},leave(){releaseSeatAnchor(ac);return {frozen:ac.frozen,owned:!!ac.seatAnchor};}};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/seat-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/seat-entry.js"></script>');return true;}
 if(p==='/seat-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/human/')||p.includes('..'))return false;
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}
 return true;
}});
try{
 assert.ok(await b.open('/seat-fixture','!!window.Q'),String(b.errors));
 const first=await b.eval('Q.setup()',240000);console.log('actual seated Human',JSON.stringify(first));assert.ok(first.rigged&&first.bones>12&&first.before.proxy===1&&first.after.proxy===0);if(process.env.SEAT_SHOT)await b.shot(process.env.SEAT_SHOT);
 const r=await b.eval('Q.hold()',180000);console.log('seat stability',JSON.stringify(r));assert.ok(r.root<.001&&r.hip<.006&&r.frozen&&r.pose.proxy===0);const leave=await b.eval('Q.leave()');assert.ok(!leave.frozen&&!leave.owned);assert.deepEqual(b.errors,[]);
}finally{b.close();}
