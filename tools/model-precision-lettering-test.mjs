import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,toGLB,analyze,functionTable} from '../src/model/index.js';
import {lettering,GLYPHS} from '../src/model/solids.js';
import {vtx,bbox} from '../src/model/geom.js';
import {buildBVH,insideMesh,rayFirst} from '../src/model/bvh.js';
import {detailedGlyphLoops} from '../src/model/letter-detail.js';

const ok=(src,opts={})=>{const r=evaluate(src,{lint:false,...opts});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const checkClosed=m=>{const a=analyze(m);assert.ok(a.watertight,JSON.stringify(a));assert.equal(a.inverted,false);assert.equal(a.nonManifoldEdges,0);assert.equal(a.boundaryEdges,0);assert.ok(a.volume>0);return a;};

// Independent front-cap boundary extraction, so the error metric inspects
// actual emitted polygons rather than the implicit field used to author them.
const outline=m=>{
  const z=bbox(m).max[2],edges=new Map();
  for(let i=0;i<m.idx.length;i+=3){const ids=[m.idx[i],m.idx[i+1],m.idx[i+2]];if(!ids.every(v=>Math.abs(m.pos[v*3+2]-z)<1e-10))continue;
    for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],key=Math.min(a,b)+','+Math.max(a,b),old=edges.get(key);if(old)old[2]++;else edges.set(key,[a,b,1]);}
  }
  return [...edges.values()].filter(e=>e[2]===1).map(([a,b])=>[vtx(m,a),vtx(m,b)]);
};
// Exact built-in zero's symmetric centerline quadratics after centering.
const ZERO=[[[0,3],[2,3],[2,0]],[[2,0],[2,-3],[0,-3]],[[0,-3],[-2,-3],[-2,0]],[[-2,0],[-2,3],[0,3]]];
function closest(p,q){
  const d=t=>{const u=1-t;return (p[0]-(u*u*q[0][0]+2*u*t*q[1][0]+t*t*q[2][0]))**2+(p[1]-(u*u*q[0][1]+2*u*t*q[1][1]+t*t*q[2][1]))**2;};
  let best=0,min=d(0);for(let i=1;i<=64;i++){const v=d(i/64);if(v<min){min=v;best=i;}}
  let a=Math.max(0,(best-1)/64),b=Math.min(1,(best+1)/64);
  for(let j=0;j<28;j++){const x=(a*2+b)/3,y=(a+b*2)/3;if(d(x)<d(y))b=y;else a=x;}
  return Math.sqrt(Math.min(min,d((a+b)/2)));
}
function residual(m,ch){
  let worst=0,mean=0,n=0;
  for(const [a,b] of outline(m))for(const t of [0,.25,.5,.75,1]){
    const p=[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];
    const d=ch==='I'?Math.hypot(p[0],Math.max(0,Math.abs(p[1])-3)):Math.min(...ZERO.map(q=>closest(p,q)));
    const err=Math.abs(d-.48);worst=Math.max(worst,err);mean+=err;n++;
  }
  return {worst,mean:mean/n};
}

test('actual polygon edges approach the original capsule and quadratic stroke outlines more closely as quality increases',()=>{
  for(const ch of ['I','0']){
    const stats=[];
    for(const q of [1,2,3,4]){
      const m=ok(`text3d("${ch}",6,.3,weight=.16,quality=${q})`).parts[0].mesh;
      checkClosed(m);stats.push(residual(m,ch));
    }
    for(let i=1;i<stats.length;i++){assert.ok(stats[i].worst<stats[i-1].worst,JSON.stringify(stats));assert.ok(stats[i].mean<stats[i-1].mean);}
    assert.ok(stats[3].worst<stats[0].worst*.1,JSON.stringify(stats));assert.ok(stats[3].mean<stats[0].mean*.08);
  }
});

test('block nib uses the true square distance on an oblique stroke, not Euclidean projection',()=>{
  const loops=detailedGlyphLoops('test-oblique','0 0 2 1',.6,true,4);assert.equal(loops.length,1);
  // Independent interval feasibility test for distance to [2t,t], 0<=t<=1.
  const distance=(x,y)=>{let a=0,b=5;for(let i=0;i<44;i++){const m=(a+b)/2,lo=Math.max(0,(x-m)/2,y-m),hi=Math.min(1,(x+m)/2,y+m);if(lo<=hi)b=m;else a=m;}return (a+b)/2;};
  let worst=0,middleWorst=0,middleCount=0;for(const l of loops)for(let i=0;i<l.length;i++){
    const a=l[i],b=l[(i+1)%l.length];for(const t of [0,.25,.5,.75,1]){
      const x=a[0]*(1-t)+b[0]*t,y=a[1]*(1-t)+b[1]*t,err=Math.abs(distance(x,y)-.3);worst=Math.max(worst,err);
      if(x>.5&&x<1.5&&y>.1&&y<.9){middleWorst=Math.max(middleWorst,err);middleCount++;}
    }
  }
  // Subcell reconstruction still chords through a sharp corner if it falls
  // between grid rays. The straight oblique stroke itself must occupy its
  // true square width, while the corner error stays well below the .025 cell.
  assert.ok(worst<.007,`block corner residual ${worst}`);assert.ok(middleCount>0&&middleWorst<.0001,`block straight-side residual ${middleWorst}`);
});

