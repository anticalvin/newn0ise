import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,analyze,toGLB,functionTable} from '../src/model/index.js';
import {inspectionReport} from '../src/model/inspection.js';
import {loftSections} from '../src/model/section-detail.js';
import * as S from '../src/model/shapes.js';

const evaluateOne=(s,opts={})=>{const r=evaluate(s,{lint:false,...opts});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const profile=(y,p,dx=0,dz=0)=>[y,p,dx,dz];
const sourceFor=(stations,samples,steps,tolerance,unit='m',smooth=true)=>
  `units("${unit}")\nbody=loft_sections([${stations.map(([y,p,x,z])=>`[${y},poly(${JSON.stringify(p.pts)}),${x},${z}]`).join(',')}],samples=${samples},steps=${steps},smooth=${smooth}${tolerance==null?'':`,tolerance=${tolerance}`}) | mat("steel")`;
const housing=[profile(-72,S.rrect(456,238,24,14)),profile(-59,S.rrect(476,250,25,14)),profile(-12,S.rrect(481,255,28,14)),profile(41,S.rrect(477,251,25,14)),profile(54,S.rrect(458,234,21,14))];

// Independent boundary check: sample both actual exported-source station rings
// and original authoring polygon along their edges, then find the minimum
// distance to the other complete polyline (not just corresponding angles).
const nearest=(p,loop)=>{
  let best=Infinity;
  for(let i=0;i<loop.length;i++){
    const a=loop[i],b=loop[(i+1)%loop.length],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
    const t=q?Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;
    best=Math.min(best,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy));
  }
  return best;
};
function contourError(r,stations,steps,tolerance){
  const m=r.parts[0].mesh,n=(m.pos.length/3-2)/((stations.length-1)*steps+1);
  assert.ok(Number.isInteger(n));let worst=0;
  for(let k=0;k<stations.length;k++){
    const [y,profile,x,z]=stations[k],authored=profile.pts.map(p=>[p[0]+x,p[1]+z]);
    const actual=Array.from({length:n},(_,i)=>{const at=(k*steps*n+i)*3;assert.ok(Math.abs(m.pos[at+1]-y)<1e-10);return [m.pos[at],m.pos[at+2]];});
    for(const [A,B] of [[authored,actual],[actual,authored]])for(let i=0;i<A.length;i++){
      const a=A[i],b=A[(i+1)%A.length];
      for(const f of [0,.2,.4,.6,.8])worst=Math.max(worst,nearest([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])],B));
    }
  }
  assert.ok(worst<=tolerance+1e-8,`${worst} > requested ${tolerance}`);return worst;
}
function closed(r){const a=analyze(r.parts[0].mesh);assert.ok(a.watertight);assert.equal(a.genus,0);assert.equal(a.components,1);assert.equal(a.inverted,false);assert.equal(a.boundaryEdges,0);assert.equal(a.nonManifoldEdges,0);assert.ok(a.volume>0);}
function checkExport(r){
  const b=Buffer.from(toGLB(r)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=28+n;
  const read=(i,v,k)=>{const a=j.accessors[i],bv=j.bufferViews[a.bufferView],size=a.componentType===5123?2:4,dim=a.type==='VEC3'?3:a.type==='VEC2'?2:1,at=bin+(bv.byteOffset??0)+(a.byteOffset??0)+v*(bv.byteStride??size*dim)+k*size;return a.componentType===5126?b.readFloatLE(at):a.componentType===5125?b.readUInt32LE(at):b.readUInt16LE(at);};
  let sum=0;
  for(const m of j.meshes)for(const p of m.primitives){
    const count=j.accessors[p.attributes.POSITION].count;
    for(let i=0;i<count;i++){
      const xyz=[0,1,2].map(k=>read(p.attributes.POSITION,i,k)),normal=[0,1,2].map(k=>read(p.attributes.NORMAL,i,k));
      assert.ok(xyz.every(Number.isFinite)&&normal.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...normal)-1)<1e-5);
    }
    const len=j.accessors[p.indices].count;sum+=len/3;
    for(let t=0;t<len;t+=3){const ids=[0,1,2].map(k=>read(p.indices,t+k,0));assert.ok(ids.every(i=>i<count));const [a,b,c]=ids.map(i=>[0,1,2].map(k=>read(p.attributes.POSITION,i,k)));const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>0,'GLB indexed triangle survives float32 metre export');}
  }
  assert.equal(sum,r.parts[0].mesh.idx.length/3);
}

