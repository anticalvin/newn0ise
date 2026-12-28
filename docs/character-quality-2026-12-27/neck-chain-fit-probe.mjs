// Source-backed neutral adult necklace fit audit, no user data or runtime edits.
// Usage: node neck-chain-fit-probe.mjs /path/to/repo /path/to/assets/human [--list-targets]
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),assets=path.resolve(process.argv[3]||path.join(root,'assets/human'));
const require=createRequire(path.join(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const {createChains}=await import(pathToFileURL(path.join(root,'src/chain.js')).href);
const {METALS}=await import(pathToFileURL(path.join(root,'src/jewel.js')).href);
const {ANAT}=await import(pathToFileURL(path.join(root,'src/hx/poses.js')).href);
const {anatomicalPose}=await import(pathToFileURL(path.join(root,'src/hx/joints.js')).href);
const {applyHand}=await import(pathToFileURL(path.join(root,'src/hx/hands.js')).href);
const read=f=>fs.readFileSync(path.join(root,f)),asset=f=>fs.readFileSync(path.join(assets,f)),sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=read('src/human.js').toString(),manBytes=asset('human.json'),binBytes=asset('human.bin'),man=JSON.parse(manBytes),buf=binBytes.buffer.slice(binBytes.byteOffset,binBytes.byteOffset+binBytes.byteLength);
const baseP=new Float32Array(buf,man.base,man.nv*3),vmap=new Uint16Array(buf,man.vmap,man.n),idx=new Uint16Array(buf,man.idx,man.nIdx),skinI=new Uint8Array(buf,man.skinI,man.n*4),skinW=new Uint8Array(buf,man.skinW,man.n*4);
const boneIdx=new Map(man.bones.map((b,i)=>[b.n,i]));
const between=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,'source anchor '+a);return source.slice(i,j);};
const line=a=>{const i=source.indexOf(a);assert.ok(i>=0,a);return source.slice(i,source.indexOf('\n',i));};
new Function('man',between('  for(const d of [...man.detail])','  /* face identity recipes'))(man);
const ageW=new Function(line('const ageW=')+'\nreturn ageW;')(),triW=new Function(line('const triW=')+'\nreturn triW;')();
const weights=new Function('man','ageW','triW','isNude',between('  function weights(S=SS)','  /* ---- skeleton, mesh and skin ---- */')+'\nreturn weights;')(man,ageW,triW,()=>false);
const normal=gender=>({base:gender?'male':'female',gender,age:.5,height:.5,prop:.5,muscle:.5,weight:.5,nude:false,race:{african:1/3,asian:1/3,caucasian:1/3},detail:{},anat:0,asym:0,seed:1,ident:null,identK:1});
const states=[];
for(const gender of [1,0]){
 const n=gender?'male':'female';
 for(const [id,w,neck] of [['neutral',.5,0],['lean',.22,0],['broad',.78,0],['wide-neck',.5,.8],['narrow-neck',.5,-.8]]){
  const S=normal(gender);S.weight=w;if(neck)S.detail['neck/neck-scale-horiz-decr-incr']=neck;states.push({id:n+'-'+id,S,W:weights(S)});
 }
}
const needed=[...new Set(states.flatMap(s=>[...s.W.keys()]))].sort();
if(process.argv.includes('--list-targets')){console.log(needed.map(n=>n.replaceAll('/','~')+'.bin').join('\n'));process.exit(0);}
const blobs={},cache=new Map();
for(const n of needed){const f='t/'+n.replaceAll('/','~')+'.bin',b=asset(f),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),k=man.targets[n].k,k2=k+(k%2);assert.equal(b.length,k2*2+k*3*2,f);cache.set(n,{k,ia:new Uint16Array(B,0,k),da:new Int16Array(B,k2*2,k*3)});blobs[f]=sha(b);}
const compose=new Function('baseP','man','cache',line('  const compose=')+'\nreturn compose;')(baseP,man,cache);
const V=THREE.Vector3;
const chainSource=read('src/chain.js').toString();
const chainBetween=(a,b)=>{const i=chainSource.indexOf(a),j=chainSource.indexOf(b,i+1);assert.ok(i>=0&&j>i,'chain source '+a);return chainSource.slice(i,j);};
const pathSource=chainBetween('  /* outermost hit along one axis','  const geos=');
const pathMeta=pathSource.replace('return {P,ip,front:new V(0,yF,0)};','return {P,ip,front:new V(0,yF,0),yF,yN,yB,nx,zc};');
assert.notEqual(pathMeta,pathSource);
const sourcePath=new Function('THREE','pos','index','cover','eyes','DROP',`const V=THREE.Vector3;${pathMeta}\nreturn path;`);
const level={short:3.55,mid:4.35,long:5.5};
const smoothSource=chainBetween('    let L=P;','    const curve=');
const sourceLift=new Function('THREE','V','P','thick',smoothSource+'\nreturn {L,cen};');
const allChainCode=chainSource.slice(chainSource.indexOf('export const CHAINS=')).replaceAll('export const ','const ').replace('export function createChains','function createChains');
// Diagnostic-only comparison: same actual source assembler, inject a measured closed
// surface route in place of its two front/back chord paths. Not a proposed runtime patch.
const candidateCode=allChainCode.replace(pathSource,pathMeta.replace(
  /    for\(let i=-M;i<=M;i\+\+\)[\s\S]*?    return \{P,ip,front:new V\(0,yF,0\),yF,yN,yB,nx,zc\};/,
  '    return {P:closedRoute(pos,index(),yF,yN,yB,zc),ip,front:new V(0,yF,0)};'
));
assert.notEqual(candidateCode,allChainCode);
const noSmoothLine='    let L=P;for(let r=0;r<5;r++)L=L.map((p,i)=>p.clone().multiplyScalar(2).add(L[(i+1)%L.length]).add(L[(i+L.length-1)%L.length]).multiplyScalar(.25));';
assert.ok(candidateCode.includes(noSmoothLine));
const candidateFactory=new Function('METALS','closedRoute',candidateCode+'\nreturn createChains;')(METALS,closedRoute);
const radialNoSmoothFactory=new Function('METALS','closedRoute',candidateCode.replace(noSmoothLine,'    let L=P;')+'\nreturn createChains;')(METALS,closedRoute);
const unchangedNoSmoothFactory=new Function('METALS','closedRoute',allChainCode.replace(noSmoothLine,'    let L=P;')+'\nreturn createChains;')(METALS,closedRoute);

