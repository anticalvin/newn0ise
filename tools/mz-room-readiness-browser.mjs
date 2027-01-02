// Native GLTF loading plus real GeoWorld startup curtain and Homes lift lifecycle.
// Only the surveyed suite and a minimal host are loaded, not country streaming.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {browser} from './neural-net-play.mjs';
const roof=await fs.readFile('data/world/za/capetown/t_-2_4.json'),chapter=await fs.readFile('data/world/za/johannesburg/t_-3_-6.json');
const fixture=`
import * as THREE from 'three';
import {GeoWorld} from './projects/templates/open-world/manager.js';
import {Homes} from './projects/templates/open-world/homes.js';
import {Indoors} from './projects/templates/open-world/indoors.js';
import {Kit} from './projects/templates/open-world/stage.js';
import {frontages} from './projects/templates/open-world/yards.js';
import {CHAPTER_HOME,ownedStoryHouse} from './projects/templates/open-world/chapter-one.js';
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
window.fresh=async()=>{const room=suite(w);w.home=room;group.add(room.group);w.startupPending={apartment:null,storyHome:false,started:0};w.curtain(true,'Preparing your apartment');const promise=w.waitStartup();await sleep(700);const before={...summary(room),covered:!!w.veil,inputGate:!!w.startupPending};while(roomAssetStatus(room).ready===false)await sleep(50);await sleep(120);const waitingDraw=!!w.veil;render(room);await promise;const after={...summary(room),covered:!!w.veil,inputGate:!!w.startupPending,...render(room)};window.current=room;await sleep(1000);return {before,after,waitingDraw};};
window.revisit=async()=>{window.current.dispose();const L={key:'capetown',h,x:h.x,z:h.z,y:0,angle:h.yaw,returnTo:{x:h.x,z:h.z},lobby:true,group:new THREE.Group(),front:{}};w.home=L;
const homes=Object.assign(Object.create(Homes.prototype),{w,L,open:0,ride:{t:4},kit:{ok:true},host:{},move(){},panel:{write(){}},inside:{write(){}},leaves:[],welcome:{upstairs(){}},stand(){}});// Skip optional detached-room shader prewarm on the software-only test host; the actual new room is rendered after the lift.
 w.a.renderer={};homes.prepare(homes.ride);w.a.renderer=renderer;const room=homes.ride.next;homes.update(.016);const before={...summary(room),lobby:w.home===L,sent:!!homes.ride.sent};const end=performance.now()+ROOM_ASSET_LIMIT+2000;while(w.home===L&&performance.now()<end){homes.update(.016);await sleep(50);}await sleep(120);const waitingDraw=!!w.veil;render(room);while(w.startupPending)await sleep(50);const after={...summary(room),lobby:w.home===L,...render(room)};window.current=room;return {before,after,waitingDraw};};
window.timeout=async()=>{window.current.dispose();const room=suite(w);w.home=room;group.add(room.group);room.assets.started-=ROOM_ASSET_LIMIT;w.startupPending={apartment:null,storyHome:false,started:0};const p=w.waitStartup();await sleep(120);render(room);await p;const before=summary(room);await sleep(2000);const after=summary(room);return {before,after,covered:!!w.veil,inputGate:!!w.startupPending};};
window.owned=async()=>{
 window.current?.dispose();w.home?.dispose?.();w.home=null;w.regionKey='johannesburg';w.origin={x:-3000,z:-6000};
 const d=await(await fetch('/chapter.json')).json(),H=new HeightField(d),b=d.buildings.find(b=>b.id===CHAPTER_HOME.id);
 w.tiles=new Map([[CHAPTER_HOME.tile,{ox:-3000,oz:-6000,data:d,lots:frontages(d,false)}]]);
 w.bi={byTile:new Map([[CHAPTER_HOME.tile,[{b,tile:CHAPTER_HOME.tile}]]]),inside:()=>false};w.frame={};
 w.heightAt=w.groundAt=(x,z)=>H.at(x+3000,z+6000);w.homes={kit:new Kit(location.origin+'/data/world/za/','rooms'),cut(){},uncut(){}};
 Object.assign(w.a,{renderer,env:{day:1,p:{time:12},set(){}},input:{releaseWalk(){},geoLabels(){return {secondary:'E'};}}});
 w.life={data:{me:{}},daily:{me:{nights:0},goods:{d:{clock:0}}},dens:{at:()=>null}};
 w.indoors=new Indoors(w);Object.assign(w.indoors,{slab(){},staff(){},unstaff(){}});
 const I=ownedStoryHouse(w);if(!I)throw Error('mapped safehouse missing');w.indoors.deeds.list.push({k:w.indoors.deeds.key(I),n:'Owned fixture home',p:25000});if(!w.indoors.deeds.owns(I))throw Error('fixture deed not recognized');
 const p=w.indoors.enter(I);await sleep(2800);const before={covered:!!w.veil,inputGate:!!w.startupPending,noRoom:!w.home};
 const end=performance.now()+18000;while(!w.home&&performance.now()<end)await sleep(50);if(!w.home)throw Error('room did not compose');
 const h=w.home;await sleep(150);
 const mid={covered:!!w.veil,inputGate:!!w.startupPending,models:h.room.list.filter(q=>!q[0].startsWith('=')).length,boxes:h.room.list.filter(q=>q[0].startsWith('=')).length,attached:h.group.parent===group,full:w.indoors.furn.ok,fallback:h.furnFallback};
 const gl=render(h);await p;return {before,mid,after:{covered:!!w.veil,inputGate:!!w.startupPending,...gl,models:h.room.list.filter(q=>!q[0].startsWith('=')).length}};
};
window.flat=async(city)=>{
 if(w.home?.room)w.home.room.dispose();else w.home?.dispose?.();w.home=null;w.indoors.H=null;w.regionKey=city;const spec=HOMES[city];w.origin={x:spec.x,z:spec.z};
 const homes=Object.assign(Object.create(Homes.prototype),{w,L:{y:20},kit:w.indoors.kit,cut(){}});
 w.indoors.furn=new Kit(location.origin+'/data/world/za/','home');w.indoors.asked=null;w.indoors.sorts={};
 const h=homes.flat(spec);w.home=h;w.group.add(h.group);const p=w.coverRoomReveal(h);await sleep(800);
 const before={covered:!!w.veil,pending:roomAssetStatus(h).pending,extra:!!h.extra};
 while(!roomAssetStatus(h).ready)await sleep(50);await sleep(120);const mid={covered:!!w.veil,extra:!!h.extra,group:h.group.children.length,loaded:roomAssetStatus(h).loaded};const gl=render(h);await p;
 return {before,mid,after:{covered:!!w.veil,...gl}};
};window.ready=true;
`;
const JS=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const server=createServer(async(q,r)=>{const p=q.url.split('?')[0];if(p==='/fixture.js')return r.setHeader('content-type','text/javascript').end(JS.outputFiles[0].contents);if(p==='/fixture.json')return r.end(roof);if(p==='/chapter.json')return r.end(chapter);if(/^\/data\/world\/za\/(home|rooms)\.(bin|json)$/.test(p)){if(p.endsWith('/home.bin'))await new Promise(r=>setTimeout(r,3600));return r.end(await fs.readFile('.'+p));}if(p.startsWith('/assets/')&&!p.includes('..')){try{if(p.endsWith('/01-lus-chaise.glb'))await new Promise(r=>setTimeout(r,1800));const b=await fs.readFile('.'+p);return r.setHeader('cache-control','no-store').end(b);}catch{r.statusCode=404;return r.end('Asset not in fixture');}}r.end('<!doctype html><script type="module" src="/fixture.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:640,h:400});
const bounded=async(p,what,ms=90000)=>{let timer;try{return await Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Native fixture timed out: '+what)),ms))]);}finally{clearTimeout(timer);}};
try{const p=await bounded(B.page('http://127.0.0.1:'+server.address().port,'window.ready'),'browser boot');const run=(expr)=>bounded(p.eval(expr),expr);if(!process.env.ONLY_OWNED){const fresh=await run('return await fresh()');console.log('fresh',fresh);assert(fresh.before.pending>0&&fresh.before.covered&&fresh.before.inputGate);assert.equal(fresh.after.pending,0);assert.equal(fresh.after.failed,0);assert.equal(fresh.after.fallback,0);assert.equal(fresh.after.loaded,fresh.after.total);assert(!fresh.after.covered&&!fresh.after.inputGate);assert(fresh.waitingDraw);assert.equal(fresh.after.gl,0);await bounded(p.shot('/tmp/n0-room-ready-fresh.jpg'),'fresh screenshot');const revisit=await run('return await revisit()');console.log('revisit',revisit);assert(revisit.before.pending>0&&revisit.before.lobby&&!revisit.before.sent);assert.equal(revisit.after.loaded,revisit.after.total);assert.equal(revisit.after.fallback,0);assert(!revisit.after.lobby);assert(revisit.waitingDraw);assert.equal(revisit.after.gl,0);await bounded(p.shot('/tmp/n0-room-ready-revisit.jpg'),'revisit screenshot');const expiry=await run('return await timeout()');console.log('expiry',expiry);assert(expiry.before.timedOut&&!expiry.covered&&!expiry.inputGate);assert.deepEqual(expiry.before,expiry.after);}const owned=await run('return await owned()');console.log('owned',owned);assert(owned.before.covered&&owned.before.inputGate&&owned.before.noRoom);assert(owned.mid.covered&&owned.mid.inputGate&&owned.mid.full&&!owned.mid.fallback&&owned.mid.attached&&owned.mid.models>0&&owned.mid.boxes>0);assert(!owned.after.covered&&!owned.after.inputGate&&owned.after.models===owned.mid.models&&owned.after.gl===0);for(const city of ['johannesburg','durban']){const flat=await run('return await flat('+JSON.stringify(city)+')');console.log(city,flat);assert(flat.before.covered&&flat.before.pending===1&&!flat.before.extra);assert(flat.mid.covered&&flat.mid.extra&&flat.mid.loaded===1&&flat.mid.group>=2);assert(!flat.after.covered&&flat.after.gl===0);}assert.equal(p.errors.length,0,p.errors.join('\n'));console.log('PASS native owned and fixed flat composition, render readiness, and curtain lifecycle');}finally{await B.close();server.close();}
