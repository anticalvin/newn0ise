import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evaluate,toGLB,analyze,functionTable} from '../src/model/index.js';
import {polishRegion} from '../src/model/polish-region.js';
import {buildBVH,meshesCross} from '../src/model/bvh.js';
import * as G from '../src/model/geom.js';
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const ok=(s,o={})=>{const r=evaluate(s,{lint:false,...o});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const sameTopo=(a,b)=>{assert.deepEqual(b.idx,a.idx);assert.deepEqual(b.mat,a.mat);assert.equal(b.pos.length,a.pos.length);const A=analyze(a),B=analyze(b);for(const k of ['vertices','triangles','edges','components','watertight','genus','boundaryEdges','nonManifoldEdges','inverted'])assert.equal(B[k],A[k],k);};
const grid=(n,w,f,seam=false,center=[0,0])=>{
  const p=[],idx=[],mat=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)p.push(w*(i/n-.5)+center[0],w*(j/n-.5)+center[1],f(w*(i/n-.5)+center[0],w*(j/n-.5)+center[1]));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1,c=b+1,d=a+1;idx.push(a,b,c,a,c,d);const m=Number(seam&&i>=n/2);mat.push(m,m);}
  return {pos:Float64Array.from(p),idx:Uint32Array.from(idx),mat:Uint16Array.from(mat)};
};
const changed=(a,b,v)=>G.dist(G.vtx(a,v),G.vtx(b,v))>1e-12;
const noise=(x,y)=>.0015*Math.sin(x*1250)*Math.cos(y*1500);
const count=(a,b,f=()=>true)=>Array.from({length:a.pos.length/3},(_,v)=>v).filter(v=>f(v,G.vtx(a,v))&&changed(a,b,v)).length;
const opts={direction:[0,0,1],crease:80,rounds:20,strength:.9,maxMove:.004};

test('connected surface seeds refuse to leak across a physically close disconnected back sheet; open perimeter is exact',()=>{
 const a=grid(40,.2,(x,y)=>noise(x,y)+.008),b=grid(40,.2,(x,y)=>noise(x,y)+.004),m=G.mergeMeshes([a,b]),src=G.vtx(a,20*41+20);
 const out=polishRegion(m,[src],.076,{...opts});sameTopo(m,out);
 const n=a.pos.length/3;assert.ok(count(a,{...a,pos:out.pos.subarray(0,a.pos.length)})>300);
 assert.deepEqual(out.pos.subarray(a.pos.length),b.pos,'all vertices of separate sheet are bit-exact');
 for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){const v=i*41+j,p=G.vtx(a,v);if(i===0||j===0||i===40||j===40||Math.hypot(p[0],p[1])>=.076)assert.deepEqual(G.vtx(out,v),p);}
 assert.equal(meshesCross(buildBVH({...a,pos:out.pos.subarray(0,a.pos.length)}),buildBVH(b)),false,'actual polished front does not cross the unchanged back');
 for(let v=0;v<n;v++){const x=G.vtx(m,v),y=G.vtx(out,v);assert.equal(x[0],y[0]);assert.equal(x[1],y[1]);assert.ok(Math.abs(x[2]-y[2])<=.004+1e-12);}
});

test('geodesic mask does not jump to a nearby folded-back arm of the same continuous sheet',()=>{
 const route=[],below=50,turn=20,above=50,R=.006,W=.2;
 for(let i=0;i<=below;i++){const x=-W/2+W*i/below;route.push([x,0]);}
 for(let i=1;i<=turn;i++){const t=Math.PI*i/turn;route.push([W/2+R*Math.sin(t),R*(1-Math.cos(t))]);}
 for(let i=1;i<=above;i++)route.push([W/2-W*i/above,2*R]);
 const N=20,P=[],I=[],M=[];
 for(let i=0;i<route.length;i++)for(let j=0;j<=N;j++){
   const [x,z]=route[i],y=.08*(j/N-.5),b=.0003*Math.sin(x*800)*Math.cos(y*800)*(i<below-4?1:i>below+turn+4?-1:0);
   P.push(x,y,z+b);
   if(i<route.length-1&&j<N){const a=i*(N+1)+j,b=a+N+1;I.push(a,b,b+1,a,b+1,a+1);M.push(0,0);}
 }
 const m={pos:Float64Array.from(P),idx:Uint32Array.from(I),mat:Uint16Array.from(M)},seed=G.vtx(m,10*(N+1)+10),out=polishRegion(m,[seed],.037,{rounds:16,strength:.85,crease:60,maxMove:.001});
 sameTopo(m,out);assert.equal(analyze(m).components,1);assert.ok(count(m,out,v=>v<(below+1)*(N+1))>100);
 assert.equal(count(m,out,v=>v>=(below+turn)*(N+1)),0,'upper arm is only 12mm away in space, but beyond graph radius');
});

