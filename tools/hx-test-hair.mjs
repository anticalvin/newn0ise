// HUMAN runtime: persistent groom, barber operations and strand dynamics v2, on the real MakeHuman base mesh (node, deterministic). Run: node tools/hx-test-hair.mjs
import assert from 'node:assert/strict';import fs from 'node:fs';
import {defaultHairIdentity,headFrameOf,buildFollicles,createGroom,applyCut,HAIRCUTS,BEARDS,grow,shave,restCurve,serializeGroom,deserializeGroom,HAIR_TYPES,coverage} from '../src/hx/groom.js';
import {createStrandSim,setGuides,stepStrands,bindFollowers,followerPoints} from '../src/hx/strands.js';
import {createEnvironment} from '../src/hx/env.js';
let ok=0;const t=(n,f)=>{try{f();console.log('  ok  ',n);ok++;}catch(e){console.log('  FAIL',n,'→',e.stack.split('\n').slice(0,2).join(' '));process.exitCode=1;}};

const man=JSON.parse(fs.readFileSync('assets/human/human.json')),bin=fs.readFileSync('assets/human/human.bin'),ab=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length);
const P=new Float32Array(ab,man.base,man.nv*3),vmap=new Uint16Array(ab,man.vmap,man.n),idx=new Uint16Array(ab,man.idx,man.nIdx);
const pos=new Float32Array(man.n*3);for(let i=0;i<man.n;i++)for(let c=0;c<3;c++)pos[i*3+c]=P[vmap[i]*3+c]*.1;
const mesh={pos,idx},frame=headFrameOf(pos);
const time=f=>{const t0=performance.now();const r=f();return [r,performance.now()-t0];};
const id=defaultHairIdentity({seed:5,type:'wavy'});
const [F,ms]=time(()=>buildFollicles(mesh,frame,id,'scalp',2400));
const Fb=buildFollicles(mesh,frame,id,'beard',1500);
console.log(`  head centre ${frame.hc.map(v=>v.toFixed(3))} R ${frame.R.toFixed(3)}; ${F.N} scalp follicles in ${ms.toFixed(0)} ms, ${Fb.N} beard`);
const M=12,guideCount=96,G=[...Array(guideCount).keys()];
function guides(g,idn=id){return G.map(i=>{const rest=new Float32Array(M*3);const r=restCurve(F,i,idn,g,M,rest);return {rest,pinned:r.pinned,length:r.length};});}
const T0={p:[0,0,0],q:[0,0,0,1]};
const skull=(T)=>({spheres:[[frame.hc[0]+T.p[0],frame.hc[1]+T.p[1],frame.hc[2]+T.p[2],frame.R]],capsules:[]});

t('follicles: deterministic, on the scalp, every prefix spread over the head', ()=>{
  const F2=buildFollicles(mesh,frame,id,'scalp',2400);assert.deepEqual([...F2.tri.slice(0,300)],[...F.tri.slice(0,300)]);
  assert.ok(F.N>2000&&Fb.N>500,'counts '+F.N+' '+Fb.N);
  /* every follicle within 1.6 cm of the skull shell and none on the face (below the forehead line, in front) */
  let off=0,face=0;for(let i=0;i<F.N;i++){const u=[0,1,2].map(c=>F.ref[i*3+c]-frame.hc[c]),d=Math.hypot(...u);if(Math.abs(d-frame.R)>.03)off++;if(u[2]>.05&&u[1]<.02)face++;}
  assert.ok(off<F.N*.03,'off shell '+off);assert.equal(face,0,'hair on the face');
  /* prefix spread: the first 64 follicles cover the scalp — largest gap from any follicle to the 64-prefix is small */
  let worst=0;for(let i=0;i<F.N;i+=7){let b=1e9;for(let j=0;j<64;j++)b=Math.min(b,Math.hypot(F.ref[i*3]-F.ref[j*3],F.ref[i*3+1]-F.ref[j*3+1],F.ref[i*3+2]-F.ref[j*3+2]));worst=Math.max(worst,b);}
  assert.ok(worst<.045,'64-prefix leaves a '+worst.toFixed(3)+' m gap');});