const frameFns=between('  const Rr=','  /* Cavity (a cheap ambient-occlusion stand-in)');
const solve=new Function('THREE','man','bones','P','yOff','Hd',frameFns+'\nsolveFrames();return {Rr,Rinv,Lr,pq,Yax,setBoneQ,applyPoseQ};');
const mm=x=>Math.round(x*1e6)/1000;
const poseFns=between('  const restHead=','  function pose(name)')+between('  const _e=','  /* mean colour of a photographic skin');
const poseFn=new Function('THREE','boneIdx','Hd','pq','setBoneQ','bones','Yax','anatomicalPose','applyHand',poseFns+'\nreturn applySpec;');
function buildRig(st){
 const P=compose(st.W),yOff=-Math.min(...Array.from({length:man.nvBody},(_,i)=>P[i*3+1]));
 const Hd=man.bones.map(b=>{const p=new V();for(const i of b.h)p.add(new V(P[i*3],P[i*3+1],P[i*3+2]));p.multiplyScalar(1/b.h.length);p.y+=yOff;return p.multiplyScalar(.1);});
 const pos=new Float32Array(man.n*3);for(let i=0;i<man.n;i++){const v=vmap[i]*3;pos[i*3]=P[v]*.1;pos[i*3+1]=(P[v+1]+yOff)*.1;pos[i*3+2]=P[v+2]*.1;}
 const bones=man.bones.map(b=>{let o=new THREE.Bone();o.name=b.n;return o;});man.bones.forEach((b,i)=>{if(b.p>=0)bones[b.p].add(bones[i]);});
 const parent=new THREE.Group(),rig=new THREE.Group();parent.add(rig);rig.add(bones[0]);const skeleton=new THREE.Skeleton(bones);
 const frames=solve(THREE,man,bones,P,yOff,Hd);bones.forEach((b,i)=>{const p=man.bones[i].p;b.quaternion.copy(frames.Lr[i]);if(p>=0)b.position.copy(Hd[i]).sub(Hd[p]).applyQuaternion(frames.Rinv[p]);else b.position.copy(Hd[i]);});
 parent.updateMatrixWorld(true);skeleton.calculateInverses();
 const eyes=()=>[Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')]],eye=eyes(),em=eye[0].clone().add(eye[1]).multiplyScalar(.5),ip=eye[0].distanceTo(eye[1]);
 const ch=createChains({THREE,parent,skeleton,bind:new THREE.Matrix4(),pos,index:()=>idx,skinI,skinW,eyes,cover:()=>[]});
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.BufferAttribute(pos,3));geom.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinI,4));geom.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(skinW,w=>w/255),4));geom.setIndex(new THREE.BufferAttribute(idx,1));const body=new THREE.SkinnedMesh(geom,new THREE.MeshBasicMaterial());body.bind(skeleton,new THREE.Matrix4());parent.add(body);parent.updateMatrixWorld(true);skeleton.update();
 return {P,pos,Hd,bones,skeleton,parent,frames,body,em,ip,ch,chainArgs:{THREE,parent,skeleton,bind:new THREE.Matrix4(),pos,index:()=>idx,skinI,skinW,eyes,cover:()=>[]}};
}
// XY ray-grid of actual triangles; use odd/even paired z intersections only on closed columns.
function makeDepth(P,I){
 const step=.004,bins=new Map(),T=[],key=(x,y)=>x+','+y;
 for(let k=0;k<I.length;k+=3){
  const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;const ax=P[a],ay=P[a+1],az=P[a+2],bx=P[b]-ax,by=P[b+1]-ay,bz=P[b+2]-az,cx=P[c]-ax,cy=P[c+1]-ay,cz=P[c+2]-az,det=bx*cy-by*cx;
  if(Math.abs(det)<1e-13)continue;
  const mnx=Math.min(ax,P[b],P[c]),mxx=Math.max(ax,P[b],P[c]),mny=Math.min(ay,P[b+1],P[c+1]),mxy=Math.max(ay,P[b+1],P[c+1]);
  if(mnx>.22||mxx<-.22)continue;
  const t=T.length;T.push([ax,ay,az,bx,by,bz,cx,cy,cz,det]);
  for(let x=Math.floor(mnx/step);x<=Math.floor(mxx/step);x++)for(let y=Math.floor(mny/step);y<=Math.floor(mxy/step);y++){let p=bins.get(key(x,y));if(!p)bins.set(key(x,y),p=[]);p.push(t);}
 }
 function hits(x,y){const out=[];for(const k of bins.get(key(Math.floor(x/step),Math.floor(y/step)))||[]){const [ax,ay,az,bx,by,bz,cx,cy,cz,det]=T[k],dx=x-ax,dy=y-ay,u=(dx*cy-dy*cx)/det,v=(bx*dy-by*dx)/det;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)out.push(az+u*bz+v*cz);}out.sort((a,b)=>a-b);return out.filter((z,i)=>i===0||z-out[i-1]>1e-6);}
 function classify(x,y,z){const h=hits(x,y);if(h.length<2||h.length%2)return null;let nearest=Infinity;for(let i=0;i<h.length;i+=2){const a=h[i],b=h[i+1];if(z>=a&&z<=b)return Math.min(z-a,b-z);nearest=Math.min(nearest,Math.abs(z-a),Math.abs(z-b));}return -nearest;}
 return {hits,classify};
}

