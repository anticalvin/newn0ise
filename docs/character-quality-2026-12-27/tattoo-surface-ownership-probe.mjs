// Read-only probe: actual CC0 packed base positions, skin weights and native
// Canvas built-in ink masks, exercising the actual current skinlayer shader.
// No avatar export, user data, body screenshots or runtime/source modifications.
// Usage: CHROME=/path/to/chrome node tattoo-surface-ownership-probe.mjs /path/to/repo [/path/to/assets/human]
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'.'),assets=resolve(process.argv[3]||root+'/assets/human');
const read=f=>readFileSync(resolve(root,f)),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const src=read('src/skinlayers.js'),human=read('src/human.js'),man=readFileSync(resolve(assets,'human.json')),bin=readFileSync(resolve(assets,'human.bin'));
const needle='return {schedule,bake,get baked(){return baked;}';
assert.ok(src.toString().includes(needle),'reconcile the exact skinlayer factory return before using diagnostic');
const instrumented=src.toString().replace(needle,'return {shadeForProbe(S){return makeShader(S,frame(),(S.skinx||{}).imgs,1024,false);},schedule,bake,get baked(){return baked;}');
const buildHashes=Object.fromEntries(['src/skinlayers.js','src/human.js','src/hairgen.js','src/skinshade.js','src/hx/hairline.js'].map(f=>[f,blob(read(f))]));
const entry=`
import * as THREE from '/node_modules/three/build/three.module.js';
import {createSkinLayers,PLACEMENTS} from '/src/skinlayers-probe.mjs';
const man=await fetch('/probe-human.json').then(r=>r.json()),buf=await fetch('/probe-human.bin').then(r=>r.arrayBuffer());
const B=new Float32Array(buf,man.base,man.nv*3),vm=new Uint16Array(buf,man.vmap,man.n),I=new Uint16Array(buf,man.idx,man.nIdx),si=new Uint8Array(buf,man.skinI,man.n*4),sw=new Uint8Array(buf,man.skinW,man.n*4);
const yOff=-Math.min(...Array.from({length:man.nvBody},(_,i)=>B[i*3+1]));
// Same shared-base normal accumulation and ground shift as human.js rebuild().
const BN=new Float32Array(man.nv*3);
for(let t=0;t<man.nIdx;t+=3){const a=vm[I[t]],b=vm[I[t+1]],d=vm[I[t+2]];
 const ax=B[b*3]-B[a*3],ay=B[b*3+1]-B[a*3+1],az=B[b*3+2]-B[a*3+2],bx=B[d*3]-B[a*3],by=B[d*3+1]-B[a*3+1],bz=B[d*3+2]-B[a*3+2];
 const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const q of[a,b,d]){BN[q*3]+=nx;BN[q*3+1]+=ny;BN[q*3+2]+=nz;}}
for(let i=0;i<man.nv;i++){const l=Math.hypot(BN[i*3],BN[i*3+1],BN[i*3+2])||1;BN[i*3]/=l;BN[i*3+1]/=l;BN[i*3+2]/=l;}
const pos=i=>[B[vm[i]*3]*.1,(B[vm[i]*3+1]+yOff)*.1,B[vm[i]*3+2]*.1],
norm=i=>[BN[vm[i]*3],BN[vm[i]*3+1],BN[vm[i]*3+2]];
// The shader reads only inverse bind translation; invert rest translation to
// reproduce exactly the rest positions derived from source h helper averages.
const positions=man.bones.map(b=>{const a=[0,0,0];for(const i of b.h)for(let j=0;j<3;j++)a[j]+=B[i*3+j];return a.map((x,j)=>(x/b.h.length+(j===1?yOff:0))*.1);});
const skeleton={bones:man.bones.map(b=>({name:b.n})),boneInverses:positions.map(p=>new THREE.Matrix4().makeTranslation(-p[0],-p[1],-p[2]))};
const H={skeleton,meta:{ageYears:()=>25},portrait:{on:true,uniforms:null}};
const shader=createSkinLayers({THREE,H});
const kind=n=>{if(/^(clavicle|shoulder|upperarm|lowerarm|wrist|finger|metacarpal)/.test(n)) return 'arm'+n.slice(-1);if(/^(upperleg|lowerleg|foot|toe)/.test(n))return 'leg'+n.slice(-1);if(/^(spine|root|pelvis|breast)/.test(n))return 'torso';if(/^neck/.test(n))return 'neck';return 'head';};
const regions=['armL','armR','legL','legR','torso','neck','head'],names=man.bones.map(b=>kind(b.n)),rids=Object.fromEntries(regions.map((n,i)=>[n,i]));
const vWeights=Array.from({length:man.n},(_,i)=>{const w=Array(regions.length).fill(0);let sum=0;for(let k=0;k<4;k++){const x=sw[i*4+k];sum+=x;w[rids[names[si[i*4+k]]]]+=x;}return w.map(x=>x/(sum||1));});
const state={gender:.5,seed:1,skin:'#b48c6e',skinx:{veins:0,pigment:0,wrinkles:0},hair:{style:'none'},beard:{style:'none'},tattoos:[]};
const base=shader.shadeForProbe(state);
const samples=[], bary=[[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]];
const mix=(a,b,c,g)=>a.map((x,i)=>x*g[0]+b[i]*g[1]+c[i]*g[2]);
const area=(a,b,c)=>new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])).length()/2;
for(let t=0;t<I.length;t+=3){const [i,j,k]=I.slice(t,t+3);if([i,j,k].some(v=>vm[v]>=man.nvBody))continue;
 const [a,b,c]=[i,j,k].map(pos),[na,nb,nc]=[i,j,k].map(norm),triArea=area(a,b,c);
 if(triArea<1e-12)continue;
 for(const w of bary){const p=mix(a,b,c,w),n=mix(na,nb,nc,w),length=Math.hypot(...n)||1,normal=n.map(x=>x/length);
  const region=mix(vWeights[i],vWeights[j],vWeights[k],w),mx=Math.max(...region),owner=mx>=.9?regions[region.indexOf(mx)]:'mixed',o=[180,140,110,1];
  base(...p,...normal,o);
  samples.push({p,n:normal,owner,confidence:mx,weights:region,area:triArea/bary.length,before:o,tri:t/3});}}
const fmt=x=>Math.round(x*1e5)/1e5, settings={color:'#15171c',opacity:.9,scale:1,rot:0,dx:0,dy:0};
const rows=[],roundRows=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,fmt(v)]));
const targetFor=place=>place==='torso'||place==='chest'||place==='back'||place.startsWith('ribs')?'torso':
 place==='neck'?'neck':place.startsWith('cheek')?'head':
 /^(shoulder|arm|forearm|fullArm|hand)/.test(place)?'arm'+place.at(-1):'leg'+place.at(-1);
const smooth=x=>{const t=Math.max(0,Math.min(1,(x-.1)/.8));return t*t*(3-2*t);};
const axisTest=place=>{
 const P=PLACEMENTS[place];const a=new THREE.Vector3(...positions[man.bones.findIndex(b=>b.n===P.a)]),b=new THREE.Vector3(...positions[man.bones.findIndex(b=>b.n===P.b)]);
 const ax=b.clone().sub(a).normalize(),ref=Math.abs(ax.z)<.9?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0),u=new THREE.Vector3().crossVectors(ax,ref).normalize(),side=place.at(-1)==='L'?1:-1;
 return {place,axis:ax.toArray().map(fmt),zeroAngle:u.toArray().map(fmt),horizontalInwardDot:fmt(-side*u.x)};
};
const axes=['armL','armR','fullArmL','fullArmR','thighL','thighR','fullLegL','fullLegR'].map(axisTest);

for(const place of ['chest','back','torso','shoulderL','shoulderR','armL','armR','forearmL','forearmR','fullArmL','fullArmR','handL','handR','thighL','thighR','calfL','calfR','fullLegL','fullLegR','ribsL','ribsR','neck','cheekL','cheekR']){
 for(const design of ['band','star','geo','lines','mandala','wings','rose']){
  const shade=shader.shadeForProbe({...state,tattoos:[{place,design,...settings}]});
  const counts={},areas={},maxDelta={},examples={},candidateCounts={},candidateAreas={};
  const target=targetFor(place);let targetSamplesChanged=0;
  for(const s of samples){const o=[180,140,110,1];shade(...s.p,...s.n,o);
   const d=Math.max(...o.slice(0,3).map((x,j)=>Math.abs(x-s.before[j])));
   if(d<3)continue;
   // Controlled one-layer case: tattoo is the final linear pigment blend. A
   // candidate weight gate on alpha scales the measured before/after delta.
   // This tests feasibility only; it does NOT implement the production baker.
   const gate=smooth(s.weights[rids[target]]),maskedDelta=d*gate;
   if(s.owner===target && Math.abs(maskedDelta-d)>1e-6)targetSamplesChanged++;
   if(maskedDelta>=3){candidateCounts[s.owner]=(candidateCounts[s.owner]||0)+1;candidateAreas[s.owner]=(candidateAreas[s.owner]||0)+s.area*1e4;}
   counts[s.owner]=(counts[s.owner]||0)+1;areas[s.owner]=(areas[s.owner]||0)+s.area*1e4;
   if((maxDelta[s.owner]||0)<d){maxDelta[s.owner]=d;examples[s.owner]={triangle:s.tri,regionConfidence:fmt(s.confidence),position_m:s.p.map(fmt),base:s.before.slice(0,3).map(fmt),inked:o.slice(0,3).map(fmt)};}
  }
  if(!Object.keys(counts).length)continue;
  rows.push({place,design,target,counts,areaCm2:roundRows(areas),maxChannelDelta:roundRows(maxDelta),candidate:{counts:candidateCounts,areaCm2:roundRows(candidateAreas),strongTargetSamplesChanged:targetSamplesChanged},examples});
 }}
const zero=shader.shadeForProbe({...state,tattoos:[{place:'torso',design:'mandala',...settings,opacity:0}]});
let opacityZeroDiff=0;for(const s of samples){const o=[180,140,110,1];zero(...s.p,...s.n,o);if(o.some((v,i)=>v!==s.before[i]))opacityZeroDiff++;}
window.__probe={axes,opacityZeroDiff,mesh:{vertices:man.n,triangles:I.length/3,barycentricSamples:samples.length},settings,regionThreshold:.9,deltaThreshold:3,rows};
`;
const {launch}=await import(pathToFileURL(resolve(root,'tools/cdp.mjs')).href);
const b=await launch({width:640,height:480,request(q,r){const url=q.url.split('?')[0];let body,type;if(url==='/tattoo-ownership-probe.html'){body='<html><script type="module" src="/tattoo-ownership-entry.mjs"></script></html>';type='text/html';}
 else if(url==='/tattoo-ownership-entry.mjs'){body=entry;type='text/javascript';}
 else if(url==='/src/skinlayers-probe.mjs'){body=instrumented;type='text/javascript';}
 else if(url==='/probe-human.json'){body=man;type='application/json';}
 else if(url==='/probe-human.bin'){body=bin;type='application/octet-stream';}
 else return false;r.writeHead(200,{'content-type':type});r.end(body);return true;}});
