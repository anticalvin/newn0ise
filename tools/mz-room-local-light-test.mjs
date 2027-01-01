import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Room,lampLit} from '../projects/templates/open-world/homes.js';
import {Kit} from '../projects/templates/open-world/stage.js';
import {roomLit,tune,ROOM_SURFACE_GLSL} from '../projects/templates/open-world/roomlight.js';
import {FIXTURE} from '../projects/templates/open-world/fixture-surface.js';
import {FLATS} from '../projects/templates/open-world/homeplan.js';
import {GROUND} from '../projects/templates/open-world/ground.js';
const SH=()=>({uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <emissivemap_fragment>\n#include <lights_fragment_end>'});
test('semantic surface tags survive welded room geometry without geometry groups or new draws',()=>{
 const R=new Room(new Kit(''),'fixture');
 for(const [i,f] of Object.values(FIXTURE).slice(4).entries())R.box(i,0,0,1,.1,1,0x958269,false,0,f);
 R.finish(null,null,roomLit);
 const m=R.g.children[0];assert.equal(R.g.children.length,1);assert.equal(m.geometry.groups.length,0);
 const a=m.geometry.attributes.packedFinish;assert.ok(a.count===m.geometry.attributes.position.count);assert.deepEqual([...new Set(a.array)],Object.values(FIXTURE).slice(4));const sh=SH();m.material.onBeforeCompile(sh);assert.equal(sh.uniforms.uCity,GROUND.uCity);assert.ok(sh.vertexShader.includes('vRoomFinish=packedFinish'));assert.ok(sh.fragmentShader.includes('taggedRoom(diffuseColor.rgb'));
 assert.match(ROOM_SURFACE_GLSL,/1\.-smoothstep\(\.42,\.62/);assert.match(sh.fragmentShader,/up\*\.065\+\.006/);R.dispose();
});
test('ordinary interior lights retain explicit local rectangles and schedules, not exterior light',()=>{
 const m=roomLit(new THREE.MeshStandardMaterial()),sh=SH();m.onBeforeCompile(sh);
 const env={day:1,lightDir:new THREE.Vector3(0,1,0),sun:{intensity:5,color:new THREE.Color(1,1,1)},p:{cloud:.2}},lamps=[[0,2.4,0,1,[-2,2,-2,2],[1,.8,.7]],[5,2.4,0,1,[3,7,-2,2],[1,.8,.7]]],panes=[{x:2,y:1.6,z:0,w:1,h:.5,nx:-1,nz:0,r:[-2,2,-2,2]}];
 tune(m,lamps,panes,0,1.5,0,env,0,2.6);assert.deepEqual(m.userData.room.uLampR.value[0].toArray(),[-2,2,-2,2]);assert.deepEqual(m.userData.room.uPaneR.value[0].toArray(),[-2,2,-2,2]);assert.match(sh.fragmentShader,/reflectedLight\.directDiffuse=vec3\(0\.\)/);m.dispose();
});
test('fixed apartment mask stays inside its actual closed shell, never the Salt Air veranda; other shared lamp hosts unchanged',()=>{
 const F=FLATS.salt,closed=lampLit(new THREE.MeshStandardMaterial(),F.lamps,{...F,front:2.82,window:'front'}),sh=SH();closed.onBeforeCompile(sh);
 assert.deepEqual(sh.uniforms.uFlatBounds.value.toArray(),[F.half,F.back,2.82,F.high]);assert.ok(sh.fragmentShader.includes('flatMask()'));assert.equal(sh.uniforms.uFlatFrontInset.value,-.18);assert.ok(sh.fragmentShader.includes('uFlatBounds.z+uFlatFrontInset'));assert.ok(sh.fragmentShader.includes('mix(1.,.035,fm)'));
 const other=lampLit(new THREE.MeshStandardMaterial(),F.lamps),base=SH();other.onBeforeCompile(base);assert.ok(!base.uniforms.uFlatBounds);assert.ok(!base.fragmentShader.includes('flatMask()'));
 assert.notEqual(closed.customProgramCacheKey(),other.customProgramCacheKey());closed.dispose();other.dispose();
});
