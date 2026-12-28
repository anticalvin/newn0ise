import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evaluate,toGLB,analyze,functionTable} from '../src/model/index.js';
import {curveArt} from '../src/model/curve-art.js';
import {box} from '../src/model/shapes.js';
import * as G from '../src/model/geom.js';
import {buildBVH,rayFirst} from '../src/model/bvh.js';
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const ok=(source,opts={})=>{const r=evaluate(source,{lint:false,...opts});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const fixture=n=>fs.readFileSync(new URL('./model-fixtures/'+n+'.pipe',import.meta.url),'utf8');
const circle=(R,a,b,n)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return [R*Math.sin(t),0,R*Math.cos(t)];});
const closed=(m,expected)=>{const a=analyze(m);assert.ok(a.watertight);assert.equal(a.inverted,false);assert.equal(a.boundaryEdges,0);assert.equal(a.nonManifoldEdges,0);if(expected){assert.equal(a.genus,expected.genus);assert.equal(a.components,expected.components);}assert.ok(a.volume>0);return a;};

test('straight unequal path is an affine placement of exact original topology and colors, with no subdivision',()=>{
  const src=G.mergeMeshes([G.setMaterial(box(.2,.05,.003),1),G.setMaterial(G.transformMesh(box(.06,.045,.002),G.matTranslate(.16,0,0)),2)]),out=curveArt(src,[[.1,.2,.3],[.32,.2,.3],[1.5,.2,.3]],{along:.72,offset:.025,lift:-.0002});
  assert.deepEqual(out.idx,src.idx);assert.deepEqual(out.mat,src.mat);closed(out,closed(src));near(G.volume(out),G.volume(src),1e-12);
  const B=G.bbox(src);for(let i=0;i<src.pos.length;i+=3){near(out.pos[i],.1+.72+src.pos[i]-B.center[0]);near(out.pos[i+1],.2+.025+src.pos[i+1]-B.center[1]);near(out.pos[i+2],.3-.0002+src.pos[i+2]-B.min[2]);}
  const other=curveArt(src,[[.1,.2,.3],[1.5,.2,.3]],{along:.72,offset:.025,lift:-.0002});for(let i=0;i<out.pos.length;i++)near(out.pos[i],other.pos[i]);
});

test('arc-length wrapping past the front hemisphere preserves material IDs and an actual SVG counter/hole',()=>{
  const path=circle(.08,-110,110,220),normal=[Math.sin(-110*Math.PI/180),0,Math.cos(-110*Math.PI/180)];
  const src=ok('cream=material("cream","#f1d58d")\nart=svg_panel([0,0,100,20],[["M0 0 H100 V20 H0 Z M45 5 H55 V15 H45 Z",cream]],.285,.0008)').parts[0].mesh;
  const out=curveArt(src,path,{normal,detail:.002,lift:-.000025,sampling:"slices"}),a=closed(out,closed(src));assert.equal(a.genus,1);assert.ok(a.triangles<4200);assert.deepEqual([...new Set(out.mat)],[...new Set(src.mat)]);
  const tree=buildBVH(out),hit=(angle,y)=>{const t=angle*Math.PI/180,d=[Math.sin(t),0,Math.cos(t)];return rayFirst(tree,[d[0]*.12,y,d[2]*.12],G.mul(d,-1),.06);};
  assert.equal(hit(0,0),null,'ray must pass the actual curved center counter');assert.ok(hit(0,.025));assert.ok(hit(-97,0));assert.ok(hit(97,0));assert.equal(hit(115,0),null);
  let largest=0,smallest=Infinity;for(let i=0;i<out.pos.length;i+=3){const r=Math.hypot(out.pos[i],out.pos[i+2]);largest=Math.max(largest,r);smallest=Math.min(smallest,r);}
  assert.ok(smallest>.07996&&largest<.0808,`radius ${smallest}…${largest}`);
});