try{
 await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['https://*']});
 assert.equal(await b.open('/tattoo-ownership-probe.html','!!window.__probe'),true,'probe browser failed: '+JSON.stringify(b.errors));
 const out=await b.eval('window.__probe');
 assert.ok(out?.rows?.length>10,'no native ink samples');
 assert.equal(out.opacityZeroDiff,0,'opacity zero must be an exact no-ink control');
 const target=(p,d)=>out.rows.find(r=>r.place===p&&r.design===d);
 assert.ok(target('torso','mandala').areaCm2.legL>50&&target('torso','mandala').areaCm2.legR>50,'reconcile fixed torso ownership');
 assert.ok(target('armL','mandala').areaCm2.torso>35,'reconcile fixed arm ownership');
 assert.equal(target('armR','mandala').counts.torso||0,0);
 assert.ok(out.axes.find(a=>a.place==='armL').horizontalInwardDot>.1&&out.axes.find(a=>a.place==='armR').horizontalInwardDot<-.1);
 for(const r of out.rows){assert.equal(r.candidate.strongTargetSamplesChanged,0);assert.equal(r.candidate.counts[r.target]||0,r.counts[r.target]||0);assert.ok(Object.keys(r.candidate.counts).every(region=>region===r.target||region==='mixed'),'candidate leaves a strongly unrelated sample');}

 assert.deepEqual(b.errors,[]);
 console.log(JSON.stringify({scope:'Actual packed bind mesh + exact production skinlayer shader; real Chromium Canvas ink masks; sampled surface only, no full avatar render',sourceBlobs:buildHashes,assetBlobs:{'human.json':blob(man),'human.bin':blob(bin)},...out},null,2));
}finally{b.close();}
