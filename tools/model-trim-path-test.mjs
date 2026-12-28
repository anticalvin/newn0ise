import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluate,toGLB,analyze,functionTable,renderGeometry} from '../src/model/index.js';
import {trimPath} from '../src/model/trim-path.js';
import {ellipse,circle,makePath} from '../src/model/shapes.js';
import {add,sub,mul,dot,cross,len,norm,vtx} from '../src/model/geom.js';
import {buildBVH,meshesCross} from '../src/model/bvh.js';

const ok=(src,opts={})=>{const r=evaluate(src,{lint:false,...opts});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const closed=(m,g)=>{const a=analyze(m);assert.ok(a.watertight);assert.equal(a.genus,g);assert.equal(a.components,1);assert.equal(a.inverted,false);assert.equal(a.boundaryEdges,0);assert.equal(a.nonManifoldEdges,0);assert.ok(a.volume>0);return a;};
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const curve=Array.from({length:96},(_,i)=>{const t=2*Math.PI*i/96;return [.5*Math.cos(t)+.07*Math.cos(2*t+.4),.06*Math.sin(t)+.10*Math.sin(2*t+.3)+.035*Math.cos(3*t),.34*Math.sin(t)+.04*Math.cos(3*t+.1)];});
function rings(m,M,loop){const N=(m.pos.length/3-(loop?0:2))/M;assert.ok(Number.isInteger(N));return Array.from({length:N},(_,i)=>{const p=Array.from({length:M},(_,j)=>vtx(m,i*M+j)),center=p.reduce((a,v)=>add(a,mul(v,1/M)),[0,0,0]),u=sub(p[0],center),v=sub(p[M/4],center);return {p,center,u,v,T:norm(cross(u,v))};});}

test('open trim keeps actual station dimensions and authored roll on an unequal-length route, with two genuine end caps',()=>{
  const M=32,P=ellipse(.04,.02,M),m=trimPath(P,[[0,0,0],[.1,0,0],[1,0,0]],{normal:[0,1,0],sections:[[0,1,1,0],[.3,2,.5,45],[1,.8,1.4,90]],step:.07,steps:8});
  const R=rings(m,M,false),a=closed(m,0);assert.equal(a.triangles,2*M*R.length);
  const A=R.find(r=>Math.abs(r.center[0]-.3)<1e-8);assert.ok(A,'explicit station at arc fraction .3');near(len(A.u),.08);near(len(A.v),.01);near(dot(norm(A.u),norm(R[0].u)),Math.SQRT1_2);near(dot(norm(R.at(-1).u),norm(R[0].u)),0);
  near(len(R.at(-1).u),.032);near(len(R.at(-1).v),.028);for(const r of R){assert.ok(len(r.u)<=.08000001&&len(r.v)>=.00999999);assert.ok(dot(r.T,[1,0,0])>1-1e-10);}
  assert.deepEqual(vtx(m,m.pos.length/3-2),[0,0,0]);assert.deepEqual(vtx(m,m.pos.length/3-1),[1,0,0]);
});

test('a station near a rounded corner stays valid; extra samples do not reset its authored tangent frame',()=>{
  const P=ellipse(.006,.003,32),path=makePath([[0,0,0],[.22,0,0],[.30,.05,.16]],.06),sections=[[0,1,1,0],[.5,1.22,.78,14],[1,.84,1.12,0]];
  const a=trimPath(P,path,{sections,normal:[0,1,0]}),b=trimPath(P,path,{sections,normal:[0,1,0],step:.012}),A=rings(a,32,false),B=rings(b,32,false);closed(a,0);closed(b,0);assert.ok(B.length>A.length);
  for(const p of A){const q=B.find(r=>len(sub(r.center,p.center))<1e-9);if(q){assert.ok(dot(norm(p.u),norm(q.u))>1-1e-9);assert.ok(dot(p.T,q.T)>1-1e-9);}}
  const total=path.pts.slice(1).reduce((s,p,i)=>s+len(sub(p,path.pts[i])),0);let d=0,target;
  for(let i=1;i<path.pts.length;i++){const l=len(sub(path.pts[i],path.pts[i-1]));if(d+l>=total*.5){target=add(path.pts[i-1],mul(sub(path.pts[i],path.pts[i-1]),(total*.5-d)/l));break;}d+=l;}
  for(const R of [A,B]){const v=R.find(r=>len(sub(r.center,target))<1e-9);assert.ok(v);near(len(v.u),.006*1.22);near(len(v.v),.003*.78);}
});

// Independent rotation implementation: reconstruct actual section frames
// from mesh vertices, rotate them between their measured tangent vectors,
// then measure incremental roll including the actual wrapped seam.
function twistRates(R){let total=0,sum=0;const rates=[];
  for(let i=0;i<R.length;i++){
    const a=R[i],b=R[(i+1)%R.length],axis=cross(a.T,b.T),s=len(axis),c=dot(a.T,b.T),u0=norm(a.u),k=s>1e-9?mul(axis,1/s):null,u=k?add(add(mul(u0,c),mul(cross(k,u0),s)),mul(k,dot(k,u0)*(1-c))):u0,ub=norm(b.u);
    const tw=Math.atan2(dot(b.T,cross(u,ub)),dot(u,ub)),d=len(sub(b.center,a.center));rates.push(tw/d);sum+=tw;total+=d;
  }return {spread:Math.max(...rates)-Math.min(...rates),sum,total};
}
test('asymmetric nonplanar loops distribute significant holonomy correction uniformly including the seam',()=>{
  const P=ellipse(.022,.009,24),a=trimPath(P,curve,{closed:true,normal:[0,1,0]}),R=rings(a,24,true),w=twistRates(R);
  assert.equal(R.length,96);assert.equal(a.pos.length/3,96*24);closed(a,1);
  assert.ok(Math.abs(w.sum)>Math.PI/6,'real nonplanar closure mismatch');near(w.sum*180/Math.PI,-52.391141599,1e-6);assert.ok(w.spread<1e-9,`seam twist-rate spread ${w.spread}`);
  const b=trimPath(P,[...curve,curve[0]],{closed:true,normal:[0,1,0],sections:[[0,1,1,0],[1,1,1,360]]}),T=rings(b,24,true),z=twistRates(T);closed(b,1);assert.ok(z.spread<1e-9);near(z.sum-w.sum,2*Math.PI,1e-8);
});

function bandsNonCrossing(m,M){
  const n=m.pos.length/(3*M),per=2*M*3;assert.ok(Number.isInteger(n));const trees=[];
  for(let i=0;i<n;i++)trees.push(buildBVH({pos:m.pos,idx:m.idx.subarray(i*per,(i+1)*per),mat:m.mat.subarray(i*2*M,(i+1)*2*M)}));
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;assert.equal(meshesCross(trees[i],trees[j]),false,`separated bands ${i} and ${j} cross`);}
}
test('actual continuous upholstered welt and nonplanar ornament are watertight, independently clear between separate bands',()=>{
  for(const [name,M,part] of [['variable-trim-seat',32,'welt'],['nonplanar-trim-ornament',32,'ornament']]){
    // rrect(segs=7) has 4*(7+1)=32 profile vertices.
    const src=fs.readFileSync(new URL(`./model-fixtures/${name}.pipe`,import.meta.url),'utf8'),r=ok(src,{lint:true});
    assert.equal(r.report.summary.unexpected,0);const m=r.parts.find(x=>x.name===part).mesh;closed(m,1);bandsNonCrossing(m,M);
    if(part==='welt'){assert.equal(m.idx.length/3,10624);assert.equal(r.parts.length,2);}
  }
});

