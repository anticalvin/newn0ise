// Source-backed ear accessory quality audit: actual packed adult CC0 body,
// native createJewel geometry, exact rig/pose math. No user data or runtime edits.
// Usage: node ear-jewel-fit-probe.mjs /repo /repo/assets/human [--list-targets] [--explore]
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),assets=path.resolve(process.argv[3]||path.join(root,'assets/human'));
const require=createRequire(path.join(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const {createJewel}=await import(pathToFileURL(path.join(root,'src/jewel.js')).href);
const {ANAT}=await import(pathToFileURL(path.join(root,'src/hx/poses.js')).href);
const {anatomicalPose}=await import(pathToFileURL(path.join(root,'src/hx/joints.js')).href);
const {applyHand}=await import(pathToFileURL(path.join(root,'src/hx/hands.js')).href);
const {identityBase}=await import(pathToFileURL(path.join(root,'src/identity.js')).href);
const read=f=>fs.readFileSync(path.join(root,f)),asset=f=>fs.readFileSync(path.join(assets,f)),sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=read('src/human.js').toString(),jewelSource=read('src/jewel.js').toString(),manBytes=asset('human.json'),binBytes=asset('human.bin'),man=JSON.parse(manBytes),buf=binBytes.buffer.slice(binBytes.byteOffset,binBytes.byteOffset+binBytes.byteLength);
const baseP=new Float32Array(buf,man.base,man.nv*3),vmap=new Uint16Array(buf,man.vmap,man.n),idx=new Uint16Array(buf,man.idx,man.nIdx),skinI=new Uint8Array(buf,man.skinI,man.n*4),skinW=new Uint8Array(buf,man.skinW,man.n*4);
const boneIdx=new Map(man.bones.map((b,i)=>[b.n,i]));
const between=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,'source anchor '+a);return source.slice(i,j);};
const line=a=>{const i=source.indexOf(a);assert.ok(i>=0,a);return source.slice(i,source.indexOf('\n',i));};
new Function('man',between('  for(const d of [...man.detail])','  /* face identity recipes'))(man);
const ageW=new Function(line('const ageW=')+'\nreturn ageW;')(),triW=new Function(line('const triW=')+'\nreturn triW;')(),fromYears=new Function(line('export const ageFromYears=').replace('export ','')+'\nreturn ageFromYears;')();
const weights=new Function('man','ageW','triW','isNude',between('  function weights(S=SS)','  /* ---- skeleton, mesh and skin ---- */')+'\nreturn weights;')(man,ageW,triW,()=>false);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),tailMap=new Map(man.detail.map(d=>[d.id.slice(d.id.indexOf('/')+1),d.id]));
const normal=(gender,years)=>({base:gender?'male':'female',gender,age:fromYears(years),height:.5,prop:.5,muscle:.5,weight:.5,nude:false,race:{african:1/3,asian:1/3,caucasian:1/3},detail:{},anat:0,asym:0,seed:1,ident:null,identK:1});
const states=[];
for(const gender of [1,0]){
 const n=gender?'male':'female';
 const add=(id,S,years)=>states.push({id:n+'-'+id,S,years,W:weights(S)});
 for(const years of [25,45,65])add('neutral-'+years,normal(gender,years),years);
 for(const [id,ctrl] of [['ear-size','ear-scale-decr-incr'],['ear-wing','ear-wing-decr-incr'],['ear-lobe','ear-lobe-decr-incr'],['ear-height','ear-trans-down-up']])for(const k of [-.8,.8]){
  const S=normal(gender,45);S.detail['ears/'+ctrl]=k;add(id+(k<0?'-minus':'-plus'),S,45);
 }
 const S=normal(gender,45);S.asym=1;S.seed=7;for(const [tail,v] of Object.entries(identityBase(S))){const id=tailMap.get(tail);if(id)S.detail[id]=clamp((S.detail[id]||0)+v,-1.6,1.6);}add('natural-asym-45',S,45);
 const U=normal(gender,45);U.detail['ears/ear-scale-decr-incr@L']=.8;add('left-ear-size-plus-45',U,45);
}
const needed=[...new Set(states.flatMap(s=>[...s.W.keys()]))].sort();
if(process.argv.includes('--list-targets')){console.log(needed.map(n=>n.replaceAll('/','~')+'.bin').join('\n'));process.exit(0);}
const blobs={},cache=new Map();
for(const n of needed){const f='t/'+n.replaceAll('/','~')+'.bin',b=asset(f),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),k=man.targets[n].k,k2=k+(k%2);assert.equal(b.length,k2*2+k*3*2,f);cache.set(n,{k,ia:new Uint16Array(B,0,k),da:new Int16Array(B,k2*2,k*3)});blobs[f]=sha(b);}
const compose=new Function('baseP','man','cache',line('  const compose=')+'\nreturn compose;')(baseP,man,cache);
const V=THREE.Vector3,mm=x=>Math.round(x*1e6)/1000,rnd=x=>Math.round(x*1e9)/1e9;
const frameFns=between('  const Rr=','  /* Cavity (a cheap ambient-occlusion stand-in)');
const solve=new Function('THREE','man','bones','P','yOff','Hd',frameFns+'\nsolveFrames();return {Rr,Rinv,Lr,pq,Yax,setBoneQ,applyPoseQ};');
const poseFns=between('  const restHead=','  function pose(name)')+between('  const _e=','  /* mean colour of a photographic skin');
const poseFn=new Function('THREE','boneIdx','Hd','pq','setBoneQ','bones','Yax','anatomicalPose','applyHand',poseFns+'\nreturn applySpec;');
const normalFn=new Function('man','P','vmap','idx','BN','nrm',between('    BN.fill(0);','    geo.attributes.position.needsUpdate')+'\nreturn nrm;');
function buildRig(st){
 const P=compose(st.W),yOff=-Math.min(...Array.from({length:man.nvBody},(_,i)=>P[i*3+1]));
 const Hd=man.bones.map(b=>{const p=new V();for(const i of b.h)p.add(new V(P[i*3],P[i*3+1],P[i*3+2]));p.multiplyScalar(1/b.h.length);p.y+=yOff;return p.multiplyScalar(.1);});
 const pos=new Float32Array(man.n*3);for(let i=0;i<man.n;i++){const v=vmap[i]*3;pos[i*3]=P[v]*.1;pos[i*3+1]=(P[v+1]+yOff)*.1;pos[i*3+2]=P[v+2]*.1;}
 const nrm=normalFn(man,P,vmap,idx,new Float32Array(man.nv*3),new Float32Array(man.n*3));
 const bones=man.bones.map(b=>{let o=new THREE.Bone();o.name=b.n;return o;});man.bones.forEach((b,i)=>{if(b.p>=0)bones[b.p].add(bones[i]);});
 const parent=new THREE.Group(),rig=new THREE.Group();parent.add(rig);rig.add(bones[0]);const skeleton=new THREE.Skeleton(bones);
 const frames=solve(THREE,man,bones,P,yOff,Hd);bones.forEach((b,i)=>{const p=man.bones[i].p;b.quaternion.copy(frames.Lr[i]);if(p>=0)b.position.copy(Hd[i]).sub(Hd[p]).applyQuaternion(frames.Rinv[p]);else b.position.copy(Hd[i]);});
 parent.updateMatrixWorld(true);skeleton.calculateInverses();
 const eyes=()=>[Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')]],eye=eyes(),em=eye[0].clone().add(eye[1]).multiplyScalar(.5),ip=eye[0].distanceTo(eye[1]);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nrm,3));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(skinW,w=>w/255),4));geo.setIndex(new THREE.BufferAttribute(idx,1));const body=new THREE.SkinnedMesh(geo,new THREE.MeshBasicMaterial());body.bind(skeleton,new THREE.Matrix4());parent.add(body);parent.updateMatrixWorld(true);skeleton.update();
 const baseChildren=new Set(bones.flatMap(b=>b.children));
 const args={THREE,root:parent,skeleton,body,pos,nrm,cav:null,eyes};
 return {P,pos,nrm,Hd,bones,skeleton,parent,frames,body,em,ip,args,baseChildren};
}
function applyPose(r,name){
 if(name==='A-pose'){for(const q of r.frames.pq)q.identity();}
 else poseFn(THREE,boneIdx,r.Hd,r.frames.pq,r.frames.setBoneQ,r.bones,r.frames.Yax,anatomicalPose,applyHand)(ANAT[name]);
 r.frames.applyPoseQ();r.parent.updateMatrixWorld(true);r.skeleton.update();
}
function transformed(o){const a=o.geometry.attributes.position.array,P=new Float32Array(a.length),v=new V();for(let i=0;i<a.length/3;i++){v.fromArray(a,i*3);o.applyBoneTransform(i,v);v.toArray(P,i*3);}return P;}
function maxDelta(a,b){assert.equal(a.length,b.length);let d=0;for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[i]));return d;}
function groups(r,j,list){j.set({piercings:list,seed:1},{skinI,skinW});j.expression();r.parent.updateMatrixWorld(true);
 const out=r.bones.flatMap(b=>b.children.filter(g=>g.isGroup&&!r.baseChildren.has(g)&&g.children.length&&g.children.every(c=>c.isMesh)));
 assert.equal(out.length,j.count);return out;
}
const item=(style='drop',side='both',size=1)=>({id:'lobe',side,style,size,metal:'silver',gem:'#a9c9e6'});
// Diagnostic-only source ablation: keep the same actual native createJewel assembler,
// bone seating and vertices; flip only the hanging lobe drop on the existing tangent.
const jewelCode=jewelSource.replaceAll('export const ','const ').replace('export function createJewel','function createJewel');
const oldDrop='mesh(post(9*mm*s,.35*mm),mat,-4.5*mm*s,0,0,0,0,Math.PI/2);mesh(gemG(1.9*mm*s),gm||mat,-10*mm*s,0,0);';
const newDrop='mesh(post(9*mm*s,.35*mm),mat,(site===\'lobe\'?4.5:-4.5)*mm*s,0,0,0,0,Math.PI/2);mesh(gemG(1.9*mm*s),gm||mat,(site===\'lobe\'?10:-10)*mm*s,0,0);';
assert.ok(jewelCode.includes(oldDrop));
const flipDrop=new Function(jewelCode.replace(oldDrop,newDrop)+'\nreturn createJewel;')();
// Diagnostic geometric clearance sweep, not a suggested universal runtime tilt.
// Retains the original anchor/stud and rigid stem length; asks whether a limited
// outward tangent rotation also clears actual skin while staying downward.
const tiltDropText="if(site==='lobe'){const dx=Math.cos(tilt),dy=Math.sin(tilt);mesh(post(9*mm*s,.35*mm),mat,4.5*mm*s*dx,4.5*mm*s*dy,0,0,0,tilt-Math.PI/2);mesh(gemG(1.9*mm*s),gm||mat,10*mm*s*dx,10*mm*s*dy,0);}else{"+oldDrop+"}";
const tiltFactory=new Function('tilt',jewelCode.replace(oldDrop,tiltDropText)+'\nreturn createJewel;');

