import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluate,toGLB,analyze,functionTable,bbox} from '../src/model/index.js';
import * as S from '../src/model/shapes.js';
import {perforatedPanel} from '../src/model/perforated-panel.js';
import {buildBVH,insideMesh,rayFirst,rayCount} from '../src/model/bvh.js';

const ok=(src,opts={})=>{const r=evaluate(src,{lint:false,...opts});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const area=P=>Math.abs(P.reduce((s,p,i)=>s+p[0]*P[(i+1)%P.length][1]-p[1]*P[(i+1)%P.length][0],0))/2;
function centers(w,h,cols,rows,border,stagger){const X=w-2*border,Y=h-2*border,px=X/cols,py=Y/rows,out=[];for(let j=0;j<rows;j++){const o=stagger&&j%2,n=cols-(o?1:0);for(let i=0;i<n;i++)out.push([-X/2+(i+(o?1:.5))*px,-Y/2+(j+.5)*py]);}return out;}
function closed(m,g){const a=analyze(m);assert.ok(a.watertight);assert.equal(a.genus,g);assert.equal(a.components,1);assert.equal(a.inverted,false);assert.equal(a.boundaryEdges,0);assert.equal(a.nonManifoldEdges,0);assert.ok(a.volume>0);return a;}
function winding(m){const edges=new Map();for(let i=0;i<m.idx.length;i+=3)for(let j=0;j<3;j++){const a=m.idx[i+j],b=m.idx[i+(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b),e=edges.get(k)??[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}assert.ok([...edges.values()].every(e=>e[0]===2&&e[1]===0),'every edge paired with opposite winding');}
function rng(seed=234567){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
const inside2=(x,y,P)=>{let b=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],c=P[j];if((a[1]>y)!==(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])b=!b;}return b;};

test('193 staggered circular through-openings: full volume, winding, aperture rays, border and web solid',()=>{
  const w=.30,h=.18,C=18,R=11,b=.01,d=.003,r=.005,P=S.circle(r,24),xy=centers(w,h,C,R,b,true),m=perforatedPanel(w,h,C,R,P,d,{border:b,stagger:true});
  assert.equal(xy.length,193);const a=closed(m,193);assert.equal(a.triangles,21200);winding(m);assert.deepEqual(bbox(m).size,[w,h,d]);assert.ok(Math.abs(a.volume-(w*h-xy.length*area(P.pts))*d)<1e-10);
  const tree=buildBVH(m);
  for(const [x,y] of xy){
    assert.equal(insideMesh(tree,[x,y,0]),false);for(const t of [0,.47,1.8,3.1,5.2]){const q=[x+Math.cos(t)*r*.85,y+Math.sin(t)*r*.85,.02];assert.equal(rayFirst(tree,q,[0,0,-1]),null,'through ray passes');}
  }
  for(let j=0;j<R;j++){const row=xy.filter(p=>Math.abs(p[1]-(-.5*(h-2*b)+(j+.5)*(h-2*b)/R))<1e-9);for(let i=1;i<row.length;i++){const x=(row[i][0]+row[i-1][0])/2,y=row[i][1]+.0001;assert.equal(insideMesh(tree,[x,y,0]),true,'solid inter-hole web');}}
  for(const p of [[-w/2+b/2,0,0],[w/2-b/2,0,0],[0,h/2-b/2,0],[0,-h/2+b/2,0]])assert.equal(insideMesh(tree,p),true,'solid panel border');
  // Independent coverage check: 3,000 random rays over the complete face,
  // compared to the authored centered polygon, not generator cell triangles.
  const rand=rng();for(let k=0;k<3000;k++){const x=(rand()-.5)*w,y=(rand()-.5)*h,hole=xy.some(([a,b])=>inside2(x-a,y-b,P.pts));assert.equal(rayCount(tree,[x,y,.02],[0,0,-1]),hole?0:2,'coverage and no stacked skins');}
});

test('rounded slots, asymmetric ellipses and centered star-shaped profiles preserve the actual polygon area',()=>{
  const cases=[{w:.24,h:.15,c:12,r:9,b:.008,p:S.rrect(.010,.005,.002,5),stagger:true},{w:.3,h:.18,c:10,r:4,b:.01,p:S.ellipse(.009,.012,20),stagger:false},{w:.30,h:.18,c:4,r:4,b:.01,p:S.star(.012,.006,5),stagger:true}];
  for(const v of cases){const d=.002,xy=centers(v.w,v.h,v.c,v.r,v.b,v.stagger),m=perforatedPanel(v.w,v.h,v.c,v.r,v.p,d,{border:v.b,stagger:v.stagger}),a=closed(m,xy.length);winding(m);assert.ok(Math.abs(a.volume-(v.w*v.h-xy.length*area(v.p.pts))*d)<1e-10);const tree=buildBVH(m);for(const [x,y] of xy)assert.equal(rayFirst(tree,[x,y,.02],[0,0,-1]),null);}
});

test('actual round decorative grille reveals the recessed backing through every aperture and rounded-slot fixture is native',()=>{
  for(const f of ['round-perforation-panel','rounded-slot-panel']){const r=ok(fs.readFileSync(new URL(`./model-fixtures/${f}.pipe`,import.meta.url),'utf8'),{lint:true});assert.equal(r.report.summary.unexpected,0);
    if(f.startsWith('round-perforation')){const face=r.parts.find(p=>p.name==='face').mesh,back=r.parts.find(p=>p.name==='backing').mesh,a=closed(face,193),F=buildBVH(face),B=buildBVH(back);assert.equal(a.triangles,21200);for(const [x,y] of centers(.30,.18,18,11,.01,true)){const origin=[x,y,.02];assert.equal(rayFirst(F,origin,[0,0,-1]),null);assert.ok(rayFirst(B,origin,[0,0,-1]).t>.02,'actual recessed backing');}}
    else closed(r.parts[0].mesh,104);
  }
});

test('direct panel and strict existing drill represent identical 24-opening geometry/volume with a much smaller skin',()=>{
  const at=centers(.18,.12,6,4,.008,false),a=ok('perforated_panel(.18,.12,6,4,circle(.006,24),.003,border=.008)'),b=ok('box(.18,.003,.12)|drill(.006,at='+JSON.stringify(at)+',segs=24)|rot(90,0,0)',{strict:true});
  const A=closed(a.parts[0].mesh,24),B=closed(b.parts[0].mesh,24);assert.ok(Math.abs(A.volume-B.volume)<1e-10);assert.ok(A.triangles<=2800);winding(a.parts[0].mesh);
});

test('seeded variable templates and long narrow / thin solid webs stay watertight within precision',()=>{
  const rand=rng(12345);
  for(let i=0;i<20;i++){
    const cols=2+Math.floor(rand()*8),rows=1+Math.floor(rand()*6),w=.1+rand()*.8,h=.1+rand()*.6,b=Math.min(w,h)*rand()*.13,px=(w-2*b)/cols,py=(h-2*b)/rows,rx=px*(.15+rand()*.30),ry=py*(.15+rand()*.30),stagger=rand()>.5,segments=6+Math.floor(rand()*40),p=i%3===0?S.ellipse(rx,ry,segments):i%3===1?S.rrect(rx*2,ry*2,Math.min(rx,ry)*.4,5):S.star(Math.min(rx,ry),Math.min(rx,ry)*.55,5),count=cols*rows-(stagger?Math.floor(rows/2):0),m=perforatedPanel(w,h,cols,rows,p,.002,{border:b,stagger}),a=closed(m,count);
    assert.ok(Math.abs(a.volume-(w*h-count*area(p.pts))*.002)<1e-10);
  }
  for(const [src,g] of [['perforated_panel(20,.2,10,2,circle(.025,24),.003,border=.01,stagger=true)',19],['perforated_panel(.2,.2,10,10,circle(.0098,48),.001,stagger=true)',95],['perforated_panel(.2,.1,1,6,circle(.005,12),.003)',6],['perforated_panel(.5,.3,40,24,circle(.004,16),.001,border=.01,stagger=true)',948]])closed(ok(src).parts[0].mesh,g);
});

test('actual small mm-unit patterned GLB retains finite indexed geometry, normals and texture coordinates',()=>{
  const src='units("mm")\nface=perforated_panel(160,92,9,6,ellipse(3,2,28),1.2,border=5,stagger=true)|mat("brushed steel")',r=ok(src),buf=Buffer.from(toGLB(r,{textureSize:128})),jl=buf.readUInt32LE(12),j=JSON.parse(buf.subarray(20,20+jl)),bin=28+jl;
  const read=(id,v,k=0)=>{const a=j.accessors[id],bv=j.bufferViews[a.bufferView],n=a.type==='VEC3'?3:a.type==='VEC2'?2:1,sz=a.componentType===5123?2:4,off=bin+(bv.byteOffset??0)+(a.byteOffset??0)+v*(bv.byteStride??sz*n)+k*sz;return a.componentType===5126?buf.readFloatLE(off):a.componentType===5125?buf.readUInt32LE(off):buf.readUInt16LE(off);};
  let triangles=0;for(const p of j.meshes[0].primitives){const count=j.accessors[p.attributes.POSITION].count,n=j.accessors[p.indices].count;triangles+=n/3;assert.equal(j.accessors[p.attributes.TEXCOORD_0].count,count);
    for(let i=0;i<count;i++){const N=[0,1,2].map(k=>read(p.attributes.NORMAL,i,k)),uv=[0,1].map(k=>read(p.attributes.TEXCOORD_0,i,k));assert.ok([...N,...uv].every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...N)-1)<1e-6);}
    for(let i=0;i<n;i+=3){const ids=[0,1,2].map(k=>read(p.indices,i+k));assert.ok(ids.every(x=>x<count));const [a,b,c]=ids.map(v=>[0,1,2].map(k=>read(p.attributes.POSITION,v,k)));assert.ok([...a,...b,...c].every(Number.isFinite));const u=b.map((v,k)=>v-a[k]),v=c.map((x,k)=>x-a[k]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>0);}
  }assert.equal(triangles,r.parts[0].mesh.idx.length/3);assert.ok(j.images.length);assert.deepEqual(buf,Buffer.from(toGLB(ok(src),{textureSize:128})));
});

