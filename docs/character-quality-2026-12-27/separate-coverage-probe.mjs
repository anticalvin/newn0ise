// Read-only CPU source/packed-asset probe. No real user, avatar rendering or writes to source.
// Usage: node separate-coverage-probe.mjs /path/to/newn0ise [/path/to/assets/human]
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.'),assets=resolve(process.argv[3]||root+'/assets/human');
const load=rel=>import(pathToFileURL(resolve(root,rel)).href);
const {SEPARATES,takeApart}=await load('src/separates.js');
const bytes=p=>readFileSync(p),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const blobs={},read=p=>{const b=bytes(resolve(assets,p));blobs[p]=sha(b);return b;};
const human=bytes(resolve(root,'src/human.js')).toString(),start=human.indexOf('  function bodyHide(){'),end=human.indexOf('  const isLib=',start);
assert.ok(start>0&&end>start,'reconcile source bodyHide method if renamed');
const invokeBodyHide=new Function('hiddenUnder','tuck','neighbours','man','vmap','cavOff','cavNb','fullIdx','geo','THREE',human.slice(start,end)+'\nbodyHide();');
const man=JSON.parse(read('human.json')),buf=ab(read('human.bin')),baseP=new Float32Array(buf,man.base,man.nv*3),
 vmap=new Uint16Array(buf,man.vmap,man.n),fullIdx=new Uint16Array(buf,man.idx,man.nIdx),
 skinI=new Uint8Array(buf,man.skinI,man.n*4),skinW=new Uint8Array(buf,man.skinW,man.n*4);
