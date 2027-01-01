import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {Car} from '../projects/templates/open-world/vehicle.js';
import {ride,cycleMesh,cycleContact,resetCycleRide,WHEELBASE} from '../projects/templates/open-world/cycle.js';
import {CRAFT} from '../projects/templates/open-world/crafts.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry,RoadGraph} from '../projects/templates/open-world/roads.js';
import {CurbIndex} from '../projects/templates/open-world/curbs.js';
import {Decks} from '../projects/templates/open-world/decks.js';

function body(x=0,z=0,y=100,yaw=0){const b=new Car({physicsOnly:true});Object.assign(b,{x,z,y,yaw,bike:true,pedal:true});b.cls={...b.cls,drive:'rwd',wb:CRAFT.cycle.wb,mass:CRAFT.cycle.mass};return b;}
function world(ground=()=>100){
 return {a:{},boost:CRAFT.cycle.boost,groundAt:ground,cycleGroundAt:ground,roadAt:()=>({d:0,edge:{c:'residential',cls:{w:7},a:{x:0,z:0},b:{x:0,z:100},r:{id:1}}}),resolve:(x,z)=>({x,z,moved:false}),life:{cars:()=>[]},sim:{time:0,actors:new Map()}};
}
function advance(w,b,m,secs,input,brake=false,rate=60){for(let i=0;i<Math.round(secs*rate);i++)ride(w,b,m,input,brake,w,1/rate);}
test('actual pedal Car solver accelerates, cruises, sprints, rolls and brakes at game-friendly speeds',()=>{
 for(const rate of [30,60,120]){
  resetCycleRide();const b=body(),w=world(),m=cycleMesh();advance(w,b,m,5,{mz:1,mx:0},false,rate);assert.ok(b.speed>8.7&&b.speed<9.5,b.speed);assert.ok(b.z>28&&b.z<32);advance(w,b,m,15,{mz:1,mx:0},false,rate);assert.ok(b.speed>10&&b.speed<11);const fast=b.speed;advance(w,b,m,3,{mz:0,mx:0},false,rate);assert.ok(b.speed>fast-2&&b.speed<fast);advance(w,b,m,4,{mz:0,mx:0},true,rate);assert.ok(Math.abs(b.speed)<.001);
  resetCycleRide();const s=body();advance(w,s,m,8,{mz:1,mx:0,run:true},false,rate);assert.ok(s.speed>12&&s.speed<13.3);advance(w,s,m,18,{mz:1,mx:0,run:true},false,rate);assert.ok(s.speed<11,'not endless sprint');console.log({rate,cruise:fast,sprintExhausted:s.speed});
 }
});
function meshGaps(mesh,root,ground){
 mesh.position.set(root.x,root.y,root.z);mesh.rotation.set(root.pitch,root.yaw,root.bank,'YXZ');mesh.updateMatrixWorld(true);
 let min=Infinity,max=0,nearest=Infinity;const p=new THREE.Vector3();
 for(const wheel of mesh.children.slice(1,3)){const v=wheel.geometry.attributes.position;let wheelMin=Infinity;for(let i=0;i<v.count;i++){p.fromBufferAttribute(v,i).applyMatrix4(wheel.matrixWorld);const g=p.y-ground(p.x,p.z,root.y);min=Math.min(min,g);wheelMin=Math.min(wheelMin,g);}max=Math.max(max,wheelMin);nearest=Math.min(nearest,wheelMin);}
 return {min,max,nearest};
}
test('actual three.js tire vertices follow flat ground, grade and tilted bike without axle clipping',()=>{
 const mesh=cycleMesh();for(const pitch of [-.12,0,.12])for(const bank of [-.55,0,.55]){
  const ground=(x,z)=>100-Math.tan(pitch)*z,pose={x:0,z:0,y:100,pitch,yaw:0,bank};const corrected=cycleContact(0,0,100,pitch,0,bank,ground);pose.y+=corrected.offset;pose.pitch=corrected.pitch;
  const gap=meshGaps(mesh,pose,ground);assert.ok(gap.min>-.008,JSON.stringify({pitch,bank,gap}));assert.ok(gap.max<.025,JSON.stringify({pitch,bank,gap}));
 }
});
test('actual packed Johannesburg road and shallow curb triangle support the real bike simulation and mesh',async()=>{
 const key='-3_-6',dir=process.env.CURB_MAP_DIR||'data/world/za',bytes=fs.readFileSync(dir+'/johannesburg/t_'+key+'.json'),man=JSON.parse(fs.readFileSync(dir+'/manifest.json'));assert.equal(createHash('sha256').update(bytes).digest('hex'),man.regions.johannesburg.tiles[key].sha256);
 const t=JSON.parse(bytes),hf=new HeightField(t),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),decks=new Decks(),meshes=Object.values(roadGeometries(t,H,new Set(),decks)).map(toGeometry).filter(Boolean).map(geometry=>({geometry})),graph=new RoadGraph();graph.addTile(key,t,-3000,-6000);
 globalThis.document={baseURI:'http://localhost/',createElement(){return {width:0,height:0,getContext(){return null;}};}};
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
 const w=Object.assign(Object.create(GeoWorld.prototype),world((x,z)=>H(x+3000,z+6000)),{tiles:new Map([[key,{key,state:'ready',lod:'near',roadMeshes:meshes,hf,decks,ox:-3000,oz:-6000}]]),T:1000,graph,home:null,heightAt:(x,z)=>H(x+3000,z+6000),roadAt:(x,z)=>graph.nearest(x,z,30,true),tileAt(x,z){return Math.floor(x/1000)+'_'+Math.floor(z/1000)===key?this.tiles.get(key):null;}});
 // Use actual engine adapter with the packed terrain height as the ground base.
 delete w.cycleGroundAt;const ground=(x,z,y)=>w.cycleGroundAt(x,z,y);
 const edge=graph.byTile.get(key).filter(e=>e.cls.car&&e.len>85&&e.c==='residential'&&!e.r.deck&&Math.abs(w.heightAt(e.a.x,e.a.z)-w.heightAt(e.b.x,e.b.z))/e.len<.035&&[e.a,e.b].every(p=>w.tileAt(p.x,p.z))).sort((a,b)=>b.len-a.len)[0];assert.ok(edge,'mapped residential straight');
 const yaw=Math.atan2(edge.b.x-edge.a.x,edge.b.z-edge.a.z),X=edge.a.x+(edge.b.x-edge.a.x)*.08,Z=edge.a.z+(edge.b.z-edge.a.z)*.08,b=body(X,Z,ground(X,Z,w.heightAt(X,Z)),yaw),m=cycleMesh();resetCycleRide();
 let min=Infinity,rawRoadClip=Infinity;
 for(let i=0;i<300;i++){ride(w,b,m,{mz:1,mx:0},false,w,1/60);if(!b.air){const n=cycleContact(b.x,b.z,b.y,b.pitch,b.yaw,0,ground),g=meshGaps(m,{x:b.x,z:b.z,y:b.y+n.offset,pitch:n.pitch,yaw:b.yaw,bank:0},ground);min=Math.min(min,g.min);rawRoadClip=Math.min(rawRoadClip,meshGaps(m,{x:b.x,z:b.z,y:w.heightAt(b.x,b.z),pitch:b.pitch,yaw:b.yaw,bank:0},ground).min);}}
 assert.ok(b.speed>8.3&&b.speed<10);assert.ok(Math.hypot(b.x-X,b.z-Z)>27);assert.ok(min>-.025,JSON.stringify({min,rawRoadClip}));
 const curbs=new CurbIndex(meshes,-3000,-6000,'johannesburg'),rails=[...new Map([...curbs.cells.values()].flatMap(l=>l.map(s=>[s.rail.id,s.rail]))).values()];
 let cross=null;outer:for(const r of rails)for(let j=1;j<r.pts.length;j++){const a=r.pts[j-1],c=r.pts[j],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);if(l<3||Math.abs(c[2]-a[2])>.1)continue;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,nx=-dz/l,nz=dx/l,yl=ground(mx+nx*.4,mz+nz*.4,a[2]),yr=ground(mx-nx*.4,mz-nz*.4,a[2]);if(Math.abs(yl-yr)<.045||Math.abs(yl-yr)>.2)continue;const sign=yl>yr?1:-1;cross={x:mx-nx*sign*.8,z:mz-nz*sign*.8,yaw:Math.atan2(nx*sign,nz*sign),difference:Math.abs(yl-yr)};break outer;}
 assert.ok(cross,'actual curb step');const c=body(cross.x,cross.z,ground(cross.x,cross.z,w.heightAt(cross.x,cross.z)),cross.yaw);c.speed=1.8;const start=c.y;let curbMin=Infinity,curbGap=0,rawGroundClip=Infinity,up=0,curbAir=0;
 for(let i=0;i<60;i++){ride(w,c,m,{mz:.15,mx:0},false,w,1/60);if(c.air){curbAir++;continue;}const n=cycleContact(c.x,c.z,c.y,c.pitch,c.yaw,0,ground),g=meshGaps(m,{x:c.x,z:c.z,y:c.y+n.offset,pitch:n.pitch,yaw:c.yaw,bank:0},ground);curbMin=Math.min(curbMin,g.min);curbGap=Math.max(curbGap,g.max);rawGroundClip=Math.min(rawGroundClip,meshGaps(m,{x:c.x,z:c.z,y:w.heightAt(c.x,c.z),pitch:0,yaw:c.yaw,bank:0},ground).min);up=Math.max(up,c.y-start);}
 assert.ok(curbMin>-.012,JSON.stringify({curbMin,cross,up}));assert.ok(curbGap<.05,JSON.stringify({curbGap}));assert.ok(up>.035);assert.ok(rawGroundClip<-.035,rawGroundClip);assert.equal(curbAir,0);console.log({road:edge.r.id,travel:Math.hypot(b.x-X,b.z-Z),speed:b.speed,min,rawRoadClip,cross,curbMin,curbGap,rawGroundClip,up,curbAir});
});
test('Touring native pedal frame applies solved contact pitch and lift to both actual bike mesh and rider anchor',async()=>{
 const {Touring}=await import('../projects/templates/open-world/touring.js'),ground=(x,z)=>z>.2?100.1:100,w=world(ground),b=body(0,-.7,100,0),m=cycleMesh();
 Object.assign(w,{walker:{x:b.x,z:b.z,y:b.y,yaw:0},tilePending:()=>false,origin:{x:0,z:0}});w.a.input={keys:new Set()};
 const t=new Touring(w);Object.assign(t,{mode:'bike',item:{c:CRAFT.cycle,mesh:m},physics:b,track:w});
 const character={root:new THREE.Group(),update(){}};
 for(let i=0;i<60;i++){t.step(1/60,{mz:1,mx:0});t.draw(character,1/60);assert.equal(character.root.position.y,m.position.y);assert.equal(m.position.y,w.walker.y+t.cycleLift);assert.ok(Math.abs(m.rotation.x-b.pitch)<.29);}
 assert.ok(b.z>0);assert.ok(b.speed>3);
});