test('surface wrap succeeds on a wide band that the older cardinal projection cannot support',()=>{
  const r=.08,path=circle(r,-110,110,220),n=[Math.sin(-110*Math.PI/180),0,Math.cos(-110*Math.PI/180)];
  const flat='base=cyl(.08,.16,segs=256)\n_art=box(.26,.018,.0008)\nart=_art|face_art(base)';
  const failed=evaluate(flat,{lint:false});assert.equal(failed.ok,false);assert.ok(failed.errors.some(e=>/missing|steep|support/.test(e.message)),JSON.stringify(failed.errors));
  const curved=ok('art=box(.26,.018,.0008)|curve_art('+JSON.stringify(path)+',normal='+JSON.stringify(n)+',lift=-.00003,detail=.002)');closed(curved.parts[0].mesh);assert.ok(curved.parts[0].bbox.min[2]<0,'both ends wrap behind the front hemisphere');
});

test('real nonplanar route, unequal stations and lateral offset keep a positive closed cut and deterministic material groups',()=>{
  const path=Array.from({length:100},(_,i)=>{const t=i/99;return [t,.10*Math.sin(t*Math.PI*1.9),.09*Math.sin(t*Math.PI*1.4)];}),source='art=text3d("28",.035,.002,quality=3)|mat("ochre","#c6a25c")|curve_art('+JSON.stringify(path)+',along=.4,offset=.014,lift=.0003,normal=[0,0,1],detail=.0018)';
  const r=ok(source),m=r.parts[0].mesh;closed(m);assert.ok(G.triCount(m)<22000);assert.deepEqual(Buffer.from(toGLB(r,{textures:false})),Buffer.from(toGLB(ok(source),{textures:false})));
  const b=G.bbox(m);assert.ok(b.min[0]>.25&&b.max[0]<.51);assert.ok(b.center[1]>.06&&b.center[2]>.07);
});

test('invalid paths, folded/tight envelope, excessive work, nonmanifold and real overlapping art are refused',()=>{
  const cases=[
    ['box(.12,.02,.004)|curve_art([[0,0,0],[.05,0,0]])','beyond'],
    ['box(.02,.02,.004)|curve_art([[0,0,0],[1,0,0]],normal=[1,0,0])','parallel'],
    ['box(.02,.02,.004)|curve_art([[0,0,0],[1,0,0],[0,0,0]])','open route'],
    ['box(.04,.1,.004)|curve_art([[0,0,0],[.05,0,0],[.05,.05,0]])','unsafe path envelope'],
    ['box(.06,.02,.004)|curve_art([[-.5,0,-.5],[.5,0,.5],[.5,0,-.5],[-.5,0,.5]],normal=[0,1,0])','unsafe path envelope'],
    ['box(.06,.02,.004)|curve_art([[0,0,0],[1,0,0]],detail=.00001)','512-step'],
    ['plane(.06,.02)|curve_art([[0,0,0],[1,0,0]])','positive thickness'],
    ['join(box(.2,.03,.01),box(.1,.06,.015)|move(.04,.005,.001))|curve_art([[0,0,0],[1,0,0]])','intersecting triangle interiors'],
    ['join(box(.12,.04,.004),box(.12,.04,.004)|move(.04,0,0))|curve_art([[0,0,0],[1,0,0]])','intersecting triangle interiors'],
    ['box(.06,.02,.004)|curve_art([[1000000000,0,0],[1000000001,0,0]])','precision']
  ];
  for(const [s,want] of cases){const r=evaluate('art='+s,{lint:false});assert.equal(r.ok,false,s);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(want)),JSON.stringify(r.errors));}
  const r=evaluate('art=box(.3,.02,.003)|curve_art(path([-.5,0,0],[0,0,.2],[.5,0,0],bend=.2),detail=.002)',{lint:false,maxTris:100});
  assert.equal(r.ok,false);assert.ok(r.errors.some(e=>/budget/.test(e.message)));
});