test('material boundaries are hard graph barriers unless explicitly released, even though the brush reaches both sides in Euclidean space',()=>{
 const m=grid(40,.2,(x,y)=>noise(x,y),true),src=G.vtx(m,16*41+20),a=polishRegion(m,[src],.1,{...opts}),b=polishRegion(m,[src],.1,{...opts,materialSeams:false});sameTopo(m,a);sameTopo(m,b);
 assert.ok(count(m,a,(v,p)=>p[0]<-.007)>100);assert.equal(count(m,a,(v,p)=>p[0]>=-1e-12),0);
 assert.ok(count(m,b,(v,p)=>p[0]>.006)>80,'unlocked color seam intentionally permits polish');
 for(let j=0;j<=40;j++)assert.deepEqual(G.vtx(a,20*41+j),G.vtx(m,20*41+j));
});

test('a brush cannot cross a sharp folded sheet even with no facing axis; material and open rim are pinned',()=>{
 const m=grid(40,.2,(x,y)=>noise(x,y)*.5);
 // A real hinge-like 90-degree vertical return at x=0, sharing the fold row.
 for(let v=0;v<m.pos.length/3;v++){let x=m.pos[v*3],z=m.pos[v*3+2];if(x>=-1e-12){m.pos[v*3]=z;m.pos[v*3+2]=x;}}
 const s=G.vtx(m,15*41+20),r=polishRegion(m,[s],.12,{rounds:10,strength:.9,maxMove:.002,crease:50});
 sameTopo(m,r);assert.ok(count(m,r,(v)=>v<20*41)>100);assert.equal(count(m,r,(v)=>v>=20*41),0,'fold and far sheet pinned');
});

test('compensated normal-only fairing suppresses high-frequency roughness better without rounding a broad smooth surface; max travel is bounded',()=>{
 const ideal=(x,y)=>.012*(1-(x/.1)**2)*(1-(y/.1)**2),m=grid(50,.2,(x,y)=>ideal(x,y)+.00085*Math.cos(x*700)*Math.cos(y*720)*Math.max(0,1-(x*x+y*y)/.0036)**2),
       p=G.vtx(m,25*51+25),a=polishRegion(m,[p],.095,{...opts,maxMove:.002,rounds:25}),b=polishRegion(m,[p],.095,{...opts,maxMove:.002,rounds:25,preserve:false});
 sameTopo(m,a);sameTopo(m,b);
 const err=(q,reg)=>{let n=0,s=0;for(let v=0;v<m.pos.length/3;v++){const [x,y,z]=G.vtx(q,v);if(reg(Math.hypot(x,y))){n++;s+=(z-ideal(x,y))**2;}}return Math.sqrt(s/n);};
 const raw=err(m,r=>r<.06),polished=err(a,r=>r<.06),outerA=err(a,r=>r>.064&&r<.084),outerB=err(b,r=>r>.064&&r<.084);
 console.log("Fairing",JSON.stringify({raw,polished,outerA,outerB}));assert.ok(polished<raw*.18,`roughness ${polished}/${raw}`);assert.ok(outerA<outerB*.7,`broad shape ${outerA}/${outerB}`);
 for(let v=0;v<m.pos.length/3;v++)assert.ok(G.dist(G.vtx(m,v),G.vtx(a,v))<=.002+1e-12);
});

