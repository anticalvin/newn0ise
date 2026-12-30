// Real Film worlds, Rapier entry/exit geometry, local residence transitions and durable furnishing.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {ResidenceStore} from './projects/templates/neural-net/residences.js';
import {residenceUI} from './projects/templates/neural-net/residence-ui.js';
import {Game} from './projects/templates/neural-net/game.js';
import {Paint} from './projects/templates/neural-net/paint.js';
const noop=()=>{}, renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(640,480);document.body.append(renderer.domElement);const realms=new Realms({renderer}),cam=new THREE.PerspectiveCamera(65,640/480,.1,650);renderer.setClearColor('#372a30');const paint=new Paint(renderer);paint.size(640,480);
const g=window.g=Object.assign(Object.create(Game.prototype),{realms,places:{},residences:new ResidenceStore(),sector:'street',time:1,opt:{},net:{close:noop},keys:new Set(),vel:new THREE.Vector3(),looks:new Map(),rooms:new Map(),mine:{home:'fixture'},sound:{vol:{},play:noop},me:{avatar:'human',name:'fixture',tint:'#ffffff'},hud:{dial:noop,side:noop,talk:noop,lineState:noop,note:noop,arrange:noop},hear(m){if(m.k==='welcome'){this.sector=m.sector;this.switching=false;this.id=m.id;if(this.privateWorld?.residence){const q=this.privateWorld.contents;this.rooms.set(this.roomKey(),{mine:true,rev:q.rev,things:q.things});this.P().furnish(q.things);}}}});
window.visit=async id=>{await g.visitResidence(id);g.net.step(.075);const P=g.P();P.world.step();cam.position.set(0,1.75,3.6);cam.lookAt(0,1.45,-12);P.update(.016,1,{camera:cam,tall:480,p:new THREE.Vector3(0,0,3.6)});paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,cam);const ray=(x,y,z,dist)=>P.ray({x,y,z},{x:0,y:0,z:-1},dist)?.d??null;return {sector:g.sector,online:g.net.online,tri:P.film.counts.triangles,sea:P.film.sea,entry:ray(0,1.6,5.2,1.4),wall:ray(-4,1.6,5.2,1.4),floor:P.floor(0,3.1,1.4),seats:Object.entries(P.w.things).filter(([,t])=>t.seat).map(([id,t])=>{const [x,z]=t.at,[sx,sz]=t.standAt,h=P.ray({x,y:2.2,z},{x:0,y:-1,z:0},3),near=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>P.ray({x:sx,y:.92,z:sz},{x:dx,y:0,z:dz},.32)?.d??null);return {id,top:h?2.2-h.d:null,stand:near};})};};
window.view=(x,y,z,ax,ay,az)=>{const P=g.P();cam.position.set(x,y,z);cam.lookAt(ax,ay,az);P.update(.016,1,{camera:cam,tall:480,p:new THREE.Vector3(x,0,z)});paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,cam);};
window.decorate=async id=>{const I=g.rooms.get(g.roomKey());I.things=[...I.things,{p:id,x:1.2,y:0,z:-2,r:0,s:.65}];g.keepRoom(I);await Promise.all(g.P().set.children.map(c=>c.ready));return {rev:I.rev,things:I.things.length,models:g.P().set.children.length};};
window.reopen=()=>{g.returnFromWorkshop();g.net.step(.075);return g.sector;};
window.showMenu=()=>residenceUI(g,document.getElementById('menu'));
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<main id="menu"></main><script type="module" src="./realms.js"></script>');if(f==='/realms.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:640,h:480});
const assertHouse=q=>{assert.match(q.sector,/^private:residence:/);assert.equal(q.online,false);assert.ok(q.tri>100000);assert.equal(q.entry,null,'entry opening obstructed');assert.ok(q.wall>0&&q.wall<1.4,'exterior wall missing');assert.ok(Math.abs(q.floor-.06)<.025,'floor height '+q.floor);assert.ok(q.seats.length>=11);for(const t of q.seats){assert.ok(t.top>.36&&t.top<.76,'seat surface '+JSON.stringify(t));assert.ok(t.stand.every(x=>x===null),'stand blocked '+JSON.stringify(t));}};

try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof visit==="function"');
 const legacy={format:1,primary:'tide',properties:{ridge:{rev:3,things:[{p:'crystal2',x:2,y:0,z:-2,r:0,s:.8}]},tide:{rev:7,things:[{p:'candle',x:4,y:0,z:-2,r:0,s:1}]}}},raw=JSON.stringify(legacy);
 await p.eval(`localStorage.setItem('n0.neural-residences.v1',${JSON.stringify(raw)})`);
 const A=await p.eval('return await visit("ring")');assert.equal(await p.eval("return localStorage.getItem('n0.neural-residences.v1')"),raw);assertHouse(A);console.log('Ring House',A.tri,A.seats.length);
 await p.eval('view(-3.9,1.68,-3.72,-4.25,1.43,1.15)');await p.shot('/tmp/nn-ridge-timber-ring.jpg');
 await p.eval('view(-1.35,1.67,-2.75,-4.4,1.43,1.5)');await p.shot('/tmp/nn-ridge-ring-lattice.jpg');
 await p.eval('view(-4.3,1.6,3.65,-4.25,1.45,-1.0)');await p.shot('/tmp/nn-ridge-ring-reverse.jpg');
 await p.eval('view(-2.18,1.6,-1.62,-2.88,1.65,-.15)');await p.shot('/tmp/nn-ridge-lattice-detail.jpg');
 const probe=await p.eval(`const P=g.P();const ray=(x,y)=>P.ray({x,y,z:-.57},{x:0,y:0,z:1},.8)?.d??null;return [ray(-4.25,1.4),ray(-2.8,1.37)]`);assert.equal(probe[0],null);assert.ok(probe[1]!==null);
 const x=await p.eval('return await decorate("crystal2")');assert.deepEqual(x,{rev:1,things:1,models:1});assert.equal(await p.eval('return reopen()'),'street');const saved=await p.eval("return g.residences.read()");assert.equal(saved.primary,'tide');assert.deepEqual(saved.properties.ridge,legacy.properties.ridge);assert.deepEqual(saved.properties.tide,legacy.properties.tide);assert.equal(saved.properties.ring.rev,1);
 await p.eval('showMenu()');assert.ok(await p.eval(`return [...document.querySelectorAll('button')].some(b=>b.textContent==='Visit Ring House')`));await p.eval(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Make primary'&&b.parentNode.textContent.includes('Ring House')).click()`);assert.equal(await p.eval('return g.residences.read().primary'),'ring');
 console.log('PASS: ring and open lattice real painter views, physical aperture/edge, 13 actual seats, private furnishing and return');
}finally{await b.close();s.close();}
