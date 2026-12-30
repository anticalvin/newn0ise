import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {roadGeometry,roadAt,roadEdge} from '../src/core/driving-road.js';
import {buildRoad,registerDriving} from '../src/core/prefabs/driving.js';
import {SurfaceMask} from '../src/core/surfacemask.js';
import {specsOf,GAMES} from '../src/core/kits.js';
import {loadRapier} from '../src/core/phys.js';
import {SandWorld} from '../src/core/sandworld.js';
import {Terrain,PN,W} from '../src/core/terrain.js';
import {PlaySession} from '../src/core/playsession.js';
const record=(parameters={},transform={})=>({id:'road',prefab:'drive.road',parameters,transform:{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],...transform},components:{}});
test('road samples and matching physical lane remain continuous, bounded, and reject folds',()=>{for(const shape of ['straight','bend','loop']){const p=roadGeometry({shape});assert.ok(p.steps<311&&p.distance>=12);assert.ok(p.samples.every(q=>Object.values(q).every(Number.isFinite)));for(let i=1;i<p.samples.length;i++)assert.ok(Math.hypot(p.samples[i].x-p.samples[i-1].x,p.samples[i].z-p.samples[i-1].z)<=2.001);if(p.closed)assert.deepEqual(roadAt(p,0),roadAt(p,p.distance));}for(const x of [{shape:'custom',points:'bad'},{shape:'custom',points:'[[0,0],[1,0]]'},{shape:'custom',closed:true,points:'[[0,0],[30,30],[0,30],[30,0]]'},{width:1e8},{shape:'custom',points:'[]'.repeat(1200)}])assert.throws(()=>roadGeometry(x));});
test('actual Rapier convex-hull surface rays and semantic shoulder/road masks agree after editor movement',async()=>{
 const r=record({shape:'loop',radius:32,width:7,shoulder:1.1},{position:[8,0,-7],rotation:[0,.37,0],scale:[1,1,1]}),path=roadGeometry(r.parameters),rt=buildRoad(r,{});rt.object.position.fromArray(r.transform.position);rt.object.rotation.y=.37;rt.object.updateMatrixWorld(true);
 rt.object.traverse(o=>{if(o.isMesh){const n=o.geometry.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(n.getY(i)>.99,'top road winding faces upward');}});
 const mask=new SurfaceMask([r]),R=await loadRapier(),world=new R.World({x:0,y:-9.81,z:0}),hulls=rt.colliders();assert.equal(hulls.length,path.steps);
 try{for(const h of hulls){const d=R.ColliderDesc.convexHull(new Float32Array(h.pts));assert.ok(d);world.createCollider(d.setTranslation(...h.c));}world.step();
 const at=(s,u)=>{const a=roadAt(path,s,u),w=new THREE.Vector3(a.x,0,a.z).applyMatrix4(rt.object.matrixWorld);return {x:w.x,z:w.z};};
 for(let i=0;i<=path.steps;i++)for(const u of [-3.9,0,3.9]){const q=at(path.distance*i/path.steps,u),ray=world.castRay(new R.Ray({x:q.x,y:2,z:q.z},{x:0,y:-1,z:0}),4,true);assert.ok(ray&&Math.abs(ray.timeOfImpact-1.94)<.012,'road seam '+i);assert.equal(mask.classify(q.x,q.z,0),'asphalt');assert.equal(mask.driveRoadAt(q.x,q.z,0),true);}
 const q=at(path.distance*.3,path.half+2);assert.equal(mask.driveRoadAt(q.x,q.z,0),false);assert.equal(world.castRay(new R.Ray({x:q.x,y:2,z:q.z},{x:0,y:-1,z:0}),4,true),null);
 }finally{world.free();rt.dispose();}
});
test('existing Core level presets are ordinary editable records, road and car/spawn share valid lane anchors',()=>{for(const id of ['scenic-drive','sand-drive']){const g=GAMES.find(x=>x[0]===id),spec=specsOf(id),road=spec.find(x=>x.prefab==='drive.road'),car=spec.find(x=>x.prefab==='vehicle.car'),spawn=spec.find(x=>x.prefab==='spawn.player'),mask=new SurfaceMask([record(road.parameters)]);assert.ok(g&&spec.length>=20&&road&&car&&spawn);assert.ok(mask.driveRoadAt(car.position[0],car.position[2],0));assert.ok(Math.hypot(car.position[0]-spawn.position[0],car.position[2]-spawn.position[2])<2.7);assert.equal(roadGeometry(road.parameters).closed,true);assert.ok(!spec.some(q=>q.prefab==='logic.race'),'no finite race ends the free drive');assert.equal(JSON.stringify(JSON.parse(JSON.stringify(spec))),JSON.stringify(spec));}});
test('actual granular sand excludes road and presses offroad, not fake texture-only reactiveness',()=>{
 const path=roadGeometry({shape:'straight',length:80,width:8,shoulder:1}),r=record({shape:'straight',length:80,width:8,shoulder:1}),mask=new SurfaceMask([r]);
 const T={hAt:()=>0,stamp(){},h:new Float32Array(W*W),hb:new Float32Array(W*W),paint:new Uint8Array(PN*PN*4),uniforms:{uSandH:{value:null},uSandOn:{value:0}},preset:'blank',rev:1,hasSurf:false};
 const a={terrain:T,water:{level:-60},level:true,levelSurface:'reactive-sand',surface:()=>mask,entities:{rev:1}};
 const sw=new SandWorld(a);sw.rebuild();assert.ok(sw.ready);assert.equal(sw.thick(0,0),0);assert.ok(sw.thick(10,0)>1);assert.equal(sw.foot(0,0,0),false);assert.equal(sw.foot(14,0,0),true);const st={};for(let i=0;i<240;i++)sw.wheel(st,10,i*.05-6,0,3,3700,.05,.24,1/60);assert.ok(sw.sim.at(12,0)-sw.sim.at(10,0)>.015,'real rut depth');assert.equal(sw.wheel({},0,0,2,0,4000,.2,.25,1/60).active,false);
 T.rev++;sw.update(1/60);assert.equal(sw.stale,true);sw.extAt=performance.now()-250;sw.update(1/60);assert.equal(sw.stale,false,"unchanged pending revision does not restart debounce");assert.equal(sw.rev,T.rev);
 sw.tex.dispose();sw.tileTex.dispose();
});
test('reactive authored height snapshot survives Play rollback and terrain pack preserves pre-drive data',async()=>{
 const t=Object.create(Terrain.prototype);Object.assign(t,{h:new Float32Array(W*W),base:new Float32Array(W*W),paint:new Uint8Array(PN*PN*4),surf:new Uint8Array(PN*PN),hasSurf:false,seed:101,preset:'blank'});t.h[12]=.5;
 const a={terrain:t,levelSurface:'reactive-sand',entities:{serialize:()=>[],recs:new Map()},core:{hist:[],ptr:0,emit(){}},cam:{yaw:0,pitch:0,dist:4,target:new THREE.Vector3()},snapshotTerrain:()=>({h:t.h.slice(),p:t.paint.slice(),s:t.surf.slice(),seed:t.seed,preset:t.preset}),restoreTerrain:(s)=>{t.h.set(s.h);t.paint.set(s.p);},sandw:{stale:false,ready:true}};
 const p=new PlaySession(a);p.begin();const before=await t.pack(p.snap.reactiveTerrain);t.h[12]=-1;t.paint[0]=2;const during=await t.pack(p.snap.reactiveTerrain);assert.deepEqual(during,before);p.end();assert.equal(t.h[12],.5);assert.equal(t.paint[0],0);assert.equal(a.sandw.stale,true);
});
