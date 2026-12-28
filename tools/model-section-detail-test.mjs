import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { analyze, bbox, evaluate, functionTable, toGLB, volume } from '../src/model/index.js';
import { buildBVH, insideMesh } from '../src/model/bvh.js';

const meshOf = (script, options={}) => {
  const r = evaluate(script, options);
  assert.ok(r.ok, JSON.stringify(r.errors));
  return r.parts[0].mesh;
};
const equalNear = (a,b,tol=1e-8) => assert.ok(Math.abs(a-b)<=tol , `${a} differs from ${b}`);
const closed = (mesh, genus) => {
  const stats = analyze(mesh);
  assert.equal(stats.watertight, true);
  assert.equal(stats.components, 1);
  assert.equal(stats.genus, genus);
  assert.equal(stats.inverted, false);
  assert.ok(stats.volume > 0);
  return stats;
};
const checkGLB = (buffer) => {
  const bytes = Buffer.from(buffer), n=bytes.readUInt32LE(12), j=JSON.parse(bytes.subarray(20,20+n));
  assert.equal(bytes.readUInt32LE(0),0x46546c67);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const bin=20+n+8;
  let ntris=0;
  const accessor=(i,k)=>{
    const a=j.accessors[i], bv=j.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    const offset=bin+(a.byteOffset??0)+(bv.byteOffset??0)+k*(bv.byteStride??12);
    return [0,4,8].map(q=>bytes.readFloatLE(offset+q));
  };
  const index=(i,k)=>{
    const a=j.accessors[i],bv=j.bufferViews[a.bufferView],sz=a.componentType===5125?4:2;
    const offset=bin+(a.byteOffset??0)+(bv.byteOffset??0)+k*sz;
    return sz===4?bytes.readUInt32LE(offset):bytes.readUInt16LE(offset);
  };
  for(const mesh of j.meshes) for(const p of mesh.primitives) {
    const num = j.accessors[p.indices ?? p.attributes.POSITION].count;
    ntris+=num/3;
    for(let k=0;k<num;k+=3) {
      const [a,b,c]=[0,1,2].map(q=>accessor(p.attributes.POSITION,p.indices==null?k+q:index(p.indices,k+q)));
      assert.ok([...a,...b,...c].every(Number.isFinite));
      const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
      assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>0,'no exported degenerate triangles');
    }
  }
  return {j,ntris};
};

test('open_grid: real 60 through-holes, welded intersections, exact volume, metal and repeatable GLB',()=>{
  const src='grille = open_grid(1.2,0.8,10,6,0.012,0.018,border=0.025) | mat("steel")';
  const mesh=meshOf(src), stats=closed(mesh,60);
  assert.deepEqual(bbox(mesh).size,[1.2,0.8,0.018]);
  assert.equal(stats.triangles,1468);
  const W=1.2,H=.8,cols=10,rows=6,bar=.012,bd=.025,d=.018;
  const hw=(W-2*bd-(cols-1)*bar)/cols, hh=(H-2*bd-(rows-1)*bar)/rows;
  equalNear(volume(mesh),(W*H-cols*rows*hw*hh)*d);
  const tree=buildBVH(mesh);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const X=-W/2+bd+hw/2+x*(hw+bar),Y=-H/2+bd+hh/2+y*(hh+bar);
    assert.equal(insideMesh(tree,[X,Y,0]),false,'empty cell');
    for(const Z of [-d*.49,d*.49]) assert.equal(insideMesh(tree,[X,Y,Z]),false,'open on both faces');
    if(x<cols-1) assert.equal(insideMesh(tree,[X+(hw+bar)/2,Y,0]),true,'solid inner vertical');
    if(y<rows-1) assert.equal(insideMesh(tree,[X,Y+(hh+bar)/2,0]),true,'solid inner horizontal');
  }
  const r=evaluate(src), glb=toGLB(r), info=checkGLB(glb);
  assert.equal(info.ntris,stats.triangles);
  assert.equal(info.j.materials.find(m=>m.name==='steel')?.pbrMetallicRoughness.metallicFactor,1);
  assert.deepEqual(Buffer.from(glb),Buffer.from(toGLB(evaluate(src))));
});

test('open_grid: one cell, asymmetric rows and a narrow but valid bar',()=>{
  for(const [c,r] of [[1,1],[1,5],[9,1],[32,16]]) {
    const mesh=meshOf(`open_grid(2,1,${c},${r},0.002,0.006)`,{lint:false});
    closed(mesh,c*r);
  }
});

test('loft_sections: exact rectangular corner geometry regardless of authored first vertex or winding',()=>{
  const src='body = loft_sections([[0,rect(2,1)],[0.3,poly([[1,0.5],[1,-0.5],[-1,-0.5],[-1,0.5]])],[1.2,rect(2,1)]],samples=17,steps=5)';
  const mesh=meshOf(src), box=bbox(mesh);
  closed(mesh,0);equalNear(box.size[0],2);equalNear(box.size[1],1.2);equalNear(box.size[2],1);
  equalNear(volume(mesh),2*1*1.2);
  for(const y of [0,.3,1.2])for(const x of [-1,1])for(const z of [-.5,.5]){
    let found=false;for(let i=0;i<mesh.pos.length;i+=3)if(Math.abs(mesh.pos[i]-x)<1e-8&&Math.abs(mesh.pos[i+1]-y)<1e-8&&Math.abs(mesh.pos[i+2]-z)<1e-8)found=true;
    assert.ok(found,'authored corner survives odd sample count');
  }
});