test('actual canister assembly: all curved art samples seat on the existing body and complete raised faces survive exports',()=>{
  const r=ok(fixture('curved-enamel-canister'),{lint:true}),body=r.parts.find(x=>x.name==='body'),tree=buildBVH(body.mesh);
  assert.deepEqual(Object.keys(r.report.summary.byCode).filter(k=>k!=="THIN_WALL"),[]);assert.equal(r.parts.length,10);
  let samples=0,min=Infinity,max=-Infinity,total=0,wide=false;
  const count=[];
  for(const part of r.parts){
    const m=part.mesh,a=closed(m);total+=a.triangles;
    if(!['brand','line','badge','edition'].includes(part.name))continue;
    count.push([part.name,a.triangles]);
    if(part.name==='badge'){assert.equal(a.genus,1);assert.equal(part.materials.length,3);wide=part.bbox.min[2]<0;}
    // Independently sample each actual exterior art triangle centre against
    // the physical canister body with a radial ray, never the authoring route.
    for(let t=0;t<a.triangles;t++){
      const P=[0,1,2].map(k=>G.vtx(m,m.idx[t*3+k])),p=G.mul(G.add(G.add(P[0],P[1]),P[2]),1/3),rr=Math.hypot(p[0],p[2]),dir=[p[0]/rr,0,p[2]/rr],n=G.triNormal(m,t);
      if(G.dot(n,dir)<.8)continue;
      const o=[dir[0]*120,p[1],dir[2]*120],rBody=rayFirst(tree,o,G.mul(dir,-1),70);assert.ok(rBody);
      const lift=rr-(120-rBody.t);assert.ok(lift>.48&&lift<1.05,`${part.name} lifted ${lift}`);min=Math.min(min,lift);max=Math.max(max,lift);samples++;
    }
  }
  assert.ok(wide);assert.ok(samples>10000);assert.ok(total<80000);assert.ok(min>.48&&max<1.05);
  const bytes=Buffer.from(toGLB(r,{textureSize:128})),jl=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+jl)),bin=28+jl;
  const get=(id,v,k=0)=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],dim=a.type==='VEC3'?3:a.type==='VEC2'?2:1,off=bin+(b.byteOffset??0)+(a.byteOffset??0)+v*(b.byteStride??dim*4)+4*k;return a.componentType===5126?bytes.readFloatLE(off):bytes.readUInt32LE(off);};
  let tris=0;for(const mesh of j.meshes)for(const p of mesh.primitives){
    const n=j.accessors[p.attributes.POSITION].count,ni=j.accessors[p.indices].count;tris+=ni/3;
    for(let i=0;i<n;i++){assert.ok([0,1,2].every(k=>Number.isFinite(get(p.attributes.POSITION,i,k))));near(Math.hypot(...[0,1,2].map(k=>get(p.attributes.NORMAL,i,k))),1,1e-6);}
    for(let t=0;t<ni;t+=3){const ids=[0,1,2].map(k=>get(p.indices,t+k));assert.ok(ids.every(v=>v<n));const [a,b,c]=ids.map(v=>[0,1,2].map(k=>get(p.attributes.POSITION,v,k)));assert.ok(G.len(G.cross(G.sub(b,a),G.sub(c,a)))>0,'final metre-space float32 triangle collapsed');}
  }
  assert.equal(tris,total);assert.equal(j.extras.sourceUnit,'mm');
  console.log('Canister',JSON.stringify({total,count,samples,lift_mm:[min,max],glbBytes:bytes.length}));
});

test('legacy face_art and trim_path exports retain exact previous byte hashes and new function is discoverable',()=>{
  const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
  // Independently measured prior phase8 GLBs (424ace1), not current output:
  // Node 22.23.5 and 24.24.0 differ by 1 ULP in four sRGB JSON scalars;
  // their actual geometry, embedded images and *entire BIN chunk* are identical.
  // Select the exact full-file baseline from the engine's conversion of the
  // three original color bytes; an unmeasured signature is a hard failure.
  const sig=JSON.stringify([40,85,227].map(v=>Math.pow((v/255+.055)/1.055,2.4)));
  const statusHash={
    '[0.021219010376003558,0.09084171118340767,0.7681511472475071]':'3f01d44af686daa89c7cf2e7c5ffda08525ddd03ece2fb1dac4caedf05e0628e',
    '[0.021219010376003555,0.09084171118340768,0.768151147247507]':'0dc36dbc20a179d6e9f5a00541d356d3f46d66497668a6488a37ba7c28643ef2',
  }[sig];
  assert.ok(statusHash,`Unmeasured engine color-conversion signature ${process.version}: ${sig}`);
  for(const [name,hash] of [['decorative-status-panel',statusHash],['nonplanar-trim-ornament','1bababcb4a8e3d08249cad5bb137dc9df4f15bb14cab14ca4b9574d2289ce089']]){
    const r=ok(fixture(name));assert.equal(sha(toGLB(r,{textureSize:128})),hash);
  }
  const f=functionTable().find(f=>f.name==='curve_art');assert.ok(f);assert.ok(JSON.stringify(f).includes('arc length'));
});
