import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {evaluate,toGLB} from '../src/model/index.js';
import {createDiffHash} from '../src/model/diff-sha256.js';
import {modelDiff as portable,renderModelComparisonPixels} from '../src/model/model-diff-core.js';
import {modelDiff as native} from './model-diff.mjs';
import {comparisonBudget,pinComparison,compareRecipes,compareChangedPart,comparisonCell,COMPARE_LIMITS} from '../src/model/compare-helpers.js';

const run=src=>{const r=evaluate(src,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const src='units("mm")\npanel = poly([[0,0],[100,0],[100,100],[60,77],[40,100],[0,100]]) | extrude(8) | mat("paint","#3c6356",roughness=.32,metallic=.48)\ntrim = box(10,4,2) | move(120,0,0) | mat("steel")\nold_piece = box(4) | move(130,0,0)';
const dst=src.replace('[60,77]','[60,70]').replace('#3c6356','#214e70').replace('roughness=.32','roughness=.57').replace('old_piece','new_piece').replace('box(4)','box(6)');

test('portable SHA-256 streaming has exact native digest parity across padding, chunks, non-ASCII',()=>{
 for(const n of [0,1,2,7,55,56,63,64,65,127,128,129,1024,8192,65537]){
  const bytes=Uint8Array.from({length:n},(_,i)=>(i*37+93)%256);
  for(const chunk of [1,9,37,64,8192]){
   const a=createDiffHash(),b=createHash('sha256');for(let k=0;k<n;k+=chunk){a.update(bytes.subarray(k,k+chunk));b.update(bytes.subarray(k,k+chunk));}
   assert.equal(a.digest(),b.digest('hex'),n+'/'+chunk);
  }
 }
 const a=createDiffHash().update('n0ise 🪡');assert.equal(a.digest(),createHash('sha256').update('n0ise 🪡').digest('hex'));assert.throws(()=>a.digest(),/finalized/);
});

test('shared native/portable semantic comparisons match every descriptor and fingerprint',()=>{
 const A=run(src),B=run(dst),a=portable(A,B),b=native(A,B);assert.deepEqual(a,b);
 assert.deepEqual(a.summary,{added:1,removed:1,modified:1,unchanged:1,possibleRenames:0});
 const c=a.changes.find(x=>x.name==='panel');assert.deepEqual(c.before.bounds_m,c.after.bounds_m);assert.equal(c.before.triangles,c.after.triangles);
 assert.equal(c.geometry.orientedTriangleSetChanged,true);assert.equal(c.material.faceAppearanceChanged,true);
 assert.deepEqual(c.material.definitions[0].fields.map(x=>x.field),['color','roughness']);
 for(const [x,y] of [
  ['units("mm")\na=box(1000)','a=box(1)'],
  ['a=box(1)','b=box(1)'],
  ['a=box(1)|mat("steel")|paint(top,"oak")','a=box(1)|mat("steel")|paint(bottom,"oak")'],
  [src,src]
 ])assert.deepEqual(portable(run(x),run(y)),native(run(x),run(y)));
});

test('pinned baseline detached from geometry, materials and shared source objects; compare stays read-only',()=>{
 const A=structuredClone(run(src)),B=run(dst),expected=toGLB(A),current=toGLB(B),pin=pinComparison(A,'Native fixture');
 A.parts[0].mesh.pos[0]+=.3;A.materials[0].color[0]=0;
 assert.deepEqual(toGLB(pin.result),expected);
 assert.deepEqual(compareRecipes(pin,B),native(run(src),B));
 assert.deepEqual(toGLB(B),current,'comparison does not alter evaluated export bytes');
 assert.deepEqual(toGLB(pin.result),expected,'comparison does not alter baseline bytes');
 assert.throws(()=>compareRecipes(pin,{ok:false}),/valid/);
 assert.equal(compareRecipes(pin,run('')).summary.removed,3);
});

test('fixed physical scale exact-part macro, real RGB cells and absent side',()=>{
 const A=run(src),B=run(dst),pin=pinComparison(A),extra={...B.parts[0],name:'panel.small'};
 const current={...B,parts:[...B.parts,extra]};
 const a=compareChangedPart(pin,current,'panel',{view:'front',mode:'albedo'}),row=a.meta.rows[0];
 assert.deepEqual(row.partsBefore,['panel']);assert.deepEqual(row.partsAfter,['panel']);assert.ok(row.changedPixels>0);assert.deepEqual(row.cameraBefore.target,row.cameraAfter.target);assert.equal(row.cameraBefore.verticalSpan,row.cameraAfter.verticalSpan);
 const cells=['before','after','difference'].map(side=>comparisonCell(a,side));assert.ok(cells.every(c=>c.width===384&&c.height===384&&c.rgba.length===384*384*4&&c.rgba.every((x,i)=>i%4!==3||x===255)));assert.notDeepEqual(cells[0].rgba,cells[1].rgba);assert.notDeepEqual(cells[1].rgba,cells[2].rgba);
 const same=compareChangedPart(pin,A,'panel',{mode:'albedo'});assert.equal(same.meta.rows[0].changedPixels,0);assert.deepEqual(comparisonCell(same,'before').rgba,comparisonCell(same,'after').rgba);
 const gone=compareChangedPart(pin,B,'old_piece',{mode:'albedo'});assert.equal(gone.meta.rows[0].compared,false);assert.equal(gone.meta.rows[0].changedPixels,null);assert.deepEqual(gone.meta.rows[0].partsAfter,[]);
 const added=compareChangedPart(pin,B,'new_piece');assert.deepEqual(added.meta.rows[0].partsBefore,[]);
 const u=compareChangedPart(pinComparison(run('units("mm")\na=box(200)')),run('a=box(.2)'),'a',{mode:'albedo'});assert.ok(Math.abs(u.meta.rows[0].cameraBefore.verticalSpan*.001-u.meta.rows[0].cameraAfter.verticalSpan)<1e-10);
 assert.throws(()=>compareChangedPart(pin,B,'missing'),/absent/);assert.throws(()=>compareChangedPart(pin,B,'panel',{mode:'depth'}),/supported/);
});

test('strict local budgets refuse rather than downsample; selected part reports honest threshold',()=>{
 const R=run('a=box(1)'),p=R.parts[0],tooMany={...R,parts:Array.from({length:COMPARE_LIMITS.parts+1},(_,i)=>({...p,name:'p'+i}))};
 assert.equal(comparisonBudget(tooMany).ok,false);assert.throws(()=>pinComparison(tooMany),/budget/);
 const large={...R,parts:[{...p,mesh:{...p.mesh,idx:new Uint32Array((COMPARE_LIMITS.macroTrianglesPerSide+1)*3)}}]};
 assert.equal(comparisonBudget(large).ok,true);assert.throws(()=>compareChangedPart(pinComparison(R),large,'a'),/too detailed/);
 assert.throws(()=>pinComparison(run('')),/nonempty/);
});

test('shared matched CPU sheet exact same resolution, camera and pixels on repeated invocation',()=>{
 const A=run(src),B=run(dst),opts={views:['front','hero'],width:600,height:440,aa:1,mode:'albedo'};
 const a=renderModelComparisonPixels(A,B,opts),b=renderModelComparisonPixels(A,B,opts);
 assert.deepEqual(a.meta,b.meta);assert.deepEqual(a.pixels,b.pixels);
 assert.equal(a.meta.width,600);assert.equal(a.meta.height,440);assert.ok(a.meta.rows.every(r=>r.changedPixels>0&&r.compared));
});