// A cross-section ray starts at the actual central trunk, not the arm or an
// outermost whole-body hit. Uses triangle-plane intersection and first exit.
// Only used for a diagnostic full-loop candidate (not runtime).
function closedRoute(P,I,yF,yN,yB,zc){
 const depth=makeDepth(P,I),N=104,out=[];
 const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
 for(let i=0;i<N;i++){
  const a=2*Math.PI*i/N,dx=Math.sin(a),dz=Math.cos(a),y=dz>=0?yF+(yN-yF)*Math.pow(Math.abs(dx),2.05):yB+(yN-yB)*Math.pow(Math.abs(dx),2.2);
  const cx=.000137,hs=depth.hits(cx,y);
  assert.ok(hs.length>=2&&hs.length%2===0,['candidate torso centre',i,hs]);
  const pairs=[];for(let k=0;k<hs.length;k+=2)pairs.push([hs[k],hs[k+1]]);
  const [back,front]=pairs.sort((p,q)=>Math.abs((p[0]+p[1])/2-zc)-Math.abs((q[0]+q[1])/2-zc))[0];const cz=(back+front)/2;
  const ts=[];
  for(let ii=0;ii<I.length;ii+=3){
   const a=I[ii]*3,b=I[ii+1]*3,c=I[ii+2]*3,ids=[a,b,c];
   if(y<Math.min(P[a+1],P[b+1],P[c+1])||y>Math.max(P[a+1],P[b+1],P[c+1]))continue;
   const s=[];
   for(let e=0;e<3;e++){
    const v=ids[e],w=ids[(e+1)%3],vy=P[v+1],wy=P[w+1];if((vy<=y&&wy>y)||(wy<=y&&vy>y)){const f=(y-vy)/(wy-vy);s.push([P[v]+(P[w]-P[v])*f,P[v+2]+(P[w+2]-P[v+2])*f]);}
   }
   if(s.length!==2)continue;
   const [ax,az]=s[0],ex=s[1][0]-ax,ez=s[1][1]-az,den=cross(dx,dz,ex,ez);
   if(Math.abs(den)<1e-10)continue;
   const t=cross(ax-cx,az-cz,ex,ez)/den,u=cross(ax-cx,az-cz,dx,dz)/den;
   if(t>1e-5&&u>=-1e-6&&u<=1+1e-6)ts.push(t);
  }
  assert.ok(ts.length,['candidate radial intersection missing',i,y]);
  const t=Math.min(...ts);out.push(new V(cx+dx*t,y,cz+dz*t));
 }
 return out;
}
const flat=Vv=>Float32Array.from(Vv.flatMap(v=>[v.x,v.y,v.z]));
function routeDiagnostic(r,opts,depth){
 const q=sourcePath(THREE,r.pos,()=>idx,()=>[],r.chainArgs.eyes,level)(opts,0),P=q.P;
 // Actual raw ray-hit landmarks versus line segments between them. No
 // altered code or geometric surrogate in this baseline.
 const raw=probe(flat(P),depth),edge=[];
 for(let i=0;i<P.length;i++){
  const a=P[i],b=P[(i+1)%P.length],s=[];for(let j=1;j<10;j++)s.push(a.clone().lerp(b,j/10));
  const q=probe(flat(s),depth);
  edge.push({from:i,to:(i+1)%P.length,segmentLengthMm:mm(a.distanceTo(b)),maxDepthMm:q.maxZPenetrationMm,insideSamples:q.insideOverHalfMm,startXmm:mm(a.x),endXmm:mm(b.x),zSpanMm:mm(Math.abs(a.z-b.z))});
 }
 const {L}=sourceLift(THREE,V,P,.003),curve=new THREE.CatmullRomCurve3(L,true),length=curve.getLength(),n=Math.round(length/.0074),centres=curve.getSpacedPoints(n).slice(0,n);
 return {rawPointCount:P.length,rawPoints:raw,rawEdgeSamples:edge.length*9,rawInsideEdgeSamples:edge.reduce((s,e)=>s+e.insideSamples,0),worstRawChordEdges:edge.sort((a,b)=>b.maxDepthMm-a.maxDepthMm).slice(0,4),smoothedAndLiftedCurveLengthMm:mm(length),smoothedAndLiftedCentres:probe(flat(centres),depth),sourceSideXmm:mm(q.nx),dropYmm:mm(q.yF-r.em.y),shoulderYmm:mm(q.yN-r.em.y),backYmm:mm(q.yB-r.em.y)};
}
function probe(P,depth,start=0,end=P.length/3){let measured=0,amb=0,inside=0,deep=0,max=0;const v=[],insideIds=[];for(let i=start;i<end;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],d=depth.classify(x,y,z);if(d==null){amb++;continue;}measured++;v.push(d);if(d>.0005){inside++;insideIds.push(i);max=Math.max(max,d);}if(d>.002)deep++;}v.sort((a,b)=>a-b);return {samples:end-start,measured,ambiguous:amb,insideOverHalfMm:inside,insideOver2mm:deep,maxZPenetrationMm:mm(max),p95SignedDepthMm:mm(v[Math.floor(.95*(v.length-1))]||0),insideRatio:+(inside/Math.max(1,measured)).toFixed(5)};}
function geoPos(o){return o.geometry.attributes.position.array;}
const transformed=o=>{const a=geoPos(o),P=new Float32Array(a.length),v=new V();for(let i=0;i<a.length/3;i++){v.fromArray(a,i*3);o.applyBoneTransform(i,v);v.toArray(P,i*3);}return P;};
function applyPose(r,name){
 if(name==='A-pose'){for(const q of r.frames.pq)q.identity();}
 else poseFn(THREE,boneIdx,r.Hd,r.frames.pq,r.frames.setBoneQ,r.bones,r.frames.Yax,anatomicalPose,applyHand)(ANAT[name]);
 r.frames.applyPoseQ();r.parent.updateMatrixWorld(true);r.skeleton.update();
}
function maxDelta(a,b){assert.equal(a.length,b.length);let d=0;for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[i]));return d;}
function areaProbe(P,indices,depth,start=0,end=P.length/3){
 let ar=0,inside=0,amb=0,count=0,deep=0;const u=new V(),v=new V();
 for(let k=0;k<indices.length;k+=3){const i=indices[k],j=indices[k+1],l=indices[k+2];if(i<start||j<start||l<start||i>=end||j>=end||l>=end)continue;const a=i*3,b=j*3,c=l*3;
  const x=(P[a]+P[b]+P[c])/3,y=(P[a+1]+P[b+1]+P[c+1])/3,z=(P[a+2]+P[b+2]+P[c+2])/3;
  u.set(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]);v.set(P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]);const a2=u.cross(v).length()*.5;if(a2===0)continue;const d=depth.classify(x,y,z);if(d==null){amb+=a2;continue;}ar+=a2;count++;if(d>.0005)inside+=a2;if(d>.002)deep+=a2;
 }
 return {measuredTriangles:count,measuredSurfaceMm2:+(ar*1e6).toFixed(3),ambiguousSurfaceMm2:+(amb*1e6).toFixed(3),centroidInsideOverHalfMmAreaRatio:+(inside/ar).toFixed(5),centroidInsideOver2mmAreaRatio:+(deep/ar).toFixed(5)};
}

