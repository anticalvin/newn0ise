import fs from 'node:fs';
const prefix=fs.readFileSync(process.argv[4]||'docs/character-quality-2026-12-27/ear-jewel-fit-probe.mjs','utf8').split('function maxDelta')[0];
let p=prefix.replace(/for\(const gender of \[1,0\]\)\{[\s\S]*?\n\}\nconst needed=/,`for(const gender of [1,0])for(const years of [25,45,65]){const S=normal(gender,years);states.push({id:(gender?'male':'female')+'-'+years,S,years,W:weights(S)});}const needed=`);
p=p.replace('asset=f=>fs.readFileSync(path.join(assets,f))','asset=f=>fs.readFileSync(fs.existsSync(path.join(assets,f))?path.join(assets,f):path.resolve(process.argv[5]||assets,f))');
p=p.replace('states.flatMap(s=>[...s.W.keys()])','[...states.flatMap(s=>[...s.W.keys()]),...man.expr.map(n=>"expression/units/caucasian/"+n)]');
const tail=`
const {createPreview}=await import(pathToFileURL(path.join(root,'src/hx/creator-preview.js')).href);
const EXPRESSIONS=new Function(line('export const EXPRESSIONS=').replace('export ','')+'\\nreturn EXPRESSIONS;')();
const exprMaker=new Function('THREE','man','vmap','load','geo','body','exprT',between('  async function makeMorphs(){','  /* brows and lashes')+'\\nreturn makeMorphs();');
const exprFn=new Function('S','body','active','JW','PL','clamp',between('  function expr(){','  /* ---- materials and decals')+'\\nreturn expr;');
const srcUI=read('src/figure.js').toString(),previewSource=read('src/hx/creator-preview.js').toString();assert.ok(srcUI.includes('MO.quiet(()=>preview.tick(now,!still,TIER,!!MO.active))'));assert.ok(previewSource.includes('try{face.update(dt,gz,phys);}finally{s.expr=saved;}'));
const rows=[];
function fakeHuman(r){const S={pose:'Normal',living:true,expr:{},weight:.5,head:{style:'none'},liveHair:null},PL={uniforms:{uMove:{value:new THREE.Vector4()}}},H={root:r.parent,bones:r.bones,skeleton:r.skeleton,body:r.body,S,poseData:()=>ANAT[S.pose],frames:()=>({Yax:r.frames.Yax}),slotMesh:()=>null,measure:{version:1},portrait:{tier:'Low'}};
 const e=new THREE.Euler();H.setBoneEuler=(b,x,y,z)=>{const i=typeof b==='string'?boneIdx.get(b):r.bones.indexOf(b);if(i==null||i<0)return;r.frames.pq[i].setFromEuler(e.set(x,y,z,'XYZ'));r.frames.setBoneQ(i);};
 H.hands=(h,hR,add=0)=>{applyHand(n=>r.Hd[boneIdx.get(n)],H.setBoneEuler,'L',h,add);applyHand(n=>r.Hd[boneIdx.get(n)],H.setBoneEuler,'R',hR||h,add);};
 H.pose=n=>{S.pose=n;applyPose(r,n);};H.expr=exprFn(S,r.body,new Map(),null,PL,clamp);H.pose('Normal');return {H,PL};}
function localGeometry(body){const a=body.geometry.attributes.position.array,out=a.slice(),m=body.geometry.morphAttributes.position,inf=body.morphTargetInfluences;for(let k=0;k<m.length;k++)if(inf[k])for(let i=0;i<a.length;i++)out[i]+=m[k].array[i]*inf[k];return out;}
function distance(a,b,eligible){let max=0,sum=0,num=0,over1=0;for(let i=0;i<a.length;i+=3){if(eligible&&!eligible.has(i/3))continue;const d=Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]);if(d>max)max=d;sum+=d*d;num++;if(d>.001)over1++;}return {maxMm:mm(max),rmsMm:mm(Math.sqrt(sum/num)),over1mm:over1,n:num};}
const snap=(H,PL)=>({saved:structuredClone(H.S.expr),influences:Object.fromEntries(man.expr.map(n=>[n,H.body.morphTargetInfluences[H.body.morphTargetDictionary[n]]]).filter(([k,v])=>v>.00001)),crease:PL.uniforms.uMove.value.toArray()});
for(const st of states){const r=buildRig(st);await exprMaker(THREE,man,vmap,n=>Promise.resolve(cache.get(n)),r.body.geometry,r.body,[]);
const result={};
for(const name of ['Neutral','Smile','Frown','Surprise','Kiss','Smirk']){
 const {H,PL}=fakeHuman(r),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera();scene.add(H.root);cam.position.set(0,1.65,2.2);const view=createPreview(H,scene,cam,null,null,false);
 H.S.expr={...EXPRESSIONS[name]};H.expr();const author=snap(H,PL),A=localGeometry(H.body),neutral=H.body.geometry.attributes.position.array;const eligible=new Set();for(let i=0;i<A.length;i+=3)if(Math.hypot(A[i]-neutral[i],A[i+1]-neutral[i+1],A[i+2]-neutral[i+2])>.00001)eligible.add(i/3);
 const authorDisplacement=distance(A,neutral,eligible.size?eligible:null);
 view.tick(16.667,true,'Low',false);const living=snap(H,PL),L=localGeometry(H.body);
 const firstDifference=distance(L,A,eligible.size?eligible:null),firstVsNeutral=distance(L,neutral,eligible.size?eligible:null);
 // Diagnostic only: preserve authored channels, accept live channels only if not explicitly authored. No conflict policy claimed.
 const saved=H.S.expr;H.S.expr={...living.influences,...saved};H.expr();const composed=snap(H,PL),composedDifference=distance(localGeometry(H.body),A,eligible.size?eligible:null);H.S.expr=saved;
 H.S.expr={...EXPRESSIONS[name]};H.expr();const reselect=snap(H,PL);view.tick(33.334,true,'Low',false);const nextLiving=snap(H,PL);
 view.tick(50.001,false,'Low',false);const still=snap(H,PL),stillDifference=distance(localGeometry(H.body),A,eligible.size?eligible:null);view.dispose();scene.remove(H.root);
 result[name]={author,authorDisplacement,living,firstDifference,firstVsNeutral,composed,composedDifference,reselect,nextLiving,still,stillDifference};
}
rows.push({id:st.id,expressions:result});}
console.log(JSON.stringify({sources:Object.fromEntries(['src/human.js','src/figure.js','src/hx/creator-preview.js','src/hx/face.js','src/hx/gaze.js','src/hx/living.js','src/hx/physiology.js','src/hx/riglogic-face.js'].map(f=>[f,sha(read(f))])),manifest:sha(manBytes),packed:sha(binBytes),blobs,rows},null,2));
`;
await import('data:text/javascript;base64,'+Buffer.from(p+tail).toString('base64'));
