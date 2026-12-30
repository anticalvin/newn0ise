// Actual authored Realms, real Game.touch/use and native catalogue UI. The
// fixture fixes the player positions/camera for matched render evidence;
// it does not simulate multiplayer or send any real message.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile,mkdir} from 'node:fs/promises';import assert from 'node:assert/strict';
const dir=process.argv[2]||'/tmp/nn-gallery';await mkdir(dir,{recursive:true});
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {Game} from './projects/templates/neural-net/game.js';
import {Hud} from './projects/templates/neural-net/hud.js';
import {ArchiveBook} from './projects/templates/neural-net/gallery.js';
import {world} from './projects/templates/neural-net/data.js';
import {memory} from './projects/templates/neural-net/net.js';
const n=()=>{},renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(900,620);document.body.append(renderer.domElement);const realms=new Realms({renderer}),paint=new Paint(renderer);paint.size(900,620);const camera=new THREE.PerspectiveCamera(65,900/620,.1,650);
const g=window.g=Object.assign(Object.create(Game.prototype),{realms,places:{},sector:'archive',time:1,opt:{},phase:'in',net:{send:m=>{g.last=m}},keys:new Set(),pos:new THREE.Vector3(),vel:new THREE.Vector3(),world:{echoes:[],whole:false},mine:{items:[],seen:[],wins:0,losses:0},roster:[],snaps:[],seat:null,armed:false,night:{see:n},me:{name:'Visitor',avatar:'human',tint:'#ffffff'},sound:{play:n,vol:{}},say:n,busy:()=>false,together:()=>false,depart:m=>{g.last=m;},gallery:new ArchiveBook(memory,world,'gallery-fixture')});g.hud=new Hud(g);
window.setup=async(id)=>{await realms.open(id,[g.sector]);g.sector=id;const P=g.P();g.hud.sector(id,1);g.hud.where.hidden=false;g.hud.line.hidden=false;if(id==='archive')P.hang(g.gallery.frames());if(id==='memory')P.gardenTending(g.gallery.tended.length);P.world.step();return {id,frames:P.hung?.length||0,markers:P.tendedGroup?.children.length||0,tri:P.film.counts.triangles};};
window.view=(x,y,z,tx,ty,tz)=>{const P=g.P();camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);P.update(.016,1,{camera,tall:620,p:new THREE.Vector3(x,0,z)});paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,camera);};
window.useAt=(x,z)=>{const P=g.P();g.pos.set(x,P.floor(x,z,1.4),z);g.touch(world(g.sector),P);const h=g.hint;g.use();return h;};
window.loaded=()=>g.P().hung?.filter(h=>h.pic).length&&g.P().hung.filter(h=>h.pic).every(h=>h.q.material.map?.image?.complete!==false);
window.book=()=>({kept:g.gallery.kept.map(x=>x.key),tended:g.gallery.tended,markers:g.P().tendedGroup?.children.length||0,reloaded:new ArchiveBook(memory,world,'gallery-fixture').tended});
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<!doctype html><style>body{margin:0;background:#10151a}canvas{display:block}</style><script type="module" src="/entry.js"></script>');if(f==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+|assets\/neural\/atlas\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':f.endsWith('.webp')?'image/webp':'text/javascript');r.end(await readFile(f.startsWith('/assets/')?'.'+f:'assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:900,h:620});
try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,"typeof setup==='function'");let info=await p.eval('return await setup("archive")');assert.equal(info.id,'archive');assert.equal(info.frames,12);
 // Wait for genuine reference textures; draw exact frame wall.
 await p.until('loaded()',30000);await p.eval('view(-6.5,1.65,24.5,-10.6,2.3,24.5)');await p.shot(dir+'/archive-frame.jpg');
 const h=await p.eval('return useAt(-9.2,24.5)');assert.equal(h.kind,'gallery');assert.match(h.label,/Inspect Sulphur Street/);
 assert.match(await p.eval("return document.querySelector('.nn-gallery-panel').textContent"),/AUTHORED REFERENCE/);
 await p.shot(dir+'/archive-inspect.jpg');
 await p.eval("[...document.querySelectorAll('.nn-gallery-panel button')].find(x=>x.textContent==='Keep in collection').click()");assert.equal((await p.eval('return book()')).kept[0],'reference:street');
 await p.eval('g.hud.dial(false)');const desk=await p.eval('return useAt(-2.35,23)');assert.equal(desk.id,'catalogue');assert.match(await p.eval("return document.querySelector('.nn-gallery-panel').textContent"),/1 \/ 6 kept/);
 await p.shot(dir+'/archive-catalogue.jpg');await p.eval('g.hud.dial(false)');
 info=await p.eval('return await setup("memory")');assert.equal(info.markers,0);await p.eval('view(0,2.5,10,0,.3,0)');await p.shot(dir+'/garden-before.jpg');
 const plant=await p.eval('return useAt(0,0)');assert.equal(plant.id,'plant');await p.eval("[...document.querySelectorAll('.nn-gallery-panel button')].find(x=>x.textContent==='Tend this memory').click()");
 const state=await p.eval('return book()');assert.equal(state.markers,1);assert.deepEqual(state.tended,['reference:street']);assert.deepEqual(state.reloaded,state.tended);
 await p.shot(dir+'/garden-tend.jpg');await p.eval('g.hud.dial(false);view(0,2.5,10,0,.3,0)');await p.shot(dir+'/garden-after.jpg');
 await p.eval('g.P().gardenTending(1)');assert.equal((await p.eval('return book()')).markers,1);
 assert.deepEqual(p.errors.filter(x=>!/404/.test(x)),[]);console.log('actual Archive frame texture, physical inspect/catalogue, kept reference, Memory Garden tender and persistent matched visual marker passed',state);
}finally{await b.close();await new Promise(r=>s.close(r));}
