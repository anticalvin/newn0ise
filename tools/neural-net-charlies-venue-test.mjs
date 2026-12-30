import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {place} from '../projects/templates/neural-net/places.js';
import {SECTORS,AVATARS,PEOPLE,collide,floorAt,PROTOCOL} from '../projects/templates/neural-net/data.js';
import {CHARLIES_SEATS,CHARLIES_SIDE_TABLES,chairStand} from '../projects/templates/neural-net/charlies-layout.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
const context=new Proxy({measureText:s=>({width:String(s).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(q,k)=>q[k]??(()=>{})});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context})};
const D=(p,a)=>Math.hypot(p.x-a[0],p.z-a[1]);
test("all original landmarks and 8 new chair approaches share accessible floor",()=>{
 const S=SECTORS.bar,cells=[],seen=new Set(),q=[[-28,0]];
 while(q.length){const [i,j]=q.pop(),key=i+','+j;if(seen.has(key))continue;seen.add(key);const x=i/4,z=j/4;if(x<S.bounds[0]||x>S.bounds[1]||z<S.bounds[2]||z>S.bounds[3])continue;const p={x,z};collide('bar',p,.32);if(D(p,[x,z])>.02)continue;cells.push([x,z]);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([i+a,j+b]);}
 const distance=a=>Math.min(...cells.map(c=>Math.hypot(c[0]-a[0],c[1]-a[1])));
 assert.ok(cells.length>2700,'walkable cells '+cells.length);
 for(const [id,a] of Object.entries(S.anchors))assert.ok(distance(a)<.3,id+' anchor blocked');
 for(const [id,t] of Object.entries(S.things))assert.ok(distance(t.at)<(t.reach??1.5),id+' not reachable '+distance(t.at));
 assert.equal(Object.values(S.things).filter(q=>q.seat).length,16);
 for(const q of CHARLIES_SEATS){
   const stand=chairStand(q);for(const [id,av] of Object.entries(AVATARS)){const p={...stand};collide('bar',p,av.r);assert.ok(D(p,[stand.x,stand.z])<.52,q.id+' stand displaced '+id+' '+D(p,[stand.x,stand.z]));}
   assert.ok(distance([stand.x,stand.z])<.28,q.id+' stand unreachable '+distance([stand.x,stand.z]));
 }
 for(const [id,t] of Object.entries(PEOPLE)){const paths=[...(t.sector==='bar'?[t.path]:[]),...(t.rounds||[]).filter(q=>q.sector==='bar').map(q=>q.path)];for(const path of paths){if(id==='charlie')continue;for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length];for(let t=0;t<=1;t+=.05){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,p={x,z};collide('bar',p,.25);assert.ok(D(p,[x,z])<.03,id+' route '+JSON.stringify(p));}}}}
 console.log(cells.length,'connected 25cm floor cells');
});
test("real shared Room admits three different lounge seats and rejects duplicate occupancy",()=>{
 const room=createRoom(),join=(name)=>{const box=[],id=room.join(m=>box.push(m),{v:PROTOCOL,name});return {box,id,p:room.players.get(id),send:m=>room.message(id,m)};};
 const users=['A','B','C','D'].map(join);
 users.forEach((u,i)=>{const q=CHARLIES_SEATS[Math.min(i,2)];u.p.sector='bar';u.p.x=q.x;u.p.z=q.z;u.send({k:'use',id:q.id});});
 assert.equal(new Set(users.slice(0,3).map(u=>u.p.seat)).size,3);assert.equal(users[3].p.seat,null);
 users[0].send({k:'stand'});users[3].p.x=CHARLIES_SEATS[0].x;users[3].p.z=CHARLIES_SEATS[0].z;users[3].send({k:'use',id:CHARLIES_SEATS[0].id});assert.equal(users[3].p.seat,CHARLIES_SEATS[0].id);
});
test("sculpted chairs have a real supported surface at each exact seat anchor and bounded native geometry",()=>{
 const P=place('bar');P.scene.updateMatrixWorld(true);const S=SECTORS.bar;
 for(const q of CHARLIES_SEATS){const m=P.scene.getObjectByName(q.id);assert.ok(m,q.id);assert.ok(Math.abs(m.position.x-q.x)<1e-6&&Math.abs(m.position.z-q.z)<1e-6);const ray=new THREE.Raycaster(new THREE.Vector3(q.x,1.02,q.z),new THREE.Vector3(0,-1,0),0,1.05),h=ray.intersectObject(m,true);assert.ok(h.some(o=>Math.abs(o.point.y-q.h)<.026),q.id+' support '+h.map(o=>o.point.y));}
 for(const [id,T] of Object.entries(S.things).filter(([id,t])=>t.seat&&!CHARLIES_SEATS.some(q=>q.id===id))){
   const [x,z]=T.at,ray=new THREE.Raycaster(new THREE.Vector3(x,1.08,z),new THREE.Vector3(0,-1,0),0,1.1),hits=ray.intersectObject(P.scene,true);
   assert.ok(hits.some(o=>Math.abs(o.point.y-T.seat[0])<.026),id+' original seat support '+hits.map(o=>o.point.y));
 }
 for(const k of ['street','tv','red']){const q=P.portals[k],l=S.links[k];assert.ok(Math.hypot(q.center.x-l.at[0],q.center.z-l.at[1])<.061);assert.equal(q.w,l.w);assert.equal(q.h,l.h);}
 const deck=P.scene.getObjectByName('Charlie’s oiled stage deck');assert.ok(deck);const stageRay=new THREE.Raycaster(new THREE.Vector3(6,1,5.5),new THREE.Vector3(0,-1,0));assert.ok(stageRay.intersectObject(deck,true).some(h=>Math.abs(h.point.y-floorAt('bar',6,5.5))<.02));
 let n=0,uv=0;P.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;if(!p)return;assert.ok(p.array.every(Number.isFinite));n+=(g.index?.count??p.count)/3;if(o.material.map&&g.attributes.uv)uv++;});
 assert.ok(n<100000,'bar geometry budget '+n);assert.ok(uv>=11,'mapped wood, rugs, walls, floor '+uv);console.log(n,'native triangles;',uv,'mapped meshes');
});
