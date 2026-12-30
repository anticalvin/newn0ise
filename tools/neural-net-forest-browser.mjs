// Actual Core Car + Neural-Net Game.live/use hooks, Film/Three/Paint renderer,
// recycled woodland, no production networking and no fake multiplayer vehicle.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {Game} from './projects/templates/neural-net/game.js';
import {ForestDrive} from './projects/templates/neural-net/forest-drive.js';
import {FOREST_ID} from './projects/templates/neural-net/forest-address.js';
import {forestCentre,forestHeading,forestStation,forestClimate,GREEN_ROUTE,chunkAt} from './projects/templates/neural-net/forest-region.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(800,480);document.body.style.margin='0';document.body.append(renderer.domElement);
const realms=new Realms({renderer}),paint=new Paint(renderer);let P,g,drive,departed=[],notes=[],th=0,st=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
window.init=async()=>{
 P=await realms.open(FOREST_ID);drive=new ForestDrive(P);const help=document.createElement('div');
 g=Object.assign(Object.create(Game.prototype),{sector:FOREST_ID,switching:false,forestDrive:drive,keys:new Set(),time:0,vh:480,camera:new THREE.PerspectiveCamera(58,800/480,.08,420),pos:new THREE.Vector3(),vel:new THREE.Vector3(),hud:{help,note(t){notes.push(t)},ask(key,text){this.prompt=key?text:null;}},busy:()=>false,stick:()=>({x:st,y:th}),P:()=>P,say(){this.anchorStayed=this.pos.lengthSq()===0;},depart(m){departed.push(m);}});
 drive.enterUI(g);await drive.art.kit.ready;g.live(1/60);return stats();
};
function frame(){g.time+=1/60;g.live(1/60);}
function stats(){const j=drive.journey,c=j.car,art=drive.art,rows=[...art.chunks.values()].filter(g=>g.visible).flatMap(g=>g.children.filter(q=>q.isInstancedMesh)),authored=rows.filter(q=>q.userData.forestAsset),ids=[...new Set(authored.map(q=>q.userData.forestAsset))];return{loaded:art.kit.shapes.size,assetIds:ids,authoredCount:authored.reduce((n,q)=>n+q.count,0),triangleInstances:rows.reduce((n,q)=>n+q.count*(q.geometry.index?.count||q.geometry.attributes.position.count)/3,0),instanceDraws:rows.length,snapshot:j.snapshot(),climate:forestClimate(c.z),speed:c.speed,door:!!j.door,canEnter:j.canEnter(),visible:drive.art.chunks.size,cache:j.region.cache.size,generated:j.region.generated,origin:drive.art.origin,carLocalZ:c.root.position.z,anchor:g.anchorStayed,prompt:g.hud.prompt,departed:departed.slice(),notes:notes.slice(),station:j.stationHere()?.id||null,trees:[...drive.art.chunks.values()].reduce((n,k)=>n+k.children.filter(q=>q.isInstancedMesh).reduce((s,t)=>s+t.count,0),0)};}
window.drive=async(seconds)=>{
 th=.56;g.keys.clear();let seen=new Set();
 for(let i=0;i<seconds*60;i++){
  const c=drive.car,look=Math.max(8,Math.abs(c.speed)*.9),desired=Math.atan2(forestCentre(c.z+look)-c.x,look);st=-clamp(wrap(desired-c.yaw)*1.7,-.7,.7);frame();seen.add(chunkAt(c.z));
 }
 return{...stats(),crossed:seen.size};
};
window.stop=async()=>{th=st=0;g.keys.add(' ');for(let i=0;i<360;i++)frame();return stats();};
window.use=async()=>{g.use();return stats();};
window.seekWaymark=async()=>{const s=forestStation(1),z=s.z-3;drive.leaveUI(g);drive.dispose();drive=new ForestDrive(P,{version:2,route:GREEN_ROUTE,x:forestCentre(z),z,yaw:forestHeading(z),distance:120});g.forestDrive=drive;drive.enterUI(g);await drive.art.kit.ready;g.keys.clear();th=st=0;for(let i=0;i<240;i++)frame();return stats();};
window.restore=async()=>{const s=drive.snapshot();drive.leaveUI(g);drive.dispose();drive=new ForestDrive(P,s);g.forestDrive=drive;drive.enterUI(g);await drive.art.kit.ready;g.keys.clear();th=st=0;frame();return stats();};
window.draw=()=>{paint.size(800,480);paint.set(P.grade.style);paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,g.camera);return true;};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<script type="module" src="./test.js"></script>');if(f==='/test.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:800,h:480});
try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof init==="function"');
 const first=await p.eval('return init()');console.log('initial',first);assert.equal(first.visible,7);assert.equal(first.door,false);assert.ok(first.loaded>=28&&first.assetIds.length>=20&&first.authoredCount>450&&first.triangleInstances<1.4e6);
 await mkdir('previews',{recursive:true});await p.eval('return draw()');await p.shot('previews/forest-entry.jpg');
 const d=await p.eval('return drive(75)');console.log('drive',d);assert.ok(d.crossed>25&&d.snapshot.distance>1800&&d.speed>10&&d.climate.biome==='desert');assert.equal(d.visible,7);assert.ok(d.assetIds.length>=5&&d.authoredCount>0&&d.triangleInstances<1.4e6&&d.triangleInstances<first.triangleInstances);assert.ok(d.cache<=11&&Math.abs(d.carLocalZ)<72&&d.anchor&&!d.door);
 await p.eval('return draw()');await p.shot('previews/forest-desert.jpg');
 const denied=await p.eval('return use()');assert.equal(denied.departed.length,0);
 const parked=await p.eval('return stop()');console.log('parked',parked);assert.ok(parked.canEnter&&Math.abs(parked.speed)<.25);if(parked.prompt.includes('Read waymark')){const read=await p.eval('return use()');assert.equal(read.departed.length,0);}
 await p.eval('return draw()');await p.shot('previews/forest-door.jpg');
 const exit=await p.eval('return use()');assert.deepEqual(exit.departed,[{k:'dial',to:'reservoir'}]);
 const r=await p.eval('return restore()');console.log('return',r);assert.deepEqual(r.snapshot,parked.snapshot);assert.ok(!r.door&&r.speed===0&&r.visible===7);
 const station=await p.eval('return seekWaymark()');assert.ok(station.canEnter&&station.station&&station.prompt.includes('Read waymark'));const firstRead=await p.eval('return use()');assert.equal(firstRead.departed.length,1);assert.ok(firstRead.notes.some(n=>n.includes('Continue driving')));const next=await p.eval('return use()');assert.equal(next.departed.length,2);assert.deepEqual(next.departed.at(-1),{k:'dial',to:'reservoir'});
 console.log('PASS: actual native driving, visible recycled forest, stopped dream door, parked return, physical station read then optional door');
}finally{await b.close();s.close();}
