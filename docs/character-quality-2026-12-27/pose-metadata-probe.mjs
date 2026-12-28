// Custom pose metadata retention audit: actual packed adult body, native pose and props.
// No user state or runtime edits.
// Usage: node pose-metadata-probe.mjs /repo /repo/assets/human [--list-targets] [--explore]
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),assets=path.resolve(process.argv[3]||path.join(root,'assets/human'));
const require=createRequire(path.join(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const {createPoseProps}=await import(pathToFileURL(path.join(root,'src/hx/pose-props.js')).href);
const {ANAT,POSE_META}=await import(pathToFileURL(path.join(root,'src/hx/poses.js')).href);
const {anatomicalPose}=await import(pathToFileURL(path.join(root,'src/hx/joints.js')).href);
const {applyHand}=await import(pathToFileURL(path.join(root,'src/hx/hands.js')).href);
const {identityBase}=await import(pathToFileURL(path.join(root,'src/identity.js')).href);
const read=f=>fs.readFileSync(path.join(root,f)),asset=f=>fs.readFileSync(path.join(assets,f)),sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=read('src/human.js').toString(),manBytes=asset('human.json'),binBytes=asset('human.bin'),man=JSON.parse(manBytes),buf=binBytes.buffer.slice(binBytes.byteOffset,binBytes.byteOffset+binBytes.byteLength);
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
for(const gender of [1,0])for(const years of [25,45,65]){const S=normal(gender,years);states.push({id:(gender?'male':'female')+'-'+years,S,years,W:weights(S)});}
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
const figure=read('src/figure.js').toString();
const slice=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);};
const nativeData=slice(figure,'function poseData(){','let refineKey=');
const refine=slice(figure,'          const A=poseData();if(!A)return;H.S.customPose=A;','},d.lim[0]');
const mutate=new Function('H','save','bump',nativeData+'\nreturn {mirrorPose,refine:(keys,dof,v)=>{'+refine+'}};');
const nativePose=between('  function pose(name)','  /* pose one bone');
const nativeGround=line('  function ground(){');
const buildPose=new Function('S','ANAT','POSES','pq','boneIdx','THREE','root','body','rig','applySpec','applyPoseQ','hooks',nativeGround+'\n'+nativePose+'\nreturn pose;');
const propSource=read('src/hx/pose-props.js').toString();
const diagnosticProps=new Function('THREE','POSE_META',propSource.replace(/^import.*$/gm,'').replace('export function createPoseProps','function createPoseProps').replace('const meta=POSE_META[pose];',"const meta=pose==='Custom'?H.poseData():POSE_META[pose];")+'\nreturn createPoseProps;')(THREE,POSE_META);
const poses=['Normal','Point','Reach','Wave','Seated','Thinker','Lean on wall','Superhero','Jump','Run','Sprint','Bind'];
const fingerGroups={L:[],R:[]};for(let i=0;i<man.n;i++){let best=-1,weight=0;for(let k=0;k<4;k++)if(skinW[i*4+k]>weight){weight=skinW[i*4+k];best=skinI[i*4+k];}const m=man.bones[best]?.n.match(/^finger[1-5]-[1-3]\.([LR])$/);if(weight>=200&&m)fingerGroups[m[1]].push(i);}
function fixture(st){const r=buildRig(st),S={pose:'Normal',living:false},scene=new THREE.Scene(),hooks={};scene.add(r.parent);
 const applySpec=poseFn(THREE,boneIdx,r.Hd,r.frames.pq,r.frames.setBoneQ,r.bones,r.frames.Yax,anatomicalPose,applyHand);
 const H={S,body:r.body,root:r.parent,bones:r.bones,poseData:()=>(S.pose==='Custom'?S.customPose:ANAT[S.pose])||null};
 const pp=createPoseProps({H,scene}),dp=diagnosticProps({H,scene});let diagnostic=false;hooks.pose=n=>{pp.clear();dp.clear();(diagnostic?dp:pp).sync(n);};
 H.pose=buildPose(S,ANAT,{},r.frames.pq,boneIdx,THREE,r.parent,r.body,r.parent,applySpec,r.frames.applyPoseQ,hooks);
 const saves=[];const a=mutate(H,()=>saves.push(structuredClone(S)),()=>{});
 const snap=()=>{r.parent.updateMatrixWorld(true);r.skeleton.update();const p=transformed(r.body);return {p,rootY:r.parent.position.y,prop:pp.active||dp.active,parts:scene.getObjectByName('PoseProp')?.children.length||0};};
 return {r,S,H,pp,a,saves,snap,diag(on){diagnostic=on;}};}
