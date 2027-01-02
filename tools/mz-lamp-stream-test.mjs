// Exact local-light owner continuity, lamp map publishing, and stream priority.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Beams,streetSlots,streetGain} from '../projects/templates/open-world/beams.js';
import {lampMap,shopLampMap,headOf} from '../projects/templates/open-world/lighting.js';
import {LampWindow} from '../projects/templates/open-world/ground.js';
import {dressingPriority,leadSpeed,leadPoints,lampPostVisible} from '../projects/templates/open-world/lead.js';
test('early road irradiance survives late shop update and refreshes stationary local light window',()=>{
  const lamps=[[100,0,100,0,1]],shops=[[100,100],[110,110]],early=lampMap(lamps),late=lampMap(lamps,1000,shops);
  const t={key:'x',ox:0,oz:0,lampTex:early},w={tiles:new Map([['x',t]])},L=new LampWindow();
  assert(L.update(w,100,100));const k=(50*500+50)*4,red=early.image.data[k];
  assert(red>0);assert.equal(early.image.data[k+2],0);
  shopLampMap(early,shops,1000);assert.equal(early.image.data[k],red);
  assert.deepEqual(early.image.data,late.image.data);assert(L.update(w,100,100),'same stationary player must receive late map revision');assert(!L.update(w,100,100));
  L.dispose();early.dispose();late.dispose();
});
test('fast approach allocates before entering light range, holds ownership at nearest tie and has no direction-dependent camera change',()=>{
  const t={},candidates=[0,32,64,96].map(z=>{const record=[0,0,z,0,0], [x,y,zz]=headOf(record);return{x,y,z:zz,record,t};});let slots=[],first=1000;
  for(let frame=0;frame<180;frame++){const z=-70+44*frame/60;slots=streetSlots(candidates,slots,2,{x:0,z},44,0,1/60);assert(slots.filter(Boolean).length<=2);const a=slots.find(s=>s?.record===candidates[0].record);if(a){first=Math.min(first,z);if(z>=-20&&z<12)assert(streetGain(a)>.9);}}
  assert(first< -40,'light selected before its direct range');
  slots=streetSlots(candidates,[],2,{x:0,z:32},0,0,.1);
  const ids=slots.map(s=>s?.record);
  for(let i=0;i<60;i++){slots=streetSlots(candidates,slots,2,{x:0,z:32+Math.sin(i)*.6},0,i%2?Math.PI:0,1/60);assert.deepEqual(slots.map(s=>s?.record),ids);}
});
test('same physical bank remains bounded, rebase and camera-only lookback keep every lamp identity, dusk switches off',()=>{
  const t={key:'a',ox:0,oz:0,group:new THREE.Group(),street:{lamps:[[0,0,0,0,1],[0,0,32,0,1],[0,0,64,0,1],[0,0,96,0,1]]}},car={x:0,z:-45,speed:44,yaw:0,root:{visible:false}},w={T:1000,group:new THREE.Group(),origin:{x:0,z:0},focus:()=>car,car,driving:true,dark:1,climate:{fog:()=>1,wet:0},a:{graphicsFine:()=>true,fine:true},tiles:new Map([['a',t]]),sim:{actors:new Map()}};
  const b=new Beams(w);b.eye=new THREE.Vector3();
  for(let i=0;i<30;i++){car.z+=44/60;b.update(500,1/60);}
  const owners=b.streetOwners.map(s=>s?.record),pos=b.local.lights[0].position.clone();
  b.eye.set(100,2,-100);w.origin.x+=50;b.update(500,1/60);assert.deepEqual(b.streetOwners.map(s=>s?.record),owners);assert.equal(b.local.lights[0].position.x,pos.x-50);assert.equal(b.local.lights.length,6);
  w.tiles.clear();b.update(500);assert(b.local.lights.slice(0,3).every(l=>l.intensity===0),'unloaded candidates must never linger');
  w.dark=0;b.update(500);assert(b.local.lights.every(l=>l.intensity===0));
});
test('imminent dressing is not starved at road speed; road priority stays above dressing; reverse lead remains behind',()=>{
  assert(dressingPriority(0,80)<340);assert(dressingPriority(0,80)>0);
  assert(dressingPriority(600,80)>600+320);
  assert(leadSpeed(-44,0,.25)<0);assert(leadPoints(0,0,0,leadSpeed(-44,0,.25)).at(-1).z<0);
  assert(lampPostVisible(false,670));assert(lampPostVisible(true,740));assert(!lampPostVisible(false,740));assert(!lampPostVisible(true,800));
});
test('physical owners see newly published lamps immediately, before the complete street job or movement threshold',()=>{
  const t={key:'a',ox:0,oz:0,group:new THREE.Group()},car={x:0,z:-4,speed:44,yaw:0,root:{visible:false}},w={T:1000,group:new THREE.Group(),origin:{x:0,z:0},focus:()=>car,car,driving:true,dark:1,climate:{fog:()=>1,wet:0},a:{graphicsFine:()=>true,fine:true},tiles:new Map([['a',t]]),sim:{actors:new Map()},lampRevision:0};
  const b=new Beams(w);b.update(500,1/60);assert.equal(b.streetPool.length,0);assert.ok(b.streetRefresh>1);
  t.lampPoints=[[0,0,0,0,1]];w.lampRevision++;
  b.update(500,1/60);assert.equal(t.street,undefined);assert.equal(b.streetOwners[0].record,t.lampPoints[0]);assert.ok(b.local.lights[0].intensity>0);
  assert.equal(b.local.lights.length,6);
});
test('lamp-critical work comes before unrelated shell/dress, never eclipsing equally imminent roads',async()=>{
  const {streamPriority}=await import('../projects/templates/open-world/lead.js');
  for(const speed of [16,44,80]){const p=phase=>streamPriority(0,0,phase,speed);assert.ok(p('road')<p('lamp')&&p('lamp')<p('shell')&&p('shell')<p('dress'));}
});