test('actual trim GLB has projected material UVs, finite unit normals and surviving indexed float32 triangles',()=>{
  const src='units("mm")\ntrim=ellipse(4,2,24)|trim_path(path([0,0,0],[80,0,0],[140,40,10],bend=15),sections=[[0,1,1,0],[.55,1.3,.9,60],[1,.8,1.2,90]],step=8)|mat("woven trim","#b89658",roughness=.7,pattern="weave",scale=4)';
  const r=ok(src),m=r.parts[0].mesh,g=renderGeometry(m,38,{materials:r.materials,unit:r.unit});closed(m,0);
  assert.ok(g.uvs?.length&&g.uvs.every(Number.isFinite));assert.equal(g.uvs.length,g.positions.length/3*2);
  const bytes=Buffer.from(toGLB(r,{textureSize:128})),jl=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+jl)),bin=28+jl;
  const read=(id,v,k=0)=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],dim=a.type==='VEC3'?3:a.type==='VEC2'?2:1,sz=a.componentType===5123?2:4,off=bin+(b.byteOffset??0)+(a.byteOffset??0)+v*(b.byteStride??dim*sz)+k*sz;return a.componentType===5126?bytes.readFloatLE(off):a.componentType===5125?bytes.readUInt32LE(off):bytes.readUInt16LE(off);};
  let ntri=0;for(const p of j.meshes[0].primitives){const count=j.accessors[p.attributes.POSITION].count,lenI=j.accessors[p.indices].count;ntri+=lenI/3;assert.equal(j.accessors[p.attributes.TEXCOORD_0].count,count);
    for(let i=0;i<count;i++){const n=[0,1,2].map(k=>read(p.attributes.NORMAL,i,k)),uv=[0,1].map(k=>read(p.attributes.TEXCOORD_0,i,k));assert.ok([...n,...uv].every(Number.isFinite));near(Math.hypot(...n),1,1e-6);}
    for(let i=0;i<lenI;i+=3){const ids=[0,1,2].map(k=>read(p.indices,i+k));assert.ok(ids.every(x=>x<count));const [a,b,c]=ids.map(v=>[0,1,2].map(k=>read(p.attributes.POSITION,v,k)));assert.ok([...a,...b,...c].every(Number.isFinite));assert.ok(len(cross(sub(b,a),sub(c,a)))>0);}
  }
  assert.equal(ntri,m.idx.length/3);assert.ok(j.images.length>0);assert.deepEqual(bytes,Buffer.from(toGLB(ok(src),{textureSize:128})));
});

