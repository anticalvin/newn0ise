import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { evaluate, model, analyze, bbox, functionTable, toGLB, volume, EXAMPLES } from '../src/model/index.js';
import { buildBVH, insideMesh, rayFirst } from '../src/model/bvh.js';

const ok=(src,options={})=>{const r=evaluate(src,options);assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const part=(r,name)=>r.parts.find(p=>p.name===name)?.mesh;
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
const closed=m=>{const s=analyze(m);assert.ok(s.watertight&&!s.inverted);return s;};
const matBounds=(m,mi)=>{
  const xyz=[];for(let t=0;t<m.mat.length;t++)if(m.mat[t]===mi)for(let j=0;j<3;j++){const i=m.idx[t*3+j]*3;xyz.push(...m.pos.slice(i,i+3));}
  return bbox({pos:Float64Array.from(xyz)});
};
const jsonGLB=bytes=>{const b=Buffer.from(bytes);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));};

test('svg_panel retains shared SVG coordinates, different colors, true holes and rises',()=>{
  const src=`red = material("warm accent","#ba4433",metallic=.2)
art = svg_panel([10,20,100,50],[["M10 20 H30 V40 H10 Z M15 25 H25 V35 H15 Z",red],["M90 50 H100 V60 H90 Z","steel",.003]],1,.002)`;
  const r=ok(src),m=part(r,'art'),a=closed(m);
  assert.equal(a.components,2);assert.equal(a.genus,1);
  const red=r.materials.findIndex(m=>m.name==='warm accent'), steel=r.materials.findIndex(m=>m.name==='steel');
  const R=matBounds(m,red),S=matBounds(m,steel);
  for(const [a,b] of [[R.min[0],-.5],[R.max[0],-.3],[R.min[1],.05],[R.max[1],.25],[R.min[2],0],[R.max[2],.002],[S.min[0],.3],[S.max[0],.4],[S.min[1],-.15],[S.max[1],-.05],[S.min[2],.003],[S.max[2],.005]])near(a,b);
  const BVH=buildBVH(m);
  assert.equal(insideMesh(BVH,[-.4,.15,.001]),false,'diamond/rect hole remains empty');
  assert.equal(insideMesh(BVH,[-.475,.15,.001]),true,'colored frame is solid');
  const j=jsonGLB(toGLB(r));assert.equal(j.meshes[0].primitives.length,2);
  assert.equal(j.materials.find(m=>m.name==='steel').pbrMetallicRoughness.metallicFactor,1);
  assert.deepEqual(Buffer.from(toGLB(r)),Buffer.from(toGLB(ok(src))));
});

test('closed vector paths support absolute curves and retain units in GLB',()=>{
  const r=ok('units("mm")\nart=svg_panel([0,0,100,100],[["M10 50 Q10 10 50 10 C80 10 90 20 90 50 L90 70 Q90 90 50 90 Q10 90 10 50 Z","oak"]],200,2)');
  const b=bbox(part(r,'art'));near(b.size[0],160);near(b.size[1],160);near(b.size[2],2);
  const j=jsonGLB(toGLB(r,{textures:false})), a=j.accessors[j.meshes[0].primitives[0].attributes.POSITION];
  near(a.max[0]-a.min[0],.16,1e-7);near(a.max[2]-a.min[2],.002,1e-7);
});

test('face_art keeps the shared artwork origin by default; centre option is deliberate',()=>{
  const art='svg_panel([0,0,100,50],[["M0 0 H20 V20 H0 Z","steel"]],.6,.0028)';
  const s='body=box(1,1,1) | move(2,3,4)\nmark='+art;
  const a=part(ok(s+' | face_art(body)'),'mark'),b=part(ok(s+' | face_art(body,center=true)'),'mark');
  near(bbox(a).center[0],2-.24);near(bbox(a).center[1],3+.09);
  near(bbox(a).min[2],4.5);near(bbox(a).max[2],4.5028);
  near(bbox(b).center[0],2);near(bbox(b).center[1],3);
  assert.equal(a.idx.length,b.idx.length,'flat face retains original topology');
});

test('all six orientations are viewer-readable and preserve graphic material',()=>{
  const axes={front:[[1,0,0],[0,1,0],[0,0,1]],back:[[-1,0,0],[0,1,0],[0,0,-1]],left:[[0,0,1],[0,1,0],[-1,0,0]],right:[[0,0,-1],[0,1,0],[1,0,0]],top:[[1,0,0],[0,0,-1],[0,1,0]],bottom:[[1,0,0],[0,0,1],[0,-1,0]]};
  for(const [f,[U,V,N]] of Object.entries(axes)){
    const r=ok(`body=box(1,1,1)\nmark=svg_panel([0,0,100,100],[["M60 10 H80 V30 H60 Z","steel"]],.5,.004)|face_art(body,face="${f}",at=[.02,.03])`);
    const m=part(r,'mark');closed(m);const c=bbox(m).center, expect=c.map((_,i)=>U[i]*.12+V[i]*.18+N[i]*.502);
    c.forEach((v,i)=>near(v,expect[i]));
    assert.equal(new Set(m.mat).size,1);assert.equal(r.materials[m.mat[0]].name,'steel');
  }
});