function compare(actual,expected){const hand={};for(const sd of ['L','R']){const d=fingerGroups[sd].map(i=>Math.hypot(...[0,1,2].map(k=>actual.p[i*3+k]-expected.p[i*3+k])));hand[sd]={countOver1mm:d.filter(x=>x>.001).length,maxMm:mm(Math.max(...d))};}return {hand,rootDeltaMm:mm(actual.rootY-expected.rootY),actualProp:actual.prop,expectedProp:expected.prop,actualParts:actual.parts,expectedParts:expected.parts};}
function setCustom(F,A){F.diag(true);F.S.customPose=structuredClone(A);F.H.pose('Custom');const result=F.snap();F.diag(false);return result;}
function wantedRefine(A){const v=structuredClone(A);v.j.head={...(v.j.head||{}),rot:4};return v;}
function wantedMirror(A,native){const v={...structuredClone(A),j:structuredClone(native.j),root:structuredClone(native.root)};if(A.handR){v.hand=structuredClone(A.handR);v.handR=structuredClone(A.hand);}return v;}
const rows=[];
for(const st of states){const F=fixture(st);for(const name of poses){assert(ANAT[name],name);F.H.pose(name);const initial=F.snap();F.a.refine(['head'],'rot',4);const observed=structuredClone(F.S.customPose),actual=F.snap();const intended=wantedRefine(ANAT[name]);const diagnostic=setCustom(F,intended);const result=compare(actual,diagnostic);
 F.H.pose(name);assert.equal(F.a.mirrorPose(),true);const mir=structuredClone(F.S.customPose),ma=F.snap();const want=wantedMirror(ANAT[name],mir),md=setCustom(F,want),mResult=compare(ma,md);
 const lost=Object.keys(ANAT[name]).filter(k=>!['j','root','hand','desc'].includes(k)&&!(k in observed));rows.push({fixture:st.id,name,metadataLost:lost,originalProp:initial.prop,originalPropParts:initial.parts,nativeRefinedKeys:Object.keys(observed),refine:result,mirror:mResult,expectedMirroredHands:[want.hand,want.handR??want.hand]});}}
for(const r of rows){if(r.name==='Normal'){assert.equal(r.refine.hand.L.maxMm,0);assert.equal(r.refine.hand.R.maxMm,0);assert.equal(r.refine.rootDeltaMm,0);}if(r.metadataLost.includes('prop')){assert.equal(r.originalProp,true);assert.equal(r.refine.actualProp,false);assert.equal(r.refine.expectedProp,true);assert.equal(r.mirror.expectedProp,true);assert.equal(r.refine.expectedParts,r.originalPropParts);}if(r.metadataLost.includes('handR')){assert(r.refine.hand.R.maxMm>10);assert.equal(r.refine.hand.L.maxMm,0);assert(r.mirror.hand.L.maxMm>10);assert.equal(r.mirror.hand.R.maxMm,0);}if(r.metadataLost.includes('lift'))assert.equal(r.refine.rootDeltaMm,-ANAT[r.name].lift*1000);}
const sourceFiles=['src/figure.js','src/human.js','src/hx/poses.js','src/hx/hands.js','src/hx/joints.js','src/hx/pose-props.js','src/identity.js'];
console.log(JSON.stringify({sources:Object.fromEntries(sourceFiles.map(f=>[f,sha(read(f))])),packed:{humanJson:sha(manBytes),humanBin:sha(binBytes),...blobs},fingerSamples:Object.fromEntries(Object.entries(fingerGroups).map(([k,v])=>[k,v.length])),scope:'Actual native Figure refine/mirror callbacks, native Human.applySpec/pose/ground, native PoseProps with synthetic six-body CPU skinning. Renderer and editor persistence not exercised. Diagnostic metadata copy is source-isolated, not production.',rows},null,2));
