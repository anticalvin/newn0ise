import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {streetWarm,streamPriority,streamCandidates,dressingPriority,shortLead,cellDistance,corridorDistance} from '../projects/templates/open-world/lead.js';
import {Clutter,FULL,SIMPLE,SMALL} from '../projects/templates/open-world/clutter.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {SurfaceMap} from '../projects/templates/open-world/surface.js';
import {Flora} from '../projects/templates/open-world/flora.js';
import {Blocks,BYTES,detailedBuildingsVisible} from '../projects/templates/open-world/skyline.js';
globalThis.document??={baseURI:'http://fixture.invalid/',createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};globalThis.Image??=class{};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
test('warm ahead without changing the facade LOD or walking radius; reverse and braking remain bounded',()=>{
 assert.ok(streetWarm(false,'mid',630,44));
 assert.ok(!streetWarm(false,'mid',700,44));
 assert.ok(streetWarm(true,'mid',740,44));
 assert.ok(streetWarm(true,'mid',520,9));
 assert.ok(!streetWarm(true,'mid',520,0));
 assert.ok(!streetWarm(false,'mid',520,2));
 assert.ok(streetWarm(false,'near',0,0));
 const f={x:-5,z:3,yaw:Math.PI/2},p=shortLead(f,44,4,175),q=shortLead(f,-44,4,175);
 assert.ok(Math.abs(p.x-170)<1e-8&&Math.abs(q.x+180)<1e-8);
 assert.equal(corridorDistance(f,p,50,3,30),0);
 assert.equal(cellDistance(f,50,3,30),25);
 assert.equal(streamPriority(100,100,'dress',0),dressingPriority(100,0));
});
test('national candidate lookup includes bounded predicted tiles and preserves mapped owners once',()=>{
 const a={key:'0_0',tx:0,tz:0},b={key:'1_0',tx:1,tz:0},calls=[];
 const f={x:0,z:0,yaw:Math.PI/2},tail=shortLead(f,44,15,720);
 const land={on:true,near:(x,z,r)=>(calls.push([x,z,r]),x>0?[{...a},b]:[{...a}])};
 assert.deepEqual(streamCandidates([a],land,f,[f,tail],1700),[a,b]);
 assert.equal(calls.length,2);assert.ok(calls[1][0]>650&&calls[1][2]===1700);
 assert.equal(streamCandidates([a],null,f,[f],1700)[0],a);
});
test('real GeoWorld job queue prioritises a missing immediate road, nearby street dress, then distant forecast',()=>{
 const logs=[],f={x:500,z:500,yaw:0},world=Object.assign(Object.create(GeoWorld.prototype),{T:1000,walker:f,leadV:44,nearing:()=>0,tiles:new Map(),stats:{}});
 const core=(tile,name)=>{tile.jobs=(function*(){logs.push(name);tile.jobs=null;})();return tile;};
 const current=core({key:'0_0',tx:0,tz:0},'immediate road'),future=core({key:'0_1',tx:0,tz:1},'forecast road');
 const g=(function*(){logs.push('street dress');})();g.streamRole='dress';
 const cut=(function*(){logs.push('optional cut');})();
 const nearby={key:'-1_0',tx:-1,tz:0,later:[g,cut]};
 // The neighbouring street is 500m away on this synthetic square; choose a
 // focus just 20m off its edge to reproduce predicted-distance ties.
 f.x=20;f.z=100;
 world.tiles=new Map([[future.key,future],[nearby.key,nearby],[current.key,current]]);
 world.runJobs(100);
 assert.deepEqual(logs,['immediate road','street dress','forecast road']);
 world.runJobs(100);assert.equal(logs.at(-1),'optional cut');
});
test('GeoWorld warms a mid tile without turning its existing facade LOD to near',()=>{
 const f={x:-730,z:100,yaw:Math.PI/2},t={tx:0,tz:0,key:'0_0',lod:'mid',state:'ready',street:{}};
 let made=0,dropped=0;const w=Object.assign(Object.create(GeoWorld.prototype),{T:1000,walker:f,leadV:44,addProps(t){made++;t.props=new THREE.Group();},dropProps(t){dropped++;t.props=null;}});
 w.applyLod(t,620);assert.equal(t.lod,'mid');assert.equal(made,1);assert.ok(!t.props.visible);
 f.x=-480;w.applyLod(t,620);assert.equal(made,1);assert.ok(t.props.visible);
 w.leadV=0;w.applyLod(t,620);assert.equal(dropped,1);
});
test('completed opaque building shell swaps exactly one owner before optional population work',()=>{
 const buf=new ArrayBuffer(BYTES);new Int16Array(buf).set([50,50,20,40]);new Uint8Array(buf).set([20,20,0,1,120,120,120,1],8);
 const B=new Blocks(buf),t={key:'0_0',state:'building',lod:'mid',mBld:{userData:{u:{uFade:{value:1}}}},bld:[new THREE.Group()],bldDetails:[new THREE.Group()]};
 const w=Object.assign(Object.create(GeoWorld.prototype),{origin:{x:0,z:0},horizon:{blocks:B},tiles:new Map([[t.key,t]])});
 t.bld[0].visible=detailedBuildingsVisible(t,B);B.update(w);assert.equal(B.shown,1);assert.ok(!t.bld[0].visible);
 w.publishShell(t);assert.equal(t.state,'building');assert.ok(t.shellReady&&t.bld[0].visible&&!t.bldDetails[0].visible);assert.equal(B.shown,0);
 t.lod='far';w.publishShell(t);assert.ok(!t.bld[0].visible);assert.equal(B.shown,1);B.dispose();
});
test('actual packed Cape parked cars and roadside geometry publish before an approach; exact models/records stable',()=>{
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_-1_4.json',import.meta.url)));
 const ox=-1000,oz=4000,Hf=new HeightField(d),H=(x,z)=>Hf.at(x,z),graph=new RoadGraph(),bi=new BuildingIndex(),surface=new SurfaceMap();
 graph.addTile('-1_4',d,ox,oz);bi.addTile('-1_4',d,ox,oz);surface.addTile('-1_4',d,ox,oz);
 const t={key:'-1_4',ox,oz,props:new THREE.Group(),data:d,hf:Hf};
 const f={x:ox-1000,z:oz,yaw:Math.PI/2};const w={regionKey:'capetown',group:new THREE.Group(),origin:{x:ox,z:oz},graph,bi,surface,surfaceOn:true,life:{stalls:{near:()=>false}},a:{env:{day:1}},flora:new Flora(),groundAt:(x,z)=>H(x-ox,z-oz),tileAt:()=>t,focus:()=>f,driving:true,leadV:44};
 const c=new Clutter(w),S=c.build(t,H),cell=[...S.cells.values()].find(o=>o.cars.length&&o.small.length);assert.ok(cell&&S.cars.length>20);
 const matrices=cell.cars.map(q=>q.slots.map(([m,i])=>{const M=new THREE.Matrix4();m.getMatrixAt(i,M);return M.toArray();}));
 f.z=cell.z;f.x=cell.x-50-SMALL-95;c.updateCells(S,f);assert.ok(cell.bits.visible);assert.ok(cell.far.visible&&!cell.full.visible);
 f.x=cell.x-50-SIMPLE-60;c.updateCells(S,f);assert.ok(cell.far.visible&&!cell.full.visible);
 f.x=cell.x-50-FULL+12;c.updateCells(S,f);assert.ok(cell.full.visible&&!cell.far.visible&&cell.bits.visible);
 const after=cell.cars.map(q=>q.slots.map(([m,i])=>{const M=new THREE.Matrix4();m.getMatrixAt(i,M);return M.toArray();}));
 assert.deepEqual(after,matrices);assert.equal(S.cars.length,S.count.cars);console.log({cars:S.cars.length,small:S.count.small,trees:S.count.trees,cellCars:cell.cars.length,cellSmall:cell.small.length,earlySmall:95,earlyProxy:60});
});
