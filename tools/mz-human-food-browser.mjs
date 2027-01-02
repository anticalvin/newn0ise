// Real fitted Human rigs, exact tracked skin/mesh assets and native WebGL.
// CHROME=/path/to/chromium node tools/mz-human-food-browser.mjs
import assert from 'node:assert/strict';import {readFile,writeFile,mkdir} from 'node:fs/promises';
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
import {Character} from './src/core/character.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';import {Sway} from './src/core/soma/sway.js';import {Daily,foodMesh} from './projects/templates/open-world/daily.js';import {foodHandPose} from './projects/templates/open-world/food-hand.js';import {FOOD} from './projects/templates/open-world/daily-rules.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);document.body.prepend(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x78858c);scene.add(new T.HemisphereLight(0xffffff,0x73717a,2));const sun=new T.DirectionalLight(0xffe8d0,2.3);sun.position.set(-2,6,4);scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x696e72}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const cam=new T.PerspectiveCamera(45,innerWidth/innerHeight,.05,150),shared=makeShared();let ch,drv,builder;
const draw=()=>{const p=ch.root.position,y=ch.root.rotation.y;cam.position.set(p.x+Math.sin(y)*3.4+Math.cos(y)*.28,p.y+1.33,p.z+Math.cos(y)*3.4-Math.sin(y)*.28);cam.lookAt(p.x,p.y+.88,p.z);r.render(scene,cam);};

window.Q={
 async setup(name){
  if(ch){ch.clearModel();ch.root.removeFromParent();}
  ch=new Character(shared,{clips:false});scene.add(ch.root);const actor={character:ch,isPlayer:name==='Sienna',hp:100};const a={shared,character:ch,player:actor};
  if(!builder){builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('low');}
  builder.a=a;
  const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS[name]),living:false,hairLive:{on:false}};
  // Jules' procedural tee/trousers trip the existing NPC outfit readiness test. Use supported named assets on the same fitted body.
  if(name==='Jules'){look.top={style:'cut_tee_crew',color:'#eee0cc'};look.bottom={style:'mindfront_male_trousers_1',color:'#232429'};look.weight=.75;}
  const tpl=await builder.makeTemplate(look,'npc-arm-'+name);drv=instantiate(tpl,ch);ch.useModel(drv);ch.sway=new Sway(3);ch.t=0;draw();
  return {name,player:actor.isPlayer,rigged:drv.rigged,bones:Object.keys(drv.bones),profile:drv.walkTorso,fingers:drv.fingers,warning:drv.warnings};
 },
 food(name){
 const hand=drv.boneOf('hand.R'),shape=FOOD[name][2],g=new T.Group(),mesh=foodMesh(name);g.add(mesh);scene.add(g);
 const d={held:{name,root:g},biteT:0,w:{a:{player:{character:ch},character:ch}}},st={onGround:true,speed:0,vf:0,vs:0,stance:0};
 const step=old=>{for(let i=0;i<120;i++){let a={...st};if(old){a.act='carry1';a.actT=1;a.actHold=true;}else Daily.prototype.pose.call(d,a);ch.update(1/60,a);Daily.prototype.late.call(d);}};
 step(true);const oldY=hand.getWorldPosition(new T.Vector3()).y;
 step(false);const rest=hand.getWorldPosition(new T.Vector3()).y,pose=foodHandPose(ch,shape,0),shoulder=drv.boneOf('upArm.R').getWorldPosition(new T.Vector3()).y;
 const ray=new T.Raycaster(),origin=pose.frame.position.clone();ray.set(origin,pose.frame.normal);g.updateMatrixWorld(true);
 const hits=ray.intersectObject(g,true),first=hits[0]?.distance??null;
 const old=rest,oldP=g.position.clone();let peak=rest,maxErr=0;
 for(let i=0;i<70;i++){d.biteT=1.15-i/60;const s={...st};Daily.prototype.pose.call(d,s);ch.update(1/60,s);Daily.prototype.late.call(d);peak=Math.max(peak,hand.getWorldPosition(new T.Vector3()).y);const actual=foodHandPose(ch,shape,d.biteT>0?Math.sin(Math.min(1,(1.15-d.biteT)/.36)*Math.PI/2)*Math.min(1,d.biteT/.4):0);maxErr=Math.max(maxErr,g.position.distanceTo(actual.position));}
 d.biteT=0;step(false);const after=hand.getWorldPosition(new T.Vector3()).y;
 const frame=pose.frame,center=g.position.clone().lerp(ch.root.position.clone().add(new T.Vector3(0,.85,0)),.20);cam.position.copy(center).add(new T.Vector3(-1.1,.15,1.6));cam.lookAt(center);r.render(scene,cam);const png=r.domElement.toDataURL('image/png').split(',')[1];
 window.lastFood=g;return {png,name,shape,oldY,rest,peak,after,shoulder,first,maxErr,normal:frame.normal.toArray(),forward:frame.forward.toArray(),item:g.position.toArray(),hand:frame.position.toArray()};
 },
 clearFood(){window.lastFood?.removeFromParent();}
};`;
const OUT=process.env.HAND_OUT||'/tmp/mz-hand-study';await mkdir(OUT,{recursive:true});
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/arm-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/arm-entry.js"></script>');return true;}
 if(p==='/arm-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/')||p.includes('..'))return false;
 if(!p.startsWith('/assets/human/'))try{const data=(await run('git',['show','HEAD:'+p.slice(1)],{encoding:'buffer',maxBuffer:32*1024*1024})).stdout;r.writeHead(200,{'content-type':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':'application/octet-stream'});r.end(data);return true;}catch{return false;}
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}
 return true;
}});
try{
 assert.ok(await b.open('/arm-fixture','!!window.Q'),String(b.errors));
 for(const name of (process.env.ARM_RIGS||'Sienna,Jules').split(',')){
  const s=await b.eval('Q.setup('+JSON.stringify(name)+')',240000);console.log('profile',JSON.stringify(s));assert.ok(s.rigged,JSON.stringify(s));
  for(const nameFood of ['Cold drink','Gatsby','Naartjie','Milk tart','Bobotie and rice']){const q=await b.eval('Q.food('+JSON.stringify(nameFood)+')',180000);await writeFile(OUT+'/'+name+'-'+nameFood.replaceAll(' ','-')+'.png',Buffer.from(q.png,'base64'));delete q.png;console.log('food',name,JSON.stringify(q));assert.ok(q.oldY-q.rest>.19,JSON.stringify(q));assert.ok(q.peak-q.rest>.24,JSON.stringify(q));assert.ok(Math.abs(q.after-q.rest)<.025,JSON.stringify(q));assert.ok(q.first!==null&&q.first<.04&&q.maxErr<1e-6,JSON.stringify(q));if(['tri','bowl'].includes(q.shape))assert.ok(q.normal[1]>.96,JSON.stringify(q));await b.eval('Q.clearFood()');}
 }
 assert.deepEqual(b.errors,[]);console.log('PASS real fitted food hand anchor, contact, bite, lowered rest, and upright tray; verified assets',verified);
}finally{b.close();}
