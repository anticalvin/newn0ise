// Real WebGL title-stage fixture + the actual Character Builder export and Core
// BuilderChars rig/template. Private test character created locally; no account.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Game} from './projects/templates/neural-net/game.js';
import {Hud} from './projects/templates/neural-net/hud.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {BuilderChars} from './src/core/builderchars.js';
import {makeShared} from './src/core/glsl.js';
import {createHuman,DEFAULT} from './src/human.js';
import {choiceAvatar} from './projects/templates/neural-net/human-choice.js';
import {AVATARS} from './projects/templates/neural-net/data.js';
import {memory} from './projects/templates/neural-net/net.js';
const W=innerWidth,H=innerHeight,r=new THREE.WebGLRenderer({antialias:true});r.shadowMap.enabled=true;r.toneMapping=THREE.ACESFilmicToneMapping;r.setSize(W,H);document.body.append(r.domElement);
const paint=new Paint(r);paint.size(W,H);const app={shared:makeShared()};app.bchars=new BuilderChars(app);
const g=window.g=Object.assign(Object.create(Game.prototype),{r,app,host:{close(){}},me:{name:'Guest human',avatar:'human',tint:'#efe3c2'},opt:{calm:true},o:{solo:true},phase:'title',sector:'bar',paint,camera:new THREE.PerspectiveCamera(58,W/H,.08,420),time:1,dt:.016,vw:W,vh:H,stats:{ms:0,frames:0},bodies:new Map(),roster:[],mine:{items:[],seen:[]},net:{send(){},online:false},mylook:null});
g.hud=new Hud(g);g.refreshHumanLook();g.hud.title(g.me,()=>{});g.hud.mode('alone');g.dressUp();
function draw(){g.titleFrame(.016);g.render();const ward=document.querySelector('.nn-all')?.getBoundingClientRect(),b=new THREE.Box3().setFromObject(g.model.root),p=[];g.camera.updateMatrixWorld();for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const a=new THREE.Vector3(x,y,z).project(g.camera);p.push([W*(a.x*.5+.5),H*(.5-a.y*.5)]);}return {box:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))],ward:ward?[ward.left,ward.top,ward.right,ward.bottom]:null,id:g.me.avatar,ready:g.model.ready,error:g.model.error||null,label:document.querySelector('.nn-ward-head small')?.textContent,humans:[...document.querySelectorAll('.nn-all .nn-bodies button')].filter(b=>b.firstChild.textContent==='Human').map(b=>b.dataset.k),legacy:[...document.querySelectorAll('.nn-all .nn-bodies button')].filter(b=>AVATARS[b.dataset.k]?.group==='People'&&b.dataset.k!=='mine').map(b=>b.dataset.k),nonhuman:!!document.querySelector('.nn-all .nn-bodies [data-k="whale"]'),link:document.querySelector('.nn-all .nn-builder-link')?.getAttribute('href')};}
window.openGuest=()=>{[...document.querySelectorAll('.nn-pick button')].find(b=>b.textContent==='All bodies').click();return draw();};
window.createSaved=async()=>{
 const H=app.bchars.h=await createHuman({THREE,base:'/assets/human/',onTex:()=>{}});H.setTier('Low');
 const look=structuredClone(DEFAULT);Object.assign(look,{base:'male',gender:1,stature:178,statureUser:true,age:.64,weight:.47,muscle:.61,living:false,hairLive:{on:false},hair:{style:'short01',color:'#2b1a12'},top:{style:'cut_tee_crew',color:'#c32d72'},bottom:{style:'cut_jeans_faded',color:'#164584'},shoes:{style:'none',color:'#f2efe8'}});
 H.load(look);await H.apply();await H.outfit();const valid=H.validate();if(!valid.ok)throw Error(valid.errs.join(';'));const o=H.exportCharacter();if(H.validateCharacter(o).length)throw Error('invalid real export');localStorage.setItem('n0.core.character',JSON.stringify(o));
 memory.set('worn',['suit','dog']);memory.set('stars',['casual']);const refresh=[...document.querySelectorAll('.nn-all button')].find(b=>b.textContent==='Refresh saved human');refresh.click();
 const t=performance.now();while(!g.model.ready){if(g.model.error)throw Error(g.model.error);if(performance.now()-t>90000)throw Error('canonical body timed out');await new Promise(r=>setTimeout(r,100));}
 for(let i=0;i<5;i++)g.titleFrame(1/30);
 const visible=[],clothes=[],skinned=[];g.model.root.traverse(m=>{if(!m.isMesh||!m.visible)return;for(let p=m.parent;p;p=p.parent)if(!p.visible)return;visible.push(m.name);if(m.isSkinnedMesh)skinned.push(m.name);if(m.userData.kind==='clothes')clothes.push({name:m.name,color:m.material?.color?.getHexString?.(),mapped:!!m.material?.map});});
 return {...draw(),valid,visible,clothes,skinned,rawEqual:JSON.stringify(g.mylook)===JSON.stringify(o.look),top:o.look.top,bottom:o.look.bottom,wire:g.wireLook,oldCanonical:choiceAvatar('suit',g.mylook)};
};
window.selectOther=async()=>{document.querySelector('.nn-all .nn-bodies [data-k="whale"]').click();await new Promise(r=>setTimeout(r,200));return draw();};
window.backToHuman=async()=>{document.querySelector('.nn-all .nn-bodies [data-k="mine"]').click();const t=performance.now();while(!g.model.ready){if(g.model.error||performance.now()-t>50000)throw Error(g.model.error||'human reselect timeout');await new Promise(r=>setTimeout(r,100));}return draw();};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const cache=process.env.NN_HUMAN_ASSET_CACHE||'/tmp/nn-human-fixture-assets';
const gitTree=new Map(execFileSync('git',['ls-tree','-r','HEAD','assets/human'],{encoding:'utf8'}).trim().split('\n').map(l=>{const [meta,path]=l.split('\t');return [path,meta.split(' ')[2]];}));
const run=promisify(execFile),requests=new Map();
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function exactHuman(path){
 if(!gitTree.has(path))throw Error('not a tracked human asset '+path);
 if(!requests.has(path))requests.set(path,(async()=>{
   const wanted=gitTree.get(path),disk=join(cache,path.slice('assets/human/'.length));let b;
   try{b=await readFile(disk);if(gitHash(b)===wanted)return b;}catch{}
   try{b=await readFile(path);if(gitHash(b)===wanted)return b;}catch{}
   if(process.env.NN_HUMAN_DEPLOYMENT_ASSETS==='1')try{const r=await fetch('https://n0ise.art/'+path,{signal:AbortSignal.timeout(15000)});if(r.ok){b=Buffer.from(await r.arrayBuffer());if(gitHash(b)!==wanted)b=null;}else b=null;}catch{b=null;}
   if(!b||gitHash(b)!==wanted){const r=await run('git',['show','HEAD:'+path],{encoding:'buffer',maxBuffer:24*1024*1024});b=r.stdout;if(gitHash(b)!==wanted)throw Error('asset hash mismatch '+path);}
   await mkdir(dirname(disk),{recursive:true});await writeFile(disk,b);return b;
 })());
 return requests.get(path);
}
const s=createServer(async(q,r)=>{const f=decodeURIComponent(q.url.split('?')[0]);try{
 if(f==='/')return r.setHeader('Content-Type','text/html').end('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;overflow:hidden;font-family:Arial,sans-serif}canvas{position:fixed;inset:0;width:100%;height:100%}</style></head><body><script type="module" src="./entry.js"></script></body></html>');
 if(f==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);
 if(f==='/ui/account.js')return r.setHeader('Content-Type','text/javascript').end('export function onAccountChange(fn){fn(null);return ()=>{}}');
 const mime=f.endsWith('.json')?'application/json':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':/\.jpe?g$/i.test(f)?'image/jpeg':'application/octet-stream';
 if(f.startsWith('/assets/human/')&&!f.includes('..')){r.setHeader('Content-Type',mime);return r.end(await exactHuman(f.slice(1)));}
 if(f.startsWith('/neural/')&&!f.includes('..')){r.setHeader('Content-Type',mime);return r.end(await readFile('assets'+f));}
 r.writeHead(404).end();
}catch(e){console.error('asset',f,String(e.message).slice(0,200));r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));
const b=await browser({software:true,w:390,h:844});
function clear(q){assert.ok(q.ward,'wardrobe closed');assert.ok(q.box[0]>=-1&&q.box[1]>=-1&&q.box[2]<=391&&q.box[3]<q.ward[1]-4,'body overlaps '+JSON.stringify(q.box));}
try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof openGuest==="function"');
 const guest=await p.eval('return openGuest()');assert.deepEqual(guest.humans,['human']);assert.equal(guest.id,'human');assert.equal(guest.nonhuman,true);assert.equal(guest.link,'character.html');clear(guest);await p.shot('/tmp/nn-human-reference-guest.jpg');console.log('guest passed',guest.box);
 const own=await p.eval('return await createSaved()');clear(own);assert.deepEqual(own.humans,['mine']);assert.equal(own.oldCanonical,'mine');assert.equal(own.id,'mine');assert.ok(own.rawEqual&&own.ready&&own.valid.ok);assert.ok(own.skinned.includes('Body'),'real body missing '+JSON.stringify(own.skinned));assert.ok(own.clothes.length>=2,'actual outfit missing '+JSON.stringify(own.clothes));assert.equal(own.wire.top.color,own.top.color);assert.equal(own.wire.bottom.style,own.bottom.style);await p.shot('/tmp/nn-human-saved-character.jpg');console.log('saved',JSON.stringify(own));
 const other=await p.eval('return await selectOther()');assert.equal(other.id,'whale');const again=await p.eval('return await backToHuman()');clear(again);assert.equal(again.id,'mine');assert.ok(again.ready);await p.shot('/tmp/nn-human-reselected.jpg');console.log('reselected',again.box);
 assert.ok(!p.errors.some(e=>!/404/.test(e)),p.errors.join('\n'));console.log('PASS: actual Character Builder export, one human choice, real skinned body + outfit, nonhuman swap, saved selection and open viewport');
} finally {await b.close();s.close();}
