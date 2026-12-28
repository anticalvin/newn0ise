import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',source=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))source.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href);
const {Flora}=await imp(rel+'flora.js');
const {identityOf}=await imp(rel+'identity.js');
const {Matrix4}=await imp('node_modules/three/build/three.module.js');
const tileSize=1000, fullPoly=[0,0,10000,0,10000,10000,0,10000], M=new Matrix4();
const flora=new Flora(), counts = a=>Object.fromEntries([...new Set(a.map(q=>q.sp))].sort().map(k=>[k,a.filter(q=>q.sp===k).length]));
const snap=g=>{const out=[];g?.traverse(m=>{if(!m.isInstancedMesh)return;const sp=m.userData.species;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements;out.push({sp,x:e[12],z:e[14],s:e[0],matrix:[...e]});}});return out;};
const clearance=(x,z,r)=>Math.abs(z-500)>8+r;clearance.road=(x,z,r)=>!clearance(x,z,r);
const nearRoad=(x,z,r)=>!clearance(x,z,r);
const big=r=>!flora.S[r.sp].small;
// Nearest same species near anchor within 0.5m, independent of order or transform rounding.
function match(a,b){
 const freq=new Map(), k=(s,x,z)=>[s,Math.floor(x),Math.floor(z)].join('/');
 for(const q of b){const t=k(q.sp,q.x,q.z);(freq.get(t)||freq.set(t,[]).get(t)).push(q);}
 return a.reduce((n,q)=>{const x=Math.floor(q.x),z=Math.floor(q.z);for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const r of freq.get(k(q.sp,x+u,z+v))||[])if(Math.hypot(r.x-q.x,r.z-q.z)<=.5)return n+1;return n;},0);
}
const exact=q=>q.sp+':'+q.x+':'+q.z;
const cases=[
 {name:'Cape coastal/wooded park',mode:'grow',region:'capetown',ll:[-33.95,18.4],kind:'wood',h:(x,z)=>50+.015*(x-z),tx:-4,tz:3},
 {name:'Highveld park',mode:'grow',region:'johannesburg',ll:[-26.15,28],kind:'park',h:(x,z)=>1700+.015*(x-z),tx:3,tz:-4},
 {name:'Durban wooded slope',mode:'grow',region:'durban',ll:[-29.85,31],kind:'wood',h:(x,z)=>75+.12*(x-z),tx:5,tz:6},
 {name:'Karoo open ground',mode:'wild',region:null,ll:[-32.4,23.1],h:(x,z)=>830+.015*(x-z),tx:7,tz:-2},
 {name:'Veld outside east-coast city',mode:'wild',region:null,ll:[-30.8,30.3],h:(x,z)=>350+.025*(x-z),tx:2,tz:4},
];
const measurements=[];
for(const c of cases){
 const p=identityOf(c.region,...c.ll);flora.style=flora.wildStyle=p.trees;
 const tile={data:{tx:c.tx,tz:c.tz,size:tileSize,areas:[{k:c.kind||'grass',p:fullPoly}]}}, chunk={tx:c.tx,tz:c.tz,ox:c.tx*1000,oz:c.tz*1000};
 const build=den=>{const g=c.mode==='grow'?flora.build(tile,c.h,clearance,den):flora.wild(chunk,c.h,nearRoad,1,den);const a=snap(g);flora.drop(g);return a;};
 const low=build(c.mode==='grow'?.5:.4), high=build(1), same=build(c.mode==='grow'?.5:.4), high2=build(1);
 assert.deepEqual(same,low);assert.deepEqual(high2,high);
 const L=low.filter(big), H=high.filter(big), hs=new Set(H.map(exact)), exactMatches=L.filter(q=>hs.has(exact(q))).length, nearMatches=match(L,H);
 assert.ok(L.length>0&&H.length>0);assert.ok(nearMatches<L.length*.2);
 const roadViolation=a=>a.filter(q=>Math.abs(q.z-500)<8).length;
 assert.equal(roadViolation(low),0);assert.equal(roadViolation(high),0);
 measurements.push({scenario:c.name,mode:c.mode,style:p.trees,midDensity:c.mode==='grow'?.5:.4,nearDensity:1,midCount:low.length,nearCount:high.length,midLarge:L.length,nearLarge:H.length,exactMidAnchorsRetained:exactMatches,withinHalfMetreSameSpecies:nearMatches,midRetainedPercent:+(100*nearMatches/L.length).toFixed(3),midSpecies:counts(L),nearSpecies:counts(H),roadCentreExclusions:0,sameTierRepeatExact:true});
}
const blob=path=>{const b=readFileSync(resolve(root,path));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Native Flora.build/grow and Flora.wild actual generated InstancedMesh matrices. Synthetic 1km parcels and flat/sloped height callbacks and a single synthetic road-strip exclusion: representative palette IDs, not mapped vegetation surveys. Mid density matches manager (.5) and wilds (.4), near=1. Same-plant anchor retention requires same species within .5m; large=not small, including rocks/logs. No visual/GPU, stream frame loop, browser or real-world location claim.',measurements,source:[...source].sort().map(path=>({path,blob:blob(path)}))},null,2));
