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
for(const gender of [1,0])for(const years of [25,45,65]){const S=normal(gender,years);states.push({id:(gender?'male':'female')+'-'+years,S,years,W:weights(S)});}const needed=[...new Set(states.flatMap(s=>[...s.W.keys()]))].sort();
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

const {REGIONS,createBodySculpt}=await import(pathToFileURL(path.join(root,'src/bodysculpt.js')).href);
globalThis.localStorage={getItem:()=>null};
const rs=Object.entries(REGIONS).filter(([r])=>r!=='Anatomy');
const unknown=rs.flatMap(([reg,rows])=>rows.filter(([l,id])=>!id.startsWith('sh/')&&!man.detail.some(d=>d.id===id)).map(([label,id])=>({reg,label,id,fixed:id.replace(/-decr-incr$/,'')})));
const key=W=>JSON.stringify([...W].sort());
const hash=P=>createHash('sha256').update(Buffer.from(P.buffer,P.byteOffset,P.byteLength)).digest('hex');
const el=()=>({append(){},appendChild(){},addEventListener(){},isConnected:true});const noop=()=>{};
function panels(g,fixed){
 const H={S:normal(g,45),man,apply:async()=>{},isNude:()=>false};const calls={};
 const ui=createBodySculpt({H,THREE,slider:(p,l,get,set,min,max)=>{calls[l]=[min,max];},head:noop,chips:noop,el,touch:noop,save:noop,bump:noop,toast:noop,rerender:noop});
 ui.state.meas={height:170,chest:90,waist:75,hip:90,whr:.83,shoulder:40};
 const out={};for(const [r,rows] of rs){const backup=rows.map(x=>x[1]);if(fixed)for(const item of unknown.filter(a=>a.reg===r))rows.find(x=>x[0]===item.label)[1]=item.fixed;
 ui.state.region=r;ui.panel(el());out[r]=Object.fromEntries(Object.entries(calls));for(const k of Object.keys(calls))delete calls[k];rows.forEach((v,i)=>v[1]=backup[i]);}return out;
}
const matrix=[1,0].map(g=>({g,old:panels(g,false),diagnostic:panels(g,true)}));
assert.equal(unknown.length,6);let cases=0,fix=0;const records=[];
for(const u of unknown){const d=man.detail.find(d=>d.id===u.fixed);assert.ok(d?.bi);
 const ui=matrix.map(m=>{assert.equal(m.old[u.reg][u.label],undefined);assert.deepEqual(m.diagnostic[u.reg][u.label],[-1,1]);return {g:m.g,old:null,diagnostic:m.diagnostic[u.reg][u.label]};});
 const files=d.files.map(([f,sg])=>({f,sg,vertices:man.targets[f].k}));
 for(const st of states)for(const value of [-.8,0,.8]){const old=weights({...st.S,detail:{[u.id]:value}});const fixed=weights({...st.S,detail:{[u.fixed]:value}});
 assert.equal(key(old),key(st.W));assert.equal(hash(compose(old)),hash(compose(st.W)));cases++;
 const changed=[...fixed].filter(([n,v])=>st.W.get(n)!==v);
 if(value){assert.deepEqual(changed,[[d.files.find(([,sg])=>sg===Math.sign(value))[0],.8]]);fix++;}else assert.equal(changed.length,0);}
 records.push({...u,ui,files});
}
const control=[];for(const st of states)for(const value of [-.8,.8]){const W=weights({...st.S,detail:{'ears/ear-trans-down-up':value}});const changed=[...W].filter(([n,v])=>st.W.get(n)!==v);assert.equal(changed.length,2);
 for(const [n] of changed){const b=asset('t/'+n.replaceAll('/','~')+'.bin');const B=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);const k=man.targets[n].k,k2=k+k%2;cache.set(n,{k,ia:new Uint16Array(B,0,k),da:new Int16Array(B,k2*2,k*3)});}
 const a=compose(W),b=compose(st.W);let max=0;for(let i=0;i<a.length;i++)max=Math.max(max,Math.abs(a[i]-b[i])*.1);assert.ok(max>0);control.push({fixture:st.id,value,maxMm:Math.round(max*1e6)/1000});}
console.log(JSON.stringify({source:{human:sha(read('src/human.js')),bodySculpt:sha(read('src/bodysculpt.js')),manifest:sha(manBytes),bin:sha(binBytes)},cases,fix,records,control}));
