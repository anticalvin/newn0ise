// Real Character Builder GPU ponytail and baked crowd, exact tracked assets, native WebGL.
// Optional HAIR_BASE=../previous-worktree compares the same rig before the fix.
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
import * as T from 'three';import {fixture} from './tools/mz-ko-fixture.mjs';import {Actor} from './src/core/actor.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {Sway} from './src/core/soma/sway.js';import {Sim,tread} from './projects/templates/open-world/sim.js';import {RoadGraph} from './projects/templates/open-world/roads.js';import {Extras,lighten,proxyPalm} from './projects/templates/open-world/extras.js';import {lighten as oldLighten} from '${process.env.HAIR_BASE||'.'}/projects/templates/open-world/extras.js';import {createGpuHair} from './src/hx/hair-gpu.js';import {createGpuHair as oldGpuHair} from '${process.env.HAIR_BASE||'.'}/src/hx/hair-gpu.js';
const {a,w,r}=fixture();a.player.root.visible=false;const scene=a.scene;scene.background=new T.Color(0x819096);scene.add(new T.HemisphereLight(0xffffff,0x707078,2));const sun=new T.DirectionalLight(0xffe5d0,2);sun.position.set(-2,6,4);scene.add(sun);const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x6e7270}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);a.camera=new T.PerspectiveCamera(50,1,.05,200);a.camera.position.set(0,2,0);const cam=new T.PerspectiveCamera(44,innerWidth/innerHeight,.05,200);const view=(x,z)=>{cam.position.set(x+1.3,1.55,z-1.6);cam.lookAt(x,1.45,z);renderer.render(scene,cam);};
let ac,drv,tpl,builder,sim,extra,shape,ankles,gpu;
window.Q={
 async setup(style){ac=new Actor(a,{x:32,y:0,z:0,hp:70});Object.assign(ac,{guided:true,plain:false,onGround:true,wasGround:true,modelAsset:'builder'});a.combat.actors.push(ac);w.sim.sight=()=>true;w.walker={x:0,z:0,y:0};builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('low');tpl=await builder.makeTemplate({...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna),living:false,hairLive:{on:false},hair:{style,color:'#301c15'}},'npc-walk');drv=instantiate(tpl,ac.character);ac.character.useModel(drv);ac.character.sway=new Sway(3);return {rigged:drv.rigged,bones:Object.keys(drv.bones),npc:!ac.isPlayer};},
 full(){ac.root.visible=false;scene.add(builder.h.root);view(0,0);let m=[];tpl.root.traverse(n=>{if(n.isMesh&&/hair|pony/i.test(n.name))m.push({name:n.name,verts:n.geometry.attributes.position.count,color:n.geometry.attributes.color?.itemSize||0,alphaTest:n.material.alphaTest,opacity:n.material.opacity,transparent:n.material.transparent});});return m;},
 gpu(old){if(extra)scene.remove(extra.group);if(gpu)gpu.dispose();scene.add(builder.h.root);builder.h.root.visible=true;gpu=(old?oldGpuHair:createGpuHair)({THREE:T,H:builder.h,scene,mobile:true});gpu.setTier('High');gpu.update(1/60,null);view(0,0);const h=gpu.hair;return {strands:h?.n,band:h?.bands[0]?.geometry.parameters,guideCount:h?.nG,markers:h?Array.from(h.A.S).filter((v,i)=>i%4===3&&v===1).length:0};},
 prepare(old){scene.remove(builder.h.root);ac.root.visible=false;if(extra)scene.remove(extra.group);sim=new Sim(new RoadGraph());shape=(old?oldLighten:lighten)(tpl);extra=new Extras(builder,[{}]);extra.make(0,shape);sim.extras=extra;scene.add(extra.group);return {triangles:[shape.fine.index.count/3,shape.coarse.index.count/3]};},
 proxy(away){const ped={id:'npc-native',seed:5,kind:'ped',hue:.3,yaw:0,tier:away<30?'near':'medium',coat:{t:[1,1,1],l:[1,1,1]}};const M=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color();extra.begin();const lot=extra.slot(0,away);sim.person(0,10,0,20,ped,M,q,p,s,up,c,{lot,i:0});extra.done();view(10,20);return {drawn:extra.stats.drawn};}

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
 assert.ok(await b.open('/npc-fixture','!!window.Q'),String(b.errors));let style=process.env.STYLE||'g:loosepony';const rig=await b.eval('Q.setup('+JSON.stringify(style)+')',240000);console.log('rig',JSON.stringify(rig));assert.ok(rig.rigged&&rig.npc);console.log('full',JSON.stringify(await b.eval('Q.full()',120000)));await b.shot('/tmp/hair-'+style.replace(':','-')+'-full.png');for(const old of process.env.HAIR_BASE?[true,false]:[false]){console.log(old?'baseline':'candidate',JSON.stringify(await b.eval('Q.prepare('+old+')',180000)));for(const away of [15,70]){console.log('proxy',away,JSON.stringify(await b.eval('Q.proxy('+away+')',120000)));await b.shot('/tmp/hair-'+style.replace(':','-')+'-'+(old?'before':'after')+'-'+away+'.png');}}for(const old of process.env.HAIR_BASE?[true,false]:[false]){const m=await b.eval('Q.gpu('+old+')',180000);console.log(old?'gpu before':'gpu after',JSON.stringify(m));assert.ok(m.strands>1000&&m.band);if(!old)assert.ok(m.markers>1000&&m.band.radius===.0065&&m.band.tube===.0026,JSON.stringify(m));await b.shot('/tmp/hair-'+style.replace(':','-')+'-gpu-'+(old?'before':'after')+'.png');}assert.deepEqual(b.errors,[]);console.log('PASS verified assets',verified);
}finally{b.close();}
