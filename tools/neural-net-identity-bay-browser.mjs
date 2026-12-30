// Actual Game title methods, existing body library, HUD, Charlie's bar baseline and new physical identity stage.
// Isolated from Core map warm-up and external accounts; the fixture's account module is guest-only.
import {browser,sleep} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Game} from './projects/templates/neural-net/game.js';
import {Hud} from './projects/templates/neural-net/hud.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {place} from './projects/templates/neural-net/places.js';
const W=innerWidth,H=innerHeight,renderer=new THREE.WebGLRenderer({antialias:true});renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setSize(W,H);document.body.append(renderer.domElement);
const paint=new Paint(renderer);paint.size(W,H);
const g=window.g=Object.assign(Object.create(Game.prototype),{r:renderer,app:{},host:{close(){}},me:{name:'',avatar:'mech_george',tint:'#efe3c2'},opt:{calm:true},o:{solo:true},phase:'title',sector:'bar',places:{bar:place('bar')},paint,camera:new THREE.PerspectiveCamera(58,W/H,.08,420),time:1.0,dt:.016,vw:W,vh:H,stats:{ms:0,frames:0},bodies:new Map(),roster:[],mine:{items:[],seen:[]},net:{send(){},online:false},mylook:null});
g.hud=new Hud(g);g.hud.title(g.me,()=>{});g.hud.mode('alone');
const ready=()=>{let found=false;g.model.root.traverse(o=>{if(o.isMesh&&!o.material?.isShaderMaterial&&o.geometry?.attributes?.position?.count>4)found=true;});return found;};
async function waitBody(){const t=performance.now();while(!ready()&&g.me.avatar!=='light'){if(performance.now()-t>15000)throw Error('Body failed to load '+g.me.avatar);await new Promise(r=>setTimeout(r,50));}}
function bodyBox(){g.camera.updateMatrixWorld(true);g.model.root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g.model.root),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const q=new THREE.Vector3(x,y,z).project(g.camera);p.push([(q.x*.5+.5)*W,(-q.y*.5+.5)*H]);}const gate=document.querySelector('.nn-gate').getBoundingClientRect(),pick=document.querySelector('.nn-pick').getBoundingClientRect();return {id:g.me.avatar,box:[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))],gate:[gate.x,gate.y,gate.right,gate.bottom],pick:[pick.x,pick.y,pick.right,pick.bottom],stage:g.identityPreview?.id||'bar',scale:g.model.root.scale.toArray()};}
window.before=async()=>{const P=g.places.bar;g.model=g.make(g.me.avatar,g.me.tint,P.sky,{});g.model.root.position.copy(P.stage);g.model.root.rotation.y=Math.PI+.18;P.scene.add(g.model.root);await waitBody();for(let i=0;i<30;i++)g.model.update(1/30,{v:0,time:i/30});P.update(.016,g.time,{eclipse:false});const s=P.stage,tall=W<=760;g.camera.position.set(s.x-(tall?.4:1)+Math.sin(g.time*.17)*.25,1.75,s.z-(tall?6.2:4.5));g.camera.lookAt(s.x+(tall?0:1.35),tall?.05:1.5,s.z);paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,g.camera);return bodyBox();};
window.after=async()=>{g.dressUp();await waitBody();for(let i=0;i<30;i++)g.model.update(1/30,{v:0,time:i/30});g.titleFrame(.016);g.render();return bodyBox();};
window.selectBody=async id=>{const old=g.model.root,stage=g.identityPreview;[...document.querySelectorAll('.nn-pick button')].find(b=>b.textContent==='All bodies').click();const target=document.querySelector('.nn-bodies [data-k="'+id+'"]');if(!target)throw Error('Missing body '+id);target.click();[...document.querySelectorAll('.nn-all button')].find(b=>b.textContent==='Done').click();await waitBody();g.titleFrame(.016);g.render();return {...bodyBox(),previousDetached:!old.parent,stageReused:stage===g.identityPreview};};
window.motion=()=>{g.opt.calm=false;g.modelT=0;g.previewWaved=false;for(let i=0;i<48;i++){g.time+=1/30;g.titleFrame(1/30);}g.render();return {...bodyBox(),waved:g.previewWaved};};
window.release=()=>{const stage=g.identityPreview,bar=g.places.bar.scene,barChildren=bar.children.length;g.model.dispose();g.model=null;g.phase='in';g.render();return {disposed:stage.disposed,stageRemoved:!g.identityPreview,grain:paint.u.grainK.value,barChildren:bar.children.length,barIntact:barChildren===bar.children.length};};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;overflow:hidden;font-family:Arial,sans-serif}canvas{position:fixed;inset:0;width:100%;height:100%}</style></head><body><script type="module" src="./entry.js"></script></body></html>');if(f==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(f==='/ui/account.js')return r.setHeader('Content-Type','text/javascript').end('export function onAccountChange(fn){fn(null);return ()=>{}}');if(!/^\/neural\/[a-zA-Z0-9_./-]+$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'application/octet-stream');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));
const inside=(q,w,h)=>{const [x,y,X,Y]=q.box;assert.ok(x>=-2&&y>=-2&&X<=w+2&&Y<=h+2,'body clipped '+JSON.stringify(q));if(w>760)assert.ok(x>q.gate[2]-12,'body behind entry card '+JSON.stringify(q));else assert.ok(Y<Math.min(q.gate[1],q.pick[1])+6,'body behind phone entry or body picker '+JSON.stringify(q));};
const args=process.argv.slice(2),modes=args.includes('--desktop')?[[1280,800,'desktop']]:args.includes('--phone')?[[390,844,'phone']]:[[1280,800,'desktop'],[390,844,'phone']];
try{for(const [w,h,name] of modes){const b=await browser({software:true,w,h});try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof before==="function"');
 const old=await p.eval('return await before()');await p.shot('/tmp/nn-identity-'+name+'-before.jpg');
 const next=await p.eval('return await after()');await p.shot('/tmp/nn-identity-'+name+'-after.jpg');inside(next,w,h);console.log(name,'George baseline/new',old,next);
 const move=await p.eval('return motion()');inside(move,w,h);assert.equal(move.waved,true);await p.shot('/tmp/nn-identity-'+name+'-gesture.jpg');
 const whale=await p.eval('return await selectBody("whale")');inside(whale,w,h);assert.ok(whale.previousDetached&&whale.stageReused);await p.shot('/tmp/nn-identity-'+name+'-whale.jpg');
 const dog=await p.eval('return await selectBody("dog")');inside(dog,w,h);assert.ok(dog.previousDetached&&dog.stageReused);await p.shot('/tmp/nn-identity-'+name+'-dog.jpg');
 const q=await p.eval('return release()');assert.deepEqual(q,{disposed:true,stageRemoved:true,grain:1,barChildren:q.barChildren,barIntact:true});console.log(name,'moving/large/small',move,whale,dog,q);
 assert.ok(!p.errors.some(e=>!/404/.test(e)),p.errors.join('\n'));
 }finally{await b.close();}}}finally{s.close();}
console.log('PASS: existing HUD controls, actual bodies, title-only physical bay, responsive framing, motion and release');