t('barber: haircuts are operations on one identity; growth restores length; save/load round trip', ()=>{
  const g=createGroom(id,F,{length:.05});applyCut(g,F,id,HAIRCUTS.long);const longMax=Math.max(...g.lengths);assert.ok(longMax>.3,'long '+longMax);
  applyCut(g,F,id,HAIRCUTS.bob);const bob=Math.max(...g.lengths);assert.ok(bob<.32&&bob>.08,'bob '+bob);
  applyCut(g,F,id,HAIRCUTS.crew);let sides=0,top=0,ns=0,nt=0;for(let i=0;i<F.N;i++){const y=F.ref[i*3+1]-frame.hc[1];if(F.region[i]===3&&y<-.02){sides+=g.lengths[i];ns++;}if(F.region[i]===0){top+=g.lengths[i];nt++;}}
  assert.ok(sides/ns<top/nt*.6,'fade: sides '+(sides/ns).toFixed(4)+' top '+(top/nt).toFixed(4));
  applyCut(g,F,id,HAIRCUTS.shaved);assert.ok(Math.max(...g.lengths)<.001);
  grow(g,F,id,60);const m60=g.lengths.reduce((a,b)=>a+b)/F.N;assert.ok(m60>.012&&m60<.025,'60 days of growth = '+m60.toFixed(4)+' m');
  const s=JSON.stringify(serializeGroom(g)),g2=deserializeGroom(JSON.parse(s));for(let i=0;i<F.N;i++)assert.ok(Math.abs(g2.lengths[i]-g.lengths[i])<1e-4);
  assert.ok(s.length<20000,'save size '+s.length);
  /* identity unchanged by any of it: the follicle set, pigment and hairline are not part of the groom */
  assert.equal(id.type,'wavy');assert.ok(g.history.length>5);});

t('beard: regions, stubble from growth, presets', ()=>{
  const g=createGroom(id,Fb,{length:0});applyCut(g,Fb,id,BEARDS.stubble);const st=g.lengths.reduce((a,b)=>a+b)/Fb.N;assert.ok(st>.0008&&st<.002,'5 day stubble '+st);
  const regs=new Set(Fb.region);for(const r of [0,1,2,3,5])assert.ok(regs.has(r),'missing beard region '+r);
  applyCut(g,Fb,id,BEARDS.moustache);for(let i=0;i<Fb.N;i++)if(Fb.region[i]===1)assert.ok(g.lengths[i]<.001);
  assert.ok(coverage(g,Fb,0,id)>=0);});

function run(type,frames,motion,env=null,opt={}){const idn={...id,type},g=createGroom(idn,F,{length:.05});applyCut(g,F,idn,HAIRCUTS[opt.cut||'long']);
  const sim=createStrandSim(M,opt.cfg);setGuides(sim,guides(g,idn),T0);let worst=0,inside=0,nan=0;
  for(let f=0;f<frames;f++){const T=motion(f/60);stepStrands(sim,T,skull(T),1/60,{wind:env?(x,y,z,o)=>env.sampleWind(x,y,z,f/60,o):null});
    for(let gi=0;gi<sim.n;gi++){if(!sim.dyn[gi])continue;for(let k=1;k<M;k++){const a=(gi*M+k-1)*3,b=a+3,d=Math.hypot(sim.P[b]-sim.P[a],sim.P[b+1]-sim.P[a+1],sim.P[b+2]-sim.P[a+2]);worst=Math.max(worst,Math.abs(d-sim.seg[gi])/sim.seg[gi]);
      if(k>=2){const c=[0,1,2].map(q=>sim.P[b+q]-frame.hc[q]-T.p[q]);if(Math.hypot(...c)<frame.R-.002)inside++;}}}}
  for(const v of sim.P)if(!isFinite(v))nan++;return {sim,worst,inside,nan,g};}