const lib=JSON.parse(read('library.json'));
const bodyNames=man.bones.map(b=>b.n);
const arms=/^(upperarm|lowerarm|wrist|finger|metacarpal)/,fore=/^(lowerarm|wrist|finger|metacarpal)/,legs=/^(lowerleg|foot|toe)/;
const region=(i,re)=>{
 let q=0,total=0;
 for(let k=0;k<4;k++){const v=skinW[i*4+k];total+=v;if(re.test(bodyNames[skinI[i*4+k]]||''))q+=v;}
 return total>0&&q/total>=.8;
};
const sets=Array.from({length:man.nvBody},()=>new Set());
for(let t=0;t<fullIdx.length;t+=3){const [a,b,c]=[...fullIdx.slice(t,t+3)].map(i=>vmap[i]);if([a,b,c].some(i=>i>=man.nvBody))continue;sets[a].add(b).add(c);sets[b].add(a).add(c);sets[c].add(a).add(b);}
const cavOff=new Uint32Array(man.nvBody+1),adj=[];
sets.forEach((s,i)=>{cavOff[i]=adj.length;adj.push(...s);});cavOff[man.nvBody]=adj.length;const cavNb=Uint32Array.from(adj);
const mask=rs=>{const s=new Set();for(const [a,b] of rs)for(let i=a;i<=b;i++)s.add(i);return s;};
function hiddenBy(ranges,withIndices=false){
 const del=mask(ranges),inputMask=del.size;let retained;
 const geo={setIndex(a){retained=a.array;}},tuck={array:new Float32Array(man.n)};
 invokeBodyHide(()=>new Set(del),tuck,()=>{},man,vmap,cavOff,cavNb,fullIdx,geo,{BufferAttribute:class{constructor(array){this.array=array;}}});
 assert.ok(retained&&retained.length%3===0);
 const after=new Set();for(let t=0;t<retained.length;t+=3)after.add(retained.slice(t,t+3).join(','));
 const missing={triangles:0,armTriangles:0,forearmHandTriangles:0,lowerLegFootTriangles:0,armLeft:0,armRight:0};
 const armVertices=new Set(),forearmVertices=new Set(),forearmBones={},deleted=[];
 for(let t=0;t<fullIdx.length;t+=3){const tri=Array.from(fullIdx.slice(t,t+3));if(after.has(tri.join(',')))continue;missing.triangles++;if(withIndices)deleted.push(t/3);
   if(tri.every(i=>region(i,arms))){missing.armTriangles++;tri.forEach(i=>armVertices.add(vmap[i]));
     const names=tri.map(i=>bodyNames[skinI[i*4+skinW.slice(i*4,i*4+4).indexOf(Math.max(...skinW.slice(i*4,i*4+4)))]]);
     if(names.every(n=>n.endsWith('.L')))missing.armLeft++;if(names.every(n=>n.endsWith('.R')))missing.armRight++;
   }
   if(tri.every(i=>region(i,fore))){missing.forearmHandTriangles++;tri.forEach(i=>{const v=vmap[i];if(forearmVertices.has(v))return;forearmVertices.add(v);const ws=skinW.slice(i*4,i*4+4),name=bodyNames[skinI[i*4+ws.indexOf(Math.max(...ws))]];forearmBones[name]=(forearmBones[name]||0)+1;});}
   if(tri.every(i=>region(i,legs)))missing.lowerLegFootTriangles++;
 }
 assert.equal(missing.triangles,(fullIdx.length-retained.length)/3);
 return {inputMask,removed:missing,armUniqueVertices:armVertices.size,forearmUniqueVertices:forearmVertices.size,forearmBones,...(withIndices?{deleted,tuck:tuck.array}: {})};
}
function get(id){
 const m=JSON.parse(read('a/'+id+'.json')),b=ab(read('a/'+id+'.bin'));
 const A={ia:new Uint16Array(b,m.ia,m.nv),ib:new Uint16Array(b,m.ib,m.nv),ic:new Uint16Array(b,m.ic,m.nv),w:new Float32Array(b,m.w,m.nv*3),off:new Float32Array(b,m.off,m.nv*3),pv:new Uint16Array(b,m.pv,m.n),uv:new Float32Array(b,m.uv,m.n*2),idx:m.big?new Uint32Array(b,m.idx,m.tris):new Uint16Array(b,m.idx,m.tris)};
 return {m,A};
}
const round=x=>Math.round(x*1000)/1000;
function components(pm,A){
 const parent=Int32Array.from({length:pm.nv},(_,i)=>i),f=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 for(let t=0;t<A.idx.length;t+=3){const a=f(A.pv[A.idx[t]]);parent[f(A.pv[A.idx[t+1]])]=a;parent[f(A.pv[A.idx[t+2]])]=a;}
 const parts=new Map(),pos=new Float32Array(pm.nv*3),sc=(k,c)=>{const e=pm.sc[k];return e?Math.abs(baseP[e[0]*3+c]-baseP[e[1]*3+c])/e[2]:1;},scale=[sc('x',0),sc('y',1),sc('z',2)];
 for(let v=0;v<pm.nv;v++){
   const r=f(v);if(!parts.has(r))parts.set(r,{id:r,vertices:[],triangles:0,bindY:[Infinity,-Infinity],bounds:[Array(3).fill(Infinity),Array(3).fill(-Infinity)]});
   const p=parts.get(r);p.vertices.push(v);
   for(let j=0;j<3;j++){const k=v*3,w=A.w[k]*baseP[A.ia[v]*3+j]+A.w[k+1]*baseP[A.ib[v]*3+j]+A.w[k+2]*baseP[A.ic[v]*3+j],x=w+A.off[k+j]*scale[j];pos[k+j]=x;if(j===1){p.bindY[0]=Math.min(p.bindY[0],w);p.bindY[1]=Math.max(p.bindY[1],w);}p.bounds[0][j]=Math.min(p.bounds[0][j],x);p.bounds[1][j]=Math.max(p.bounds[1][j],x);}
 }
 for(let t=0;t<A.idx.length;t+=3)parts.get(f(A.pv[A.idx[t]])).triangles++;
 for(const p of parts.values())p.owner=p.bindY[0]<-2.5?'bottom':'top';
 const major=[...parts.values()].filter(p=>p.triangles>=200),distance=(a,b)=>{
   // Nearest vertex on the primary shell, not a surface/contact solver.
   let d=Infinity;for(const i of a.vertices)for(const j of b.vertices){const k=i*3,l=j*3;d=Math.min(d,(pos[k]-pos[l])**2+(pos[k+1]-pos[l+1])**2+(pos[k+2]-pos[l+2])**2);}return Math.sqrt(d);
 };
 const result=[...parts.values()].sort((a,b)=>b.triangles-a.triangles).map(p=>{
   const o={id:p.id,nv:p.vertices.length,triangles:p.triangles,owner:p.owner,bindY:p.bindY.map(round),bounds:p.bounds.map(a=>a.map(round))};
   if(p.triangles>0&&p.triangles<200){for(const owner of ['top','bottom']){let closest=Infinity,component=null;for(const q of major){if(q.owner!==owner)continue;const d=distance(p,q);if(d<closest){closest=d;component=q.id;}}o['nearest'+(owner==='top'?'Top':'Bottom')]=Number.isFinite(closest)?{component,mm:round(closest*100)}:null;}}
   return o;
 });
 return result;
}
const bySource=Object.groupBy(SEPARATES,s=>s.from),rows=[];
for(const [id,aliases] of Object.entries(bySource)){
 if(!existsSync(resolve(assets,'a/'+id+'.json'))||!existsSync(resolve(assets,'a/'+id+'.bin'))){rows.push({id,missing:true});continue;}
 const {m,A}=get(id),comps=components(m,A),source={id,triangles:m.tris/3,components:comps,fullMask:hiddenBy(m.del),credit:lib.clothes.find(x=>x.id===id)&&Object.fromEntries(['author','source','license'].map(k=>[k,lib.clothes.find(x=>x.id===id)[k]]))};
 const split=[];
 source.aliases=aliases.map(s=>{
   const {pm,A:out}=takeApart(s,m,A,baseP);
   split.push({s,pm});
   assert.equal(pm.tris,out.idx.length);assert.equal(pm.tris/3,comps.filter(c=>c.owner===s.slot).reduce((n,c)=>n+c.triangles,0));
   assert.ok([...out.idx].every(i=>i>=0&&i<pm.n));
   return {id:s.id,slot:s.slot,triangles:pm.tris/3,components:comps.filter(x=>x.owner===s.slot).length,coverage:hiddenBy(pm.del)};
 });
 if(split.some(x=>x.s.slot==='top')&&split.some(x=>x.s.slot==='bottom')){
   const whole=hiddenBy(m.del,true),paired=hiddenBy(split.flatMap(x=>x.pm.del),true);
   const keptSet=new Set(paired.deleted),oldSet=new Set(whole.deleted),newlyVisible=whole.deleted.filter(t=>!keptSet.has(t)),newlyHidden=paired.deleted.filter(t=>!oldSet.has(t));
   const centroidY=t=>(baseP[vmap[fullIdx[t*3]]*3+1]+baseP[vmap[fullIdx[t*3+1]]*3+1]+baseP[vmap[fullIdx[t*3+2]]*3+1])/3;
   const ys=newlyVisible.map(centroidY).sort((a,b)=>a-b);
   const changedTuck=newlyVisible.map(t=>Math.max(...Array.from(fullIdx.slice(t*3,t*3+3),i=>paired.tuck[i]*1000)));
   const matchedCandidate=hiddenBy(m.del,true);
   assert.deepEqual(matchedCandidate.deleted,whole.deleted);
   // Existing source accepts the pair as a split of every original triangle,
   // so raw-mask/source parity is a useful invariant before any posed fit.
   assert.equal(split.reduce((n,x)=>n+x.pm.tris/3,0),m.tris/3);
   const quantile=(a,q)=>a.length?round(a[Math.floor((a.length-1)*q)]):null;
   source.pair={combinedTriangles:split.reduce((n,x)=>n+x.pm.tris/3,0),wholeTriangles:m.tris/3,wholeRawMask:whole.inputMask,pairedRawMask:paired.inputMask,wholeRemovedTriangles:whole.removed.triangles,pairedRemovedTriangles:paired.removed.triangles,newlyVisibleTriangles:newlyVisible.length,newlyHiddenTriangles:newlyHidden.length,matchedOriginalMaskParity:matchedCandidate.deleted.length===whole.deleted.length,additionalRetainedWithTuck:changedTuck.filter(x=>x>0).length,maxTuckMM:round(changedTuck.length?Math.max(...changedTuck):0),newlyVisibleBodyY:{min:quantile(ys,0),p10:quantile(ys,.1),median:quantile(ys,.5),p90:quantile(ys,.9),max:quantile(ys,1)}};
 }
 rows.push(source);
}
const bottomArmDeletion=rows.flatMap(r=>(r.aliases||[]).filter(a=>a.slot==='bottom'&&a.coverage.removed.forearmHandTriangles>0).map(a=>({source:r.id,alias:a.id,removed:a.coverage.removed.forearmHandTriangles,arm:a.coverage.removed.armTriangles,left:a.coverage.removed.armLeft,right:a.coverage.removed.armRight})));
const significant=rows.filter(r=>r.pair?.newlyVisibleTriangles>0).map(r=>({source:r.id,aliases:r.aliases.map(a=>a.id),triangles:r.pair.newlyVisibleTriangles,rawMaskGap:r.pair.wholeRawMask-r.pair.pairedRawMask,maxTuckMM:r.pair.maxTuckMM}));
console.log(JSON.stringify({scope:'Exact source takeApart + actual bodyHide index removal on real packed source asset arrays, no render or runtime edit',sourceBlobs:{'src/separates.js':sha(bytes(resolve(root,'src/separates.js'))),'src/human.js':sha(bytes(resolve(root,'src/human.js')))},assetBlobs:blobs,summary:{sourceOutfits:rows.filter(r=>!r.missing).length,aliases:rows.reduce((n,r)=>n+(r.aliases?.length||0),0),pairCount:rows.filter(r=>r.pair).length,matchingPairMaskDeltas:significant,bottomArmDeletion},rows},null,2));
