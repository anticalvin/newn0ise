import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {recipeParameters,rewriteRecipeParameters,evaluate} from '../src/model/index.js';
const src=readFileSync(new URL('./model-fixtures/groundline-adjustable.pipe',import.meta.url),'utf8');
const meshHash=m=>{const h=createHash('sha256');for(const x of [m.pos,m.idx,m.mat]){h.update(ArrayBuffer.isView(x)?Buffer.from(x.buffer,x.byteOffset,x.byteLength):JSON.stringify(x));}h.update(JSON.stringify(m.normalPolicy??null));return h.digest('hex');};
test('five authored controls rebuild real perforated art, with the other 46 hero parts unchanged',()=>{
 const p=recipeParameters(src);assert.equal(p.ok,true);assert.equal(p.parameters.length,5);
 const a=evaluate(src);assert.ok(a.ok);assert.equal(a.parts.length,48);
 const edit=rewriteRecipeParameters(src,{face_columns:26,face_rows:36,face_aperture:.0042,amp_columns:14,amp_rows:6});assert.ok(edit.ok);
 const b=evaluate(edit.source);assert.ok(b.ok);assert.equal(b.parts.length,48);
 const changed=[];
 for(let i=0;i<a.parts.length;i++){const x=a.parts[i],y=b.parts[i];assert.equal(x.name,y.name);if(meshHash(x.mesh)!==meshHash(y.mesh))changed.push(x.name);}
 assert.deepEqual(changed,['speaker.punched_face','amp.top_vents']);
 assert.equal(a.parts.reduce((n,x)=>n+x.mesh.idx.length/3,0),288356);
 assert.equal(b.parts.reduce((n,x)=>n+x.mesh.idx.length/3,0),237116);
});