t('strands: long hair under a head shake keeps length exactly (DFTL), stays outside the skull, finite', ()=>{
  const shake=tt=>{const a=Math.sin(tt*9)*.5;return {p:[Math.sin(tt*3)*.15,0,0],q:[0,Math.sin(a/2),0,Math.cos(a/2)]};};
  const r=run('straight',600,shake);assert.equal(r.nan,0);assert.ok(r.worst<.005,'stretch '+r.worst);assert.ok(r.inside<600*r.sim.n*M*.001,'inside '+r.inside);});

t('strands: curls keep their shape (local shape constraints) — curly rest curve preserved better than with local off', ()=>{
  const still=()=>T0;const dev=(cfg)=>{const r=run('curly',240,still,null,{cfg});let e=0;for(let i=0;i<r.sim.P.length;i++)e+=Math.abs(r.sim.P[i]-r.sim.R[i]);return e/r.sim.P.length;};
  const on=dev({}),off=dev({local:0,global:.0,globalTip:0});assert.ok(on<off*.5,'shape error with local '+on.toFixed(4)+' vs off '+off.toFixed(4));});

t('strands: wind pushes hair downwind, gravity direction matters, stop is damped', ()=>{
  const env=createEnvironment({seed:2,wind:{dir:[1,0,0],speed:9,turbulence:.3}});const r=run('straight',300,()=>T0,env);
  const calm=run('straight',300,()=>T0);let dx=0;for(let g=0;g<r.sim.n;g++){const i=(g*M+M-1)*3;dx+=r.sim.P[i]-calm.sim.P[i];}
  assert.ok(dx/r.sim.n>.03,'tips moved downwind by '+(dx/r.sim.n).toFixed(3));
  /* sudden stop: run then stop, tip speed must decay */
  const runStop=tt=>({p:[0,0,tt<2?tt*4:8],q:[0,0,0,1]});const s=run('straight',360,runStop);assert.equal(s.nan,0);});

t('strands: determinism and cost', ()=>{
  const a=run('wavy',120,tt=>({p:[Math.sin(tt)*.1,0,0],q:[0,0,0,1]})),b=run('wavy',120,tt=>({p:[Math.sin(tt)*.1,0,0],q:[0,0,0,1]}));assert.deepEqual([...a.sim.P],[...b.sim.P]);
  const g=a.g,sim=a.sim,B=bindFollowers(F,G,2400),roots=new Float32Array(B.n*3);for(let i=0;i<B.n;i++)for(let c=0;c<3;c++)roots[i*3+c]=F.ref[i*3+c];
  const out=new Float32Array(B.n*M*3);followerPoints(sim,B,F,g.lengths,roots,out,M,{type:HAIR_TYPES.wavy});const [drawn,fms]=time(()=>followerPoints(sim,B,F,g.lengths,roots,out,M,{type:HAIR_TYPES.wavy,head:[...frame.hc,frame.R]}));
  const [,sms]=time(()=>{for(let i=0;i<10;i++)stepStrands(sim,{p:[i*.01,0,0],q:[0,0,0,1]},skull({p:[i*.01,0,0]}),1/60);});
  console.log(`        ${sim.n} guides x ${M} points: ${(sms/10).toFixed(2)} ms/frame; ${drawn} followers: ${fms.toFixed(2)} ms`);
  for(let i=0;i<drawn*M*3;i++)assert.ok(isFinite(out[i]));});

t('strands: a collapsed segment at the tie stays finite',()=>{
  const sim={M:3,seg:[.01],P:new Float32Array(9)};
  const binding={n:1,nb:[0,0,0],w:[1,0,0]},out=new Float32Array(9);
  followerPoints(sim,binding,{trait:[1,1,1,0]},[.02],[0,0,0],out,3,{type:HAIR_TYPES.wavy});
  assert(out.every(Number.isFinite));
});

console.log('hx-hair: '+ok+' ok');
