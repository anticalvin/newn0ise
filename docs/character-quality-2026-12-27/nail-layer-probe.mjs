// Read-only native nail-polish shader audit, using six synthetic packed adult bodies.
// Usage: node nail-layer-probe.mjs /repo /repo/assets/human
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),assets=path.resolve(process.argv[3]||path.join(root,'assets/human'));
const require=createRequire(path.join(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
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
for(const gender of [1,0])for(const years of [25,45,65]){const S=normal(gender,years);states.push({id:(gender?'male':'female')+'-'+years,S,years,W:weights(S)});}const needed=[...new Set(states.flatMap(s=>[...s.W.keys()]))].sort();
if(process.argv.includes('--list-targets')){console.log(needed.map(n=>n.replaceAll('/','~')+'.bin').join('\n'));process.exit(0);}
const blobs={},cache=new Map();
for(const n of needed){const f='t/'+n.replaceAll('/','~')+'.bin',b=asset(f),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),k=man.targets[n].k,k2=k+(k%2);assert.equal(b.length,k2*2+k*3*2,f);cache.set(n,{k,ia:new Uint16Array(B,0,k),da:new Int16Array(B,k2*2,k*3)});blobs[f]=sha(b);}
const compose=new Function('baseP','man','cache',line('  const compose=')+'\nreturn compose;')(baseP,man,cache);
const V=THREE.Vector3,mm=x=>Math.round(x*1e6)/1000,rnd=x=>Math.round(x*1e9)/1e9;
const frameFns=between('  const Rr=','  /* Cavity (a cheap ambient-occlusion stand-in)');
const solve=new Function('THREE','man','bones','P','yOff','Hd',frameFns+'\nsolveFrames();return {Rr,Rinv,Lr,pq,Yax,setBoneQ,applyPoseQ};');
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
const raw=read('src/skinlayers.js').toString();
const mark='return {schedule,bake,get baked(){return baked;}';
assert.equal(raw.split(mark).length,2,'native shader factory return moved');
const code=raw.replace(mark,`return {
 probeTips(){computeTips();return tips.map(([name,p])=>({name,p:p.toArray(),n:[p.nx,p.ny,p.nz]}));},
 probeShader(S,positiveControl=false){computeTips();if(positiveControl)for(const [,p] of tips){p.nx=0;p.ny=1;p.nz=0;}return makeShader(S,frame(),(S.skinx||{}).imgs,1024,false);},
 schedule,bake,get baked(){return baked;}`)
 .replace(/from\s*['"](\.\/[^'"]+)['"]/g,(_,r)=>'from '+JSON.stringify(pathToFileURL(path.join(root,'src',r)).href));
const {createSkinLayers}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const sampleWeights=[[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]];
const rows=[];
for(const st of states){
 const r=buildRig(st),H={skeleton:r.skeleton,meta:{ageYears:()=>st.years},portrait:{on:true,uniforms:null}},S={...st.S,skin:'#b48c6e',skinx:{veins:0,pigment:0,wrinkles:0},hair:{style:'none'},beard:{style:'none'},tattoos:[]};
 const d=createSkinLayers({THREE,H}),tips=d.probeTips();
 assert.equal(tips.length,10,'expected ten terminal finger bones');
 assert.ok(tips.every(t=>t.n.every(x=>x===0)));
 // Actual face/skin shader, differing only in presence and color of nail layer.
 const shaders=[d.probeShader(S),d.probeShader({...S,skinx:{...S.skinx,nails:{color:'#fc0e6a',amt:1}}}),d.probeShader({...S,skinx:{...S.skinx,nails:{color:'#07e9db',amt:1}}}),d.probeShader({...S,skinx:{...S.skinx,nails:{color:'#fc0e6a',amt:0}}}),createSkinLayers({THREE,H}).probeShader({...S,skinx:{...S.skinx,nails:{color:'#fc0e6a',amt:1}}},true)];
 const counts=[0,0,0,0],region={};let tested=0,nearSamples=0,maxDelta=0,maxRoughnessDelta=0;
 for(let k=0;k<idx.length;k+=3){
 const ii=[idx[k],idx[k+1],idx[k+2]];
 if(ii.some(i=>vmap[i]>=man.nvBody))continue;
 for(const w of sampleWeights){
  const p=[0,0,0],n=[0,0,0];for(let i=0;i<3;i++)for(let a=0;a<3;a++){p[a]+=w[i]*r.pos[ii[i]*3+a];n[a]+=w[i]*r.nrm[ii[i]*3+a];}
  let l=Math.hypot(...n)||1;for(let a=0;a<3;a++)n[a]/=l;
  const near=tips.map(t=>Math.hypot(...p.map((x,i)=>x-t.p[i])));let dist=Math.min(...near),name=tips[near.indexOf(dist)].name;if(dist<.01){nearSamples++;(region[name]??={near:0,positive:0}).near++;}
  const results=shaders.map(sh=>{const o=[180,140,110,1];sh(...p,...n,o);return o;});
  for(let i=1;i<5;i++){const v=results[i],b=results[0];if(v.some((x,j)=>x!==b[j])){counts[i-1]++;if(i===4){assert.ok(dist<.01);region[name].positive++;maxDelta=Math.max(maxDelta,...v.slice(0,3).map((x,j)=>Math.abs(x-b[j])));maxRoughnessDelta=Math.max(maxRoughnessDelta,Math.abs(v[3]-b[3]));}}}
  tested++;
 }
 }
 assert.deepEqual(counts.slice(0,3),[0,0,0]);assert.ok(counts[3]>0,'nonzero normal positive control must exercise shader');assert.ok(nearSamples>counts[3]);
 rows.push({fixture:st.id,terminalFingerBones:tips.length,terminalToeBones:man.bones.filter(b=>/^toe\d-2\.[LR]$/.test(b.n)).length,allTerminalNormalsZero:true,bodySurfaceSamples:tested,nearTipSamples:nearSamples,hotPinkDiff:counts[0],cyanDiff:counts[1],zeroOpacityDiff:counts[2],arbitraryUpNormalControlDiff:counts[3],maxControlColorDelta:rnd(maxDelta),maxControlRoughnessDelta:rnd(maxRoughnessDelta),perFinger:region});
}
const sourceFiles=['src/skinlayers.js','src/human.js','src/figure.js','src/hairgen.js','src/skinshade.js','src/hx/hairline.js'];
console.log(JSON.stringify({source:Object.fromEntries(sourceFiles.map(f=>[f,sha(read(f))])),packed:{'human.json':sha(manBytes),'human.bin':sha(binBytes),...blobs},sourceNailSignals:{figureNailReferences:(read('src/figure.js').toString().match(/\bnails\b/g)||[]).length,sourceComputedTipDirections:10,sourceZeroesAllDirections:raw.includes('for(const [,p] of tips){p.nx=0;p.ny=0;p.nz=0;}'),toeEntriesIncluded:false},rows},null,2));