test('depth probes refuse travel through a nearby stationary component rather than erase or tunnel into it',()=>{
 const front=grid(48,.2,(x,y)=>.01+.02*Math.max(0,1-(x*x+y*y)/.0025)**2),
       obstacle=grid(2,.002,()=>.02915),m=G.mergeMeshes([front,obstacle]),p=G.vtx(front,24*49+24);
 assert.equal(meshesCross(buildBVH(front),buildBVH(obstacle)),false,'source surfaces are separate');
 assert.throws(()=>polishRegion(m,[p],.07,{direction:[0,0,1],rounds:40,strength:1,maxMove:.02,preserve:false,crease:80}),/opposing surface/);
});

test('triangle-centre motion probe catches an opposing patch between all original vertex paths',()=>{
 const front=grid(40,.2,(x,y)=>.01+.018*Math.max(0,1-(x*x+y*y)/.0036)**2),
       p=G.vtx(front,20*41+20),opts={direction:[0,0,1],rounds:38,strength:1,maxMove:.018,preserve:false,crease:80},
       clean=polishRegion(front,[p],.095,opts),center=(m,t)=>G.mul([0,1,2].map(k=>G.vtx(m,m.idx[t*3+k])).reduce(G.add),1/3);
 let t=-1,drop=0;
 for(let i=0;i<G.triCount(front);i++){const a=center(front,i),b=center(clean,i),d=a[2]-b[2];if(d>drop&&Math.hypot(a[0],a[1])<.012){t=i;drop=d;}}
 assert.ok(t>=0&&drop>.0005);
 const a=center(front,t),b=center(clean,t),obstacle=grid(2,.0002,()=>.5*(a[2]+b[2]),false,[a[0],a[1]]);
 assert.equal(meshesCross(buildBVH(front),buildBVH(obstacle)),false);
 for(let v=0;v<front.pos.length/3;v++){const q=G.vtx(front,v);assert.ok(Math.abs(q[0]-a[0])>.0001||Math.abs(q[1]-a[1])>.0001,'no original vertex crosses the tiny opposing patch');}
 assert.throws(()=>polishRegion(G.mergeMeshes([front,obstacle]),[p],.095,opts),/opposing surface/);
});

test('invalid anchors, undersampled region, nonmanifold, parameter and resource limits refuse cleanly',()=>{
 const cases=[
 ['box(1,1,.05)|polish_region([[0,0,.025]],.02)','no movable'],
 ['box(1,1,.05)|polish_region([[0,0,2]],.2)','no nearby'],
 ['box(1,1,.05)|polish_region([[0,0,.025]],.2,rounds=49)','rounds'],
 ['box(1,1,.05)|polish_region([[0,0,.025]],.2,max_move=.15)','max_move'],
 ['box(1,1,.05)|polish_region([[0,0,.025]],.2,direction=[0,0,0])','direction'],
 ['box(1,1,.05)|polish_region([[0,0,.025]],.000000001)','too small']
 ];
 for(const [s,want] of cases){const r=evaluate('a='+s,{lint:false});assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.code!=='INTERNAL'&&e.message.includes(want)),JSON.stringify(r.errors));}
 const a=grid(10,.2,()=>0),bad={...a,idx:Uint32Array.from([...a.idx,...a.idx.slice(0,3)]),mat:Uint16Array.from([...a.mat,0])};
 assert.throws(()=>polishRegion(bad,[[0,0,0]],.1),/nonmanifold|wound/);
 assert.throws(()=>polishRegion(a,[[0,0,0]],.1,{maxTris:10}),/triangle limit/);
});

