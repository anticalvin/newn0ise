// Real fitted Human rigs, exact tracked skin/mesh assets and native WebGL.
// CHROME=/path/to/chromium node tools/mz-human-fist-browser.mjs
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
import {Character} from './src/core/character.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';import {makeShared} from './src/core/glsl.js';import {Sway} from './src/core/soma/sway.js';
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
 measure(angles,side='R'){
  ch.update(1/60,{speed:0,onGround:true,stance:0,dx:0,dz:0});
  const w=drv.boneOf('hand.'+side),bones={};drv.group.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  const b=(f,j)=>Object.values(bones).find(z=>z.name.replace(/\\s/g,'').toLowerCase()==='finger'+f+'-'+j+'.'+side.toLowerCase());
  const V=()=>new T.Vector3(),pos=o=>o.getWorldPosition(V());
  const f=pos(b(3,1)).sub(pos(w)).normalize(),t=pos(b(1,1)).sub(pos(b(3,1)));t.addScaledVector(f,-t.dot(f)).normalize();
  const n=(side==='R'?t.clone().cross(f):f.clone().cross(t)).normalize();const qi=w.getWorldQuaternion(new T.Quaternion()).invert(),fl=f.applyQuaternion(qi),nl=n.applyQuaternion(qi),tl=t.applyQuaternion(qi);
  for(let i=0;i<120;i++)ch.update(1/60,{speed:0,onGround:true,stance:1,blocking:true});
  if(angles){const st=ch.fing[side];st.curl.set(angles);st.spread.fill(0);ch.dtLast=1e-8;drv.sync();}
  const q=w.getWorldQuaternion(new T.Quaternion()),o=pos(w),fw=fl.applyQuaternion(q),nw=nl.applyQuaternion(q),tw=tl.applyQuaternion(q);
  const project=p=>{const d=p.clone().sub(o);return [d.dot(tw),d.dot(fw),d.dot(nw)]};
  const chains=[];for(let i=1;i<=5;i++)chains.push([1,2,3].map(j=>project(pos(b(i,j)))));
  const mesh=[];let body;drv.group.traverse(z=>{if(z.isSkinnedMesh)mesh.push([z.name,z.geometry.attributes.position.count,z.skeleton.bones.length]);if(z.name==='Body')body=z;});
  const geo=body.geometry,ix=geo.attributes.skinIndex,wt=geo.attributes.skinWeight,indices=geo.index?.array||Array.from({length:geo.attributes.position.count},(_,i)=>i),sk=body.skeleton.bones,names=sk.map(x=>x.name),pv=new Map(),tips=[];
  body.skeleton.update();const a=geo.attributes.position;
  // wrist-dominant/metacarpal triangles only; exclude the fingers themselves.
  for(let i=0;i<a.count;i++){let palm=0,digit=0;for(let j=0;j<4;j++){const bn=names[ix.array[i*4+j]],wgt=wt.array[i*4+j];if(/(wrist|metacarpal)/i.test(bn)&&bn.toUpperCase().endsWith('.'+side))palm+=wgt;if(/finger[2-5]-3/i.test(bn)&&bn.toUpperCase().endsWith('.'+side))digit+=wgt;}if(palm>.40||digit>.55){const p=new T.Vector3(...project(body.localToWorld(body.getVertexPosition(i,V()))));if(palm>.40)pv.set(i,p);if(digit>.55)tips.push(p);}}
  const tris=[];for(let i=0;i<indices.length;i+=3){const vv=[pv.get(indices[i]),pv.get(indices[i+1]),pv.get(indices[i+2])];if(vv.every(Boolean))tris.push(vv);}
  let hits=0,penetrations=0,worst=0;const R=new T.Ray(),hit=V();for(const p of tips){R.set(V().set(p.x,p.y,.18),V().set(0,0,-1));let hi=-1;for(const [a,b,c] of tris){if(R.intersectTriangle(a,b,c,false,hit))hi=Math.max(hi,hit.z);}if(hi<-.1)continue;hits++;if(hi-p.z>.002){penetrations++;worst=Math.max(worst,hi-p.z);}}
  const skin={palm:pv.size,tips:tips.length,tris:tris.length,hits,penetrations,worst,names:names.filter(n=>/wrist|metacarpal/i.test(n))};
  const cropP=[],cropUv=[],uv=geo.attributes.uv,skinIndices=new Set();
  for(let i=0;i<a.count;i++){let amount=0;for(let j=0;j<4;j++)if(/(wrist|metacarpal|finger)/i.test(names[ix.array[i*4+j]])&&names[ix.array[i*4+j]].toUpperCase().endsWith('.'+side))amount+=wt.array[i*4+j];if(amount>.65)skinIndices.add(i);}
  for(let i=0;i<indices.length;i+=3){const ids=[indices[i],indices[i+1],indices[i+2]];if(!ids.every(j=>skinIndices.has(j)))continue;for(const j of ids){cropP.push(...body.localToWorld(body.getVertexPosition(j,V())).toArray());cropUv.push(uv.getX(j),uv.getY(j));}}
  const cropped=new T.BufferGeometry();cropped.setAttribute('position',new T.Float32BufferAttribute(cropP,3));cropped.setAttribute('uv',new T.Float32BufferAttribute(cropUv,2));cropped.computeVertexNormals();
  const shown=new T.Mesh(cropped,body.material);scene.add(shown);ch.root.visible=false;
  const center=pos(b(3,2));cam.position.copy(center).addScaledVector(nw,.28).addScaledVector(tw,.10);cam.near=.01;cam.lookAt(center);r.render(scene,cam);const png=r.domElement.toDataURL('image/png').split(',')[1];scene.remove(shown);cropped.dispose();ch.root.visible=true;
  return {png,chains,mesh,skin,wrist:w.name,curl:[...ch.fing[side].curl]};
 }
};`;
const OUT=process.env.HAND_OUT||'/tmp/mz-hand-study';await mkdir(OUT,{recursive:true});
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
  const s=await b.eval('Q.setup('+JSON.stringify(name)+')',240000);console.log('profile',JSON.stringify(s));assert.ok(s.rigged,JSON.stringify(s));
  for(const side of ['R','L']){const old=[.35,.55,.45,1.25,1.45,.95,1.3,1.5,.95,1.3,1.5,.95,1.25,1.45,.9], before=await b.eval('Q.measure('+JSON.stringify(old)+','+JSON.stringify(side)+')',180000);await writeFile(OUT+'/'+name+'-'+side+'-fist-old-crop.png',Buffer.from(before.png,'base64'));delete before.png;console.log('fist',name,side,'baseline',JSON.stringify(before));
  const q=await b.eval('Q.measure(null,'+JSON.stringify(side)+')',180000);await writeFile(OUT+'/'+name+'-'+side+'-fist-current-crop.png',Buffer.from(q.png,'base64'));delete q.png;console.log('fist',name,side,'after',JSON.stringify(q));assert.ok(before.skin.penetrations>200);assert.ok(q.skin.penetrations<before.skin.penetrations*.08&&q.skin.worst<.007,JSON.stringify(q.skin));}
 }
 assert.deepEqual(b.errors,[]);console.log('PASS actual fitted hand distal-palm surface contact improvement, verified assets',verified);
}finally{b.close();}
