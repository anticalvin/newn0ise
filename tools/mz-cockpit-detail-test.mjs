import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {speedNeedleAngle,cockpitDetails} from '../src/core/cockpit-detail.js';
import {VEHICLES,buildCarModel,GROUND} from '../src/core/carmodel.js';import {cockpitView} from '../src/core/perspective.js';
const ctx=new Proxy({},{get:(_,p)=>p==='measureText'?()=>({width:20}):()=>{},set:()=>true});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
test('actual road speed needle reports 0, 60, 120 and 240 km/h; reverse uses magnitude and non-finite inputs cannot move it',()=>{
 for(const [kph,z] of [[0,-45],[60,22.5],[120,90],[180,157.5],[240,225]])assert.ok(Math.abs(speedNeedleAngle(kph/3.6)*180/Math.PI-z)<1e-10);
 assert.equal(speedNeedleAngle(40),speedNeedleAngle(-40));assert.equal(speedNeedleAngle(Infinity),speedNeedleAngle(0));assert.equal(speedNeedleAngle(100),speedNeedleAngle(240/3.6));
});
test('all 25 actual built stock vehicles retain wheel and driver/passenger anchors and low detail below the forward sightline',()=>{
 let top=-Infinity,maxTriangles=0;
 for(const id of Object.keys(VEHICLES)){const m=buildCarModel(id),d=m.dims;
  m.root.position.y=.8;m.root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(m.dashboard.root);
  assert.ok(b.max.y<d.H-.1,id+' cluster below roof');assert.ok(b.min.x>-d.W/2&&b.max.x<d.W/2,id+' within cab width');
  assert.ok(!m.dentMeshes.includes(m.dashboard.needle),id);assert.equal(m.dashboard.root.parent,m.body);
  const cam=new T.PerspectiveCamera(58,960/600,.045,180);assert.ok(cockpitView(cam,m.root,m,Math.PI,.15),id);cam.updateMatrixWorld(true);
  let highest=-Infinity,tri=0;for(const o of m.dashboard.root.children){const g=o.geometry;tri+=(g.index?.count??g.attributes.position.count)/3;const a=g.attributes.position;for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const v=p.clone().applyMatrix4(cam.matrixWorldInverse);if(v.z<-.045){p.project(cam);highest=Math.max(highest,p.y);}}}
  maxTriangles=Math.max(tri,maxTriangles);top=Math.max(top,highest);
  assert.ok(tri<1500,id+' bounded '+tri);assert.ok(highest<.1,id+' upper screen '+highest);
  const eye=cam.position.clone(),q=cam.quaternion.clone(),before=m.anchors.seat.slice();m.setInstrumentSpeed(12);m.dashboard.root.visible=false;assert.ok(cockpitView(cam,m.root,m,Math.PI,.15),id);assert.ok(cam.position.distanceTo(eye)<1e-9&&cam.quaternion.angleTo(q)<1e-7,id+' same driver view');assert.deepEqual(m.anchors.seat,before);m.dispose();
 }
 console.log({models:Object.keys(VEHICLES).length,maxTriangles,highestProjectedNDC:top});
});
