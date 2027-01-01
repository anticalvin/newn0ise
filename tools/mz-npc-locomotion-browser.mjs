// Real fitted streamed NPC and its baked crowd instance, exact tracked assets and native WebGL.
// CHROME=/path/to/chromium node tools/mz-npc-locomotion-browser.mjs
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
import * as T from 'three';import {fixture} from './tools/mz-ko-fixture.mjs';import {Actor} from './src/core/actor.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {Sway} from './src/core/soma/sway.js';import {Sim,tread} from './projects/templates/open-world/sim.js';import {RoadGraph} from './projects/templates/open-world/roads.js';import {Extras,lighten,proxyPalm} from './projects/templates/open-world/extras.js';
const {a,w,r}=fixture();a.player.root.visible=false;const scene=a.scene;scene.background=new T.Color(0x819096);scene.add(new T.HemisphereLight(0xffffff,0x707078,2));const sun=new T.DirectionalLight(0xffe5d0,2);sun.position.set(-2,6,4);scene.add(sun);const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x6e7270}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);a.camera=new T.PerspectiveCamera(50,1,.05,200);a.camera.position.set(0,2,0);const cam=new T.PerspectiveCamera(44,innerWidth/innerHeight,.05,200);const view=(x,z)=>{cam.position.set(x+3.3,1.1,z+2.4);cam.lookAt(x,.85,z);renderer.render(scene,cam);};
let ac,drv,tpl,builder,sim,extra,shape,ankles;
window.Q={
 async setup(){ac=new Actor(a,{x:32,y:0,z:0,hp:70});Object.assign(ac,{guided:true,plain:false,onGround:true,wasGround:true,modelAsset:'builder'});a.combat.actors.push(ac);w.sim.sight=()=>true;w.walker={x:0,z:0,y:0};builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('low');tpl=await builder.makeTemplate({...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna),living:false,hairLive:{on:false}},'npc-walk');drv=instantiate(tpl,ac.character);ac.character.useModel(drv);ac.character.sway=new Sway(3);return {rigged:drv.rigged,bones:Object.keys(drv.bones),npc:!ac.isPlayer};},
 native(){let v=1.35,zero=0,max=0,lift=0,min=Infinity,prev=ac.rpos.z;const f=drv.boneOf('foot.L');a.combat.step=dt=>{ac.prev.copy(ac.pos);ac.prevYaw=ac.yaw;ac.pos.z+=v*dt;ac.speed=ac.vf=ac.vs=0;ac.onGround=true;};for(let i=0;i<180;i++){r.step(1/60);const dz=ac.rpos.z-prev;prev=ac.rpos.z;if(i>15){if(dz<1e-5)zero++;max=Math.max(max,dz);const h=f.getWorldPosition(new T.Vector3()).y;lift=Math.max(lift,h);min=Math.min(min,h);}}const steps=ac.character.gait.stepsMade,walk=ac.character.gait.walking;view(ac.rpos.x,ac.rpos.z);v=0;for(let i=0;i<90;i++)r.step(1/60);const stopped=!ac.character.gait.walking;const s=ac.character.gait.stepsMade;v=1.35;for(let i=0;i<120;i++)r.step(1/60);return {zero,max,steps,walk,lift:lift-min,stopped,restart:ac.character.gait.stepsMade-s};},
 prepare(){ac.root.visible=false;sim=new Sim(new RoadGraph());shape=lighten(tpl);extra=new Extras(builder,[{}]);extra.make(0,shape);sim.extras=extra;scene.add(extra.group);ankles=['L','R'].map(n=>tpl.map['foot.'+n].getWorldPosition(new T.Vector3()).multiplyScalar(1/shape.tall));return {motion:shape.legMotion,tall:shape.tall,triangles:[shape.fine.index.count/3,shape.coarse.index.count/3]};},
 proxy(away){const ped={id:'npc-native',seed:5,kind:'ped',hue:.3,yaw:0,tier:away<30?'near':'medium',coat:{t:[1,1,1],l:[1,1,1]}};const last=[new T.Vector3(),new T.Vector3()],M=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color();let first=true,z=20,drift=[],maxY=-Infinity,minY=Infinity;for(let i=0;i<240;i++){sim.time=i/60;z+=1.35/60;tread(ped,10,z,sim.time);ped.dx=10;ped.dz=z;extra.begin();const lot=extra.slot(0,away);sim.person(0,10,0,z,ped,M,q,p,s,up,c,{lot,i:0});extra.done();lot.getMatrixAt(0,M);const A=lot.geometry.attributes,vel=[];for(let j=0;j<2;j++){const pt=proxyPalm(new T.Vector3(),ankles[j],shape.leg,A.iUp.array[j+2],A.iLow.array[j+2],M);if(!first)vel.push(Math.hypot(pt.x-last[j].x,pt.z-last[j].z)*60);last[j].copy(pt);if(i>60){maxY=Math.max(maxY,pt.y);minY=Math.min(minY,pt.y);}}if(i>60&&vel.length)drift.push(Math.min(...vel));first=false;}drift.sort((a,b)=>a-b);view(10,z);return {median:drift[Math.floor(drift.length/2)],p90:drift[Math.floor(drift.length*.9)],lift:maxY-minY,drawn:extra.stats.drawn};}
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/npc-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/npc-entry.js"></script>');return true;}
 if(p==='/npc-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/human/')||p.includes('..'))return false;
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}return true;
}});
try{
 assert.ok(await b.open('/npc-fixture','!!window.Q'),String(b.errors));const rig=await b.eval('Q.setup()',240000);console.log('rig',JSON.stringify(rig));assert.ok(rig.rigged&&rig.npc);
 const n=await b.eval('Q.native()',180000);console.log('native',JSON.stringify(n));assert.equal(n.zero,0);assert.ok(n.max<.04&&n.steps>=4&&n.walk&&n.lift>.04&&n.stopped&&n.restart>=3,JSON.stringify(n));if(process.env.NPC_SHOTS)await b.shot(process.env.NPC_SHOTS+'-human.png');
 const m=await b.eval('Q.prepare()',180000);console.log('proxy geometry',JSON.stringify(m));assert.ok(m.motion.L1>.2&&m.motion.L2>.2&&m.triangles[0]>m.triangles[1]);for(const away of [15,70]){const p=await b.eval('Q.proxy('+away+')',120000);console.log('proxy',away,JSON.stringify(p));assert.ok(p.median<.15&&p.lift>.04&&p.drawn===1,JSON.stringify(p));if(process.env.NPC_SHOTS)await b.shot(process.env.NPC_SHOTS+'-'+away+'.png');}
 assert.deepEqual(b.errors,[]);console.log('PASS actual fitted NPC and fine/coarse baked walking instances, verified assets',verified);
}finally{b.close();}