const oldStack="const seen={};const withLvl=list.map(p=>{const k=p.id+'|'+(p.side||'both');const lv=seen[k]||0;seen[k]=lv+1;return {...p,level:lv};});";
const newStack="const seen={};const withLvl=list.flatMap(p=>{const d=SITES[p.id],side=p.side||'both',sides=d.sided?(side==='both'?['L','R']:[side==='R'?'R':'L']):[''];return sides.map(sd=>{const k=p.id+'|'+sd,lv=seen[k]||0;seen[k]=lv+1;if(lv>=d.levels)throw new Error('diagnostic capacity exceeded');return {...p,side:sd,level:lv};});});";
assert.ok(jewelCode.includes(oldStack));
const perSide=new Function(jewelCode.replace(oldStack,newStack)+'\nreturn createJewel;')();
// Lateral X-depth ray grid through exact packed body triangles at a given Y/Z.
// Paired, deduplicated closed columns only; ambiguous columns ignored, not assumed solid.
function makeDepth(P,I,centreY){
 const step=.002,bins=new Map(),T=[],key=(y,z)=>y+','+z;
 for(let k=0;k<I.length;k+=3){
  const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;const ay=P[a+1],az=P[a+2],ax=P[a],by=P[b+1]-ay,bz=P[b+2]-az,bx=P[b]-ax,cy=P[c+1]-ay,cz=P[c+2]-az,cx=P[c]-ax,det=by*cz-bz*cy;
  if(Math.abs(det)<1e-13)continue;
  const mny=Math.min(ay,P[b+1],P[c+1]),mxy=Math.max(ay,P[b+1],P[c+1]),mnz=Math.min(az,P[b+2],P[c+2]),mxz=Math.max(az,P[b+2],P[c+2]);
  if(mny>centreY+.15||mxy<centreY-.23)continue;
  const t=T.length;T.push([ay,az,ax,by,bz,bx,cy,cz,cx,det]);
  for(let y=Math.floor(mny/step);y<=Math.floor(mxy/step);y++)for(let z=Math.floor(mnz/step);z<=Math.floor(mxz/step);z++){let p=bins.get(key(y,z));if(!p)bins.set(key(y,z),p=[]);p.push(t);}
 }
 function hits(y,z){const out=[];for(const k of bins.get(key(Math.floor(y/step),Math.floor(z/step)))||[]){const [ay,az,ax,by,bz,bx,cy,cz,cx,det]=T[k],dy=y-ay,dz=z-az,u=(dy*cz-dz*cy)/det,v=(by*dz-bz*dy)/det;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)out.push(ax+u*bx+v*cx);}out.sort((a,b)=>a-b);return out.filter((x,i)=>i===0||x-out[i-1]>1e-6);}
 function classify(v){const h=hits(v.y,v.z),x=v.x;if(h.length<2||h.length%2)return null;let nearest=Infinity;for(let i=0;i<h.length;i+=2){const a=h[i],b=h[i+1];if(x>=a&&x<=b)return Math.min(x-a,b-x);nearest=Math.min(nearest,Math.abs(x-a),Math.abs(x-b));}return -nearest;}
 return {hits,classify};
}
function sampledMesh(mesh,depth,anchor=null,exclusion=0){
 const a=mesh.geometry.attributes.position,I=mesh.geometry.index?.array||Array.from({length:a.count},(_,i)=>i),pv=[],v=new V();let measured=0,amb=0,inside=0,max=0,deep=0,eligible=0;
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);pv.push(v.clone());if(anchor&&v.distanceTo(anchor)<exclusion)continue;eligible++;const d=depth.classify(v);if(d==null){amb++;continue;}measured++;if(d>.0005){inside++;max=Math.max(max,d);}if(d>.002)deep++;}
 let area=0,insideArea=0,ambArea=0;const u=new V(),w=new V(),cen=new V();
 for(let k=0;k<I.length;k+=3){const p=pv[I[k]],q=pv[I[k+1]],r=pv[I[k+2]],ar=u.copy(q).sub(p).cross(w.copy(r).sub(p)).length()*.5;cen.copy(p).add(q).add(r).multiplyScalar(1/3);if(anchor&&cen.distanceTo(anchor)<exclusion)continue;const d=depth.classify(cen);if(d==null){ambArea+=ar;continue;}area+=ar;if(d>.0005)insideArea+=ar;}
 return {samples:a.count,eligible,measured,ambiguous:amb,insideOverHalfMm:inside,insideOver2mm:deep,maxLateralDepthMm:mm(max),measuredTriangleAreaMm2:+(area*1e6).toFixed(3),ambiguousTriangleAreaMm2:+(ambArea*1e6).toFixed(3),insideAreaRatio:area?+(insideArea/area).toFixed(5):null};
}
const sortSides=gs=>[...gs].sort((a,b)=>b.getWorldPosition(new V()).x-a.getWorldPosition(new V()).x);
const side=g=>g.getWorldPosition(new V()).x>=0?'L':'R';
function closest(r,v){
 let i0=-1,d0=Infinity;for(let i=0;i<r.pos.length/3;i++){const d=(r.pos[i*3]-v.x)**2+(r.pos[i*3+1]-v.y)**2+(r.pos[i*3+2]-v.z)**2;if(d<d0){i0=i;d0=d;}}
 return {baseVertex:vmap[i0],uvVertex:i0,gapMm:mm(Math.sqrt(d0))};
}
function measureDrop(g,r,d,withNearest=true){
 assert.equal(g.children.length,3);const [stud,stem,gem]=g.children,a=g.getWorldPosition(new V()),s=stud.getWorldPosition(new V()),q=gem.getWorldPosition(new V()),e=new V().setFromMatrixColumn(g.matrixWorld,0).normalize(),n=new V().setFromMatrixColumn(g.matrixWorld,1).normalize();
 return {side:side(g),parentBone:g.parent.name,anchorMm:a.toArray().map(mm),anchorRelativeEyeMm:a.clone().sub(r.em).toArray().map(mm),anchorNearest:withNearest?closest(r,a):null,tangentXDotUp:rnd(e.y),normalDotUp:rnd(n.y),gemMinusAnchorYmm:mm(q.y-a.y),gemMinusStudYmm:mm(q.y-s.y),gemAnchorDistanceMm:mm(q.distanceTo(a)),gem:sampledMesh(gem,d),stem:sampledMesh(stem,d),distalStemBeyond3Mm:sampledMesh(stem,d,a,.003)};
}
function measureHoop(g,r){const [ring,gem]=g.children,a=g.getWorldPosition(new V());return {side:side(g),anchorMm:a.toArray().map(mm),anchorRelativeEyeMm:a.clone().sub(r.em).toArray().map(mm),ringCentreMinusAnchorYmm:mm(ring.getWorldPosition(new V()).y-a.y),gemMinusAnchorYmm:mm(gem.getWorldPosition(new V()).y-a.y)};}
function maxMeshWorldTransformDelta(gs,hs){assert.equal(gs.length,hs.length);let d=0;for(let k=0;k<gs.length;k++)d=Math.max(d,maxDelta(gs[k].children[0].matrixWorld.elements,hs[k].children[0].matrixWorld.elements));return d;}
const snapshot=gs=>gs.map(g=>({side:side(g),bone:g.parent.name,anchor:g.getWorldPosition(new V()).toArray(),matrix:g.matrixWorld.elements.slice(),child:g.children.map(c=>c.matrixWorld.elements.slice())}));
function snapDistances(v){const out={};for(const sd of ['L','R']){const a=v.filter(q=>q.side===sd);const pairs=[];for(let i=0;i<a.length;i++)for(let k=i+1;k<a.length;k++){
 const p=a[i],q=a[k];pairs.push({a:i,b:k,anchorDistanceMm:mm(new V(...p.anchor).distanceTo(new V(...q.anchor))),matrixMaxAbsDifference:rnd(maxDelta(p.matrix,q.matrix)),maxChildMatrixDifference:rnd(Math.max(...p.child.map((c,j)=>maxDelta(c,q.child[j]))))});
 }out[sd]={count:a.length,pairs};}return out;}