test('balanced housing removes pathological ray unions, respects measured authored contour and exports valid normals',()=>{
  const legacy=evaluateOne(sourceFor(housing,64,6,null,'mm')),balanced=evaluateOne(sourceFor(housing,64,6,.1,'mm'));
  const a=inspectionReport(legacy).parts[0],b=inspectionReport(balanced).parts[0];
  assert.equal(a.triangles,18200);assert.equal(a.sliverTriangles,766);
  assert.ok(b.triangles<.4*a.triangles);assert.equal(b.sliverTriangles,0);assert.ok(b.minEdge_m>a.minEdge_m*100);
  assert.ok(Math.abs(a.volume_m3-b.volume_m3)/a.volume_m3<.001);
  contourError(balanced,housing,6,.1);closed(balanced);checkExport(balanced);
  assert.deepEqual(Buffer.from(toGLB(balanced)),Buffer.from(toGLB(evaluateOne(sourceFor(housing,64,6,.1,'mm')))));
});

test('absent tolerance and explicit zero retain the identical legacy mesh and GLB bytes',()=>{
  const A=evaluateOne(sourceFor(housing,64,6,null,'mm')),B=evaluateOne(sourceFor(housing,64,6,0,'mm'));
  assert.deepEqual(A.parts[0].mesh,B.parts[0].mesh);assert.deepEqual(Buffer.from(toGLB(A)),Buffer.from(toGLB(B)));
  assert.equal(A.parts[0].mesh.idx.length/3,18200);
});

test('tight tolerance retains sharp corners of unequal shifted rectangles and a concave radial star',()=>{
  const stations=[profile(0,S.rect(2,1)),profile(.13,S.star(.8,.3,7),.1,-.2),profile(.83,S.rect(1,.4),.22,.04)];
  for(const smooth of [false,true]){
    const r=evaluateOne(sourceFor(stations,32,6,1e-6,'m',smooth));
    contourError(r,stations,6,1e-6);closed(r);checkExport(r);
  }
});

test('very elongated profiles, asymmetric density and tiny tolerance remain finite or fail within the declared budget',()=>{
  const stations=[profile(0,S.rect(12,.015)),profile(.1,S.rect(8,.012),.4,.002)];
  const r=evaluateOne(sourceFor(stations,64,10,1e-4));
  contourError(r,stations,10,1e-4);closed(r);checkExport(r);
  // Large aspect ratios can inherently produce long/thin triangles: don't
  // claim every profile is sliver-free just because it passed topology.
  const more=[profile(0,S.rrect(20,.02,.009,60)),profile(.01,S.rrect(18,.022,.01,60))];
  const a=evaluateOne(sourceFor(more,48,5,1e-6));
  contourError(a,more,5,1e-6);closed(a);checkExport(a);
  const rejected=evaluate(sourceFor(more,48,5,1e-6),{lint:false,maxTris:600});assert.equal(rejected.ok,false);assert.ok(rejected.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes('limit')));
});

test('balanced mode rejects invalid distances and precision collapse, while function help exposes the opt-in',()=>{
  for(const [src,want] of [
    ['loft_sections([[0,rect(1,1)],[1,rect(1,1)]],tolerance=-.01)','tolerance'],
    ['loft_sections([[0,rect(1,1),1e10,0],[1,rect(1,1),1e10,0]],tolerance=.0001)','precision'],
    ['loft_sections([[0,poly([[1,1],[-1,-1],[-1,1],[1,-1]])],[1,rect(1,1)]],tolerance=.1)','collapsed']]){
    const r=evaluate(src,{lint:false});assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(want)),JSON.stringify(r.errors));
  }
  assert.ok(JSON.stringify(functionTable().find(f=>f.name==='loft_sections')).includes('tolerance'));
});

test('32 stations × 512 authored points stay within predictable common-ray and triangle limits',()=>{
  const stations=Array.from({length:32},(_,i)=>[i*.04,S.ellipse(2+.001*i,1-.004*i,512),.001*i,0]);
  const m=loftSections(stations,256,1,true,400000,.002),a=analyze(m);
  assert.equal(a.triangles,16384);assert.equal(a.watertight,true);assert.equal(a.nonManifoldEdges,0);
  for(const [t,max] of [[.000002,400000],[.002,100]])assert.throws(()=>loftSections(stations,256,1,true,max,t),/limit/);
});
