// node --test tools/skies-test.mjs : the tablecloth (projects/templates/open-world/skies.js) lies on a mountain, spills down the side away from the wind and dries out before the town
import test from 'node:test'; import assert from 'node:assert/strict'; import { drape, DEW, Skies } from '../projects/templates/open-world/skies.js';
const N = 61, box = [0, 0, 1000, 6000], cell = (d, z) => { const k = (Math.round(z / 100) * N + 30) * 4; return { air: d[k], wet: d[k + 1], thick: d[k + 2] }; }, table = (x, z) => z > 2500 && z < 4000 ? 1060 : 60;
test('cloud on the flat top, none over the sea on the windward side', () => { const d = drape(table, box, N, N); assert.ok(cell(d, 3000).wet > .8); assert.ok(cell(d, 5500).wet < .01); });
test('it spills over the north face and is gone over the city', () => { const d = drape(table, box, N, N); assert.ok(cell(d, 2400).wet > .5); assert.ok(cell(d, 2400).air < 1060); assert.ok(cell(d, 300).wet < .06); });
test('a hill lower than the dew point stays bare', () => { const d = drape((x, z) => Math.min(table(x, z), DEW - 60), box, N, N); for (let z = 0; z <= 6000; z += 100) assert.ok(cell(d, z).wet < .001); });
test('the air never lies under the ground', () => { const d = drape(table, box, N, N); for (let z = 0; z <= 6000; z += 100) assert.ok(cell(d, z).air >= table(0, z) - .01); });

import * as THREE from 'three';
import { RUNGS, Governor } from '../src/core/governor.js';
import { renderPolicy, streamedLook, streamedClouds } from '../src/core/render-profile.js';
function world() { const uVol={value:0},a={env:{sky:{material:{uniforms:{uVol}}},shared:{uSun:{value:new THREE.Vector3(0,.8,.6)},uTown:{value:.2}},lightDir:new THREE.Vector3(0,.8,.6),day:1,p:{cloud:.67,wind:.4}},post:{on:true},graphicsFine:()=>true,fine:true,cam:{dist:5}};return {a,regionKey:'capetown',origin:{x:1200,z:3000},daylight:{x:8,z:15},climate:{flash:0},inStore:()=>false}; }
test('all governor rungs use one cloud field, keeping shadow policy and native fallback explicit',()=>{
 const w=world(),s=new Skies(w),g=new Governor({rung:0}),a=w.a;
 s.update(0);const state=a.post.clouds;
 for(let i of [...RUNGS.keys(),...RUNGS.keys()].reverse()) {g.set(i);a.fine=RUNGS[g.rung].shed<3;s.update(.016);let p=renderPolicy({route:'streamed',fine:a.fine,shed:RUNGS[g.rung].shed}),options=streamedLook(a.post,p);assert.equal(a.post.clouds,state);assert.equal(streamedClouds(a.post,p),state);assert.equal(options.clouds??a.post.clouds,state);assert.equal(a.env.sky.material.uniforms.uVol.value,1);assert.equal(p.lampShadows,2);}
 const p=renderPolicy({route:'streamed',quality:'low'});assert.equal(streamedClouds(a.post,p),null);assert.equal(streamedLook(a.post,p).clouds,null);
});
test('low quality, disabled composer and explicit high overview retain painted sky and re-enable weather cleanly',()=>{
 const w=world(),s=new Skies(w),a=w.a,u=a.env.sky.material.uniforms.uVol;s.update(0);const state=s.S;
 for(const stop of ['quality','post','overview']){if(stop==='quality')a.graphicsFine=()=>false;if(stop==='post')a.post.on=false;if(stop==='overview')w.god={high:true};s.update(.016);assert.equal(u.value,0);assert.equal(a.post.clouds,null);a.graphicsFine=()=>true;a.post.on=true;w.god=null;s.update(.016);assert.equal(u.value,1);assert.equal(a.post.clouds,state);}
 s.leave();assert.equal(a.post.clouds,null);assert.equal(u.value,0);
});
test('store thresholds and interior views do not replace the exterior sky; weather/region rebase stays coherent',()=>{
 const w=world(),s=new Skies(w),a=w.a;s.update(0);const state=s.S,clock=state.clock;
 for(let i=0;i<10;i++){w.inStore=()=>!!(i%2);w.home=i%2?{}:null;s.update(.05);assert.equal(a.post.clouds,state);assert.equal(a.env.sky.material.uniforms.uVol.value,1);}
 assert.ok(state.clock>clock);w.god={x:1520,z:3600};s.align();assert.deepEqual(state.origin,[1200,3000]);assert.deepEqual(state.hole.slice(0,2),[320,600]);
 const local=[320,600];w.origin={x:2200,z:2000};s.align();assert.deepEqual(state.origin,[2200,2000]);assert.deepEqual(state.hole.slice(0,2),[-680,1600]);assert.deepEqual(local.map((x,i)=>x+[1200,3000][i]),state.hole.slice(0,2).map((x,i)=>x+state.origin[i]));
 a.env.p.cloud=.82;w.climate.flash=.3;s.update(.1);assert.equal(state.cover,.82);assert.equal(state.flash,.3);assert.ok(state.top>state.base);
});
