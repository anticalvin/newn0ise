// Real fitted Human rigs, exact tracked skin/mesh assets and native WebGL.
// CHROME=/path/to/chromium node tools/soma-arm-clearance-browser.mjs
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
import {Character} from './src/core/character.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';import {Sway} from './src/core/soma/sway.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);document.body.prepend(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x78858c);scene.add(new T.HemisphereLight(0xffffff,0x73717a,2));const sun=new T.DirectionalLight(0xffe8d0,2.3);sun.position.set(-2,6,4);scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x696e72}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const cam=new T.PerspectiveCamera(45,innerWidth/innerHeight,.05,150),shared=makeShared();let ch,drv,builder;
const draw=()=>{const p=ch.root.position;cam.position.set(p.x+2.6,p.y+1.4,p.z+3.4);cam.lookAt(p.x,p.y+.88,p.z);r.render(scene,cam);};
const length=(a,b)=>a.getWorldPosition(new T.Vector3()).distanceTo(b.getWorldPosition(new T.Vector3()));
window.Q={
 async setup(name){
  if(ch){ch.clearModel();ch.root.removeFromParent();}
  ch=new Character(shared,{clips:false});scene.add(ch.root);const a={shared,character:ch,player:{character:ch,isPlayer:true,hp:100}};
  if(!builder){builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('low');}
  builder.a=a;
  const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS[name]),living:false,hairLive:{on:false}};
  // Jules' procedural tee/trousers trip the existing NPC outfit readiness test. Use supported named assets on the same fitted body.
  if(name==='Jules'){look.top={style:'cut_tee_crew',color:'#eee0cc'};look.bottom={style:'mindfront_male_trousers_1',color:'#232429'};look.weight=.75;}
  const tpl=await builder.makeTemplate(look,'npc-arm-'+name);drv=instantiate(tpl,ch);ch.useModel(drv);ch.sway=new Sway(3);ch.t=0;draw();
  return {name,rigged:drv.rigged,bones:Object.keys(drv.bones),profile:drv.walkTorso,fingers:drv.fingers,warning:drv.warnings};
 },
 walk(){
  const {guard,R,L}=drv.walkArmClearance,arms=[[R,-1],[L,1]],apply=guard.apply.bind(guard);let before=0,after=0,maxBefore=0,maxAfter=0,maxTurn=0,maxLen=0,n=0,yaw=0;
  const lengths=arms.map(([a])=>[length(a.up,a.lo),length(a.lo,a.end)]);
  guard.apply=(a,root,side)=>{guard.capture(a,root,side);const s=guard.score();if(s>1e-4)before++;maxBefore=Math.max(maxBefore,s);const ang=apply(a,root,side);maxTurn=Math.max(maxTurn,ang);guard.capture(a,root,side);const p=guard.score();if(p>1e-4)after++;maxAfter=Math.max(maxAfter,p);n++;return ang;};
  let range=[Infinity,-Infinity];for(let i=0;i<480;i++){const t=i/60,sp=t<2?1.65:t<4?3.5:t<6?6:-1.4,turn=Math.sin(t*2)*1.7;ch.root.rotation.y=yaw+=turn/60;ch.root.position.x+=Math.sin(yaw)*sp/60;ch.root.position.z+=Math.cos(yaw)*sp/60;ch.update(1/60,{speed:Math.abs(sp),vf:sp,vs:0,onGround:true,ground:()=>0,leanR:turn*.2});
   for(let j=0;j<arms.length;j++){const [arm]=arms[j];maxLen=Math.max(maxLen,Math.abs(length(arm.up,arm.lo)-lengths[j][0]),Math.abs(length(arm.lo,arm.end)-lengths[j][1]));}
   range[0]=Math.min(range[0],ch.armR.up.rotation.x);range[1]=Math.max(range[1],ch.armR.up.rotation.x);
  }
  guard.apply=apply;draw();return {n,before,after,maxBefore,maxAfter,maxTurn,maxLen,swing:range[1]-range[0]};
 },
 held(){ch.update(1/60,{speed:1,vf:1,onGround:true,act:'brolly',actT:1,actHold:true});return {free:ch.freeArmSwing};}
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:850,height:620,args:['--disable-dev-shm-usage'],request:async(q,r)=>{
 const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/arm-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}</style><script type="module" src="/arm-entry.js"></script>');return true;}
 if(p==='/arm-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(!p.startsWith('/assets/human/')||p.includes('..'))return false;
 try{const data=await asset(p.slice(1));r.writeHead(200,{'content-type':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'application/octet-stream'});r.end(data);}catch(e){console.error(p,String(e.message).slice(0,200));r.writeHead(404);r.end();}
 return true;
}});
try{
 assert.ok(await b.open('/arm-fixture','!!window.Q'),String(b.errors));
 for(const name of (process.env.ARM_RIGS||'Sienna,Jules').split(',')){
  const s=await b.eval('Q.setup('+JSON.stringify(name)+')',240000);console.log('profile',JSON.stringify(s));assert.ok(s.rigged,JSON.stringify(s));assert.ok(s.profile.bands.every(b=>b.samples>5));assert.ok(s.profile.armSamples>20);
  const a=await b.eval('Q.walk()',180000);console.log('walk',name,JSON.stringify(a));assert.equal(a.n,960);if(name==='Sienna'){assert.ok(a.maxAfter<1e-3,JSON.stringify(a));assert.equal(a.after,0);}else{assert.ok(a.maxAfter<.01,JSON.stringify(a));assert.ok(a.after<=10,JSON.stringify(a));}assert.ok(a.maxTurn<=.851);assert.ok(a.maxLen<1e-5);assert.ok(a.swing>.6);
  if(process.env.ARM_SHOTS)await b.shot(process.env.ARM_SHOTS+'-'+name+'.png');
  assert.deepEqual(await b.eval('Q.held()'),{free:false});
 }
 assert.deepEqual(b.errors,[]);console.log('PASS native fitted skin rig clearances within declared bounds, verified assets',verified);
}finally{b.close();}
