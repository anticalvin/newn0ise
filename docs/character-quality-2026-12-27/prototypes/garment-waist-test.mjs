import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../src/human.js',import.meta.url),'utf8');
const start=code.indexOf('export function clearWaistband('),end=code.indexOf('export async function createHuman',start);
assert.ok(start>=0&&end>start,'clearance function present');
const clear=Function(code.slice(start,end).replace(/^export /,'')+'\nreturn clearWaistband')();
function barrel(radius,y0,y1,n=24,split=false){
  const p=[],idx=[],weld=[];for(const y of [y0,y1])for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push(radius*Math.cos(a),y,radius*Math.sin(a));weld.push(weld.length);}
  for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(i,j,n+i,j,n+j,n+i);}
  if(split){const v=0;p.push(...p.slice(0,3));weld.push(0);idx[0]=2*n;}
  return {p:new Float32Array(p),i:new Uint32Array(idx),w:new Uint16Array(weld)};
}
const fix=(o,i,opts)=>clear(o.p,o.i,o.w,i.p,i.i,opts);
test('actual contact opens the tee only; lower layer/y/UV seam remain unchanged',()=>{
  const a=barrel(.105,0,.20,24,true),b=barrel(.11,0,.15,24),lower=b.p.slice(),before=a.p.slice();
  const n=fix(a,b); assert.ok(n>0);assert.deepEqual(b.p,lower);
  for(let i=1;i<a.p.length;i+=3) assert.equal(a.p[i],before[i]);
  for(let i=0;i<a.p.length;i+=3) assert.ok(Math.hypot(a.p[i],a.p[i+2])+1e-6>=Math.hypot(before[i],before[i+2]));
  assert.deepEqual(a.p.slice(0,3),a.p.slice(-3),'split seam vertices share correction');
  assert.ok(Math.max(...a.p.map((x,i)=>Math.abs(x-before[i])))<.03,'bounded adjustment');
});
test('no overlap, high crop and incompatible bulk are not reshaped',()=>{
 for(const o of [barrel(.135,0,.20),barrel(.105,.18,.25),barrel(.055,0,.20)]){
  const b=barrel(.11,0,.15),before=o.p.slice();assert.equal(fix(o,b),0);assert.deepEqual(o.p,before);
 }
});
test('fine waistband can intersect the face of a coarse tee even when vertex levels miss',()=>{
 const a=barrel(.106,-.035,.17,9),b=barrel(.111,0,.15,60),before=a.p.slice();
 // A dense inner shell overlaps the coarse face between outer vertices.
 assert.ok(fix(a,b)>0);assert.notDeepEqual(a.p,before);
});
