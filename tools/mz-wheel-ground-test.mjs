import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {Car} from '../projects/templates/open-world/vehicle.js';
import {StreetFloor,Decks} from '../projects/templates/open-world/decks.js';
import {CurbIndex} from '../projects/templates/open-world/curbs.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry,RoadGraph} from '../projects/templates/open-world/roads.js';

function gaps(car,ground,ox=0,oz=0){
  car.root.updateMatrixWorld(true);
  const p=new THREE.Vector3();
  return car.mesh.userData.model.wheels.map(w=>{
    let gap=Infinity;const a=w.tyre.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(w.tyre.matrixWorld);
      gap=Math.min(gap,p.y-ground(p.x+ox,p.z+oz,car.y));
    }
    return gap;
  });
}
const ctx=new Proxy({},{get:(_,p)=>p==='measureText'?()=>({width:20}):()=>{},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const mock=ground=>({groundAt:ground,wheelGroundAt:ground,roadAt:()=>({d:0,edge:{cls:{w:10},c:'residential',r:{}}}),resolve:(x,z)=>({x,z,moved:false})});
test('model specific contact: representative actually built car tires settle on slope/camber without changing body/seat/handling',()=>{
  const report=[];
  for(const id of ['sedan','sports','taxi','truck','hatch','dcab']){
    const c=new Car();c.setClass(id);c.root.visible=true;
    const ground=(x,z)=>100+.20*x+.12*z,w=mock(ground);
    c.rest(ground);c.sway=.075;c.squat=-.033;c.sus=-.04;c.steer=.25;
    c.apply(0,0);const before=gaps(c,ground),matrix=c.mesh.matrixWorld.toArray();
    c.apply(0,0,w);const after=gaps(c,ground);
    assert.deepEqual(matrix,c.mesh.matrixWorld.toArray());
    assert.ok(Math.min(...after)>-.016,JSON.stringify({id,before,after}));
    assert.ok(Math.max(...after)<.035,JSON.stringify({id,before,after}));
    // No accumulating spring displacement on a second identical frame.
    c.apply(0,0,w);assert.deepEqual(after,gaps(c,ground));
    report.push({id,before,after});
  }
  console.log(report);
});
test('wheel-only road top admits actual tar/cobble/gravel/paver/kerb but not paint, rails, barrier tops, or steep faces',()=>{
  const g=new THREE.BufferGeometry(),p=[],a=[],i=[];
  for(const [k,kind] of [0,1,2,3,4,6,7,8].entries()){
    const x=k*2,n=p.length/3;p.push(x,.12,0,x+1,.12,0,x,.12,1);a.push(0,0,kind,0,0,kind,0,0,kind);i.push(n,n+1,n+2);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aRoad',new THREE.Float32BufferAttribute(a,3));g.setIndex(i);
  const pedestrian=new StreetFloor(g,true),wheel=new StreetFloor(g,'wheel');
  for(const k of [0,1,2,3,4,5,6,7]){
    assert.equal(wheel.at(k*2+.2,.2,0)>0,[0,1,2,3,5].includes(k));
    assert.equal(pedestrian.at(k*2+.2,.2,0)>0,[2,5].includes(k));
  }
});
test('actual packed Johannesburg road triangles correct real car tires on native driving and preserve scoped cyclist support',async()=>{
  const key='-3_-6',dir=process.env.CURB_MAP_DIR||'data/world/za';
  const bytes=fs.readFileSync(dir+'/johannesburg/t_'+key+'.json'),man=JSON.parse(fs.readFileSync(dir+'/manifest.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),man.regions.johannesburg.tiles[key].sha256);
  const tile=JSON.parse(bytes),hf=new HeightField(tile),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),decks=new Decks(),meshes=Object.values(roadGeometries(tile,H,new Set(),decks)).map(toGeometry).filter(Boolean).map(geometry=>({geometry})),graph=new RoadGraph();
  graph.addTile(key,tile,-3000,-6000);
  globalThis.document??={baseURI:'http://localhost/',createElement(){return {width:0,height:0,getContext(){return null;}};}};
  const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
  const raw=(x,z)=>H(x+3000,z+6000);
  const w=Object.assign(Object.create(GeoWorld.prototype),mock(raw),{tiles:new Map([[key,{key,state:'ready',lod:'near',roadMeshes:meshes,hf,decks,ox:-3000,oz:-6000,terrain:{},mRoad:{userData:{u:{uFade:{value:1}}}}}]]),T:1000,graph,home:null,heightAt:raw,roadAt:(x,z)=>graph.nearest(x,z,30,true),tileAt(x,z){return Math.floor(x/1000)+'_'+Math.floor(z/1000)===key?this.tiles.get(key):null;}});
  delete w.wheelGroundAt;w.freshAt=()=>null;
  const ground=(x,z,y)=>w.wheelGroundAt(x,z,y);
  const edge=graph.byTile.get(key).filter(e=>e.cls.car&&e.len>85&&e.c==='residential'&&!e.r.deck&&Math.abs(w.heightAt(e.a.x,e.a.z)-w.heightAt(e.b.x,e.b.z))/e.len<.035&&[e.a,e.b].every(p=>w.tileAt(p.x,p.z))).sort((a,b)=>b.len-a.len)[0];
  assert.ok(edge);
  const yaw=Math.atan2(edge.b.x-edge.a.x,edge.b.z-edge.a.z),X=edge.a.x+(edge.b.x-edge.a.x)*.08,Z=edge.a.z+(edge.b.z-edge.a.z)*.08;
  const c=new Car();c.setClass('sedan');c.root.visible=true;Object.assign(c,{x:X,z:Z,yaw});c.rest(raw);
  let minBefore=Infinity,minAfter=Infinity,maxAfter=-Infinity,maxRoad=0,frames=0;
  for(let i=0;i<120;i++){
    c.update(1/60,.5,0,false,w);if(c.air)continue;
    maxRoad=Math.max(maxRoad,ground(c.x,c.z,c.y)-raw(c.x,c.z));
    c.apply(-3000,-6000);minBefore=Math.min(minBefore,...gaps(c,ground,-3000,-6000));
    c.apply(-3000,-6000,w);const after=gaps(c,ground,-3000,-6000);minAfter=Math.min(minAfter,...after);maxAfter=Math.max(maxAfter,...after);frames++;
  }
  assert.ok(frames>100);
  assert.ok(maxRoad>.025);
  assert.ok(minAfter>-.025,JSON.stringify({minBefore,minAfter,maxAfter,maxRoad}));
  assert.ok(maxAfter<.07,JSON.stringify({minBefore,minAfter,maxAfter,maxRoad}));
  console.log({road:edge.r.id,frames,minBefore,minAfter,maxAfter,maxRoad,speed:c.speed});
  // Cross a real shallow kerb near this street; horizontal controller and
  // existing collision/airborne decisions are unchanged.
  const curbs=new CurbIndex(meshes,-3000,-6000,'johannesburg'),rails=[...new Map([...curbs.cells.values()].flatMap(l=>l.map(s=>[s.rail.id,s.rail]))).values()];
  let cross=null;outer:for(const r of rails)for(let j=1;j<r.pts.length;j++){const a=r.pts[j-1],b=r.pts[j],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<3||Math.abs(b[2]-a[2])>.1)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nx=-dz/L,nz=dx/L,yl=ground(mx+nx*.4,mz+nz*.4,a[2]),yr=ground(mx-nx*.4,mz-nz*.4,a[2]);if(Math.abs(yl-yr)<.04||Math.abs(yl-yr)>.2)continue;const sign=yl>yr?1:-1;cross={x:mx-nx*sign*2,z:mz-nz*sign*2,yaw:Math.atan2(nx*sign,nz*sign),difference:Math.abs(yl-yr)};break outer;}
  assert.ok(cross);
  Object.assign(c,cross,{speed:2.6,lat:0,air:false});c.rest(raw);
  let curbMin=Infinity,curbBefore=Infinity,curbAir=0;
  for(let i=0;i<80;i++){c.update(1/60,.25,0,false,w);if(c.air){curbAir++;continue;}c.apply(-3000,-6000);curbBefore=Math.min(curbBefore,...gaps(c,ground,-3000,-6000));c.apply(-3000,-6000,w);curbMin=Math.min(curbMin,...gaps(c,ground,-3000,-6000));}
  assert.ok(curbMin>-.018,JSON.stringify({cross,curbBefore,curbMin}));
  console.log({cross,curbBefore,curbMin,curbAir});

});
test('optional skate sweep height preserves ordinary kiosk collision height ownership',async()=>{
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
 const w=Object.assign(Object.create(GeoWorld.prototype),{T:1000,tiles:new Map(),pylons:{push:()=>null},bi:{resolve:(x,z)=>({x,z,moved:false})},driving:true,car:{y:5},walker:{y:0},play:{contracts:{collider:{c:[0,1,0],h:[1,1,1],q:[0,0,0,1]}}},life:{push(){}},roofs:{map:new Map()}});
 assert.equal(w.walls(0,0,.34,null).moved,true);
 assert.equal(w.walls(0,0,.34,null,5).moved,false);
});
