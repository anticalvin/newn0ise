import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SignFalls } from '../projects/templates/open-world/sign-falls.js';
import { StopSigns, StopRule } from '../projects/templates/open-world/stops.js';
import { RoadKit } from '../projects/templates/open-world/roadkit.js';
import { CLASSES } from '../projects/templates/open-world/roads.js';
import { Car } from '../projects/templates/open-world/vehicle.js';

const height=()=>0, signals={rev:1,info:()=>({on:false})};
function star(k,x,z) {
  const n={k,x,z,edges:new Set()};
  [[0,60,'tertiary','Main',60],[0,-60,'tertiary','Main',60],[60,0,'residential','Side',30]].forEach(([dx,dz,c,name,maxspeed],i)=>{
    const b={k:k+i,x:x+dx,z:z+dz,edges:new Set()},e={a:n,b,c,cls:CLASSES[c],len:60,way:k+i,r:{c,p:[],name,maxspeed}};
    n.edges.add(e);b.edges.add(e);
  });return n;
}
const graph=()=>({nodes:new Map([['a',star('a',0,0)],['b',star('b',95,95)]]),clearOfRoads:()=>true});
const sweep=(p,o={})=>({x:p.x,z:p.z-5,nx:p.x,nz:p.z+5,y:p.y,yaw:0,width:1.8,length:4.2,dt:.2,...o});
const mat=(m,i)=>{let a=new THREE.Matrix4();m.getMatrixAt(i,a);return a.elements;};

test('actual StopSigns batches tilt one post, retain markings and stop priority, survive origin rebase, restore after unload',()=>{
  const g=graph(),rule=new StopRule(signals),s=new StopSigns(new THREE.Group(),g,rule,signals);
  s.update(0,0,0,0,0,height);
  assert.equal(s.falls.entries.length,2);
  const [p,other]=s.falls.entries, original=mat(s.pole,p.slot), unaffected=mat(s.pole,other.slot),paint=mat(s.line,0),priority=[...rule.at(g.nodes.get('a')).all];
  assert.equal(s.falls.hit(sweep(p),0),1);
  s.update(.6,0,0,0,0,height);
  assert.notDeepEqual(mat(s.pole,p.slot),original);
  assert.deepEqual(mat(s.pole,p.slot),mat(s.sign,p.slot));
  assert.deepEqual(mat(s.pole,p.slot),mat(s.back,p.slot));
  assert.deepEqual(mat(s.pole,other.slot),unaffected);
  assert.deepEqual(mat(s.line,0),paint);
  assert.deepEqual([...rule.at(g.nodes.get('a')).all],priority);
  s.update(1,0,0,100,-100,height);
  const q=s.falls.entries.find(q=>q.id===p.id);
  assert.equal(mat(s.pole,q.slot)[5],mat(s.sign,q.slot)[5]);assert.ok(mat(s.pole,q.slot)[5]<.2);
  s.update(5,500,500,100,-100,height);assert.equal(s.falls.fallen.size,0);
  s.update(9,0,0,0,0,height);assert.deepEqual(mat(s.pole,0),original);
});
test('actual RoadKit preserves name/speed faces and moves only impacted plate vertices',()=>{
  const g=graph(),r=new RoadKit(new THREE.Group(),g,new StopRule(signals));
  r.update(0,0,0,0,0,height);
  const p=r.falls.entries.find(p=>p.batch==='names'),other=r.falls.entries.find(q=>q.id!==p.id&&q.batch==='names');
  assert.ok(p&&other);
  const all=r.names.geometry.attributes.position.array.slice(),norms=r.names.geometry.attributes.normal.array.slice();
  assert.equal(r.falls.hit(sweep(p),0),1);
  r.update(.6,0,0,0,0,height);
  const out=r.names.geometry.attributes.position.array, n=r.names.geometry.attributes.normal.array;
  assert.notDeepEqual(out.slice(p.start*3,p.end*3),all.slice(p.start*3,p.end*3));
  assert.notDeepEqual(n.slice(p.start*3,p.end*3),norms.slice(p.start*3,p.end*3));
  assert.deepEqual(out.slice(other.start*3,other.end*3),all.slice(other.start*3,other.end*3));
  assert.ok(mat(r.poles,p.slot)[5]<.2);
  assert.equal(r.falls.hit(sweep(p),.7),0);
  r.update(1,0,0,100,-100,height);assert.ok(mat(r.poles,r.falls.entries.find(q=>q.id===p.id).slot)[5]<.2);
});
test('actual Car sweeps the post at 30/60/120Hz; stationary, other deck, near miss and blocked movement do not damage signs',()=>{
  for(const hz of [30,60,120]) {
    const car=new Car({physicsOnly:true});car.speed=20;car.z=-6;
    const f=new SignFalls();f.replace([{id:'target',x:0,y:0,z:0},{id:'near-miss',x:2,y:0,z:0},{id:'other-deck',x:0,y:5,z:0}]);
    const w={car,driving:true,groundAt:height,roadAt:()=>null,resolve:(x,z)=>({x,z,moved:false}),sim:{hitRoadSigns:s=>f.hit(s,0)}};
    for(let i=0;i<hz/2;i++) car.update(1/hz,1,0,false,w);
    assert.deepEqual([...f.fallen.keys()],['target']);
    assert.equal(f.hit(sweep({x:2,y:0,z:0},{nx:0,nz:-5,dt:1}),0),0);
  }
  const car=new Car({physicsOnly:true});car.speed=20;car.z=-6;
  const f=new SignFalls();f.replace([{id:'behind-wall',x:0,y:0,z:2}]);
  const w={car,driving:true,groundAt:height,roadAt:()=>null,resolve:(x,z)=>z>-4?{x,z:-4,moved:true}:{x,z,moved:false},sim:{hitRoadSigns:s=>f.hit(s,0)}};
  for(let i=0;i<30;i++)car.update(1/60,1,0,false,w);
  assert.equal(f.fallen.size,0);
});
