import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bulbMaterial, bulbCloud, lampMap } from '../projects/templates/open-world/lighting.js';
import { Beams } from '../projects/templates/open-world/beams.js';
import { finishCar } from '../projects/templates/open-world/carfinish.js';
const world = () => ({a:{graphicsFine:()=>false,fine:true},dark:1,climate:{fog:()=>1,wet:0},group:new THREE.Group(),tiles:new Map(),focus:()=>({x:0,z:0}),origin:{x:0,z:0},actorFloor:()=>0,sim:{actors:new Map()}});
const profile=(source) => {
  const m=source.match(/a \* a \* ([\d.]+) \+ pow\(a, (\d+)\.\) \* ([\d.]+)/);
  assert.ok(m,source);
  const [k,e,c]=m.slice(1).map(Number);
  return d=>{const t=Math.max(0,Math.min(d,1)),a=1-(3*t*t-2*t*t*t);return k*a*a+c*a**e;};
};
test('lamp and traffic optical peaks limited, monotonic edge fade and zero daylight',()=>{
  for (const m of [bulbMaterial(),new Beams(world()).dots.material]) {
    assert.match(m.fragmentShader,/1\. - smoothstep\(0\., 1\.,/);
    assert.match(m.fragmentShader,/\* uNight/);
    const f=profile(m.fragmentShader);
    assert.ok(f(0)<=1.42+1e-9 && f(0)>=1);
    assert.equal(f(1),0);
    for(let i=1;i<=100;i++)assert.ok(f(i/100)<=f((i-1)/100)+1e-10);
    assert.ok(f(.5)<.08);
  }
});
test('near glare is screen-scaled but the distant point remains visible',()=>{
  assert.match(bulbMaterial().vertexShader,/clamp\(s, 2\.2, min\(42\., max\(2\.2, uPx \* \.025\)\)\)/);
  assert.match(new Beams(world()).dots.material.vertexShader,/clamp\(s, 2\., min\(34\., max\(2\., uPx \* \.020\)\)\)/);
  const m=bulbCloud([[0,0,0,0,0],[10,0,0,0,1],[20,0,0,0,2]],bulbMaterial());
  assert.equal(m.geometry.attributes.position.count,3);assert.ok(m.geometry.attributes.tone.getX(2)>m.geometry.attributes.tone.getX(0));
});
test('traffic brakes are visibly distinct and tiers do not lose road-light pools',()=>{
  const w=world();const actor={kind:'car',vc:'sedan',x:0,z:15,yaw:0,v:.5};w.sim.actors.set(1,actor);
  const b=new Beams(w);b.eye=new THREE.Vector3(0,1,0);b.update(900);
  const brake=b.pt[4];actor.v=8;b.update(900);
  assert.ok(brake>b.pt[4]*2 && brake<1.1);assert.equal(b.pools.count,1);assert.equal(b.cones.visible,false);
  w.dark=0;b.update(900);assert.equal(b.g.visible,false);
});
test('fleet finish keeps real shading and only bounded lamp emission for enabled fleet',()=>{
  const sh=()=>({uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <common>\n#include <opaque_fragment>'});
  const on=finishCar(new THREE.MeshStandardMaterial(),'fleet',true),off=finishCar(new THREE.MeshStandardMaterial(),'fleet',false);
  const a=sh(),b=sh();on.onBeforeCompile(a);off.onBeforeCompile(b);
  assert.match(a.fragmentShader,/hot\*vec3\(1\.4,1\.18,\.92\)\+red\*vec3\(\.75,\.035,\.02\)/);
  assert.doesNotMatch(b.fragmentShader,/hot\*vec3/);
  // The original synthetic reflection hotspot was 7.0 plus its broad lobe,
  // duplicating direct PBR sunlight. Test physical shading retention and the
  // actual bounded revised coefficients instead of freezing that old artifact.
  for (const source of [a.fragmentShader,b.fragmentShader]) {
    assert.match(source,/float sd=max\(dot\(cr,uCarSun\),0\.\);/);
    const lobes=source.match(/seen\+=uCarSunC\*mtnSun\*\(pow\(sd,([\d.]+)\)\*([\d.]+)\+pow\(sd,([\d.]+)\)\*([\d.]+)\)\*\(paint\+pane\)\*gloss;/);
    assert.ok(lobes,'secondary sunlight retains mountain and material gates');
    const [narrow,peak,broad,tail]=lobes.slice(1).map(Number);
    assert.ok([narrow,peak,broad,tail].every(Number.isFinite));
    assert.ok(narrow>=900 && broad>=60 && peak>0 && tail>0);
    const f=d=>peak*d**narrow+tail*d**broad;
    assert.equal(f(0),0); assert.ok(f(1)<=.60);
    assert.ok(f(.9)<.001,'broad reflection fades far from specular direction');
    for(let i=1;i<=100;i++) assert.ok(f(i/100)>=f((i-1)/100)&&f(i/100)<=.60);
    const blend=source.match(/fr=min\(fr,([\d.]+)\);/);
    assert.ok(blend && Number(blend[1])>0 && Number(blend[1])<=.68);
    assert.match(source,/outgoingLight=outgoingLight\*\(1\.-fr\)\+seen\*fr;/);
    assert.ok(1-Number(blend[1])>=.32-1e-9,'real PBR shading remains significant even at grazing angles');
  }
  assert.match(a.fragmentShader,/outgoingLight\+=uCarNight\*\(hot\*vec3\(1\.4,1\.18,\.92\)\+red\*vec3\(\.75,\.035,\.02\)\);/);
  assert.match(a.fragmentShader,/hot=\(1\.-paint\)\*step\(\.8,vCarC\.r\)\*step\(\.8,vCarC\.g\)\*step\(\.45,vCarC\.b\), red=\(1\.-paint\)\*step\(\.35,vCarC\.r\)\*step\(vCarC\.g,\.05\)/);
  // The authored head/brake lamp masks cannot overlap, paint never emits,
  // and daylight multiplies the entire emission by zero (not reflection).
  for(const night of [0,.5,1]) for(const paint of [0,1]) for(const r of [0,.35,.8,1]) for(const g of [0,.05,.8,1]) for(const b of [0,.45,1]) {
    const hot=(1-paint)*+(r>=.8)*+(g>=.8)*+(b>=.45),red=(1-paint)*+(r>=.35)*+(g<=.05);
    assert.ok(hot+red<=1);
    const emission=night*(hot*1.4+red*.75);
    assert.ok(emission>=0&&emission<=1.4);
    if(!night||paint)assert.equal(emission,0);
  }
});
