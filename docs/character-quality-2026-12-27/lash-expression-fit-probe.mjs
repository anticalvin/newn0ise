import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),assets=path.resolve(process.argv[3]||root+'/assets/human'),extra=path.resolve(process.argv[4]||assets);
const req=createRequire(path.join(root,'package.json')),THREE=await import(pathToFileURL(req.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),read=f=>fs.readFileSync(path.join(root,f)),assetBlobs={},asset=f=>{const b=fs.readFileSync(fs.existsSync(path.join(assets,f))?path.join(assets,f):path.join(extra,f));assetBlobs[f]=sha(b);return b;},src=read('src/human.js').toString(),man=JSON.parse(asset('human.json')),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),bin=ab(asset('human.bin')),baseP=new Float32Array(bin,man.base,man.nv*3),vmap=new Uint16Array(bin,man.vmap,man.n),idx=new Uint16Array(bin,man.idx,man.nIdx);
const between=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i,a);return src.slice(i,j);},line=a=>{const i=src.indexOf(a);assert(i>=0);return src.slice(i,src.indexOf('\n',i));};
new Function('man',between('  for(const d of [...man.detail])','  /* face identity recipes'))(man);
const ageW=new Function(line('const ageW=')+';return ageW;')(),triW=new Function(line('const triW=')+';return triW;')(),fromYears=new Function(line('export const ageFromYears=').replace('export ','')+';return ageFromYears;')();
const weights=new Function('man','ageW','triW','isNude',between('  function weights(S=SS)','  /* ---- skeleton, mesh and skin ---- */')+';return weights;')(man,ageW,triW,()=>false);
const normal=(gender,years)=>({base:gender?'male':'female',gender,age:fromYears(years),height:.5,prop:.5,muscle:.5,weight:.5,nude:false,race:{african:1/3,asian:1/3,caucasian:1/3},detail:{},anat:0,asym:0,seed:1,ident:null,identK:1});
const states=[];for(const g of [1,0])for(const y of [25,45,65])states.push({id:g+'-neutral-'+y,S:normal(g,y)});
for(const g of [1,0])for(const side of ['L','R']){const S=normal(g,45);S.detail['eyes/eye-scale-decr-incr@'+side]=.8;states.push({id:g+'-large-'+side,S});}for(const s of states)s.W=weights(s.S);
const exprDefs=['eye-left-closure','eye-right-closure'],full=exprDefs.map(n=>'expression/units/caucasian/'+n),needed=[...new Set([...states.flatMap(s=>[...s.W.keys()]),...full])].sort(),cache=new Map();
for(const n of needed){const p='t/'+n.replaceAll('/','~')+'.bin',b=ab(asset(p)),k=man.targets[n].k,k2=k+k%2;cache.set(n,{k,ia:new Uint16Array(b,0,k),da:new Int16Array(b,k2*2,k*3)});}
const compose=new Function('baseP','man','cache',line('  const compose=')+';return compose;')(baseP,man,cache);
const pm=JSON.parse(asset('a/eyelashes02.json')),a=ab(asset('a/eyelashes02.bin')),A={ia:new Uint16Array(a,pm.ia,pm.nv),ib:new Uint16Array(a,pm.ib,pm.nv),ic:new Uint16Array(a,pm.ic,pm.nv),w:new Float32Array(a,pm.w,pm.nv*3),off:new Float32Array(a,pm.off,pm.nv*3),pv:new Uint16Array(a,pm.pv,pm.n),idx:new Uint16Array(a,pm.idx,pm.tris)};
const proxy=between('  function proxyUpdate(p){','  /* A loose top hangs');
const morph=between('  function proxyMorphs(p){','  function expr()');
const exprT=full.map((n,i)=>({name:exprDefs[i],t:cache.get(n)}));
const nativeMorph=new Function('exprT','man','THREE',morph+';return proxyMorphs;')(exprT,man,THREE);
const dense=exprT.map(({t})=>{let a=new Float32Array(man.nv*3);for(let j=0;j<t.k;j++)for(let c=0;c<3;c++)a[t.ia[j]*3+c]=t.da[j*3+c]*man.sc*.1;return a;});
const round=x=>+x.toFixed(6),mm=x=>round(x*1000);
function generate(st){const P=compose(st.W);let mn=Infinity;for(let i=0;i<man.nvBody;i++)mn=Math.min(mn,P[i*3+1]);let yOff=-mn;let B=new Float32Array(man.n*3);for(let i=0;i<man.n;i++){let k=vmap[i]*3;B[i*3]=P[k]*.1;B[i*3+1]=(P[k+1]+yOff)*.1;B[i*3+2]=P[k+2]*.1;}
 function fit(length,raw=false){let S={...st.S,lashLen:length};let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pm.n*3),3));g.setIndex(new THREE.BufferAttribute(A.idx.slice(),1));let m=new THREE.Mesh(g,new THREE.MeshBasicMaterial()),p={id:'eyelashes02',pm,A,m,tmp:new Float32Array(pm.nv*3),bnd:null};let args=['P','yOff','S','geo','man','active','creaseJoints','slotOf','relaxOpenings','FITTED','clamp','THREE'];let body=raw?proxy.replace("if(pm.kind==='eyelashes'){","if(false){"):proxy;
 new Function(...args,body+';return proxyUpdate;')(P,yOff,S,{attributes:{position:{array:B}}},man,new Map(),()=>{},()=> 'lashes',()=>{},new Set(),(x,a,b)=>Math.max(a,Math.min(b,x)),THREE)(p);
 nativeMorph(p);return{pos:g.attributes.position.array.slice(),M:g.morphAttributes.position.map(x=>x.array.slice())};}
 const raw=fit(1,true),n=raw.pos;let y0=Infinity,y1=-Infinity,z1=-Infinity;for(let i=0;i<pm.n;i++){y0=Math.min(y0,n[3*i+1]);y1=Math.max(y1,n[3*i+1]);z1=Math.max(z1,n[3*i+2]);}
 const near=[];for(let i=0;i<man.n;i++){const y=B[3*i+1],z=B[3*i+2];if(y>y0-.004&&y<y1+.002&&z>z1-.045&&Math.abs(B[3*i])<.075)near.push(i);}
 const ownership=[];for(let i=0;i<pm.n;i++){let bd=Infinity,b=-1;for(let v of near){let d=0;for(let c=0;c<3;c++)d+=(B[v*3+c]-n[i*3+c])**2;if(d<bd){bd=d;b=v;}}ownership.push({b:bd<=4e-4?b:-1,lower:n[i*3+1]<(y0+y1)/2});}
 const rows=[];for(const k of [.25,.4,.5,1,1.4]){const v=fit(k),metrics=[];let mismatches=0;let adjusted=0,unchanged=0;
 for(let i=0;i<pm.n;i++){const {b,lower}=ownership[i],f=b<0?1:k*(lower?.5:1);if(b<0)unchanged++;else adjusted++;for(let c=0;c<3;c++){const j=i*3+c,expected=b<0?n[j]:B[b*3+c]+(n[j]-B[b*3+c])*f;assert(Math.abs(v.pos[j]-expected)<2e-7);}}
 for(const [expr,w] of [['left-blink',[1,0]],['right-blink',[0,1]],['both-blink',[1,1]],['neutral',[0,0]]]){let deltas=[];let cross=0,max=0,over1=0,over2=0;
 for(let i=0;i<pm.n;i++){let {b,lower}=ownership[i],f=b<0?1:k*(lower?.5:1);let d2=0;for(let c=0;c<3;c++){let j=i*3+c,D=v.M[0][j]*w[0]+v.M[1][j]*w[1],L=b<0?D:dense[0][vmap[b]*3+c]*w[0]+dense[1][vmap[b]*3+c]*w[1],expected=f*D+(1-f)*L;d2+=(D-expected)**2;}let d=Math.sqrt(d2);deltas.push(d);max=Math.max(max,d);if(d>.001)over1++;if(d>.002)over2++;}
 deltas.sort((a,b)=>a-b);metrics.push({expr,deltaMaxMm:mm(max),deltaP95Mm:mm(deltas[Math.floor(.95*(deltas.length-1))]),verticesOver1mm:over1,verticesOver2mm:over2});}
 rows.push({length:k,adjusted,unchanged,metrics});}
 return{id:st.id,sourceVertices:pm.n,near:near.length,rows};}
console.log(JSON.stringify({scope:'Exact native proxyUpdate lash rest fit and proxyMorphs on actual packed eyelash and adult body morph geometry. Fixed-nearest-anchor affine differential is an ownership diagnostic, not visible clipping or full animation/skin render. Synthetic adult faces; no user state.',sourceBlobs:{'src/human.js':sha(read('src/human.js'))},assetBlobs,fixtures:states.map(generate)},null,2));
