import test from 'node:test';import assert from 'node:assert/strict';import {planarTarget,planarSurface,registerPlanarSurface} from '../src/core/planar-surface.js';
test('bounded quality targets, explicit fallback and resource disposal',()=>{
 assert.deepEqual(planarTarget(4,4),{width:512,height:512});assert.deepEqual(planarTarget(100,1),{width:512,height:256});assert.deepEqual(planarTarget(2,4,'mobile'),{width:128,height:256});
 const s=planarSurface(null,{width:4,depth:3,device:'mobile'});assert.equal(s.active,false);assert.equal(s.root.children.length,1);assert.equal(s.setEnabled(true),false);let disposed=0;s.root.children[0].geometry.addEventListener('dispose',()=>disposed++);s.dispose();s.dispose();assert.equal(disposed,1);
});
test('registration uses saved parameters and does not invent collision',()=>{
 let name,definition;registerPlanarSurface({register(n,d){name=n;definition=d;}});assert.equal(name,'surface.planar');const o=definition.build({parameters:{width:4,depth:3}},{app:{renderer:null}});assert.deepEqual(o.colliders(),[]);assert.equal(o.info().mode,'matte-fallback');o.dispose();
});