test('reject tight turns, self-crossing/near-return clearance, invalid closed seams, precision and budgets',()=>{
  const fig=Array.from({length:80},(_,i)=>{const t=2*Math.PI*i/80;return [Math.sin(t),0,Math.sin(2*t)];});
  const ret='path([-2,0,0],[1,0,0],[2,0,1],[1,0,2],[-1,0,2],[-2,0,1],[-1,0,.08],[.6,0,.08],bend=.15)';
  closed(ok('circle(.022,24)|trim_path('+ret+',clearance=.02)').parts[0].mesh,0);
  const cases=[
    ['circle(.02,24)|trim_path('+JSON.stringify(fig)+',closed=true)','nonlocal'],
    ['circle(.022,24)|trim_path('+ret+',clearance=.05)','nonlocal'],
    ['circle(.1,24)|trim_path(path([0,0,0],[.04,0,0],[.04,.04,0]))','rings overlap'],
    ['circle(.01,24)|trim_path([[0,0,0],[1,0,0],[0,0,0]])','turn'],
    ['ellipse(.01,.005,24)|trim_path([[0,0,0],[1,0,0],[1,0,1],[0,0,1]],closed=true,sections=[[0,1,1,0],[1,1,1,180]])','whole-turn'],
    ['ellipse(.01,.005,24)|trim_path([[0,0,0],[1,0,0],[1,0,1],[0,0,1]],closed=true,sections=[[0,1],[1,2]])','matching start/end'],
    ['circle(.01,24)|trim_path([[0,0,0],[1,0,0]],normal=[1,0,0])','parallel'],
    ['circle(.01,24)|trim_path([[0,0,0],[0,0,0],[1,0,0]])','coincide'],
    ['poly([[1,1],[2,1],[2,2],[1,2]])|trim_path([[0,0,0],[1,0,0]])','origin'],
    ['circle(.001,8)|trim_path([[0,0,0],[1,0,0]],step=.0002)','limit'],
    ['circle(.01,24)|trim_path([[1e10,0,0],[1e10,1,0]])','precision'],
  ];
  for(const [s,want] of cases){const r=evaluate(s,{lint:false});assert.equal(r.ok,false,s);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(want)),JSON.stringify(r.errors));}
  assert.equal(evaluate('circle(.01,24)|trim_path([[0,0,0],[1,0,0]],step=.05)',{lint:false,maxTris:100}).ok,false);
});

test('bounded dense straight run and legacy sweep remain available',()=>{
  const m=trimPath(circle(.001,8),[[0,0,0],[1,0,0]],{step:1/2047,clearance:.05});const a=closed(m,0);assert.equal(a.triangles,32768);
  const legacy='ellipse(.12,.06,32)|sweep(path([0,0,0],[0,.4,0],[1,.8,0],bend=.12),twist=35)|mat("brushed steel")',r=ok(legacy);assert.equal(r.parts[0].mesh.idx.length/3,572);assert.ok(!r.parts[0].mesh.trim);assert.deepEqual(Buffer.from(toGLB(r)),Buffer.from(toGLB(ok(legacy))));
  assert.ok(JSON.stringify(functionTable().find(f=>f.name==='trim_path')).includes('sections'));
});
