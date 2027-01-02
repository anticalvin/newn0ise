// Actual fitted Human reaction persistence under constrained detail budget in native WebGL.
// CHROME=/path/to/chromium node tools/mz-fitted-reaction-browser.mjs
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
import * as T from 'three';import {BuilderChars} from './src/core/builderchars.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';import {Phys,loadRapier} from './src/core/phys.js';import {Combat} from './src/core/combat.js';import {HitPhysics} from './src/core/hitphys.js';import {WorldRig} from './projects/templates/open-world/rig.js';import {Sim} from './projects/templates/open-world/sim.js';import {RoadGraph} from './projects/templates/open-world/roads.js';import {Brawl} from './projects/templates/open-world/brawl.js';import {Car} from './projects/templates/open-world/vehicle.js';import {above} from './projects/templates/open-world/solids.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);const scene=new T.Scene();scene.background=new T.Color(0x78858c);scene.add(new T.HemisphereLight(0xffffff,0x73717a,2));const sun=new T.DirectionalLight(0xffe8d0,2.3);sun.position.set(-2,6,4);scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x55595a}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.05,100);cam.position.set(0,1.7,-2);cam.lookAt(0,1,10);cam.updateMatrixWorld(true);const shared=makeShared(),app={scene,camera:cam,shared,terrain:{hAt:()=>0},water:{level:-3},fx:{play(){},dustPuff(){}},slowmo(){},ground:{heightAt:()=>0},geo:{active:true},creatorBody:{mode:'basic'},player:{pos:new T.Vector3(),isPlayer:true},env:{p:{time:12,wind:0}}};const R=await loadRapier(),P=app.phys=new Phys(app);P.R=R;P.world=new R.World({x:0,y:-9.81,z:0});P.ready=true;P.cc=P.world.createCharacterController(.02);P.world.createCollider(R.ColliderDesc.cuboid(40,.1,40).setTranslation(0,-.1,0));app.combat=new Combat(app);app.hitphys=new HitPhysics(app);
const sim=new Sim(new RoadGraph());sim.time=30;sim.fx=100;sim.fz=100;sim.origin={x:100,z:100};sim.actorFloor=()=>0;scene.add(sim.group);const w={a:app,sim,origin:sim.origin,walker:{x:100,z:100},actorFloor:()=>0,tilePending:()=>false,home:null};const rig=new WorldRig(w,{max:4,near:26,far:42});sim.promoteImpact=s=>rig.impact(s);const brawl=Object.create(Brawl.prototype);brawl.w=w;brawl.stats={knockdowns:0};brawl.report=()=>{};
let ac,drv,b,s,target;const spawn=(id,x,z)=>{const q={id,kind:'ped',tier:'near',x:100+x,z:100+z,yaw:0,seed:1,hue:.3,speed:1.4,ox:0,oz:0};sim.actors.set(id,q);return [q,rig.spawn(q)];};
function draw(){sim.render(100,100,()=>0,cam);renderer.render(scene,cam);return {fitted:ac.character.model===drv&&ac.modelAsset==='builder',visible:ac.root.visible,rigged:drv.rigged,bones:Object.keys(drv.bones).length,worn:b.worn(),physical:!!ac.fall,state:ac.state,proxy:sim.parts.head.count,triangles:renderer.info.render.triangles};}
window.Q={async setup(){const [q1,a1]=spawn('near-one',-.35,1);const [q2,a2]=spawn('near-two',.35,2);[s,ac]=spawn('fitted-target',0,10);
 b=app.bchars=new BuilderChars(app,{looks:1,max:1,range:3});b.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});b.h.setTier('low');const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna),living:false,hairLive:{on:false}};const tpl=await b.makeTemplate(look,'reaction-Sienna');b.templates=[tpl];b.started=true;b.tries=1;b.t=30;
 for(const r of [a1,a2,ac]){b.attach(r,tpl,false,false,true);r.plain=false;r.root.visible=true;r.render(1,1/60);}drv=ac.character.model;return draw();},
 hit(){const car=new Car({physicsOnly:true});Object.assign(car,{x:100,z:113.6,y:0,yaw:0,speed:12,pedSweep:{x:100,z:106.4,nx:100,nz:113.6,yaw:0,speed:12}});const hit=sim.hitByVehicle(car,brawl);b.step(.5);return {hit:hit.peds,...draw()};},
 advance(){let same=true,states=new Set();for(let i=0;i<600;i++){sim.time+=1/60;ac.step(1/60,-3);P.world.step();if(ac.fall)above(ac.fall.rig.parts,ac.streetFloor);ac.render(1,1/60);b.step(1/60);same&&=ac.character.model===drv&&ac.modelAsset==='builder';states.add(ac.state);if(ac.state==='free'&&states.has('getup'))break;}return {same,states:[...states],...draw()};},
 closeShot(){const p=ac.pos;cam.position.set(p.x+3,Math.max(1.3,p.y+1.6),p.z+3);cam.lookAt(p.x,.6,p.z);return draw();}
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/reaction-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/reaction-entry.js"></script>');return true;}
 if(p==='/reaction-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/human/')||p.includes('..'))return false;
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}
 return true;
}});
try{
 assert.ok(await b.open('/reaction-fixture','!!window.Q'),String(b.errors));
 const first=await b.eval('Q.setup()',240000);console.log('fitted before',JSON.stringify(first));assert.ok(first.rigged&&first.bones>12&&first.fitted&&first.worn===3);
 const hit=await b.eval('Q.hit()',60000);console.log('actual reaction',JSON.stringify(hit));assert.ok(hit.hit===1&&hit.physical&&hit.fitted&&hit.visible&&hit.worn<=2);
 const rec=await b.eval('Q.advance()',120000);console.log('actual recovery',JSON.stringify(rec));assert.ok(rec.same&&rec.fitted&&rec.visible&&rec.states.includes('getup')&&rec.states.includes('free')&&rec.worn<=2);
 if(process.env.REACTION_SHOT){await b.eval('Q.closeShot()');await b.shot(process.env.REACTION_SHOT);}assert.deepEqual(b.errors,[]);
}finally{b.close();}
