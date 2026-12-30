// Focused real browser: actual Game.roam and Film-built Rapier places, no live server.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Game} from './projects/templates/neural-net/game.js';
const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(480,320);document.body.append(renderer.domElement);
const realms=new Realms({renderer});
window.measure=async(id,gFactor,up,hz)=>{
 const P=await realms.open(id);P.world.step();const a=P.w.anchors.start;
 const x=a[0],z=a[1],floor=P.floor(x,z,up<0?58:Math.max(0,P.film.groundY(x,z))+1.2,up);
 const sounds=[],g=Object.assign(Object.create(Game.prototype),{sector:id,world:{gravity:gFactor},me:{avatar:'human'},pos:new THREE.Vector3(x,floor,z),vel:new THREE.Vector3(),face:0,yaw:0,keys:new Set(),hud:{},opt:{calm:false},time:0,air:false,airT:0,shake:0,flip:up<0?1:0,sound:{play:(...a)=>sounds.push(a)},wet:()=>false,stick:()=>({x:0,y:0}),ripple(){},net:{send(){}}});
 P.size(.32,1.72);for(let i=0;i<20;i++){g.roam(1/hz,P);g.time+=1/hz;}
 const ground=g.pos.y;g.keys.add(' ');let high=0,land=0;
 for(let i=0;i<hz*12;i++){g.roam(1/hz,P);g.time+=1/hz;high=Math.max(high,(g.pos.y-ground)*up);if(i>1&&!g.air&&!land)land=(i+1)/hz;}
 g.keys.clear();let landed=g.pos.y;return{high,land,floor,ground,landed,flip:g.flip,sounds:sounds.length,tris:P.film.counts.triangles};
};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<script type="module" src="./test.js"></script>');if(f==='/test.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:480,h:320});
try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof measure==="function"');
 const moon=await p.eval('return await measure("moon",1,1,60)');console.log('moon',moon);
 const normal=await p.eval('return await measure("moon",3,1,60)');console.log('moon heavier',normal);
 assert.ok(moon.high>normal.high*2.6);assert.ok(moon.land>normal.land*2.6);assert.ok(Math.abs(moon.landed-moon.ground)<.2);assert.equal(moon.sounds,2);
 const over=await p.eval('return await measure("over",1,-1,60)');console.log('overhead reversed',over);
 assert.equal(over.flip,1);assert.ok(over.high>2&&over.land>1);assert.ok(Math.abs(over.landed-over.ground)<.2);
 console.log('PASS: actual authored Film/Rapier grounds, weight and flip');
}finally{await b.close();s.close();}
