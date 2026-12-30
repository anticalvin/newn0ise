// Actual Game.roam with compiled production Film/Rapier geometry and real WebGL scene.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Game} from './projects/templates/neural-net/game.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {LIBRATION,LIBRATION_RETURN,LIBRATION_ACCESS,librationRampPoints} from './projects/templates/neural-net/libration.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(640,440);document.body.append(renderer.domElement);
const realms=new Realms({renderer}),paint=new Paint(renderer);document.body.style.margin='0';
let P;
window.init=async()=>{P=await realms.open('moon');P.world.step();return {counts:P.film.counts,grounds:LIBRATION.map(p=>P.floor(p.x,p.z,p.y+.6))};};
function fixture(x,y,z){
 const g=Object.assign(Object.create(Game.prototype),{sector:'moon',world:{gravity:1},me:{avatar:'human'},pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(),face:0,yaw:0,keys:new Set(),hud:{},opt:{calm:false},time:0,air:false,airT:0,shake:0,flip:0,sound:{play(){}},wet:()=>false,stick:()=>({x:0,y:0}),ripple(){},net:{send(){}}});
 return g;
}
function step(g,hz){g.roam(1/hz,P);g.time+=1/hz;}
window.cross=async(i,heavy,hz)=>{
 const a=LIBRATION[i],b=LIBRATION[i+1],old=P.w.laws;P.w.laws={...old,g:heavy?1:.18};
 try{
 const g=fixture(a.x,P.floor(a.x,a.z,a.y+.6),a.z);for(let j=0;j<20;j++)step(g,hz);
 g.stick=()=>({x:0,y:-1});for(let j=0;j<Math.round(.55*hz);j++)step(g,hz);
 const start={x:g.pos.x,y:g.pos.y,z:g.pos.z};g.keys.add(' ');step(g,hz);g.keys.delete(' ');
 let max=g.pos.y,land=null;
 for(let j=0;j<Math.round(7*hz);j++){step(g,hz);max=Math.max(max,g.pos.y);if(j>.2*hz&&!g.air){land={x:g.pos.x,y:g.pos.y,z:g.pos.z,t:j/hz};break;}}
 if(land){g.stick=()=>({x:0,y:0});for(let j=0;j<Math.round(.6*hz);j++)step(g,hz);}
 return{start,max,land,end:{x:g.pos.x,y:g.pos.y,z:g.pos.z},next:b,air:g.air};
 }finally{P.w.laws=old;}
};
window.walk=async(reverse=false,access=false)=>{
 const list=[...librationRampPoints(access?LIBRATION_ACCESS:LIBRATION_RETURN)], start=access?[42,.72,26.2]:reverse?[52,.1,29.2]:[42,8.6,-25], seq=reverse?list.slice().reverse():list;
 const g=fixture(start[0],P.floor(start[0],start[2],start[1]+.6),start[2]);let maxErr=0,minY=g.pos.y;
 const visit=(q)=>{
  const [x,y,z]=q;
  g.stick=()=>{let dx=x-g.pos.x,dz=z-g.pos.z,r=Math.hypot(dx,dz);let k=Math.min(.75,r*1.1);return r>.045?{x:-dx/r*k,y:dz/r*k}:{x:0,y:0};};
  for(let j=0;j<180;j++){step(g,60);if(Math.hypot(g.pos.x-x,g.pos.z-z)<.24)break;}
  const error=Math.hypot(g.pos.x-x,g.pos.z-z);maxErr=Math.max(maxErr,error);minY=Math.min(minY,g.pos.y);
  if(error>.6||Math.abs(g.pos.y-y)>1.0)return {error,y:g.pos.y,q};
 };
 const sampled=seq.filter((_,i)=>i%2===0);if(sampled.at(-1)!==seq.at(-1))sampled.push(seq.at(-1));if(reverse)sampled.push([42,8.6,-25]);if(access)sampled.push([42,3.4,11]);
 for(const q of sampled){const bad=visit(q);if(bad)return{ok:false,bad,maxErr,minY,end:[g.pos.x,g.pos.y,g.pos.z]};}
 return{ok:true,maxErr,minY,end:[g.pos.x,g.pos.y,g.pos.z]};
};
window.miss=async()=>{
 const a=LIBRATION[0],g=fixture(a.x,P.floor(a.x,a.z,a.y+.6),a.z);g.stick=()=>({x:0,y:-1});
 for(let j=0;j<420;j++){step(g,60);if(g.pos.z<5){g.stick=()=>({x:0,y:0});}}
 return {end:[g.pos.x,g.pos.y,g.pos.z],terrain:P.film.groundY(g.pos.x,g.pos.z),air:g.air};
};
window.draw=async(view=0)=>{
 const c=new THREE.PerspectiveCamera(64,640/440,.08,950);
 if(view===0){c.position.set(36,7,21);c.lookAt(43,5.8,-13);}
 else {c.position.set(38,10,1);c.lookAt(44,8.0,-25);}
 P.update(.016,1,{p:c.position,camera:c,tall:440});paint.size(640,440);paint.set(P.grade.style);paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,c);return true;
};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/')return r.setHeader('Content-Type','text/html').end('<script type="module" src="./test.js"></script>');if(f==='/test.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:640,h:440});
try{
 const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof init==="function"');
 const base=await p.eval('return await init()');console.log('base',base);for(let i=0;i<4;i++)assert.ok(Math.abs(base.grounds[i]-[3.4,5.2,6.9,8.6][i])<.15);
 await mkdir('previews',{recursive:true});await p.eval('return draw(0)');await p.shot('previews/libration-approach.jpg');
 for(let i=0;i<3;i++){
  const low=await p.eval(`return cross(${i},false,60)`);console.log('low',i,JSON.stringify(low));assert.ok(low.land&&Math.abs(low.land.y-low.next.y)<.19&&Math.hypot(low.land.x-low.next.x,low.land.z-low.next.z)<low.next.r,'low-g jump '+i);
  const heavy=await p.eval(`return cross(${i},true,60)`);console.log('normal',i,JSON.stringify(heavy));assert.ok(heavy.max<heavy.next.y-.15,'standard gravity cannot gain next deck height');
 }
 const fall=await p.eval('return miss()');console.log('miss',fall);assert.ok(!fall.air&&Math.abs(fall.end[1]-fall.terrain)<1.1,'miss safely lands on crater');
 const entrance=await p.eval('return walk(false,true)');console.log('access',JSON.stringify(entrance));
 const out=await p.eval('return walk(false)');console.log('walk out',JSON.stringify(out));
 const back=await p.eval('return walk(true)');console.log('walk reverse',JSON.stringify(back));assert.ok(entrance.ok,'walking launch ramp access');assert.ok(out.ok,'walking return');assert.ok(back.ok,'walking ascent');
 await p.eval('return draw(1)');await p.shot('previews/libration-view.jpg');
 console.log('PASS: actual Film/Rapier low-g route, normal-gravity contrast and walking return');
}finally{await b.close();s.close();}
