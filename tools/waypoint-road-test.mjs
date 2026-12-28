import test from 'node:test';import assert from 'node:assert/strict';
import {Life} from '../projects/templates/open-world/life.js';
import {Guide,trail,roadGround} from '../projects/templates/open-world/guide.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {turnCard} from '../projects/templates/open-world/hud.js';
const frame={toLocal:(lat,lon)=>({x:lon*111320,z:lat*110570})};
const point=(x,z)=>[x/111320,z/110570];
function state({x=40,z=0,route=true,target=[250,0],driving=true}={}){
 const points=[point(0,0),point(0,200),point(250,200)],r=route?{points,at:[0,200,450],names:['','Road A','Road B']}:null;
 const [lon,lat]=point(...target), w={frame,driving,car:{x,z,y:0},walker:{x,z,y:0},say:()=>{},a:{}};
 const L=Object.assign(Object.create(Life.prototype),{nav:{lat,lon,n:'Target',r},w,navI:0,navT:0,navId:1,rerouting:true});
 return L;
}
test('no off-road player connector; turn continues along road',()=>{
 const L=state(); L.stepNav(.1); assert.equal(L.navLine[0].x,0);assert.equal(L.navLine[0].z,0);
 assert.ok(trail(L.navLine).every(([x,z])=>Math.abs(x)<1e-6||Math.abs(z-200)<1e-6));
 assert.ok(L.nextUp);
});
test('missing road route preserves pin but omits world path',()=>{const L=state({route:false});L.stepNav(.1);assert.equal(L.navLine,null);assert.ok(L.nav);assert.equal(L.nextUp.turn,'Approach');assert.equal(turnCard(L.nextUp).text,'Pin kept · find your own approach');});
test('car reaching mapped road end retains distant pin honestly',()=>{const L=state({x:250,z:200,target:[250,0]});L.stepNav(.1);assert.ok(L.nav);assert.equal(L.navLine,null);assert.equal(L.nextUp.far,'Road end');assert.match(L.nextUp.name,/walking approach/);});
test('walking to actual pin completes route without stale arrows',()=>{const L=state({x:250,z:0,target:[250,0],driving:false});L.stepNav(.1);assert.equal(L.nav,null);assert.equal(L.navLine,null);});
test('route more than 140 metres away emits no shortcut',()=>{const L=state({x:500,z:-500});L.stepNav(.1);assert.equal(L.navLine,null);});
test('one-vertex route has no NaN or false path',()=>{const L=state();L.nav.r.points=[point(0,0)];L.nav.r.at=[0];L.nav.r.names=[''];L.stepNav(.1);assert.equal(L.navLine,null);assert.equal(L.nextUp.far,'Road end');});
const road={edge:{a:{x:0,z:0},b:{x:0,z:200},cls:{w:7,car:true},r:{c:'residential',tight:true}},d:0,x:0,z:40};
function world(){const graph=new RoadGraph();graph.addTile('test',{roads:[{id:1,c:'residential',tight:true,p:[0,0,0,2000]}]},0,0);return {driving:true,graph,groundAt:()=>0,near:()=>[],bi:new BuildingIndex()};}
test('road-only footprint rejects off-road and perpendicular alignment',()=>{const w=world();assert.ok(roadGround(w,0,40,0));assert.equal(roadGround(w,15,40,0),null);assert.equal(roadGround(w,0,40,Math.PI/2),null);});
test('road markers reject actual solid box and building footprint result',()=>{const w=world();w.near=()=>[{c:[0,1,40],h:[1,1,1],q:[0,0,0,1]}];assert.equal(roadGround(w,0,40,0),null);w.near=()=>[];w.bi.addTile('solid',{buildings:[{id:3,p:[-20,380,20,380,20,420,-20,420]}]},0,0);assert.equal(roadGround(w,0,40,0),null);});
test('height-aware box test allows elevated roadway',()=>{const w=world();w.groundAt=()=>6;w.near=()=>[{c:[0,1,40],h:[1,1,1],q:[0,0,0,1]}];assert.equal(roadGround(w,0,40,0).h,6);});
import {OverviewMap} from '../projects/templates/open-world/map.js';
test('stick panning keeps map canvas focus, not a random button',()=>{let focus=0,draw=0;const m={ready:true,el:{classList:{add(){}}},view:{x:0,y:0,k:1},W0:100,H0:100,cv:{focus:o=>{assert.equal(o.preventScroll,true);focus++;}},draw:()=>draw++};OverviewMap.prototype.steer.call(m,.02,1,0,0);assert.equal(focus,1);assert.equal(draw,1);});