function controls(r,d){
 // Two actual well-formed skin columns at forehead level and near the ear
 // reference (the latter uses a picked point in the central head pass).
 const samples=[];for(const [dy,zoff] of [[.01,0],[-.015,-.03]]){
  const y=r.em.y+dy,z=r.em.z+zoff,h=d.hits(y,z);if(h.length<2||h.length%2||h.at(-1)-h.at(-2)<.004)continue;
  const ins=d.classify(new V(h.at(-1)-.002,y,z)),outs=d.classify(new V(h.at(-1)+.002,y,z));assert.ok(ins>.0019&&outs<-.0019);samples.push({hits:h.length,insideMm:mm(ins),outsideMm:mm(outs)});
 }
 assert.ok(samples.length>0,'no valid closed control ray');return samples;
}
const records=[];
for(const st of states){
 if(process.argv.includes('--explore')&&!st.id.endsWith('neutral-45'))continue;
 const r=buildRig(st);assert.ok(maxDelta(transformed(r.body),r.pos)<2e-6,'neutral body skin transform');
 const d=makeDepth(r.pos,idx,r.em.y),controlRays=controls(r,d);
 const j=createJewel(r.args),baseDrop=sortSides(groups(r,j,[item('drop')]));assert.equal(baseDrop.length,2);
 const baseSnap=snapshot(baseDrop),drop=baseDrop.map(g=>measureDrop(g,r,d));
 for(const q of drop)assert.ok(q.gemMinusAnchorYmm>0,'baseline expected upward for this fixture');
 const poses={};
 if(st.id.endsWith('neutral-45'))for(const name of ['Normal','Over shoulder']){
  applyPose(r,name);const pp=transformed(r.body),pd=makeDepth(pp,idx,r.em.y);
  poses[name]=baseDrop.map(g=>measureDrop(g,r,pd,false));
 }
 applyPose(r,'A-pose');assert.ok(maxDelta(transformed(r.body),r.pos)<2e-6);
 const sourceHoop=sortSides(groups(r,j,[item('hoop')])),hoop=sourceHoop.map(g=>measureHoop(g,r));
 assert.equal(sourceHoop.length,2);for(let i=0;i<2;i++){assert.ok(maxDelta(snapshot(sourceHoop)[i].matrix,baseSnap[i].matrix)<1e-10);assert.ok(hoop[i].ringCentreMinusAnchorYmm<0);}
 j.dispose();
 const jr=flipDrop(r.args),fixed=sortSides(groups(r,jr,[item('drop')]));assert.equal(fixed.length,2);
 const fixedSnap=snapshot(fixed);for(let i=0;i<2;i++){assert.ok(maxDelta(fixedSnap[i].matrix,baseSnap[i].matrix)<1e-10);assert.ok(maxDelta(fixedSnap[i].child[0],baseSnap[i].child[0])<1e-10);}
 const fixedDrop=fixed.map(g=>measureDrop(g,r,d));for(const q of fixedDrop)assert.ok(q.gemMinusAnchorYmm<0);
 const fixedPoses={};if(st.id.endsWith('neutral-45'))for(const name of ['Normal','Over shoulder']){applyPose(r,name);const pd=makeDepth(transformed(r.body),idx,r.em.y);fixedPoses[name]=fixed.map(g=>measureDrop(g,r,pd,false));}
 applyPose(r,'A-pose');assert.ok(maxDelta(transformed(r.body),r.pos)<2e-6);jr.dispose();
 const tiltSweep=[];
 for(const degrees of [0,5,10,15,20,25,30]){
  const jt=tiltFactory(degrees*Math.PI/180)(r.args),gg=sortSides(groups(r,jt,[item('drop')]));assert.equal(gg.length,2);
  const ss=snapshot(gg);for(let i=0;i<2;i++){assert.ok(maxDelta(ss[i].matrix,baseSnap[i].matrix)<1e-10);assert.ok(maxDelta(ss[i].child[0],baseSnap[i].child[0])<1e-10);}
  const ms=gg.map(g=>measureDrop(g,r,d));
  tiltSweep.push({degrees,ears:ms.map(q=>({side:q.side,gemMinusAnchorYmm:q.gemMinusAnchorYmm,gemInsideOverHalfMm:q.gem.insideOverHalfMm,gemMaxLateralDepthMm:q.gem.maxLateralDepthMm,gemAreaRatio:q.gem.insideAreaRatio,gemAmbiguous:q.gem.ambiguous,distalStemInsideOverHalfMm:q.distalStemBeyond3Mm.insideOverHalfMm,distalStemMaxLateralDepthMm:q.distalStemBeyond3Mm.maxLateralDepthMm,distalStemAreaRatio:q.distalStemBeyond3Mm.insideAreaRatio,distalStemAmbiguous:q.distalStemBeyond3Mm.ambiguous,clearDiagnostic:q.gemMinusAnchorYmm<=-3&&q.gem.insideOverHalfMm===0&&q.distalStemBeyond3Mm.insideOverHalfMm===0&&q.gem.insideAreaRatio===0&&q.distalStemBeyond3Mm.insideAreaRatio===0&&q.gem.ambiguous===0&&q.distalStemBeyond3Mm.ambiguous===0}))});jt.dispose();
 }

 // Separate same-fixture sided stack correctness. Identical transforms represent
 // actual full overlapping meshes, not merely close stylistic choices.
 const jj=createJewel(r.args),mix=[item('stud','both'),item('stud','L')],mix2=[...mix,item('stud','R')];
 const a=snapshot(groups(r,jj,mix)),overlap=snapDistances(a);assert.equal(overlap.L.count,2);assert.equal(overlap.L.pairs[0].maxChildMatrixDifference,0);assert.equal(overlap.R.count,1);
 const b=snapshot(groups(r,jj,mix2)),overlapBoth=snapDistances(b);assert.equal(overlapBoth.L.pairs[0].maxChildMatrixDifference,0);assert.equal(overlapBoth.R.pairs[0].maxChildMatrixDifference,0);
 const separate=snapshot(groups(r,jj,[item('stud','L'),item('stud','R')]));assert.equal(separate.length,2);assert.ok(new V(...separate[0].anchor).distanceTo(new V(...separate[1].anchor))>.1);
 const repeat3=snapDistances(snapshot(groups(r,jj,[item('stud','both'),item('stud','both'),item('stud','both')])));
 const beyond=snapDistances(snapshot(groups(r,jj,[item('stud','L'),item('stud','L'),item('stud','L'),item('stud','L')])));
 assert.equal(beyond.L.pairs.find(q=>q.a===2&&q.b===3).maxChildMatrixDifference,0);jj.dispose();
 const jc=perSide(r.args),ca=snapshot(groups(r,jc,mix)),caBoth=snapshot(groups(r,jc,mix2));
 const candidate=snapDistances(ca),candidateBoth=snapDistances(caBoth);
 // Preserve level zero anchors of original both item, including untouched opposite ear.
 assert.deepEqual(ca.find(q=>q.side==='R').matrix,a.find(q=>q.side==='R').matrix);
 assert.deepEqual(ca.find(q=>q.side==='L').matrix,a.find(q=>q.side==='L').matrix);
 let capacityRejected=false;try{groups(r,jc,[item('stud','L'),item('stud','L'),item('stud','L'),item('stud','L')]);}catch(e){assert.match(e.message,/diagnostic capacity exceeded/);capacityRejected=true;}assert.ok(capacityRejected);jc.dispose();
 records.push({id:st.id,ageYears:st.years,ipdMm:mm(r.ip),controlRays,drop,hoop,poses,diagnosticDrop:fixedDrop,diagnosticPoses:fixedPoses,tiltSweep,stack:{mixedBothAndLeft:overlap,mixedBothLeftRight:overlapBoth,separateSideAnchorDistanceMm:mm(new V(...separate[0].anchor).distanceTo(new V(...separate[1].anchor))),threeRepeatedBoth:repeat3,fourSameSide:beyond,diagnosticMixed:candidate,diagnosticBoth:candidateBoth,diagnosticCapacityRejected:capacityRejected}});
}
const result={schema:'n0ise-character-ear-accessory-fit-rd/1',baseCommit:'3830ca4ffcbfe3ffd0a1e378636a6d6fbea55492',method:'Actual CC0 packed adult morphology and native createJewel source geometry, exact rig/pose; numeric lateral closed-column skin samples, no user data',source:Object.fromEntries(['src/human.js','src/jewel.js','src/figure.js','src/identity.js','src/hx/poses.js','src/hx/joints.js','src/hx/hands.js'].map(f=>[f,sha(read(f))])),fixtures:{'human.json':sha(manBytes),'human.bin':sha(binBytes),...blobs},records};
const rawText=JSON.stringify(result,null,2)+'\n';
if(!process.argv.includes('--compact'))process.stdout.write(rawText);
else{
 const metric=m=>[m.eligible,m.measured,m.ambiguous,m.insideOverHalfMm,m.insideOver2mm,m.maxLateralDepthMm,m.insideAreaRatio];
 const minPair=s=>Math.min(...s.L.pairs.concat(s.R.pairs).map(p=>p.anchorDistanceMm));
 const aggregate=[];
 for(const degrees of [0,5,10,15,20,25,30]){
  const q=result.records.flatMap(r=>r.tiltSweep.find(t=>t.degrees===degrees).ears);
  aggregate.push({degrees,clearDiagnostic:q.filter(x=>x.clearDiagnostic).length,downLessThan3Mm:q.filter(x=>x.gemMinusAnchorYmm>-3).length,gemContactCases:q.filter(x=>x.gemInsideOverHalfMm>0||(x.gemAreaRatio||0)>0).length,distalStemContactCases:q.filter(x=>x.distalStemInsideOverHalfMm>0||(x.distalStemAreaRatio||0)>0).length,ambiguousSamples:q.reduce((a,b)=>a+b.gemAmbiguous+b.distalStemAmbiguous,0)});
 }
 const compact={schema:'n0ise-character-ear-accessory-fit-rd-compact/1',baseCommit:result.baseCommit,method:result.method,source:result.source,fixtures:result.fixtures,rawSha256:createHash('sha256').update(rawText).digest('hex'),sampleMetricFields:['eligibleVertexSamples','measuredVertexSamples','ambiguousVertexSamples','insideVertexSamplesOverHalfMm','insideVertexSamplesOver2Mm','maxLateralXDepthMm','insideMeasuredTriangleCentroidAreaRatioOverHalfMm'],tiltAggregate:aggregate,records:result.records.map(r=>{
  const poses={};for(const name of Object.keys(r.poses))poses[name]=r.poses[name].map((q,i)=>({side:q.side,originalYmm:q.gemMinusAnchorYmm,flippedYmm:r.diagnosticPoses[name][i].gemMinusAnchorYmm,originalGem:metric(q.gem),flippedGem:metric(r.diagnosticPoses[name][i].gem),originalDistalStem:metric(q.distalStemBeyond3Mm),flippedDistalStem:metric(r.diagnosticPoses[name][i].distalStemBeyond3Mm)}));
  return {id:r.id,ageYears:r.ageYears,ipdMm:r.ipdMm,controlRays:r.controlRays,ears:r.drop.map((q,i)=>{
   const b=r.diagnosticDrop[i],h=r.hoop[i],passes=r.tiltSweep.filter(t=>t.ears.some(e=>e.side===q.side&&e.clearDiagnostic)).map(t=>t.degrees);
   return {side:q.side,parentBone:q.parentBone,anchorBaseVertex:q.anchorNearest.baseVertex,anchorGapMm:q.anchorNearest.gapMm,tangentXDotUp:q.tangentXDotUp,normalDotUp:q.normalDotUp,originalGemMinusAnchorYmm:q.gemMinusAnchorYmm,originalGemMinusStudYmm:q.gemMinusStudYmm,hoopCentreMinusAnchorYmm:h.ringCentreMinusAnchorYmm,hoopGemMinusAnchorYmm:h.gemMinusAnchorYmm,originalGem:metric(q.gem),originalDistalStem:metric(q.distalStemBeyond3Mm),flippedGemMinusAnchorYmm:b.gemMinusAnchorYmm,flippedGem:metric(b.gem),flippedDistalStem:metric(b.distalStemBeyond3Mm),boundedTiltPassDegrees:passes};
  }),poses,stack:{sourceMixedLeftAnchorDistanceMm:r.stack.mixedBothAndLeft.L.pairs[0].anchorDistanceMm,sourceMixedLeftChildMatrixDelta:r.stack.mixedBothAndLeft.L.pairs[0].maxChildMatrixDifference,sourceMixedBothLeftChildMatrixDelta:r.stack.mixedBothLeftRight.L.pairs[0].maxChildMatrixDifference,sourceMixedBothRightChildMatrixDelta:r.stack.mixedBothLeftRight.R.pairs[0].maxChildMatrixDifference,sourceSeparateSideAnchorDistanceMm:r.stack.separateSideAnchorDistanceMm,sourceThreeRepeatedBothMinPairMm:minPair(r.stack.threeRepeatedBoth),sourceFourLeftOverflowMatrixDelta:r.stack.fourSameSide.L.pairs.find(p=>p.a===2&&p.b===3).maxChildMatrixDifference,diagnosticMixedLeftAnchorDistanceMm:r.stack.diagnosticMixed.L.pairs[0].anchorDistanceMm,diagnosticBothLeftAnchorDistanceMm:r.stack.diagnosticBoth.L.pairs[0].anchorDistanceMm,diagnosticBothRightAnchorDistanceMm:r.stack.diagnosticBoth.R.pairs[0].anchorDistanceMm,diagnosticCapacityRejected:r.stack.diagnosticCapacityRejected}};
 })};
 // Compact per-fixture lines remain diffable and retain the full run's hash.
 const head=Object.entries(compact).filter(([k])=>k!=='records').map(([k,v])=>'  '+JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n');
 process.stdout.write('{\n'+head+',\n  "records":[\n'+compact.records.map(r=>'    '+JSON.stringify(r)).join(',\n')+'\n  ]\n}\n');
}
