// Native reload + real packed apartment geometry and startup UI. Delayed
// character readiness is a deterministic fixture; no full-world or Human
// asset performance claim. Run with CHROME=/path/to/chromium.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {browser} from './neural-net-play.mjs';
const fixture=`
import * as THREE from 'three';
import {GeoWorld} from './projects/templates/open-world/manager.js';
import {Homes} from './projects/templates/open-world/homes.js';
import {HOMES,toHome} from './projects/templates/open-world/homeplan.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {RegionFrame} from './projects/templates/open-world/georef.js';
import {gameProfile,localWorldOptions,PROFILE} from './ui/mzanzi-state.js';
import {Storage} from './projects/templates/open-world/data.js';
const q=new URLSearchParams(location.search),reload=performance.getEntriesByType('navigation')[0].type==='reload';
sessionStorage.setItem(PROFILE,JSON.stringify({mode:'story',city:'joburg',kind:'sienna',name:'Sienna'}));
const saved={v:1,region:'durban',lat:-29.85,lon:31.04,time:17.5,actors:{durban:[]},car:{x:12,z:20,y:6,yaw:1,cargoId:'11111111-1111-4111-8111-111111111111'},edits:{roads:{}}};
if(!Storage.has())Storage.save(saved);
const manifest=await(await fetch('/manifest.json')).json(),rooms=await(await fetch('/rooms.json')).json(),bytes=await(await fetch('/rooms.bin')).arrayBuffer(),tile=await(await fetch('/tile.json')).json();
const room=HOMES.durban,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,640/420,.06,100);
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(640,420);document.body.append(renderer.domElement);scene.add(new THREE.AmbientLight(0xffffff,1.6));
const local={pos:new THREE.Vector3(2,0,0),root:{visible:true},character:{}},app={player:{pos:new THREE.Vector3(),modelAsset:null},combat:{actors:[local]},session:{has:()=>true},flMats:{},env:{p:{time:16},set(o){Object.assign(this.p,o);}},camera,cam:{},input:{releaseWalk(){}},ui:{brand(){}},bchars:{on:true,range:24,beginStartup(){setTimeout(()=>app.player.modelAsset='builder',500);setTimeout(()=>local.modelAsset='builder',1200);}}};
const w=Object.assign(Object.create(GeoWorld.prototype),{a:app,origin:{x:room.x,z:room.z},group:scene,walker:{},car:{setHue(){},setClass(){},root:{visible:true}},sim:{load(){}},life:{toKerb:()=>true},hud:{querySelector:()=>document.createElement('span')},provider:{getManifest:async()=>manifest,getNational:async()=>({})},wilds:{ensureRoads:async()=>{}},land:{open:async()=>{}},say(text){this.message=text;},drawEdits(){},nightfall(){},leave(){this.ready=false;},heightAt:()=>20,
async setFrame(lat,lon,k){this.regionKey=k||'johannesburg';this.region=manifest.regions[this.regionKey];this.frame=new RegionFrame(this.region.zone,this.region.e0,this.region.n0);Object.assign(this.walker,this.frame.toLocal(lat,lon),{y:20});if(k==='durban'){const hf=new HeightField(tile);this.tiles=new Map([[room.tile,{data:tile,hf}]]);this.homes.L={key:k,h:room,x:room.x,z:room.z,y:20,angle:room.yaw,returnTo:{x:room.x,z:room.z,y:20}};}}});
w.homes=new Homes(w,'/');w.homes.kit.unpack(rooms,bytes);
window.fixtureStatus=()=>({reload,pending:!!w.startupPending,text:w.veil?.textContent||'',human:app.player.modelAsset,local:local.modelAsset,home:w.home?.name||null,done:window.done||false,region:w.regionKey,cargo:w.car.cargoId||null,saved:Storage.load()?.car.cargoId,roomMeshes:w.home?.group.children.filter(x=>x.isMesh).length||0});
window.started=true;
w.open(localWorldOptions(q,gameProfile(),reload)).then(r=>{
  if(w.home){const h=w.home,c=new THREE.Vector3(w.walker.x-w.origin.x,h.y+1.4,w.walker.z-w.origin.z);camera.position.copy(c);camera.lookAt(h.x-w.origin.x,h.y+1.1,h.z-w.origin.z);renderer.render(scene,camera);}
  window.done=r.ok;window.result=r;
});
`;
const result=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const files=new Map();for(const [url,path] of [['/manifest.json','manifest.json'],['/rooms.json','rooms.json'],['/rooms.bin','rooms.bin'],['/tile.json','durban/t_1_-1.json']])files.set(url,await fs.readFile('data/world/za/'+path));
const server=createServer((q,r)=>{const path=q.url.split('?')[0];if(path==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(result.outputFiles[0].contents);if(files.has(path))return r.end(files.get(path));r.end('<!doctype html><style>body{margin:0;background:#222}</style><div id="core-startup-status" role="status"></div><script type="module" src="/entry.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:640,h:420});
try{
  const p=await B.page('http://127.0.0.1:'+server.address().port+'/?start=world&mzanzi=1&resume=1&lat=-26.2041&lon=28.0473','window.started');
  await p.until('window.done',10000);assert.equal((await p.eval('return fixtureStatus()')).home,null);
  await p.eval('location.reload()').catch(()=>{});
  await p.until('window.started&&fixtureStatus().reload',10000);
  await p.until('fixtureStatus().pending&&fixtureStatus().human==="builder"&&!fixtureStatus().local',10000);
  const waiting=await p.eval('return fixtureStatus()');assert.equal(waiting.home,'Salt Air Court');assert.match(waiting.text,/nearby people/);assert.equal(waiting.done,false);
  await p.until('window.done',10000);const done=await p.eval('return fixtureStatus()');
  assert.equal(done.pending,false);assert.equal(done.home,'Salt Air Court');assert.equal(done.region,'durban');assert.equal(done.cargo,done.saved);assert.ok(done.roomMeshes>0);assert.equal(done.local,'builder');
  assert.equal(p.errors.length,0,p.errors.join('\n'));console.log({waiting,done});
  await p.shot('/tmp/mzanzi-startup-browser.jpg');
}finally{await B.close();server.close();}
