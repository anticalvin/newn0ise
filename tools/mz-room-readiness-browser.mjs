// Native GLTF loading plus real GeoWorld startup curtain and Homes lift lifecycle.
// Only the surveyed suite and a minimal host are loaded, not country streaming.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {browser} from './neural-net-play.mjs';
const roof=await fs.readFile('data/world/za/capetown/t_-2_4.json');
const fixture=`
import * as THREE from 'three';
import {GeoWorld} from './projects/templates/open-world/manager.js';
import {Homes} from './projects/templates/open-world/homes.js';
import {HOMES} from './projects/templates/open-world/homeplan.js';
import {suite} from './projects/templates/open-world/penthouse.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {RoomAssets,ROOM_ASSET_LIMIT,roomAssetStatus} from './projects/templates/open-world/room-readiness.js';
const roof=await(await fetch('/fixture.json')).json(),hf=new HeightField(roof);
const scene=new THREE.Scene(),group=new THREE.Group(),renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true}),camera=new THREE.PerspectiveCamera(57,1.6,.035,1000);renderer.setSize(640,400);document.body.append(renderer.domElement);scene.add(group,new THREE.HemisphereLight(0xe1eaff,0x7f6c58,2));
const h=HOMES.capetown,messages=[],w=Object.assign(Object.create(GeoWorld.prototype),{a:{session:{has:()=>true},bchars:{on:false},input:{releaseWalk(){}},renderer,scene,camera,cam:{},env:{day:1}},ready:true,regionKey:'capetown',tiles:new Map([['-2_4',{hf,data:roof}]]),origin:{x:-1000,z:4000},walker:{x:h.x,z:h.z,y:0},group,life:{},shell:{fade(fn){setTimeout(fn,100);}},hud:{querySelector:()=>({})},tour:{mode:null},say(s){messages.push(s);},focus(){return this.walker;}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function render(room){room.group.updateMatrixWorld(true);camera.position.copy(room.group.localToWorld(new THREE.Vector3(-.8,1.65,-3)));camera.lookAt(room.group.localToWorld(new THREE.Vector3(-3.3,1.5,3)));renderer.render(scene,camera);return {draws:renderer.info.render.calls,gl:renderer.getContext().getError()};}
function summary(room){const props=room.group.getObjectByName('Suite furnishings');let fallback=0;props.traverse(o=>{if(o.name.startsWith('Roof fallback'))fallback++;});return {...roomAssetStatus(room),fallback,props:props.children.length};}
window.fresh=async()=>{const room=suite(w);w.home=room;group.add(room.group);w.startupPending={apartment:null,storyHome:false,started:0};w.curtain(true,'Preparing your apartment');const promise=w.waitStartup();await sleep(700);const before={...summary(room),covered:!!w.veil,inputGate:!!w.startupPending};await promise;const after={...summary(room),covered:!!w.veil,inputGate:!!w.startupPending,...render(room)};window.current=room;await sleep(1000);return {before,after};};
window.revisit=async()=>{window.current.dispose();const L={key:'capetown',h,x:h.x,z:h.z,y:0,angle:h.yaw,returnTo:{x:h.x,z:h.z},lobby:true,group:new THREE.Group(),front:{}};w.home=L;
const homes=Object.assign(Object.create(Homes.prototype),{w,L,open:0,ride:{t:4},kit:{ok:true},host:{},move(){},panel:{write(){}},inside:{write(){}},leaves:[],welcome:{upstairs(){}},stand(){}});// Skip optional detached-room shader prewarm on the software-only test host; the actual new room is rendered after the lift.
 w.a.renderer={};homes.prepare(homes.ride);const room=homes.ride.next;homes.update(.016);const before={...summary(room),lobby:w.home===L,sent:!!homes.ride.sent};const end=performance.now()+ROOM_ASSET_LIMIT+2000;while(w.home===L&&performance.now()<end){homes.update(.016);await sleep(50);}const after={...summary(room),lobby:w.home===L,...render(room)};window.current=room;return {before,after};};
window.timeout=async()=>{window.current.dispose();const room=suite(w);w.home=room;group.add(room.group);room.assets.started-=ROOM_ASSET_LIMIT;w.startupPending={apartment:null,storyHome:false,started:0};const p=w.waitStartup();await p;const before=summary(room);await sleep(2000);const after=summary(room);return {before,after,covered:!!w.veil,inputGate:!!w.startupPending};};window.ready=true;
`;
const JS=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const server=createServer(async(q,r)=>{const p=q.url.split('?')[0];if(p==='/fixture.js')return r.setHeader('content-type','text/javascript').end(JS.outputFiles[0].contents);if(p==='/fixture.json')return r.end(roof);if(p.startsWith('/assets/')&&!p.includes('..')){try{if(p.endsWith('/01-lus-chaise.glb'))await new Promise(r=>setTimeout(r,1800));const b=await fs.readFile('.'+p);return r.setHeader('cache-control','no-store').end(b);}catch{r.statusCode=404;return r.end('Asset not in fixture');}}r.end('<!doctype html><script type="module" src="/fixture.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:640,h:400});
try{const p=await B.page('http://127.0.0.1:'+server.address().port,'window.ready');const fresh=await p.eval('return await fresh()');console.log('fresh',fresh);assert(fresh.before.pending>0&&fresh.before.covered&&fresh.before.inputGate);assert.equal(fresh.after.pending,0);assert.equal(fresh.after.failed,0);assert.equal(fresh.after.fallback,0);assert.equal(fresh.after.loaded,fresh.after.total);assert(!fresh.after.covered&&!fresh.after.inputGate);assert.equal(fresh.after.gl,0);await p.shot('/tmp/n0-room-ready-fresh.jpg');const revisit=await p.eval('return await revisit()');console.log('revisit',revisit);assert(revisit.before.pending>0&&revisit.before.lobby&&!revisit.before.sent);assert.equal(revisit.after.loaded,revisit.after.total);assert.equal(revisit.after.fallback,0);assert(!revisit.after.lobby);assert.equal(revisit.after.gl,0);await p.shot('/tmp/n0-room-ready-revisit.jpg');const expiry=await p.eval('return await timeout()');console.log('expiry',expiry);assert(expiry.before.timedOut&&!expiry.covered&&!expiry.inputGate);assert.deepEqual(expiry.before,expiry.after);assert.equal(p.errors.length,0,p.errors.join('\n'));console.log('PASS native suite assets, fresh startup, revisited lift and stable timeout fallback');}finally{await B.close();server.close();}
