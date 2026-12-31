import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SECTORS,collide,clampTo,floorAt,PROTOCOL} from '../projects/templates/neural-net/data.js';
import {RETURN_COURT as R,RETURN_THINGS,RETURN_SEATS,streetWestAllowed,RETURN_NEIGHBOURS} from '../projects/templates/neural-net/street-return-plan.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {place} from '../projects/templates/neural-net/places.js';
const near=(p,q)=>Math.hypot(p.x-q[0],p.z-q[1]);
function walk(p,q,r=.32){let t={...p};for(let i=0;i<600;i++){const dx=q[0]-t.x,dz=q[1]-t.z,n=Math.hypot(dx,dz);if(n<.04)return t;const k=Math.min(1,.065/n),u={x:t.x+dx*k,z:t.z+dz*k};collide('street',u,r);if(Math.hypot(u.x-t.x,u.z-t.z)<1e-7)return t;t=u;}return t;}
const path=[[-7.1,-3.1],[-15.4,-3.08],[-18.5,-2.1],[-24,-2.1],[-26.6,7.3],[-30.2,7.3]];
test('through existing clock courtyard gate and physical Letter Hall, walk in and return with no portals',()=>{
 let p={x:path[0][0],z:path[0][1]};for(const q of path.slice(1)){p=walk(p,q);assert.ok(near(p,q)<.08,JSON.stringify([p,q]));assert.equal(floorAt('street',p.x,p.z),.16);}
 for(const q of path.slice(0,-1).reverse()){p=walk(p,q);assert.ok(near(p,q)<.08,JSON.stringify([p,q]));}
 assert.deepEqual(Object.keys(SECTORS.street.links),['bar','ring','phone','home','alley','arcade','stairs']);
 for(const z of [-35,-10,-5.6,12.6,20,35]){assert.equal(streetWestAllowed(z),false);const p={x:-35,z};clampTo('street',p);assert.equal(p.x,-16.4);}
 for(const z of [0,4,9]){const r=walk({x:-15.7,z},[-20.0,z]);assert.ok(r.x>-16.55,'body escaped old wall at '+z);}
 const room=walk({x:-27.2,z:5.2},[-31.0,5.2]);assert.ok(room.x>-28.4,'body bypassed Hall window');
});
test('all independently occupiable Return Court chairs and tea/postcard interactions have physical reachable approaches',()=>{
 const seen=new Set(),good=[],stack=[[-72,-8]];
 while(stack.length){const [i,j]=stack.pop(),k=i+','+j,x=i/4,z=j/4;if(seen.has(k)||x<R.west||x>-17.1||z<R.z0||z>R.z1)continue;seen.add(k);const p={x,z};collide('street',p,.32);if(near(p,[x,z])>.01)continue;good.push([x,z]);stack.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
 assert.ok(good.length>2200,good.length);for(const [id,t] of Object.entries(RETURN_THINGS)){assert.equal(SECTORS.street.things[id],t);const d=Math.min(...good.map(q=>Math.hypot(q[0]-t.at[0],q[1]-t.at[1])));assert.ok(d<t.reach,id+' unreachable '+d);}
 assert.equal(RETURN_SEATS.length,10);assert.ok(good.some(([x,z])=>x<-30&&z>5&&z<9));console.log('Return Court reachable .25m cells',good.length);
});
test('two real room clients walk into new same-sector venue, occupy distinct seats, pour tea, and walk out',()=>{
 const s=createRoom(),visitor=name=>{const messages=[],id=s.join(m=>messages.push(m),{v:PROTOCOL,name});return {p:s.players.get(id),send:m=>s.message(id,m)};},a=visitor('One'),b=visitor('Two');
 const move=(v,q)=>{for(let i=0;i<500;i++){const dx=q[0]-v.p.x,dz=q[1]-v.p.z,n=Math.hypot(dx,dz);if(n<.05)break;for(let j=0;j<6;j++)s.step(1/60);const k=Math.min(1,.3/n),p={x:v.p.x+dx*k,z:v.p.z+dz*k};collide('street',p,.32);v.send({k:'move',epoch:v.p.epoch,x:p.x,z:p.z,y:.16,yaw:0,v:2});}assert.ok(near(v.p,q)<.1,JSON.stringify([v.p.x,v.p.z,q]));};
 for(const v of [a,b]){v.p.x=path[0][0];v.p.z=path[0][1];for(const q of path.slice(1))move(v,q);assert.equal(v.p.sector,'street');}
 const ids=['hall-s1','hall-s2'];for(const [i,v] of [a,b].entries()){const t=RETURN_THINGS[ids[i]];move(v,[t.at[0],t.at[1]-.78]);v.send({k:'use',id:ids[i]});assert.equal(v.p.seat,ids[i]);}
 a.send({k:'stand'});move(a,[-33.8,5.55]);a.send({k:'use',id:'return-tea'});assert.equal(a.p.hold,'Evening tea');assert.equal(b.p.seat,ids[1]);move(a,[-30.2,7.3]);for(const q of path.slice(0,-1).reverse())move(a,q);assert.equal(a.p.sector,'street');assert.equal(Object.values(RETURN_NEIGHBOURS).length,2);
});
const ctx=new Proxy({measureText:s=>({width:String(s).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(q,k)=>q[k]??(()=>{})});globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>ctx})};
test('actual rendered mesh has arch and hall doorway voids, but physical glazing and masonry beside them',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>{throw Error('fallback fixture');};let P;try{P=place('street');await P.streetArt.ready;}finally{globalThis.fetch=old;}P.scene.updateMatrixWorld(true);
 const meshes=[];P.scene.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o);});
 const ray=(x,y,z,dx,far)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,0,0),0,far).intersectObjects(meshes,false);
 for(const y of [.7,1.5,2.2]){assert.equal(ray(-15.8,y,-2.1,-1,2.55).length,0,'arch clear');assert.equal(ray(-27.3,y,7.3,-1,2.05).length,0,'Hall door clear');}
 assert.ok(ray(-15.8,1.4,0.2,-1,2.55).length>0,'west masonry');assert.ok(ray(-27.3,1.4,5.0,-1,2.05).length>0,'hall glazing/frame');
 assert.equal(P.grade.style,'console2');for(const id of Object.keys(RETURN_THINGS))assert.ok(P.things[id]);P.streetArt.dispose();
});