test('actual curved enamel panel removes only authored noisy patch, preserves right ridge, unchanged back and every indexed face/material',()=>{
 const s=fs.readFileSync(new URL('./model-fixtures/local-polish-enamel-panel.pipe',import.meta.url),'utf8'),
       c=s.replace(/\|polish_region\(.*?preserve=true\)/,''),a=ok(s,{lint:true}),b=ok(c),
       A=a.parts.find(p=>p.name==='panel').mesh,B=b.parts.find(p=>p.name==='panel').mesh;
 assert.equal(a.parts.length,4);sameTopo(B,A);assert.ok(analyze(A).watertight);
 assert.deepEqual(Object.keys(a.report.summary.byCode).filter(k=>!['THIN_WALL'].includes(k)),[]);
 const ideal=(x,z)=>12*(1-(x/180)**2)*(1-(z/120)**2)+2.3*Math.max(0,1-((x-96)/26)**2-((z+23)/35)**2)**2;
 let n=0,s0=0,s1=0,moved=0,max=0,right=0,back=0,far=0;
 for(let v=0;v<B.pos.length/3;v++){
   const [x,y,z]=G.vtx(B,v),p=G.vtx(A,v),d=G.dist([x,y,z],p);
   if(d>1e-8){moved++;max=Math.max(max,d);if(x>60)right++;if(z<0)back++;if(Math.hypot(x+54,y+5)>112)far++;}
   if(z>1&&((x+54)/68)**2+((-y-5)/57)**2<1){n++;s0+=(z-ideal(x,-y))**2;s1+=(p[2]-ideal(x,-y))**2;}
 }
 const before=Math.sqrt(s0/n),after=Math.sqrt(s1/n);assert.ok(before>.23&&after<.008);assert.ok(after<before*.035);assert.ok(n>700&&moved>1700&&max<2.1);assert.equal(right,0);assert.equal(back,0);assert.equal(far,0);
 // GLB actual scaled metre-space positions, normals and indexed triangle areas.
 const bytes=Buffer.from(toGLB(a,{textureSize:128})),jl=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+jl)),bin=28+jl;
 const read=(id,i,k=0)=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],n=a.type==='VEC3'?3:a.type==='VEC2'?2:1,off=bin+(b.byteOffset??0)+(a.byteOffset??0)+i*(b.byteStride??n*4)+k*4;return a.componentType===5126?bytes.readFloatLE(off):bytes.readUInt32LE(off);};
 let tris=0;for(const m of j.meshes)for(const p of m.primitives){const n=j.accessors[p.attributes.POSITION].count,l=j.accessors[p.indices].count;tris+=l/3;for(let v=0;v<n;v++){assert.ok([0,1,2].every(k=>Number.isFinite(read(p.attributes.POSITION,v,k))));near(Math.hypot(...[0,1,2].map(k=>read(p.attributes.NORMAL,v,k))),1,1e-6);}for(let i=0;i<l;i+=3){const I=[0,1,2].map(k=>read(p.indices,i+k));assert.ok(I.every(v=>v<n));const [x,y,z]=I.map(v=>[0,1,2].map(k=>read(p.attributes.POSITION,v,k)));assert.ok(G.len(G.cross(G.sub(y,x),G.sub(z,x)))>0);}}
 assert.equal(tris,a.parts.reduce((t,p)=>t+G.triCount(p.mesh),0));assert.equal(j.extras.sourceUnit,'mm');
 console.log('Enamel polish',JSON.stringify({before,after,n,moved,max,right,back,far,tris,glbBytes:bytes.length,warnings:a.report.summary.byCode}));
});

test('existing sculpt, drape, normal and curve-art outputs retain exact phase9 GLB bytes',()=>{
 const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
 // Exact prior phase9 bytes measured independently under both supported
 // engines. Only one sRGB JSON scalar differs by 1 ULP in the canister;
 // the entire GLB BIN, source geometry and all baked maps are byte-identical.
 const sig=JSON.stringify([40,85,227].map(v=>Math.pow((v/255+.055)/1.055,2.4)));
 const canisterHash={
  '[0.021219010376003558,0.09084171118340767,0.7681511472475071]':'3fb7101dcccd3478cb0f85423491dd3b003926ecc3af9f16287f98580dfb3dad',
  '[0.021219010376003555,0.09084171118340768,0.768151147247507]':'d2b3253b21f740440e4a3f6208c992b1a669511d3756326ede4eb2ffe4d49ff6',
 }[sig];
 assert.ok(canisterHash,`Unmeasured engine color-conversion signature ${process.version}: ${sig}`);
 for(const [name,hash] of [['surface-detail','5429ee5366e85c1c7c85b9c512bd766bd3c71bc7caa1c6ce6980f6ff02874b5b'],['curved-enamel-canister',canisterHash],['normal-policy-glaze','b80ab1a692dba119fb3ab7569813e25cbbdc75c538149023738362921d643630']]){
  const s=fs.readFileSync(new URL('./model-fixtures/'+name+'.pipe',import.meta.url),'utf8');assert.equal(sha(toGLB(ok(s),{textureSize:128})),hash);
 }
 assert.ok(functionTable().some(f=>f.name==='polish_region'));
});