test('loft_sections: nonuniform height stations and offsets, smooth radii do not overshoot',()=>{
  const src=(smooth)=>`loft_sections([[0,rect(2,2)],[0.13,rect(1.6,1.6),0.12,0.1],[1.4,rect(0.6,0.6),0.22,0.2]],samples=20,steps=7,smooth=${smooth})`;
  const smooth=meshOf(src(true)), linear=meshOf(src(false));
  closed(smooth,0);closed(linear,0);
  assert.notDeepEqual(smooth.pos,linear.pos);assert.deepEqual(smooth.idx,linear.idx);
  for(let i=0;i<smooth.pos.length;i+=3){
    const [x,y,z]=smooth.pos.subarray(i,i+3);
    const bound=y<=.13?[-1,1]:[-.8+.12,.8+.22]; // include cross-section offset
    assert.ok(x>=bound[0]-1e-8&&x<=bound[1]+1e-8);
    assert.ok(z>=-1-1e-8&&z<=1+1e-8);
  }
  const at=Array.from({length:smooth.pos.length/3},(_,i)=>Array.from(smooth.pos.slice(i*3,i*3+3))).filter(p=>Math.abs(p[1]-.13)<1e-8);
  equalNear(Math.min(...at.map(p=>p[0])),-.8+.12);equalNear(Math.max(...at.map(p=>p[0])),.8+.12);
  equalNear(Math.min(...at.map(p=>p[2])),-.8+.1);equalNear(Math.max(...at.map(p=>p[2])),.8+.1);
});

test('detail fixture evaluates, physically separate parts and valid deterministic GLB', async()=>{
  const src=await fs.readFile(new URL('./model-fixtures/section-detail.pipe',import.meta.url),'utf8');
  const r=evaluate(src); assert.ok(r.ok,JSON.stringify(r.errors));
  assert.ok(r.report.clean,JSON.stringify(r.report.warnings));
  assert.equal(r.parts.length,2);closed(r.parts[0].mesh,0);closed(r.parts[1].mesh,96);
  const glb=toGLB(r), f=checkGLB(glb);
  assert.equal(f.ntris,r.parts.reduce((n,p)=>n+p.mesh.idx.length/3,0));
  assert.deepEqual(Buffer.from(glb),Buffer.from(toGLB(evaluate(src))));
});

test('invalid geometry, collapsed bars, crossed profiles and budget are rejected before export',()=>{
  const cases=[
    ['open_grid(1,1,0,4,0.01,0.02)','cols'],
    ['open_grid(1,1,10,4,0.3,0.02)','no open cells'],
    ['open_grid(1,1,10,4,0.01,0.02,border=-0.1)','border'],
    ['open_grid(1,1,10,4,0.01,0.02)','triangles',{maxTris:32}],
    ['loft_sections([[1,rect(1,1)],[0,rect(1,1)]])','heights'],
    ['loft_sections([[0,poly([[1,1],[-1,-1],[-1,1],[1,-1]])],[1,rect(1,1)]])','flat, collapsed'],
    ['loft_sections([[0,rect(1,1)],[1,rect(1,1)]],steps=65)','steps'],
    ['loft_sections([[0,rect(1,1)],[1,rect(1,1)]],steps=64)','triangles',{maxTris:100}]
  ];
  for(const [src,msg,opts] of cases) {const r=evaluate(src,opts);assert.equal(r.ok,false,src);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(msg)),JSON.stringify(r.errors));}
  for(const name of ['open_grid','loft_sections'])assert.ok(functionTable().some(f=>f.name===name&&f.group==='Build'));
});

test('rrect optional corner subdivisions preserve default geometry, increase close-up detail',()=>{
  const old=meshOf('extrude(rrect(1,0.5,0.1),0.1)'), explicit=meshOf('extrude(rrect(1,0.5,0.1,segs=6),0.1)'),fine=meshOf('extrude(rrect(1,0.5,0.1,segs=16),0.1)');
  assert.deepEqual(old,explicit);
  assert.ok(fine.idx.length>old.idx.length);
  closed(fine,0);
  for(let i=0;i<3;i++)equalNear(bbox(old).size[i],bbox(fine).size[i]);
});

test('precision and work limits reject oversized inputs; thin realistic details stay finite',()=>{
  const cases=[
    ['open_grid(10,1,256,256,0.0001,0.002)','triangle'],
    ['open_grid(1e38,1,4,4,0.01,0.02)','precision'],
    ['open_grid(1,1,4,4,0.01,1e50)','depth'],
    ['extrude(rrect(1,0.5,0.1,segs=121),0.1)','at most 120'],
    ['loft_sections([[1e10,rect(1,1)],[1e10+0.1,rect(1,1)]])','heights'],
    ['loft_sections([[0,rect(1,1),1e10,0],[1,rect(1,1),1e10,0]])','precision'],
    ['loft_sections([[0,rect(1,1),0],[1,rect(1,1)]])','station']
  ];
  for(const [src,msg] of cases) {
    const r=evaluate(src,{lint:false});
    assert.equal(r.ok,false,src);
    assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(msg)),JSON.stringify(r.errors));
  }
  const extreme=evaluate('open_grid(5,0.06,80,1,0.0006,0.0005,border=0.001) | mat("steel")',{lint:false});
  assert.ok(extreme.ok,JSON.stringify(extreme.errors));
  closed(extreme.parts[0].mesh,80);
  checkGLB(toGLB(extreme));
});
