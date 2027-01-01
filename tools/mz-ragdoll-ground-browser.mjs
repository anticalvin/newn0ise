// Real fitted Human fall support on exact mapped Cape curb and native WebGL.
// CHROME=/path/to/chromium node tools/mz-ragdoll-ground-browser.mjs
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
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {Character} from './src/core/character.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';
import {SomaRig,bodyDef} from './src/core/soma/rig.js';import {renderPhysicalFall} from './src/core/soma/fall.js';
import {Solids,above,supportDeficit} from './projects/templates/open-world/solids.js';import {HeightField,terrainGeometry,landMask,press} from './projects/templates/open-world/terrain.js';import {roadGeometries,toGeometry} from './projects/templates/open-world/roads.js';import {Decks,StreetFloor} from './projects/templates/open-world/decks.js';
import data from './data/world/za/capetown/t_0_4.json';
const spot=[83.07378387451172,945.2535705566406],hf=new HeightField(data),H=(x,z)=>hf.at(Math.max(0,Math.min(data.size,x)),Math.max(0,Math.min(data.size,z)));
const road=roadGeometries(data,H,new Set(),new Decks()),terrain=terrainGeometry(hf,landMask(data),1);press(terrain,hf,[road.major,road.minor]);const meshes=Object.values(road).map(toGeometry).filter(Boolean),floors=meshes.map(g=>new StreetFloor(g));
const floor=(x,z)=>{x+=spot[0];z+=spot[1];const h=H(x,z),low=hf.seen(x,z);return Math.max(low,...floors.map(f=>f.at(x,z,h,low)));};
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x78858c);scene.add(new T.HemisphereLight(0xffffff,0x73717a,2));const sun=new T.DirectionalLight(0xffe8d0,2.3);sun.position.set(-2,6,4);scene.add(sun);
for(const [i,g] of [terrain,...meshes].entries()){const m=new T.Mesh(g,new T.MeshStandardMaterial({color:i?0x53545b:0x777568}));m.position.set(-spot[0],0,-spot[1]);scene.add(m);}
const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.05,2000),shared=makeShared();let ch,drv,builder;
const draw=()=>{const p=ch.root.position;cam.position.set(p.x+2.8,p.y+1.8,p.z+3.5);cam.lookAt(p.x,p.y+.2,p.z);renderer.render(scene,cam);};
const measure=()=>{let min=1e9,n=0;ch.root.updateMatrixWorld(true);drv.group.traverseVisible(m=>{if(!m.isMesh||!m.geometry?.attributes.position)return;const p=m.geometry.attributes.position,v=new T.Vector3(),step=Math.max(1,Math.floor(p.count/500));m.skeleton?.update();for(let i=0;i<p.count;i+=step){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);min=Math.min(min,v.y-floor(v.x,v.z));n++;}});return {min,n};};
window.Q={
 async setup(){
  await R.init();ch=new Character(shared,{clips:false});scene.add(ch.root);const a={shared,character:ch,player:{character:ch,isPlayer:true,hp:100}};
  builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('low');
  const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna),living:false,hairLive:{on:false}};
  const tpl=await builder.makeTemplate(look,'npc-fall-Sienna');drv=instantiate(tpl,ch);ch.useModel(drv);return {rigged:drv.rigged,bones:Object.keys(drv.bones).length};
 },
 fall(){
  const world=new R.World({x:0,y:-9.81,z:0}),rig=new SomaRig(R,world,bodyDef({height:1.66,arms:true}),[0,floor(0,0),0],0,{collisionGroups:(4<<16)|0xffff,solid:true,damping:1.1});
  const actor={fall:{rig},character:ch,rpos:new T.Vector3(0,floor(0,0),0),ryaw:0,streetFloor:floor,pos:{y:floor(0,0)}},q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI*.45);
  rig.pose(new T.Vector3(0,floor(0,0)+.04,0),q,Object.fromEntries(Object.keys(rig.parts).map(n=>[n,q])));
  const pre=Math.max(...Object.entries(rig.parts).map(([k,b])=>supportDeficit(k,b,floor)));
  renderPhysicalFall(actor);const visualBefore=measure();above(rig.parts,floor);renderPhysicalFall(actor);const first=measure();
  const solids=new Solids({origin:{x:0,z:0},heightGen:1}),P={R,world},falls=new Set([actor]);solids.ground(P,falls);let worst=0,visual=[];
  for(let i=0;i<90;i++){world.step();above(rig.parts,floor);worst=Math.max(worst,...Object.entries(rig.parts).map(([k,b])=>supportDeficit(k,b,floor)));if(i%15===0||i===89){renderPhysicalFall(actor);visual.push({...measure(),lift:actor.fall.visualLift,samples:actor.fall.visualSamples});}}
  draw();rig.dispose();world.free();return {pre,visualBefore,first,worst,visual};
 }
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/fall-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/fall-entry.js"></script>');return true;}
 if(p==='/fall-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/human/')||p.includes('..'))return false;
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}
 return true;
}});
try{
 assert.ok(await b.open('/fall-fixture','!!window.Q'),String(b.errors));
 const s=await b.eval('Q.setup()',240000);console.log('human',JSON.stringify(s));assert.ok(s.rigged&&s.bones>12);
 const a=await b.eval('Q.fall()',180000);console.log('mapped Human fall',JSON.stringify(a));assert.ok(a.pre>.05);assert.ok(a.worst<.035);assert.ok(a.visual.every(x=>x.min>=-.025&&x.lift<.4),JSON.stringify(a.visual));
 if(process.env.FALL_SHOT)await b.shot(process.env.FALL_SHOT);
 assert.deepEqual(b.errors,[]);
}finally{b.close();}