test('curved decorative lettering has sampled support, holes and closed geometry',()=>{
  const r=ok('body=sphere(1,48)\nmark=text3d("OPEN",.1,.003)|face_art(body,at=[0,.2],lift=.001)|mat("steel")',{lint:false});
  const body=part(r,'body'),m=part(r,'mark'),stat=closed(m);assert.equal(stat.components,4);assert.ok(stat.genus>0);
  assert.ok(bbox(m).size[2]>.02,'face actually curves');
  const tree=buildBVH(body);
  for(let i=0;i<m.pos.length;i+=3){
    const [x,y,z]=m.pos.slice(i,i+3),h=rayFirst(tree,[x,y,2],[0,0,-1]);
    assert.ok(h);assert.ok(z-(2-h.t)>=.001-1e-8);assert.ok(z-(2-h.t)<=.004+1e-8);
  }
});

test('engrave mode makes a real cut tool; hole counters and exact volume survive cut',()=>{
  const src='wall=box(2,1,.2)\n_mark=svg_solid("M0 0H10V10H0Z M3 3V7H7V3Z",.2,.001)\nbody=wall|cut(_mark | face_art(wall,mode="engrave",depth=.005))';
  const r=ok(src),m=part(r,'body');closed(m);near(volume(m),.4-(.2*.2-.08*.08)*.005);
  const tree=buildBVH(m);
  assert.equal(insideMesh(tree,[.07,0,.098]),false,'ring engraving is recessed');
  assert.equal(insideMesh(tree,[0,0,.098]),true,'clear counter is still solid');
});

test('malformed vector, unsupported arc, off-canvas paths and unsupported surfaces are refused',()=>{
  const cases=[
    ['svg_panel([0,0,100,100],[["M0 0L20 20L40 0","steel"]],1,.01)','end in Z'],
    ['svg_panel([0,0,100,100],[["M0 0A5 5 0 0 1 10 0Z","steel"]],1,.01)','unsupported command'],
    ['svg_panel([0,0,100,100],[["M0 0H101V10H0Z","steel"]],1,.01)','outside'],
    ['svg_panel([0,0,100,100],[["M0 0 L20 0 L10 0 L10 10 Z","steel"]],1,.01)','doubles back'],
    ['svg_panel([0,0,100,100],[["M0 0H70V70H0Z M50 50H100V100H50Z","steel"]],1,.01)','cross or touch'],
    ['svg_panel([0,0,100,100],[["M0 0H50V50H0Z","not a look"]],1,.01)','material'],
    ['body=box(1,1,1)\ntext3d("OPEN",.2,.002)|face_art(body,at=[.49,0])','missing or steep support'],
    ['body=box(1,1,.2)|cut(box(.2,.2,1))\nsvg_solid("M0 0H10V10H0Z",.4,.002)|face_art(body)','missing or steep support'],
    ['body=box(1,1,1)\ntext3d("A",.2,.002)|face_art(body,face="diagonal")','face should'],
    ['body=box(1,1,1)\ntext3d("A",.2,.002)|face_art(body,detail=.00001)','128-sample'],
    ['svg_panel([0,0,1,1],[["M0 0H1V1H0Z","steel",1e20]],1,.0001)','precision']
  ];
  for(const [src,msg] of cases){const r=evaluate(src,{lint:false});assert.equal(r.ok,false,src);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(msg)),JSON.stringify(r.errors));}
});

test('Coast Line static design example is editable, clean, closed and deterministic',async()=>{
  const src=await fs.readFile(new URL('./model-fixtures/decorative-status-panel.pipe',import.meta.url),'utf8');
  const r=ok(src);assert.ok(r.report.clean,JSON.stringify(r.report.warnings));assert.equal(r.parts.length,9);
  for(const p of r.parts)closed(p.mesh);
  const glb=toGLB(r),j=jsonGLB(glb);assert.equal(j.meshes.length,9);assert.equal(j.materials.length,6);
  assert.deepEqual(Buffer.from(glb),Buffer.from(toGLB(ok(src))));
  assert.equal(model(src).ok,true);
  for(const f of ['svg_panel','face_art'])assert.ok(functionTable().some(x=>x.name===f));
  assert.equal(EXAMPLES.find(x=>x.id==='decorative_status_panel')?.script,src);
});
