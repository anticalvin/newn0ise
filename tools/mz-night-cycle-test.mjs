import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {WindowNightClock,nightRoll,NIGHT_OCCUPANCY,validNight} from '../projects/templates/open-world/night-cycle.js';
import {GROUND} from '../projects/templates/open-world/ground.js';
import {lampOn} from '../projects/templates/open-world/roomlight.js';import {skylineMaterial} from '../projects/templates/open-world/skyline.js';import {tileMaterial} from '../projects/templates/open-world/buildings.js';
test('one night persists through midnight/dawn, real noon advances exactly once; sleep and scrubbing are distinct',()=>{
 const a=new WindowNightClock(0,18);for(const h of [22,23.99,0,2,7,11.99])assert.equal(a.observe(h),0);assert.equal(a.observe(12),1);for(const h of [12,14,18,23,0,8])assert.equal(a.observe(h),1);
 a.observe(16,{scrub:true});assert.equal(a.seed,1);a.observe(2,{scrub:true});assert.equal(a.seed,1);a.observe(2,{rest:true});assert.equal(a.seed,2);a.observe(1);assert.equal(a.seed,2);
 const restore=new WindowNightClock(a.seed,a.hour);assert.equal(restore.observe(11.5),2);assert.equal(restore.observe(12),3);assert.equal(validNight(-1),0);assert.equal(validNight('4'),0);
});
test('legacy first night exact, deterministic next nights differ without continuously changing any room key',()=>{
 for(let i=0;i<100;i++)assert.equal(nightRoll(i/100,i,0),i/100);
 const a=Array.from({length:500},(_,i)=>+(nightRoll(((i*971)%1021)/1021,i*31,1)>.45)),b=Array.from({length:500},(_,i)=>+(nightRoll(((i*971)%1021)/1021,i*31,2)>.45));
 assert.deepEqual(a,Array.from({length:500},(_,i)=>+(nightRoll(((i*971)%1021)/1021,i*31,1)>.45)));
 assert.ok(a.reduce((n,k,i)=>n+Number(k!==b[i]),0)>175);
 for(const k of [a,b])assert.ok(k.reduce((n,i)=>n+i,0)>180&&k.reduce((n,i)=>n+i,0)<350);
});
test('interior lamp rules remain daytime, occupied public room and hospital-safe; only decorative night choice varies',()=>{
 let changed=0;for(let i=0;i<150;i++){const p={home:true,open:true};assert.equal(lampOn('bed',i,7121,14,p,'house',false,1),lampOn('bed',i,7121,14,p,'house',false,2));assert.equal(lampOn('ward',i,7121,23,p,'hospital',false,1),lampOn('ward',i,7121,23,p,'hospital',false,2));assert.equal(lampOn('shop',i,7121,23,p,'shop',false,1),lampOn('shop',i,7121,23,p,'shop',false,2));changed+=Number(lampOn('bed',i,7121,23,p,'house',false,1)!==lampOn('bed',i,7121,23,p,'house',false,2));}
 assert.ok(changed>40);
});
test('near/far shaders use one uniform; architectural aperture and daylight inputs still exist',()=>{
 for(const m of [tileMaterial({windows:true}),skylineMaterial()]){const sh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(sh);assert.equal(sh.uniforms.uNightEpoch,NIGHT_OCCUPANCY);assert.equal(GROUND.uNightEpoch,NIGHT_OCCUPANCY);assert.match(sh.fragmentShader,/n0NightRoll\(/);assert.match(sh.fragmentShader,/if\(uNightEpoch<\.5\)return legacy/);assert.match(sh.fragmentShader,/totalEmissiveRadiance/);m.dispose();}
 const m=tileMaterial({windows:true}),s={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);assert.match(s.fragmentShader,/openingSeed=oh\/1021/);assert.match(s.fragmentShader,/paneRoom=n0PaneRoom\(inside,room,lamp,hit,shade,uNight/);m.dispose();
});