const records=[];
for(const st of states){
 if(process.argv.includes('--explore')&&!st.id.endsWith('neutral'))continue;
 const r=buildRig(st),d=makeDepth(r.pos,idx);assert.ok(maxDelta(transformed(r.body),r.pos)<2e-6,'neutral actual skin reconstruction drift');
 const ctrlY=r.em.y-4.35*r.ip,x=.007,h=d.hits(x,ctrlY);assert.ok(h.length>=2&&h.length%2===0,[st.id,h]);assert.ok(d.classify(x,ctrlY,h.at(-1)+.002)<-.0019);assert.ok(d.classify(x,ctrlY,h.at(-1)-.002)>.0019);
 const cases=[];
 for(const length of ['short','mid','long']){
  const opts={style:'cuban',length,metal:'gold',over:false,size:1,pendant:'none'};
  r.ch.set([opts]);let o=r.ch.meshes[0];assert.ok(o);
  const no=Float32Array.from(geoPos(o)),nv=no.length/3;
  const plain={...probe(no,d),...areaProbe(no,o.geometry.index.array,d)},route=routeDiagnostic(r,opts,d);
  r.ch.set([{...opts,pendant:'disc'}]);o=r.ch.meshes[0];assert.ok(o);
  const withDisc=Float32Array.from(geoPos(o));assert.ok(withDisc.length>no.length);
  assert.deepEqual(withDisc.subarray(0,no.length),no); // pendant must not change chain path
  const pendant={...probe(withDisc,d,nv),...areaProbe(withDisc,o.geometry.index.array,d,nv)};
  const control={...opts,over:true};
  r.ch.set([control]);assert.deepEqual(geoPos(r.ch.meshes[0]),no); // no cover provided = same source path
  const record={length,chain:plain,pendant,route};
  if(process.argv.includes('--poses')&&st.id.endsWith('neutral')){
   r.ch.set([{...opts,pendant:'disc'}]);const obj=r.ch.meshes[0];
   assert.ok(maxDelta(transformed(obj),geoPos(obj))<2e-6,'neutral accessory source skin transform');
   const poses={};
   for(const name of ['Normal','Over shoulder']){
    applyPose(r,name);const skin=transformed(r.body),jewels=transformed(obj),pd=makeDepth(skin,idx);
    poses[name]={chain:{...probe(jewels,pd,0,nv),...areaProbe(jewels,obj.geometry.index.array,pd,0,nv)},pendant:{...probe(jewels,pd,nv),...areaProbe(jewels,obj.geometry.index.array,pd,nv)}};
   }
   applyPose(r,'A-pose');assert.ok(maxDelta(transformed(r.body),r.pos)<2e-6,'pose reset exact neutral');
   record.posed=poses;
  }
  if(process.argv.includes('--diagnostic')&&st.id.endsWith('neutral')){
   for(const [name,factory] of [['noSmoothingOnly',unchangedNoSmoothFactory],['closedRadialDefaultSmoothing',candidateFactory],['closedRadialNoSmoothing',radialNoSmoothFactory]]){
    const c=factory(r.chainArgs);c.set([opts]);assert.ok(c.meshes[0]);
    const p=Float32Array.from(geoPos(c.meshes[0]));const q=probe(p,d);
    record[name]={...q,linkCount:p.length/3/(9*19)};
    c.set([{...opts,pendant:'disc'}]);const w=Float32Array.from(geoPos(c.meshes[0]));assert.deepEqual(w.subarray(0,p.length),p);record[name].pendant=probe(w,d,p.length/3);
    c.dispose();
   }
  }
  cases.push(record);
 }
 const styleControls=[];
 if(st.id.endsWith('neutral')){
  for(const style of ['cuban','rope','fine'])for(const size of [.6,1,1.8]){
   const opts={style,length:'mid',metal:'gold',over:false,size,pendant:'none'};r.ch.set([opts]);const o=r.ch.meshes[0];assert.ok(o);
   const p=geoPos(o);styleControls.push({style,size,...probe(p,d),...areaProbe(p,o.geometry.index.array,d)});
  }
 }
 r.ch.set([]);assert.equal(r.ch.meshes.length,0);
 records.push({id:st.id,ipdMm:mm(r.ip),bodyHeightMm:mm(Math.max(...Array.from({length:man.nvBody},(_,i)=>r.P[i*3+1]))*.1-Math.min(...Array.from({length:man.nvBody},(_,i)=>r.P[i*3+1]))*.1),controlRaySurfaceCount:h.length,styleControls,cases});
}
console.log(JSON.stringify({schema:'n0ise-character-neck-chain-fit-rd/1',baseCommit:'4231d7c7c5c03c646fc9cb9d04177c0fcbe5be21',method:'Actual packed adult CC0 body morphs, exact source runtime chain mesh/rig; paired XY-column skin-depth rays, no user avatars or screenshots',source:Object.fromEntries(['src/human.js','src/chain.js','src/jewel.js','src/figure.js','src/hx/poses.js','src/hx/joints.js','src/hx/hands.js'].map(f=>[f,sha(read(f))])),fixtures:{'human.json':sha(manBytes),'human.bin':sha(binBytes),...blobs},records},null,2));
