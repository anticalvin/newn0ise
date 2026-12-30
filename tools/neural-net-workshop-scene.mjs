// Actual Game creation lifecycle, filmkit, Rapier and local room. Heavy Core warm-up and HUD are deliberately replaced by a minimal shell.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {newNotebook,WorkshopStore} from './projects/templates/neural-net/workshop.js';
import {Game} from './projects/templates/neural-net/game.js';
const noop=()=>{};
window.probe=async()=>{const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(390,844);document.body.append(renderer.domElement);const realms=new Realms({renderer}),r=newNotebook();r.scene.scene.things.push({shape:'torus',at:[0,0,-2],size:[3,.4,3],material:'limestone'});
const g=Object.assign(Object.create(Game.prototype),{realms,workshop:new WorkshopStore(),sector:'street',time:1,opt:{},net:{close:noop},keys:new Set(),vel:new THREE.Vector3(),looks:new Map(),rooms:new Map(),sound:{vol:{}},me:{avatar:'human',name:'fixture',tint:'#ffffff'},hud:{dial:noop,side:noop,talk:noop,lineState:noop,note:noop},hear(m){if(m.k==='welcome'){this.sector=m.sector;this.switching=false;this.id=m.id;}}});
try{const prepared=await g.prepareWorkshop(r);await g.workshop.save(prepared.r);const P=realms.get(prepared.id);const cam=new THREE.PerspectiveCamera(55,390/844,.1,200);cam.position.set(0,2,7);cam.lookAt(0,0,-2);renderer.render(P.scene,cam);g.visitWorkshop(prepared);g.net.step(.075);const privateResult={sector:g.sector,online:g.net.online,world:g.privateWorld.id};g.returnFromWorkshop();g.net.step(.075);return {saved:(await g.workshop.read(r.id)).name,privateResult,returnSector:g.sector,floor:P.floor(0,0,2),tri:P.film.counts.triangles,scene:P.scene.children.length};}finally{g.net.close();realms.dispose();renderer.dispose();}};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<script type="module" src="./realms.js"></script>');if(f==='/realms.js'){r.setHeader('Content-Type','text/javascript');return r.end(outputFiles[0].contents);}if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js))$/.test(f))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:390,h:844});
try{const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof probe==="function"');const q=await p.eval('return await probe()');assert.equal(q.saved,'A new world');assert.match(q.privateResult.sector,/^private:/);assert.equal(q.privateResult.online,false);assert.equal(q.privateResult.sector,q.privateResult.world);assert.equal(q.returnSector,'street');assert.ok(Math.abs(q.floor)<.001);assert.ok(q.tri>3000&&q.scene>1);console.log('PASS: actual realm, local visit and return',q);}finally{await b.close();s.close();}
