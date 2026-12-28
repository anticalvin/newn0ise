// Read-only Character R&D: exact source morph construction / eye fitting,
// actual packed adult geometry and CPU orthographic depth/occlusion probes.
// No user avatars, private images, runtime changes or downloads by this script.
// Usage: node eye-socket-fit-probe.mjs /path/to/repo [/path/to/assets/human] [--list-targets]
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'.'),assets=resolve(process.argv[3]||root+'/assets/human');
const require=createRequire(resolve(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const {identityBase}=await import(pathToFileURL(resolve(root,'src/identity.js')).href);
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),read=f=>readFileSync(resolve(root,f)),asset=f=>readFileSync(resolve(assets,f));
const source=read('src/human.js').toString(),manBytes=asset('human.json'),binBytes=asset('human.bin'),man=JSON.parse(manBytes),buf=binBytes.buffer.slice(binBytes.byteOffset,binBytes.byteOffset+binBytes.byteLength);
const baseP=new Float32Array(buf,man.base,man.nv*3),vmap=new Uint16Array(buf,man.vmap,man.n),idx=new Uint16Array(buf,man.idx,man.nIdx);
const boneIdx=new Map(man.bones.map((b,i)=>[b.n,i]));
const between=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,'source anchor '+a);return source.slice(i,j);};
const line=a=>{const i=source.indexOf(a);assert.ok(i>=0,a);return source.slice(i,source.indexOf('\n',i));};
new Function('man',between('  for(const d of [...man.detail])','  /* face identity recipes'))(man);
const tailMap=new Map(man.detail.map(d=>[d.id.slice(d.id.indexOf('/')+1),d.id]));
const ageW=new Function(line('const ageW=')+'\nreturn ageW;')(),triW=new Function(line('const triW=')+'\nreturn triW;')();
const weights=new Function('man','ageW','triW','isNude',between('  function weights(S=SS)','  /* ---- skeleton, mesh and skin ---- */')+'\nreturn weights;')(man,ageW,triW,()=>false);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const normal=gender=>({base:gender?'male':'female',gender,age:.5,height:.5,prop:.5,muscle:.5,weight:.5,nude:false,race:{african:1/3,asian:1/3,caucasian:1/3},detail:{},anat:0,asym:0,seed:1,ident:null,identK:1});
const states=[];
for(const gender of [1,0]){
 const g=gender?'male':'female';states.push({id:g+'-neutral',S:normal(gender)});
 for(const side of ['L','R'])for(const amount of [.8,-.8]){
  const S=normal(gender);S.detail['eyes/eye-scale-decr-incr@'+side]=amount;states.push({id:g+'-'+side+'-scale-'+(amount>0?'large':'small'),S});
 }
 const S=normal(gender);S.detail['eyes/eye-scale-decr-incr']=.8;states.push({id:g+'-linked-large',S});
 const natural=()=>{const A=normal(gender);A.asym=1;A.seed=7;for(const [tail,v] of Object.entries(identityBase(A))){const id=tailMap.get(tail);if(id)A.detail[id]=clamp((A.detail[id]||0)+v,-1.6,1.6);}return A;};
 states.push({id:g+'-natural-asym-seed7',S:natural()});
 const lid=normal(gender);lid.detail['eyes/eye-height1-decr-incr@L']=.8;states.push({id:g+'-L-lid-opening',S:lid});
 const linked=normal(gender);linked.detail['eyes/eye-height1-decr-incr']=.8;states.push({id:g+'-linked-lid-opening',S:linked});
 const naturalLinked=natural();naturalLinked.detail['eyes/eye-height1-decr-incr']=.8;states.push({id:g+'-natural-asym-linked-opening',S:naturalLinked});
}
for(const s of states)s.W=weights(s.S);
const needed=[...new Set([...states.flatMap(s=>[...s.W.keys()]),...man.expr.map(n=>'expression/units/caucasian/'+n)])].sort();
if(process.argv.includes('--list-targets')){console.log(needed.map(n=>n.replaceAll('/','~')+'.bin').join('\n'));process.exit(0);}
const blobs={},cache=new Map();
for(const n of needed){const f='t/'+n.replaceAll('/','~')+'.bin',b=asset(f),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),k=man.targets[n].k,k2=k+(k%2);assert.equal(b.length,k2*2+k*3*2,f);cache.set(n,{k,ia:new Uint16Array(B,0,k),da:new Int16Array(B,k2*2,k*3)});blobs[f]=sha(b);}
const compose=new Function('baseP','man','cache',line('  const compose=')+'\nreturn compose;')(baseP,man,cache);
const avgCode=line('  const avg='),eyeCode=between('  const ringOf=sd=>','  function eyesUpdate()');
const eyeFit=new Function('THREE','baseP','man','boneIdx','Hd','P0',`let P=P0;${avgCode}\n${eyeCode}\nconst q=eyeRatio(),k=eyeScale();const sides=Object.fromEntries(['L','R'].map(sd=>{const e=eyeRing[sd],c=avg(man.bones[boneIdx.get('eye.'+sd)].h);return [sd,{ratio:ringMean(P,e.l,c)/e.base,indices:e.l,base:e.base}]}));return {q,k,sides,baseIpd:eyeRing.baseIpd};`);
const alignCode=between('  function alignAttachments()','  /* the eyeball follows the size of the socket');
const align=new Function('THREE','acc','Rinv','boneIdx','eyeScale','eyes',alignCode+'\nalignAttachments();');
const radius=+source.match(/new THREE\.SphereGeometry\((\.\d+),64,48\),mat\)/)[1],shellRadius=+source.match(/new THREE\.SphereGeometry\((\.\d+),64,48\),cornea\)/)[1];
assert.equal(radius,.0135);assert.equal(shellRadius,.01375);
const exprDefs=new Function(line('export const EXPRESSIONS=').replace('export ','')+'\nreturn EXPRESSIONS;')();
const morphs={};for(const name of man.expr){const t=cache.get('expression/units/caucasian/'+name),d=new Float32Array(man.nv*3);for(let i=0;i<t.k;i++){const v=t.ia[i]*3;for(let k=0;k<3;k++)d[v+k]=t.da[i*3+k]*man.sc*.1;}morphs[name]=d;}
const V=THREE.Vector3;
const sphere=new THREE.SphereGeometry(radius,64,48),sphereShell=new THREE.SphereGeometry(shellRadius,64,48);
const spherePos=sphere.attributes.position.array,sphereIdx=sphere.index.array,shellPos=sphereShell.attributes.position.array,shellIdx=sphereShell.index.array;
const mm=x=>Math.round(x*1e6)/1e3,rnd=x=>Math.round(x*1e6)/1e6;
function geometry(S){
 const P=compose(S.W),yOff=-Math.min(...Array.from({length:man.nvBody},(_,i)=>P[i*3+1]));
 const Hd=man.bones.map(b=>{const p=new V();for(const i of b.h)p.add(new V(P[i*3],P[i*3+1],P[i*3+2]));p.multiplyScalar(1/b.h.length);p.y+=yOff;return p.multiplyScalar(.1);});
 const pos=new Float32Array(man.n*3);for(let i=0;i<man.n;i++){const v=vmap[i]*3;pos[i*3]=P[v]*.1;pos[i*3+1]=(P[v+1]+yOff)*.1;pos[i*3+2]=P[v+2]*.1;}
 const fit=eyeFit(THREE,baseP,man,boneIdx,Hd,P),rig=new THREE.Group(),eyes=[],Rinv=man.bones.map(()=>new THREE.Quaternion());
 for(const side of ['L','R']){const name='eye.'+side,bone=new THREE.Bone();bone.position.copy(Hd[boneIdx.get(name)]);rig.add(bone);const e=new THREE.Mesh(sphere,new THREE.MeshBasicMaterial());e.userData.bone=name;bone.add(e);eyes.push(e);}
 // Neutral rest world orientation: canonical bone rotation/inverse cancel in the attachment path.
 align(THREE,new THREE.Group(),Rinv,boneIdx,()=>fit.k,eyes);rig.updateMatrixWorld(true);
 const bySide={};for(let i=0;i<2;i++){const sd=i===0?'L':'R',e=eyes[i],z=e.getWorldPosition(new V()),head=Hd[boneIdx.get('eye.'+sd)],sideRatio=fit.sides[sd].ratio;
  const sideK=clamp(fit.q.ipd/.0585,.6,1.2)*clamp(1+(sideRatio/Math.max(.3,fit.q.ipd/fit.baseIpd)-1)*1.6,.8,1.9);
  bySide[sd]={center:z.toArray(),boneCenter:head.toArray(),scale:e.scale.x,sideCandidateScale:sideK,socketRatio:sideRatio,ring:fit.sides[sd].indices};}
 return {P,pos,yOff,fit,bySide,Hd};
}
function expressionPos(g,expr){const p=g.pos.slice();for(const [name,w] of Object.entries(expr)){const d=morphs[name];if(!d)continue;for(let i=0;i<man.n;i++){const v=vmap[i]*3;for(let k=0;k<3;k++)p[i*3+k]+=d[v+k]*w;}}return p;}
const N=160,span=.04,step=span/N,epsilon=.00002;
function raster(P,I,center,deg){
 const a=deg*Math.PI/180,si=Math.sin(a),co=Math.cos(a),xy=new Float64Array(P.length);
 for(let i=0;i<P.length;i+=3){const x=P[i]-center[0],y=P[i+1]-center[1],z=P[i+2]-center[2];xy[i]=(x*co-z*si+span/2)/step;xy[i+1]=(y+span/2)/step;xy[i+2]=x*si+z*co;}
 const D=new Float32Array(N*N).fill(-Infinity);
 for(let t=0;t<I.length;t+=3){const i=I[t]*3,j=I[t+1]*3,k=I[t+2]*3,ax=xy[i],ay=xy[i+1],bx=xy[j]-ax,by=xy[j+1]-ay,cx=xy[k]-ax,cy=xy[k+1]-ay,den=bx*cy-by*cx;
  if(den<=1e-10)continue; // front-face culling; right x up = camera direction
  const x0=Math.max(0,Math.floor(Math.min(ax,xy[j],xy[k]))),x1=Math.min(N-1,Math.ceil(Math.max(ax,xy[j],xy[k]))),y0=Math.max(0,Math.floor(Math.min(ay,xy[j+1],xy[k+1]))),y1=Math.min(N-1,Math.ceil(Math.max(ay,xy[j+1],xy[k+1])));
  if(x1<x0||y1<y0)continue;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5-ax,py=y+.5-ay,b=(px*cy-py*cx)/den,c=(bx*py-by*px)/den;if(b<0||c<0||b+c>1)continue;const z=xy[i+2]+b*(xy[j+2]-xy[i+2])+c*(xy[k+2]-xy[i+2]),at=y*N+x;if(z>D[at])D[at]=z;}
 }return D;
}
function transformed(s,p,k){const out=new Float32Array(s.length);for(let i=0;i<s.length;i+=3)for(let j=0;j<3;j++)out[i+j]=s[i+j]*k+p[j];return out;}
function sampleEye(g,P,sd,angle,candidate=false){
 const e=g.bySide[sd],k=candidate?e.sideCandidateScale:e.scale,offset=.0023*k-Math.max(0,k-1)*.0135,center=candidate?[e.boneCenter[0],e.boneCenter[1],e.boneCenter[2]+offset]:e.center;
 const skin=raster(P,idx,center,angle),eye=raster(transformed(spherePos,center,k),sphereIdx,center,angle),shell=raster(transformed(shellPos,center,k),shellIdx,center,angle);
 let coreVisible=0,shellVisible=0,silhouette=0;
 for(let i=0;i<skin.length;i++){if(Number.isFinite(eye[i])){silhouette++;if(eye[i]>skin[i]+epsilon)coreVisible++;}if(Number.isFinite(shell[i])&&shell[i]>skin[i]+epsilon)shellVisible++;}
 const area=step*step*1e6;
 return {coreVisiblePixels:coreVisible,coreVisibleMM2:rnd(coreVisible*area),coreSilhouetteMM2:rnd(silhouette*area),shellVisibleMM2:rnd(shellVisible*area)};
}
const rows=[],gBy=new Map();
for(const state of states){const g=geometry(state);gBy.set(state.id,g);
 const base=gBy.get((state.S.gender?'male':'female')+'-neutral'),sideData={};
 for(const sd of ['L','R']){const e=g.bySide[sd],b=base.bySide[sd];let ringMax=0,ringChangedVertices=0;for(const v of e.ring){const d=Math.hypot(g.P[v*3]-base.P[v*3],g.P[v*3+1]-base.P[v*3+1],g.P[v*3+2]-base.P[v*3+2])*.1;if(d>0)ringChangedVertices++;ringMax=Math.max(ringMax,d);}
  const candidateCentre=o=>new V(o.boneCenter[0],o.boneCenter[1],o.boneCenter[2]+.0023*o.sideCandidateScale-Math.max(0,o.sideCandidateScale-1)*.0135);
  sideData[sd]={ringCount:e.ring.length,ringChangedVertices,ringMaxDisplacementMM:mm(ringMax),socketRatio:rnd(e.socketRatio),globeScale:rnd(e.scale),globeRadiusMM:mm(radius*e.scale),orbCenterMM:e.center.map(mm),
    deltaRadiusFromNeutralMM:mm(radius*(e.scale-b.scale)),centerDeltaFromNeutralMM:mm(new V(...e.center).distanceTo(new V(...b.center))),boneCenterDeltaFromNeutralMM:mm(new V(...e.boneCenter).distanceTo(new V(...b.boneCenter))),candidateCenterDeltaFromNeutralMM:mm(candidateCentre(e).distanceTo(candidateCentre(b))),
    sideCandidateScale:rnd(e.sideCandidateScale),sideCandidateRadiusMM:mm(radius*e.sideCandidateScale),candidateDeltaRadiusFromNeutralMM:mm(radius*(e.sideCandidateScale-b.sideCandidateScale))};}
 const expressions={};
 for(const [name,expr] of [['Neutral',exprDefs.Neutral],['Blink',exprDefs.Blink],['Surprise',exprDefs.Surprise],['WinkL',{'eye-left-closure':1}]]){
  const p=expressionPos(g,expr);expressions[name]=Object.fromEntries(['L','R'].map(sd=>[sd,Object.fromEntries([0,35,-35].map(a=>[a,{current:sampleEye(g,p,sd,a),candidate:sampleEye(g,p,sd,a,true)}]))]));
 }
 rows.push({id:state.id,bodyStatureM:rnd((Math.max(...Array.from({length:man.nvBody},(_,i)=>g.P[i*3+1]))-Math.min(...Array.from({length:man.nvBody},(_,i)=>g.P[i*3+1])))*.1),weights:[...state.W],ipdMM:mm(g.fit.q.ipd),ipdExactlyNeutral:g.fit.q.ipd===base.fit.q.ipd,baseIpdMM:mm(g.fit.baseIpd),fitPooled:rnd(g.fit.k),sides:sideData,expressions});
}
// Controlled ablation, NOT a proposed anatomical solution: at full closure,
// cancel only the added eye-opening target contribution on vertices that the
// actual selected closure morph moves. Keep the shaped globe and all other
// shape deltas. Isolates a shape-dependent blink target from lighting or scale.
for(const row of rows.filter(r=>r.id.endsWith('lid-opening')||r.id.endsWith('asym-linked-opening'))){
 const g=gBy.get(row.id),g0=gBy.get(row.id.includes('natural-asym')?row.id.split('-')[0]+'-natural-asym-seed7':row.id.split('-')[0]+'-neutral');
 row.closureAblation={};
 for(const [name,expr] of [['Blink',exprDefs.Blink],['WinkL',{'eye-left-closure':1}]]){
  const p=expressionPos(g,expr),affected=new Set();let maxDelta=0,displayVertices=0;
  for(let i=0;i<man.n;i++){
   const v=vmap[i]*3,amount=Math.max(...Object.entries(expr).filter(([k,w])=>k.endsWith('-closure')&&w>0).map(([k,w])=>morphs[k][v]||morphs[k][v+1]||morphs[k][v+2]?w:0));
   if(!(amount>0))continue;const d=[0,1,2].map(k=>(g0.pos[i*3+k]-g.pos[i*3+k])*amount),len=Math.hypot(...d);if(len<=0)continue;
   for(let k=0;k<3;k++)p[i*3+k]+=d[k];maxDelta=Math.max(maxDelta,len);displayVertices++;affected.add(vmap[i]);
  }
  row.closureAblation[name]={packedVertices:affected.size,displayVertices,maxCorrectionMM:mm(maxDelta),currentGlobeHeld:true,eyes:Object.fromEntries(['L','R'].map(sd=>[sd,Object.fromEntries([0,35,-35].map(a=>[a,sampleEye(g,p,sd,a)]))]))};
 }
}
// Diagnosis fixture assertions. If implemented correctly downstream, invert
// the current cross-eye change and opened-lid blink failure into no-regression gates.
const byId=new Map(rows.map(r=>[r.id,r]));
for(const g of ['male','female']){
 const base=byId.get(g+'-neutral');
 for(const sd of ['L','R'])for(const size of ['large','small']){
  const r=byId.get(g+'-'+sd+'-scale-'+size),opp=sd==='L'?'R':'L',eye=r.sides[opp];
  assert.equal(eye.ringChangedVertices,0);assert.equal(r.ipdExactlyNeutral,true);assert.equal(eye.boneCenterDeltaFromNeutralMM,0);
  assert.ok(Math.abs(eye.deltaRadiusFromNeutralMM)>.5&&eye.centerDeltaFromNeutralMM>.05,r.id+' pooled wrong-eye displacement');
  assert.equal(eye.candidateDeltaRadiusFromNeutralMM,0);assert.equal(eye.candidateCenterDeltaFromNeutralMM,0);
  for(const name of Object.keys(base.expressions))for(const a of [0,35,-35])assert.deepEqual(r.expressions[name][opp][a].candidate,base.expressions[name][opp][a].current,r.id+' opposite candidate occlusion');
 }
 for(const id of [g+'-neutral',g+'-linked-large',g+'-natural-asym-seed7']){
  const r=byId.get(id);for(const sd of ['L','R'])for(const a of [0,35,-35])assert.equal(r.expressions.Blink[sd][a].current.coreVisiblePixels,0,id+' default normal closure control');
 }
}
for(const g of ['male','female']){
 const opened=byId.get(g+'-linked-lid-opening');
 for(const sd of ['L','R'])assert.ok(opened.expressions.Blink[sd][0].current.coreVisiblePixels>50,'actual linked eye-height control must reproduce residual visible core');
 for(const a of [0,35,-35]){
  assert.equal(opened.closureAblation.WinkL.eyes.R[a].coreVisiblePixels,opened.expressions.WinkL.R[a].current.coreVisiblePixels,'unselected wink eye unchanged in controlled ablation');
  for(const sd of ['L','R'])assert.ok(opened.closureAblation.Blink.eyes[sd][a].coreVisibleMM2<=.25,'localized closure ablation works without hiding the globe');
 }
}
const report={scope:'Exact source adult macro/face-target blend, actual shared-socket globe fitting / packed expression geometry; CPU depth occlusion, not full shader/browser render',sourceBlobs:Object.fromEntries(['src/human.js','src/identity.js','src/facesculpt.js','src/figure.js'].map(f=>[f,sha(read(f))])),assetBlobs:{'human.json':sha(manBytes),'human.bin':sha(binBytes),...blobs},mesh:{displayVertices:man.n,triangles:idx.length/3,coreRadiusM:radius,corneaRadiusM:shellRadius},raster:{width:N,height:N,spanMM:span*1000,pixelMM:step*1000,depthLeadThresholdMM:epsilon*1000,angles:[0,35,-35],frontFaceOnly:true},rows};
if(process.argv.includes('--summary')){
 const compact={...report,summaryFormat:'For each eye/expression: [front, +35°, -35°] projected core and cornea area in mm², current and per-side diagnostic candidate. Full report without --summary. Closure ablation arrays are core areas only.',rows:rows.map(r=>({
  id:r.id,bodyStatureM:r.bodyStatureM,ipdMM:r.ipdMM,ipdExactlyNeutral:r.ipdExactlyNeutral,fitPooled:r.fitPooled,sides:r.sides,
  visible:Object.fromEntries(Object.entries(r.expressions).map(([expr,eyes])=>[expr,Object.fromEntries(Object.entries(eyes).map(([sd,a])=>[sd,{core:[0,35,-35].map(x=>a[x].current.coreVisibleMM2),shell:[0,35,-35].map(x=>a[x].current.shellVisibleMM2),candidateCore:[0,35,-35].map(x=>a[x].candidate.coreVisibleMM2),candidateShell:[0,35,-35].map(x=>a[x].candidate.shellVisibleMM2)}]))])),
  ...(r.closureAblation?{closureAblation:Object.fromEntries(Object.entries(r.closureAblation).map(([ex,v])=>[ex,{packedVertices:v.packedVertices,displayVertices:v.displayVertices,maxCorrectionMM:v.maxCorrectionMM,currentGlobeHeld:true,core:Object.fromEntries(Object.entries(v.eyes).map(([sd,a])=>[sd,[0,35,-35].map(x=>a[x].coreVisibleMM2)]))}]))}:{})
 }))};console.log(JSON.stringify(compact));
}else console.log(JSON.stringify(report,null,2));
