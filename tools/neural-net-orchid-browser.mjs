// Real source Game.use + Hud.orchid, original apartment Film/Rapier geometry,
// real Workshop IndexedDB + private compile. Two viewport sizes, local only.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Game} from './projects/templates/neural-net/game.js';
import {Hud} from './projects/templates/neural-net/hud.js';
import {HUD_STYLE} from './projects/templates/neural-net/hud-style.js';
import {WorkshopStore} from './projects/templates/neural-net/workshop.js';
import {resolve} from './projects/templates/neural-net/worlds.js';
import {Paint} from './projects/templates/neural-net/paint.js';
const noop=()=>{}, root=document.createElement('div');root.className='nn';const style=document.createElement('style');style.textContent=HUD_STYLE;root.append(style);document.body.append(root);
const g=window.g=Object.assign(Object.create(Game.prototype),{phase:'in',sector:'home:fixture123',time:2,opt:{calm:true},keys:new Set(),vel:new THREE.Vector3(),pos:new THREE.Vector3(-1.9,0,2.2),me:{name:'Fixture',avatar:'human',tint:'#efe3c2'},mine:{home:'fixture123',items:[]},rooms:new Map([['fixture123',{mine:true,things:[{p:'crystal2',x:2,y:0,z:3,r:0,s:.5}]}]]),looks:new Map(),snaps:[],bodies:new Map(),world:{},roster:[],sound:{play:noop,vol:{}},net:{send:noop,close:noop},night:{see:noop},workshop:new WorkshopStore(),where:null,arr:null,link:null});
const hud=g.hud=Object.assign(Object.create(Hud.prototype),{g,root,ask:noop,lineState:noop,talk:noop,note:noop,arrange:()=>{window.arranged=true;}});
let renderer,cam,paint,P;
window.buildApartment=async()=>{
 renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(innerWidth,innerHeight);document.body.insertBefore(renderer.domElement,root);
 g.realms=new Realms({renderer});cam=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,800);paint=new Paint(renderer);paint.size(innerWidth,innerHeight);P=await g.realms.open(g.sector);P.world.step();
 g.pos.y=P.floor(g.pos.x,g.pos.z,1.4);cam.position.set(-1.75,1.7,2.65);cam.lookAt(-4.4,1.26,2.2);
 for(let i=0;i<12;i++)P.update(.016,1+i*.016,{camera:cam,tall:innerHeight,p:g.pos});
 paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,cam);
 return {floor:g.pos.y,tri:P.film.counts.triangles,screen:P.glass.list.some(q=>q.s.what==='orchid'&&q.s.drawn),terminal:P.w.things.desk.act};
};
window.openTerminal=(near=true)=>{g.pos.x=near?-1.9:1.6;g.pos.z=near?2.2:5;const w=resolve(g.sector);g.touch(w,P||{made:true,local:[]});if(g.hint?.id==='desk')g.use();return {hint:g.hint?.id,open:!!hud.dialEl};};
window.house=()=>JSON.stringify([...g.rooms]);
window.preparePreview=async()=>{const draft=g.workshopUIState.draft;const q=await g.prepareWorkshop(draft);const p=g.realms.get(q.id);return {id:q.id,tri:p.film.counts.triangles,workshop:p.w.workshop,shape:p.w.spec().things.at(-1)?.shape};};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<style>body{margin:0;background:#161822}</style><script type="module" src="./orchid.bundle.js"></script>');if(f==='/orchid.bundle.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port;
for(const [label,w,h] of [['desktop',1280,800],['phone',390,844]].filter(([mode])=>!process.argv.includes('--phone')&&!process.argv.includes('--desktop')||process.argv.includes('--'+mode))){
 const b=await browser({software:true,w,h});try{
  const p=await b.page(url,'typeof openTerminal==="function"');
  if(label==='desktop'){const q=await p.eval('return await buildApartment()');console.log('actual apartment',q);assert.ok(q.tri>100000&&q.screen&&q.terminal==='orchid');await p.shot('/tmp/nn-orchid-apartment.jpg');}
  const before=await p.eval('return house()');assert.equal((await p.eval('return openTerminal(false)')).open,false);
  assert.deepEqual(await p.eval('return openTerminal(true)'),{hint:'desk',open:true});await p.shot('/tmp/nn-orchid-'+label+'.jpg');
  const geometry=await p.eval(`const q=document.querySelector('.orchid-shell'),r=q.getBoundingClientRect(),a=q.querySelector('.orchid-main');return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,main:a.clientWidth,scroll:a.scrollWidth,links:[...q.querySelectorAll('a')].map(n=>[n.getAttribute('href'),n.target])}`);
  assert.ok(geometry.left>=0&&geometry.right<=w+.5&&geometry.top>=0&&geometry.bottom<=h+.5);assert.ok(geometry.scroll<=geometry.main+1);assert.deepEqual(geometry.links,[['/core.html','_blank'],['/3d.html','_blank']]);
  const click=t=>p.eval(`const e=[...document.querySelectorAll('.orchid-shell button')].find(n=>n.textContent===${JSON.stringify(t)}&&!n.disabled);if(!e)throw Error('Missing '+${JSON.stringify(t)});e.click()`);
  await click('Open notebook');await click('New world');await click('Add torus');
  await p.eval(`const i=[...document.querySelectorAll('.nn-workshop input')].find(i=>i.parentNode.textContent==='World name');i.value='Orchid orbit';i.dispatchEvent(new Event('change'))`);
  await p.shot('/tmp/nn-orchid-notebook-'+label+'.jpg');
  if(label==='desktop'){const q=await p.eval('return await preparePreview()');assert.ok(q.workshop&&q.id.startsWith('private:')&&q.tri>0&&q.shape==='torus');console.log('actual compiled preview',q);await click('Save notebook');await p.until(`document.querySelector('.ws-status')?.textContent.includes('Saved on')`,60000);assert.equal((await p.eval('return await g.workshop.list()'))[0].name,'Orchid orbit');}
  await click('Review this notebook');await p.until(`[...document.querySelectorAll('.nn-creator-worlds button')].some(b=>b.textContent==='Submit revision for review')`);assert.ok(await p.eval(`return [...document.querySelectorAll('.nn-creator-worlds button')].find(b=>b.textContent==='Submit revision for review').disabled`));
  await click('Power off');assert.equal(await p.eval('return !!g.hud.dialEl'),false);assert.equal(await p.eval('return house()'),before);assert.equal(await p.eval('return g.sector'),'home:fixture123');
  await p.eval('openTerminal(true)');await click('Open notebook');assert.equal(await p.eval('return g.workshopUIState.draft.name'),'Orchid orbit');
  await click('Workspace');await click('Arrange the rooms');assert.equal(await p.eval('return window.arranged'),true);assert.equal(await p.eval('return !!g.hud.dialEl'),false);assert.equal(await p.eval('return house()'),before);
  console.log('PASS',label,geometry);
 }finally{await b.close();}
}
s.close();