test('invalid hole size, off-origin/crossed profiles, border and work/precision limits refuse rather than fill a hole',()=>{
  for(const [src,msg,opts] of [
    ['perforated_panel(.2,.1,10,8,circle(.012,24),.002)','too large'],
    ['perforated_panel(.2,.1,1,3,circle(.006,24),.002,stagger=true)','at least two'],
    ['perforated_panel(.2,.1,5,4,circle(.006,24),.002,border=.06)','border'],
    ['perforated_panel(.2,.1,5,4,poly([[1,1],[2,1],[2,2],[1,2]]),.002)','origin'],
    ['perforated_panel(.2,.1,5,4,poly([[.002,.002],[-.002,-.002],[-.002,.002],[.002,-.002]]),.002)','flat'],
    ['perforated_panel(10,10,256,256,circle(.005,16),.002)','budget'],
    ['perforated_panel(.3,.18,18,11,circle(.005,24),.003,border=.01,stagger=true)','budget',{maxTris:100}],
    ['perforated_panel(1e8,1,5,1,circle(.1,24),.001)','collapses']]){
    const r=evaluate(src,{lint:false,...opts});assert.equal(r.ok,false,src);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(msg)),JSON.stringify(r.errors));
  }
  assert.ok(JSON.stringify(functionTable().find(f=>f.name==='perforated_panel')).includes('stagger'));
});