test('detailed zero, eight and O retain true counters and solid strokes',()=>{
  for(const [ch,holes,probes] of [['0',1,[[0,0]]],['8',2,[[0,1.6],[0,-1.4]]],['O',1,[[0,0]]]]){
    const m=ok(`text3d("${ch}",6,.3,quality=4)`).parts[0].mesh,a=checkClosed(m),tree=buildBVH(m);
    assert.equal(a.genus,holes);assert.equal(a.components,1);
    for(const [x,y] of probes){assert.equal(insideMesh(tree,[x,y,0]),false);assert.equal(rayFirst(tree,[x,y,1],[0,0,-1]),null);}
    const b=bbox(m);assert.equal(insideMesh(tree,[0,b.max[1]-.2,0]),true,'solid top stroke');
  }
});

test('all built-in glyphs form closed geometry in regular round hero lettering, with fine/heavy style checks',()=>{
  assert.equal(GLYPHS.length,90);
  for(const ch of GLYPHS){checkClosed(lettering(ch,.01,.001,{weight:.16,quality:4,style:'round'}));checkClosed(lettering(ch,.01,.001,{weight:.13,quality:4,style:'block'}));}
  for(const ch of '08AaZzW@%&!?().'){
    checkClosed(lettering(ch,.006,.0006,{weight:.06,quality:4,style:'round'}));
    checkClosed(lettering(ch,.02,.002,{weight:.26,quality:3,style:'block'}));
  }
});

test('source size, alignment, tracking, multiline and depth remain native and deterministic, with float32 GLB proof',()=>{
  const src='units("mm")\nlabel=text3d("BAY 28\\nOPEN",4,.24,weight=.12,quality=4,align="left",tracking=.03,leading=1.2)|mat("steel")';
  const r=ok(src),m=r.parts[0].mesh;checkClosed(m);assert.ok(Math.abs(bbox(m).size[2]-.24)<1e-10);assert.ok(bbox(m).size[1]>9);
  const buf=Buffer.from(toGLB(r)),jl=buf.readUInt32LE(12),g=JSON.parse(buf.subarray(20,20+jl)),bin=28+jl;
  const read=(id,v,k=0)=>{const a=g.accessors[id],bv=g.bufferViews[a.bufferView],n=a.type==='VEC3'?3:a.type==='VEC2'?2:1,sz=a.componentType===5123?2:4,off=bin+(bv.byteOffset??0)+(a.byteOffset??0)+v*(bv.byteStride??n*sz)+k*sz;return a.componentType===5126?buf.readFloatLE(off):a.componentType===5125?buf.readUInt32LE(off):buf.readUInt16LE(off);};
  let triangles=0;
  for(const p of g.meshes[0].primitives){const count=g.accessors[p.attributes.POSITION].count,len=g.accessors[p.indices].count;triangles+=len/3;
    for(let i=0;i<count;i++){const n=[0,1,2].map(k=>read(p.attributes.NORMAL,i,k));assert.ok(n.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...n)-1)<1e-6);}
    for(let i=0;i<len;i+=3){const ids=[0,1,2].map(k=>read(p.indices,i+k));assert.ok(ids.every(x=>x<count));const [a,b,c]=ids.map(v=>[0,1,2].map(k=>read(p.attributes.POSITION,v,k)));assert.ok([...a,...b,...c].every(Number.isFinite));const x=b.map((v,k)=>v-a[k]),y=c.map((v,k)=>v-a[k]);assert.ok(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])>0);}
  }
  assert.equal(triangles,m.idx.length/3);assert.deepEqual(buf,Buffer.from(toGLB(ok(src))));
});

test('precision text works with native face art and a complete through-cut',()=>{
  const r=ok('panel=rbox(.1,.05,.01,.003,segs=6)|mat("steel")\nlabel=text3d("08",.02,.001,quality=3)|face_art(panel,at=[0,0],lift=.0005)|mat("copper")');
  assert.equal(r.parts.length,2);assert.equal(checkClosed(r.parts[1].mesh).genus,3);
  const cut=ok('panel=box(.1,.05,.01)|cut(text3d("I",.02,.02,quality=4))');assert.equal(checkClosed(cut.parts[0].mesh).genus,1);
});

test('quality=1 and absent quality preserve exact default GLB and invalid detail is rejected cleanly',()=>{
  for(const base of ['text3d("28",6,.3)','text3d("KOPPIE RUN",1.2,.05,weight=.16)','text3d("OPEN 08:00",.6,.04,style="block")']){
    const q=base.replace(/\)$/,',quality=1)'),A=ok(base),B=ok(q);assert.deepEqual(A.parts[0].mesh,B.parts[0].mesh);assert.deepEqual(Buffer.from(toGLB(A)),Buffer.from(toGLB(B)));
  }
  for(const [s,w,opt] of [['text3d("8",.01,.001,quality=0)','quality',{}],['text3d("8",.01,.001,quality=5)','quality',{}],['text3d("8",.01,.001,quality=4)','budget',{maxTris:100}]]){
    const r=evaluate(s,{lint:false,...opt});assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(w)),JSON.stringify(r.errors));
  }
  assert.ok(JSON.stringify(functionTable().find(f=>f.name==='text3d')).includes('quality'));
});
