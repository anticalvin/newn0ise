import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {createPost} from '../src/core/post.js';
import {displayRenderMode,renderPolicy,blankLook,streamedLook,legacyBlankLook,neuralLook} from '../src/core/render-profile.js';
test('legacy and cinematic routes, mobile/adaptive budgets and reduced motion',()=>{
 assert.equal(displayRenderMode('?renderProfile=legacy'),'legacy');assert.equal(displayRenderMode('?renderProfile=anything'),'cinematic');
 for(const route of ['blank','streamed','neural-net'])for(const mobile of [true,false])for(const fine of [true,false])for(const quality of ['low','medium','high','ultra']){
 const p=renderPolicy({route,mobile,fine,quality});assert.ok(Object.isFrozen(p));assert.ok(p.shadowLevel>=0&&p.shadowLevel<=3);if(mobile)assert.ok(p.shadowLevel>=2);if(mobile||quality==='low'||quality==='medium')assert.equal(p.compose,false);if(mobile||!fine)assert.equal(p.wideBloom,false);if(p.full)assert.equal(p.aa,4);
 }
 const old=renderPolicy({mode:'legacy'});assert.equal(renderPolicy({mode:'legacy',mobile:true,perf:1}).shadowLevel,1);assert.equal(renderPolicy({quality:'low'}).shadowLevel,3);assert.equal(renderPolicy({fine:true,perf:3}).shadowLevel,3);assert.deepEqual(blankLook(old,{}),legacyBlankLook());assert.deepEqual(streamedLook({},old),{});
 const lit={ao:.8,bounce:.7,lampK:.6};for(const style of ['console','console2','etching','print','deep','handheld'])assert.equal(neuralLook(lit,style,renderPolicy()).lit,lit);
 const q=neuralLook(lit,'film',renderPolicy({mobile:true,reduced:true}));assert.equal(q.wide,0);assert.equal(q.motion,0);assert.equal(q.bloom,.86);
});
test('profile is finite and never changes authored route look/exposure or world light objects',()=>{
 const s=new THREE.Vector3(-.5,.21,.8).normalize(),env={lightDir:s,day:.8,p:{cloud:.4}},b=blankLook(renderPolicy(),env);assert.ok(b.sun.dir.distanceTo(s)<1e-12);assert.notEqual(b.sun.dir,s);assert.ok(b.ao>.75&&b.bounce>0&&b.air.density>0);
 const base={ao:.85,strength:.3,threshold:1.5,radius:.72,grain:.01,vignette:.2,bounce:1,crisp:.45,grade:{gain:[1,.9,1]},air:{density:.0001,shafts:1,sun:s},lens:{focus:2,amount:.9},mirror:1,clouds:{},sun:{dir:s,k:.62}},snapshot=structuredClone(base);
 const p=streamedLook(base,renderPolicy({route:'streamed'}));assert.ok(p.strength<base.strength&&p.air.shafts<base.air.shafts&&p.lens.amount<base.lens.amount);assert.equal(p.grade,undefined);assert.deepEqual(structuredClone(base),snapshot);
 const lean=streamedLook(base,renderPolicy({route:'streamed',fine:false,reduced:true}));assert.equal(lean.ao,0);assert.equal(lean.lens,null);assert.equal(lean.clouds,base.clouds);assert.equal(streamedLook(base,renderPolicy({route:'streamed',quality:'low'})).clouds,null);assert.equal(lean.grain,0);assert.ok(lean.air.shafts<=.12);
});

test('temporary renderer profiles restore nested settings and exceptions without modifying preferences',()=>{const renderer={toneMapping:3},post=createPost({renderer,scene:{},camera:{}}),grade={gain:[1,2,1]},air={density:.001};post.set({grade,air,on:true,ao:.38});const snapshot={grade:post.grade,air:post.air,on:post.on,ao:post.ao};post.render=()=>{assert.equal(renderer.toneMapping,7);assert.equal(post.ao,.9);throw Error('fixture stop');};assert.throws(()=>post.renderWith({ao:.9,on:false,air:null},{toneMapping:7}),/fixture stop/);assert.equal(renderer.toneMapping,3);for(const [k,v] of Object.entries(snapshot))assert.equal(post[k],v);});

test('how busy the machine is never changes what a shadow looks like',()=>{
 for(const quality of ['low','med','high','ultra'])for(const mobile of [false,true]){const calm=renderPolicy({quality,mobile});
  for(const perf of [0,1,2,3])for(const fine of [true,false])for(const shed of [0,3]){const p=renderPolicy({quality,mobile,perf,fine,shed});assert.equal(p.smallShadows,calm.smallShadows);assert.equal(p.lampShadows,calm.lampShadows);}}
 assert.equal(renderPolicy({perf:3,fine:false}).lampShadows,2);assert.equal(renderPolicy({perf:3}).smallShadows,false);assert.equal(renderPolicy({quality:'low'}).smallShadows,true);
});
