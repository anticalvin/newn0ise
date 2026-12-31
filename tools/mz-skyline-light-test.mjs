import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {Blocks,BYTES,skylineMaterial} from '../projects/templates/open-world/skyline.js';
import {GROUND} from '../projects/templates/open-world/ground.js';
import {PHOTO_SURFACE} from '../src/core/photographic.js';
test('packed skyline retains existing count, tile omission, layers and origin',()=>{
 const buf=new ArrayBuffer(3*BYTES),I=new Int16Array(buf),U=new Uint8Array(buf);
 [[12,20,104,220],[44,56,115,120],[1200,1600,1800,400]].forEach((q,i)=>{I.set(q,i*8);U.set([20,30,90,i===0?0:1,180,150,130,3],i*16+8);});
 const B=new Blocks(buf);assert.equal(B.shown,3);assert.equal(B.sectors.length,1);const s=B.sectors[0];assert.equal(s.pos.array[1],10.399999618530273);assert.ok(s.mesh.receiveShadow);assert.ok(!s.mesh.castShadow);assert.equal(s.mesh.geometry.getAttribute('position').count,42);
 const n=s.mesh.geometry.getAttribute('normal');assert.equal(n.count,42);assert.equal(Math.abs(n.getZ(0)),1);assert.ok(n.getY(24)>.4);assert.equal(Math.abs(n.getX(36)),1);
 B.update({origin:{x:1000,z:-2000},tiles:new Map([['0_0',{state:'ready',lod:'mid',key:'0_0',mBld:{userData:{u:{uFade:{value:1}}}}}]])});
 assert.equal(B.shown,1);assert.deepEqual(B.mesh.position.toArray(),[-1000,0,2000]);assert.equal(s.mesh.geometry.instanceCount,1);B.dispose();
});
test('distant PBR uses actual geometry normal, shared cal and no fog self light',()=>{
 const m=skylineMaterial(),sh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(sh);
 assert.ok(m.isMeshStandardMaterial);assert.equal(sh.uniforms.uPhoto,PHOTO_SURFACE);assert.equal(sh.uniforms.uShade,GROUND.uShade);
 assert.match(sh.vertexShader,/vec3 objectNormal=vec3\(nLocal.x\*cN/);assert.match(sh.fragmentShader,/mountainSun\(vP\)/);assert.match(sh.fragmentShader,/roughnessFactor=mix/);assert.doesNotMatch(sh.fragmentShader,/diffuseColor.rgb\s*\*\s*fogColor/);assert.match(sh.fragmentShader,/lit\*\.95/);assert.match(sh.fragmentShader,/smoothstep\(30\., 420\., max\(0\.,vWall.y\)\)/);assert.match(sh.fragmentShader,/uNight\*mix\(aperture/);m.dispose();
});
