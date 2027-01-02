import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {tickDayClock,MZ_DAY_RATE,MZ_DAY_SECONDS,MZ_EDIT_DAY_RATE} from '../projects/templates/open-world/day-clock.js';
import {SunShadow} from '../src/core/sunshadow.js';
import {atmosphereState} from '../src/core/atmosphere-state.js';
import {Environment} from '../src/core/env.js';import {makeShared} from '../src/core/glsl.js';
const fixture=()=>{const env={p:{time:23.99},calls:0,set(ch,opt){assert.equal(opt.clock,true);Object.assign(this.p,ch);this.calls++;}};return {a:{env},t:{env:0},dayRate:MZ_DAY_RATE,nights:0,nightfall(){this.nights++;}};};
test('Mzansi advances exact elapsed frame time continuously; startup, holding, scrubbing and 90-second edit inspection stay separate',()=>{
 assert.equal(MZ_DAY_SECONDS,3600);const w=fixture(),e=w.a.env;let total=0;for(let i=0;i<240;i++){const dt=[.01,.018,.022][i%3];total+=dt;const prev=e.p.time;tickDayClock(w,dt);assert.ok(Math.abs((e.p.time-prev+24)%24-dt*24/3600)<1e-10);}
 assert.ok(Math.abs(e.p.time-(23.99+total*24/3600)%24)<1e-10);assert.equal(w.nights,Math.floor((total+1e-9)/2));
 const h=e.p.time;w.dayRate=0;tickDayClock(w,.125);assert.equal(e.p.time,h);w.dayRate=MZ_DAY_RATE;w.startupPending=true;tickDayClock(w,100);assert.equal(e.p.time,h);w.startupPending=false;e.p.time=7.2;tickDayClock(w,1/60);assert.ok(Math.abs(e.p.time-7.2-24/3600/60)<1e-10);
 w.dayRate=MZ_EDIT_DAY_RATE;const start=e.p.time;tickDayClock(w,1);assert.ok(Math.abs(e.p.time-start-24/90)<1e-10);
});
test('continuous sun movement keeps wide atlas at existing pace and exact shadow sizes; explicit scrub invalidates immediately',()=>{
 const scene=new THREE.Scene(),sun=new THREE.DirectionalLight();scene.add(sun,sun.target);sun.shadow.mapSize.set(2048,2048);const s=new SunShadow(sun,scene);const cam=new THREE.PerspectiveCamera();cam.position.set(0,3,6);cam.lookAt(0,0,0);cam.updateMatrixWorld();const f=new THREE.Vector3(),dir=new THREE.Vector3();let wide=0;s.level(2,false);
 for(let i=0;i<120;i++){dir.fromArray(atmosphereState(17+i*24/3600/60,-33.9).sun);s.update(f,dir,cam,true);if(sun.shadow.needsUpdate)wide++;sun.shadow.needsUpdate=false;}
 assert.ok(wide>=39&&wide<=42,wide);assert.deepEqual(sun.shadow.mapSize.toArray(),[2048,2048]);assert.deepEqual(s.near.shadow.mapSize.toArray(),[1024,1024]);assert.ok(s.near.shadow.autoUpdate);s.update(f,dir.fromArray(atmosphereState(8,-33.9).sun),cam,false);assert.ok(sun.shadow.needsUpdate);
});
test('continuous environment writes do not starve the previous scheduled reflection bake; explicit edits keep 200 ms debounce',()=>{
 const scene=new THREE.Scene(),r={compile(){},compileAsync(){return Promise.resolve();}},e=new Environment(r,scene,makeShared());
 e.envDirty=false;e.set({time:17.1},{clock:true});const first=e.envAt;for(let i=0;i<120;i++)e.set({time:17.1+i*.0001},{clock:true});assert.equal(e.envAt,first);assert.ok(e.envDirty);e.set({time:8});assert.ok(e.envAt<first);assert.equal(e.continuousSun,false);
});
