import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,toGLB,analyze,functionTable} from '../src/model/index.js';
import {cornerNormals,renderGeometry} from '../src/model/export.js';
import {withSurfaceNormals} from '../src/model/normal-policy.js';
import {dot,norm,vtx,mergeMeshes} from '../src/model/geom.js';
import {openGrid} from '../src/model/section-detail.js';
import * as THREE from 'three';
import {buildGroup} from '../src/model/three.js';

const ok=(src)=>{const r=evaluate(src,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const mesh=(src)=>ok(src).parts[0].mesh;
const at=(C,i)=>Array.from(C.corner.subarray(i*3,i*3+3));
const face=(C,i)=>Array.from(C.face.subarray(i*3,i*3+3));
const angular=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*180/Math.PI;
const profile=[-90,-80,-60,-58,-56,-30,-10,-8,-6,20,40,42,44,70,90].map(a=>[Math.abs(a)===90?0:Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)]);
const sphere=`body=revolve(${JSON.stringify(profile)},96) | mat("glaze","#275e68",roughness=.22,coat=.8)`;
const normalErrors=m=>{const c=cornerNormals(m),errs=Array.from({length:m.idx.length},(_,i)=>angular(at(c,i),norm(vtx(m,m.idx[i])))).sort((a,b)=>a-b);return {mean:errs.reduce((a,b)=>a+b,0)/errs.length,p95:errs[Math.floor(errs.length*.95)],max:errs.at(-1)};};
const make=(p,i,mat=Array(i.length/3).fill(0))=>({pos:Float64Array.from(p.flat()),idx:Uint32Array.from(i),mat:Uint16Array.from(mat)});

test('same irregular-latitude sphere: angle weighting halves error against analytic sphere normals without geometry changes',()=>{
  const a=ok(sphere),b=ok(sphere+' | surface_normals("angle")'),ma=a.parts[0].mesh,mb=b.parts[0].mesh;
  assert.deepEqual(ma.pos,mb.pos);assert.deepEqual(ma.idx,mb.idx);assert.deepEqual(ma.mat,mb.mat);assert.deepEqual(analyze(ma),analyze(mb));assert.ok(analyze(mb).watertight);
  const A=normalErrors(ma),B=normalErrors(mb);
  assert.ok(B.mean<A.mean*.5,JSON.stringify({A,B}));assert.ok(B.p95<A.p95*.51);
  assert.ok(B.mean<3&&B.max<6.2);
  assert.deepEqual(Buffer.from(toGLB(b)),Buffer.from(toGLB(ok(sphere+' | surface_normals("angle")'))));
});

test('flat normals and automatic creases keep sharp box faces separate, high angle can smooth deliberately',()=>{
  const base='box(1,1,1)',hard=mesh(base+'|surface_normals("angle",crease=38)'),soft=mesh(base+'|surface_normals("angle",crease=100)'),flat=mesh(base+'|surface_normals("flat")');
  for(const m of [hard,flat]){
    const c=cornerNormals(m);for(let i=0;i<m.idx.length;i++)assert.ok(angular(at(c,i),face(c,Math.floor(i/3)))<1e-5);
  }
  const c=cornerNormals(soft);for(let i=0;i<soft.idx.length;i++)assert.ok(angular(at(c,i),norm(vtx(soft,soft.idx[i])))<1e-5);
  assert.equal(renderGeometry(hard).positions.length/3,24);assert.equal(renderGeometry(soft).positions.length/3,8);
});

test('connected smoothing excludes faces sharing only a vertex and non-manifold or reversed edges',()=>{
  const a=.5,s=Math.sin(a),c=Math.cos(a);
  const disconnected=make([[0,0,0],[1,0,0],[0,1,0],[-1,0,0],[0,-c,s]],[0,1,2,0,3,4]);
  const legacy=cornerNormals(disconnected);
  assert.ok(angular(at(legacy,0),face(legacy,0))>5,'legacy vertex-only average');
  const d=cornerNormals(withSurfaceNormals(disconnected,'angle',90));
  assert.ok(angular(at(d,0),face(d,0))<1e-5);assert.ok(angular(at(d,3),face(d,1))<1e-5);assert.notEqual(d.island[0],d.island[3]);
  // Exactly two compatible opposite-directed halfedges may form a fan.
  const paired=make([[0,0,0],[1,0,0],[0,1,0],[0,-c,s]],[0,1,2,1,0,3]);
  const p=cornerNormals(withSurfaceNormals(paired,'angle',90));assert.equal(p.island[0],p.island[4]);assert.ok(angular(at(p,0),face(p,0))>5);
  const triple=make([[0,0,0],[1,0,0],[0,1,0],[0,-c,s],[0,c,s]],[0,1,2,1,0,3,0,1,4]);
  const q=cornerNormals(withSurfaceNormals(triple,'angle',180));assert.notEqual(q.island[0],q.island[4]);assert.notEqual(q.island[0],q.island[6]);
  const reversed=make([[0,0,0],[1,0,0],[0,1,0],[0,c,s]],[0,1,2,0,1,3]);
  const z=cornerNormals(withSurfaceNormals(reversed,'angle',180));assert.notEqual(z.island[0],z.island[3]);
});

test('material seam split is opt-in and independent of polygon order',()=>{
  const m=make([[0,0,0],[1,0,0],[0,1,0],[0,-.8,.6]],[0,1,2,1,0,3],[0,1]);
  const A=cornerNormals(withSurfaceNormals(m,'angle',90,false)),B=cornerNormals(withSurfaceNormals(m,'angle',90,true));
  assert.equal(A.island[0],A.island[4]);assert.notEqual(B.island[0],B.island[4]);
  assert.ok(angular(at(A,0),at(A,4))<1e-5);assert.ok(angular(at(B,0),at(B,4))>30);
});

test('native source policy survives mat, paint, transforms, homogeneous copies and assembly flattening',()=>{
  const src='box(1,1,1) | surface_normals("angle",crease=62,material_seams=true) | mat("steel") | paint(top,"gold") | rot(15,22,3) | scale(1.5,.5,.8) | move(2,1,3)';
  const m=mesh(src);assert.deepEqual(m.normalPolicy,{weight:'angle',crease:62,materialSeams:true});
  const c=cornerNormals(m);for(let i=0;i<m.idx.length;i++)assert.ok(Math.abs(Math.hypot(...at(c,i))-1)<1e-10);
  const same=mergeMeshes([m,m]);assert.deepEqual(same.normalPolicy,m.normalPolicy);assert.equal(mergeMeshes([m,mesh('box(1)')]).normalPolicy,undefined);
  const r=ok('assembly prop()\n  panel = box(1) | surface_normals("angle",crease=90)\nend\na = prop() | rot(0,20,0) | move(1,0,0)');
  assert.deepEqual(r.parts[0].mesh.normalPolicy,{weight:'angle',crease:90,materialSeams:false});
  assert.deepEqual(r.tree[0].children[0].mesh.normalPolicy,r.parts[0].mesh.normalPolicy);
});

test('GLB and shared browser geometry use the same non-degenerate normal data and identical UVs per source corner',()=>{
  const src='body=rbox(1.4,.5,.9,.08,segs=6)|mat("weathered","#315f53",look="fleet paint",weather="chips",wear=.4,wear_seed=31,wear_atlas=[1.5,.95],scale=.1,wear_zones=[[.2,.7,.2,.2]])';
  const a=ok(src),b=ok(src+'|surface_normals("angle")'),gA=renderGeometry(a.parts[0].mesh,38,{materials:a.materials,unit:a.unit}),gB=renderGeometry(b.parts[0].mesh,38,{materials:b.materials,unit:b.unit});
  const perCorner=(g,values,n)=>Array.from(g.groups.flatMap(group=>Array.from(group.indices)).flatMap(i=>Array.from(values.subarray(i*n,i*n+n))));
  assert.deepEqual(perCorner(gA,gA.positions,3),perCorner(gB,gB.positions,3));assert.deepEqual(perCorner(gA,gA.uvs,2),perCorner(gB,gB.uvs,2));
  assert.notDeepEqual(perCorner(gA,gA.normals,3),perCorner(gB,gB.normals,3));
  assert.deepEqual(perCorner(gB,gB.normals,3),Array.from(Float32Array.from(cornerNormals(b.parts[0].mesh).corner)));
  const bytes=Buffer.from(toGLB(b,{textureSize:128})),jl=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+jl)),start=28+jl,p=j.meshes[0].primitives[0];
  const read=(i)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],dim=a.type==='VEC3'?3:a.type==='VEC2'?2:1;return Array.from({length:a.count*dim},(_,k)=>bytes.readFloatLE(start+(v.byteOffset??0)+(a.byteOffset??0)+k*4));};
  assert.deepEqual(read(p.attributes.POSITION),Array.from(gB.positions));assert.deepEqual(read(p.attributes.NORMAL),Array.from(gB.normals));
  const group=buildGroup(THREE,b,{textureSize:128});let actual=null;group.traverse(o=>{if(o.isMesh)actual=o.geometry;});assert.ok(actual);assert.deepEqual(Array.from(actual.getAttribute('normal').array),Array.from(gB.normals));
  const normals=read(p.attributes.NORMAL);for(let i=0;i<normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...normals.slice(i,i+3))-1)<1e-6);
  assert.ok(j.images.length>0&&j.textures.length>0);assert.equal(j.accessors[p.indices].count,b.parts[0].mesh.idx.length);
});

test('legacy default and explicit reset have exact same GLB, invalid policies report authored errors',()=>{
  for(const src of ['rbox(1.6,.5,.8,.08,segs=6) | mat("steel")',sphere]){
    const a=ok(src),b=ok(src+'|surface_normals("angle")|surface_normals("legacy")');assert.deepEqual(a.parts[0].mesh,b.parts[0].mesh);assert.deepEqual(Buffer.from(toGLB(a)),Buffer.from(toGLB(b)));
  }
  for(const src of ['box(1)|surface_normals("unknown")','box(1)|surface_normals(crease=200)','box(1)|surface_normals(crease=-1)']){const r=evaluate(src,{lint:false});assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes('surface_normals')));}
  assert.ok(functionTable().some(f=>f.name==='surface_normals'));
});

test('203k triangle detail grille remains finite and its 90-degree edges keep flat faces',()=>{
  const m=withSurfaceNormals(openGrid(2,2,100,100,.002,.004,0),'angle',38);
  assert.equal(m.idx.length/3,203212);
  const c=cornerNormals(m);for(let i=0;i<m.idx.length;i++){
    const t=Math.floor(i/3),n=at(c,i);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-10);assert.ok(dot(n,face(c,t))>1-1e-10);
  }
});
