import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const src=resolve(process.argv[2]||'.'),load=f=>import(pathToFileURL(resolve(src,f)));
const [{roadGeometries,toGeometry},{Decks,StreetFloor},{Walker},{Character},{boxPush},THREE]=await Promise.all([load('projects/templates/open-world/roads.js'),load('projects/templates/open-world/decks.js'),load('projects/templates/open-world/walker.js'),load('src/core/character.js'),load('projects/templates/open-world/solid.js'),load('node_modules/three/build/three.module.js')]);
const r={id:1,c:'motorway',p:[1000,1000,1000,1600],sidewalk:'both'};
const d=new Decks(),mesh=roadGeometries({roads:[r],ends:[]},()=>0,new Set(),d).major;
const center=d.paint[0][0][0],foot=d.paint[0][0][2],z=130;
const slice=[];for(let i=0;i<mesh.p.length;i+=3){const [x,y,zz]=mesh.p.slice(i,i+3);if(Math.abs(x-center)<.30&&Math.abs(zz-z)<1e-6&&y>-.3&&(y<0||y>.2||Math.abs(y-foot-.09)<1e-7))slice.push([x-center,y]);}
const points=[...new Map(slice.map(q=>[q.map(n=>n.toFixed(5)).join(','),q])).values()];
const yc=points.reduce((s,q)=>s+q[1],0)/points.length;points.sort((a,b)=>Math.atan2(a[1]-yc,a[0])-Math.atan2(b[1]-yc,b[0]));
const top=Math.max(...points.map(q=>q[1])),base=Math.min(...points.map(q=>q[1])),half=Math.max(...points.map(q=>Math.abs(q[0])));
assert.equal(points.length,8);assert(Math.abs(top-.85)<1e-6);
const floor=new StreetFloor(toGeometry(mesh),true);
const ground=(x,z)=>Math.max(0,floor.at(x,z,0,0));
const planes=points.map((a,i)=>{const b=points[(i+1)%points.length],x=b[0]-a[0],y=b[1]-a[1],n=Math.hypot(x,y);return [-y/n,x/n,(y*a[0]-x*a[1])/n];});
const signed=(p,L)=>p.x*L[0]+p.y*L[1]+L[2];
let vertex=new THREE.Vector3();
function scan(ch){
 let crosses=0,deep=0,n=0,part={};
 for(const m of meshes(ch)){
  const a=m.geometry.attributes.position,I=m.geometry.index,arr=new Array(a.count);
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity;
  for(let i=0;i<a.count;i++){vertex.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);const p=arr[i]={x:vertex.x-center,y:vertex.y,z:vertex.z};xmin=Math.min(xmin,p.x);xmax=Math.max(xmax,p.x);ymin=Math.min(ymin,p.y);}
  if(xmin>half||xmax<-half||ymin>top)continue;
  for(let j=0;j<(I?I.count:a.count);j+=3){
   let poly=[0,1,2].map(k=>arr[I?I.getX(j+k):j+k]);
   // Clip each actual triangle against convex extruded cross-section; fixture far from ends.
   for(const P of planes){let out=[];for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length],da=signed(A,P),db=signed(B,P);if(da>=0)out.push(A);if((da>=0)!==(db>=0)){const f=da/(da-db);out.push({x:A.x+(B.x-A.x)*f,y:A.y+(B.y-A.y)*f,z:A.z+(B.z-A.z)*f});}}poly=out;if(!poly.length)break;}
   if(poly.length>=3){const q=poly.reduce((s,x)=>({x:s.x+x.x/poly.length,y:s.y+x.y/poly.length}),{x:0,y:0});const penetration=Math.min(...planes.map(L=>signed(q,L)));if(penetration>0.002){crosses++;deep=Math.max(deep,penetration);part[m.userData.kind]=Math.max(part[m.userData.kind]||0,penetration);}}
  }
 }
 return {crosses,deep,part};
}
const memo=new WeakMap();
function meshes(ch){if(memo.has(ch))return memo.get(ch);const a=[];ch.root.traverse(m=>{if(m.isMesh){m.userData.kind='body';for(const leg of [ch.legL,ch.legR]){if(m.parent===leg.end)m.userData.kind='shoe';else if(m.parent===leg.lo)m.userData.kind='shin';else if(m.parent===leg.up)m.userData.kind='thigh';}for(const arm of [ch.armL,ch.armR])if(m.parent===arm.up||m.parent===arm.lo)m.userData.kind='arm';a.push(m);}});memo.set(ch,a);return a;}
// Prototype planner intentionally only admits the isolated, explicitly tagged, at-grade fixture.
// The actual application still needs a collision-aware road-barrier registry and swept queries.
function proposeArc({road=r,decks=d,start,dir,obstacles=[],support=ground}){
 if(road.deck||road.bridge&&road.bridge!=='no'||!/^motorway(?:_link)?$/.test(road.c)||!decks.paint?.length)return null;
 const end=center+dir*.82, y0=support(start,z),y1=support(end,z),peak=1.15;
 if(![y0,y1].every(Number.isFinite)||Math.abs(y1-y0)>.35||Math.abs(y0-foot)>.35||Math.abs(y1-foot)>.35)return null;
 // Verify a small destination support patch and actual native collision, not centre point alone.
 for(const q of [-.18,0,.18])for(const v of [-.18,0,.18])if(Math.abs(support(end+q,z+v)-y1)>.12)return null;
 if(decks.push(end,z,y1,.38)||obstacles.some(b=>boxPush(end,z,.38,b,y1)))return null;
 // Reject non-barrier blockers within the swept route envelope, conservatively. The synthetic blockers are actual OBBs.
 for(let i=0;i<=20;i++){const k=i/20,x=start+(end-start)*k;if(obstacles.some(b=>boxPush(x,z,.55,b,y0)))return null;}
 return {start,end,y0,y1,peak,duration:.9};
}
const barrier={c:[center,(top+base)/2,z],h:[half,(top-base)/2,3],q:[0,0,0,1]};
function run({fps=60,dir,offset,mode,blocked=false,elevated=false}){
 const ch=new Character({}, {motion:false,clips:false}),w=new Walker();w.x=center-dir*offset;w.z=z;w.y=ground(w.x,w.z);w.yaw=dir*Math.PI/2;
 const end=center+dir*.82,blocker={c:[end,.9,z],h:[.4,.9,.5],q:[0,0,0,1]};
 const plan=mode==='arc'?proposeArc({start:w.x,dir,obstacles:blocked?[blocker]:[]}):null;
 let max=0,frames=0,cross=0,mantles=0,part={},minRoot=Infinity,land=null,peak=w.y;
 const env={groundAt:(x,z,y)=>ground(x,z),resolve(x,z,r){const hit=d.push(x,z,w.y,r);return hit?{x:hit[0],z:hit[1],moved:true}:{x,z,moved:false};},clear(x,z){return !(blocked&&boxPush(x,z,.34,blocker,w.y))&&!elevated&&!d.push(x,z,w.y,.34);},near(){return mode==='proxy'?[barrier]:[];}};
 // Start at rest, let animation settle; jump exactly once, then move.
 function pose(dt){ch.root.position.set(w.x,w.y,w.z);ch.root.rotation.set(0,w.yaw,0);let up=w.climbing();
 ch.update(dt,up?{speed:0,vf:0,vs:0,onGround:false,vy:w.vy,depth:0,stance:0,act:up.act,actT:up.t,actHold:true,hands:up.hands}:{speed:w.speed,vf:w.vx*Math.sin(w.yaw)+w.vz*Math.cos(w.yaw),vs:w.vx*Math.cos(w.yaw)-w.vz*Math.sin(w.yaw),onGround:w.onGround,vy:w.vy,depth:0,stance:0,act:null,actT:0,landT:w.landT,ground:env.groundAt});ch.root.updateMatrixWorld(true);}
 for(let i=0;i<fps;i++)pose(1/fps);
 const settled=scan(ch).deep;
 for(let i=0;i<fps*2;i++){
  const old=w.m;
  if(plan){
   const D=plan.duration,k=Math.min(1,(i+1)/fps/D),smooth=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q);};
   const {start,end,y0:sy,y1:ey}=plan,crossing=smooth((k-.16)/.68),lift=4*plan.peak*k*(1-k);
   w.x=start+(end-start)*crossing;w.y=sy+(ey-sy)*crossing+lift;w.vy=4*plan.peak*(1-2*k)/D;w.onGround=k===1;w.speed=6*(end-start)*Math.max(0,Math.min(1,(k-.16)/.68))*(1-Math.max(0,Math.min(1,(k-.16)/.68)))/(.68*D);w.vx=w.speed;w.speed=Math.abs(w.speed); w.yaw=dir*Math.PI/2;if(i===0)mantles++;
  } else {w.update(1/fps,dir,0,false,i===0,env);if(w.m&&!old)mantles++;}
  pose(1/fps);peak=Math.max(peak,w.y);minRoot=Math.min(minRoot,Math.abs(w.x-center));
  const q=Math.abs(w.x-center)<1?scan(ch):{crosses:0,deep:0,part:{}};
  if(q.crosses){frames++;cross+=q.crosses;max=Math.max(max,q.deep);}for(const k in q.part)part[k]=Math.max(part[k]||0,q.part[k]);
  if(w.onGround&&(w.x-center)*dir>half&&land===null)land={x:w.x,y:w.y,support:ground(w.x,w.z)};
 }
 return {fps,dir,offset,mode,blocked,elevated,settled,mantles,peak,minRoot,frames,cross,max,part,land,finalX:w.x-center};
}
const tests=[];
for(const mode of ['baseline','proxy','arc'])for(const dir of [-1,1])for(const offset of [.38,.65,1])for(const fps of [30,60,120])tests.push(run({fps,mode,dir,offset}));
for(const mode of ['baseline','proxy'])for(const dir of [-1,1])for(const kind of ['blocked','elevated'])tests.push(run({mode,dir,offset:.65,[kind]:true}));
const controls=[];
for(const dir of [-1,1]){
 const end=center+dir*.82, start=center-dir*.65, block={c:[end,.9,z],h:[.45,.9,.6],q:[0,0,0,1]};
 controls.push({name:'real boxPush obstructed landing',dir,rejected:proposeArc({start,dir,obstacles:[block]})===null,nativeOverlap:!!boxPush(end,z,.38,block,ground(end,z))});
 const wall={c:[center,1.5,z],h:[.25,1.5,3],q:[0,0,0,1]};
 controls.push({name:'ordinary tall wall on route',dir,rejected:proposeArc({start,dir,obstacles:[wall]})===null,nativeOverlap:!!boxPush(center,z,.38,wall,0)});
 const road={...r,deck:Array(13).fill(400)},decks=new Decks(),meshElev=roadGeometries({roads:[road],ends:[]},()=>0,new Set(),decks).major;
 controls.push({name:'native 4m elevated deck',dir,rejected:proposeArc({start,dir,road,decks})===null,realTop:Math.max(...meshElev.p.filter((_,i)=>i%3===1)),nativeDeckHeight:decks.at(100,130,0,4)});
 const plain={...r,c:'primary'},plainDeck=new Decks(),plainMesh=roadGeometries({roads:[plain],ends:[]},()=>0,new Set(),plainDeck).major;
 controls.push({name:'ordinary street no motorway',dir,rejected:proposeArc({start,dir,road:plain,decks:plainDeck})===null,realMeshVertices:plainMesh.p.length/3});
 // No route available: normal Walker jump still executes unchanged.
 const ordinary=new Walker();ordinary.x=start;ordinary.z=z;let peak=0;for(let i=0;i<60;i++){ordinary.update(1/60,dir,0,false,i===0,{groundAt:()=>0,near:()=>[],resolve:(x,z)=>({x,z,moved:false}),clear:()=>true});peak=Math.max(peak,ordinary.y);}
 controls.push({name:'native ordinary jump unchanged',dir,rejected:proposeArc({start,dir,road:plain,decks:plainDeck})===null,peak,landed:ordinary.onGround});
}
assert(controls.every(c=>c.rejected));assert(controls.filter(c=>c.nativeOverlap!==undefined).every(c=>c.nativeOverlap));
assert(tests.filter(c=>c.mode==='arc').every(c=>c.frames===0&&c.land));
console.log(JSON.stringify({center,foot,top,base,half,points,cases:tests,controls},null,2));
