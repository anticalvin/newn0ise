'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), {readFileSync}=require('node:fs'), {join}=require('node:path'), {runInNewContext}=require('node:vm');
const plan=runInNewContext(['blend','layerfx','document','render'].map(n=>readFileSync(join(__dirname,'..',n+'.js'),'utf8')).join('\n')+'\n studioSvgPlan');
const graph={nodes:[{id:'source'},{id:'output'}],edges:[{from:'source',to:'output'}]};
const l=(id,type,extra={})=>({id,name:id,type,opacity:100,visible:true,blend:'source-over',...extra});
const doc=layers=>({graph,layers,time:0});
const get=p=>JSON.parse(JSON.stringify(plan(p)));
test('SVG preflight names only actual embedded layers, while vectors and text stay editable',()=>{
 const info=get(doc([l('title','text'),l('photo','image'),l('styled-shape','shape',{style:{shadow:{blur:3}}}),l('path','path'),l('off','image',{visible:false}),l('later','video',{start:2,dur:1})]));
 assert.equal(info.composite,false); assert.deepEqual(info.rasterNames,['styled-shape','photo']); assert.deepEqual(info.reasons,[]);
});
test('flattening reasons are named and hidden or inactive erasers do not count',()=>{
 const p=doc([l('ink','path'),l('eraser','path',{blend:'destination-out',start:2,dur:1}),l('hidden','group',{visible:false}),l('hidden erase','shape',{group:'hidden',blend:'destination-out'})]);
 assert.equal(get(p).composite,false); assert.deepEqual(get(p).rasterNames,[]);
 p.time=2; assert.deepEqual(get(p).reasons,['eraser — erases the backdrop']);
 assert.equal(get(p).composite,true);
});
test('cross-layer masks and mixed groups explain the flattening instead of promising vectors',()=>{
 const mask=get(doc([l('portrait','image',{mask:{kind:'layer',ref:'stencil'}}),l('stencil','shape',{visible:false})]));
 assert.deepEqual(mask.reasons,['portrait — mask from another layer']);assert.equal(mask.composite,true);
 const group=get(doc([l('group','group'),l('photo','image',{group:'group'}),l('text','text',{group:'group'})]));
 assert.deepEqual(group.reasons,['photo — raster or styled layer in a group']);
 const pure=get(doc([l('group','group'),l('shape','shape',{group:'group'}),l('text','text',{group:'group'})]));
 assert.equal(pure.composite,false);assert.deepEqual(pure.rasterNames,[]);
});
