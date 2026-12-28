import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../src/model/eval.js';
import {inspectionReport} from '../src/model/inspection.js';
import {toGLB} from '../src/model/export.js';
import {inspectPartPage,inspectOne,macroPlan,renderMacro,INSPECT_PAGE,INSPECT_TRI_LIMIT,MACRO_TRI_LIMIT} from '../src/model/inspect-panel.js';
const model=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const src='units("mm")\npanel = box(200,100,50) | mat("paint", "#229955", roughness=.3, pattern="brick", scale=20)\nbolt = cyl(5,10,24) | move(80,0,30) | mat("steel", "#aabbcc", metallic=1)';
test('bounded picker searches full evaluated names and pages all matches',()=>{
 const r=model(Array.from({length:65},(_,i)=>'panel_'+i+' = box(1) | move('+i*2+',0,0)').join('\n'));
 const p=inspectPartPage(r,'panel');
 assert.equal(p.total,65);assert.equal(p.rows.length,INSPECT_PAGE);assert.equal(p.pages,3);
 assert.equal(inspectPartPage(r,'panel',2).rows.length,17);
 assert.equal(inspectPartPage(r,'panel 64').rows[0].name,'panel_64');
 assert.equal(inspectPartPage({ok:false,parts:r.parts},'panel').total,0);
});
test('exact selected part uses existing report and metric material projection values',()=>{
 const r=model(src),parts=r.parts.map((p,i)=>i===1?{...p,name:'panel.child'}:p),result={...r,parts};
 const expected=inspectionReport({...result,parts:[parts[0]]}).parts[0],actual=inspectOne(result,0);
 assert.deepEqual({...actual,index:undefined,partial:undefined,textureSize:undefined},{...expected,index:undefined,partial:undefined,textureSize:undefined});
 assert.deepEqual(actual.bounds.size_m,[.2,.1,.05]);assert.equal(actual.triangles,12);assert.equal(actual.materials[0].pattern.estimated_texels_per_m,25600);
 assert.equal(actual.watertight,true);assert.equal(actual.boundaryEdges,0);
 assert.equal(inspectOne(result,1).name,'panel.child');assert.throws(()=>inspectOne(result,2),/valid part/);
});
test('orthographic macro isolates exact part or preserves physical focus in context',()=>{
 const r=model(src),before=toGLB(r),q=inspectOne(r,1),p=renderMacro(r,1,{mode:'metallic',view:'hero',size:96});
 assert.deepEqual(p.picture.renderedParts,['bolt']);assert.equal(p.picture.camera.projection,'orthographic');
 assert.ok(p.picture.rgba.some((v,i)=>i%4===3&&v>0),'actual diagnostic pixels');
 const c=renderMacro(r,1,{mode:'metallic',view:'hero',size:96,context:true});
 assert.deepEqual(c.picture.renderedParts,['panel','bolt']);
 assert.deepEqual(c.picture.camera.target,p.picture.camera.target);assert.equal(c.picture.camera.verticalSpan,p.picture.camera.verticalSpan);
 const tri=q.worstTriangles[0].triangle,t=macroPlan(r,1,{triangle:tri});
 assert.ok(Math.abs(t.options.target[0]-q.worstTriangles[0].target[0])<1e-5);
 assert.ok(t.span_m<=p.plan.span_m&&t.span_m>0);assert.throws(()=>macroPlan(r,1,{triangle:1e6}),/no longer exists/);
 assert.deepEqual(toGLB(r),before,'report and actual rendered macro do not modify full GLB');
});
test('large parts show honest basic metrics and bounded raster work without deep analysis',()=>{
 const r=model('p = box(1)'),p=r.parts[0],large={...p,mesh:{...p.mesh,idx:new Uint32Array((INSPECT_TRI_LIMIT+1)*3)}},result={...r,parts:[large]};
 const a=inspectOne(result,0);assert.equal(a.partial,true);assert.equal(a.triangles,INSPECT_TRI_LIMIT+1);assert.ok(!('watertight' in a));
 assert.throws(()=>macroPlan(result,0),new RegExp(MACRO_TRI_LIMIT.toLocaleString()));
});
