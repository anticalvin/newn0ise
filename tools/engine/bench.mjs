// Engine benchmark in real Chrome (default flags: the machine's GPU, not software GL). JS fallback vs Rust kernels on the same inputs.
//   node tools/engine/bench.mjs [--json out.json]
// Numbers are for the machine and browser that ran this; they are not phone numbers.
import {withPage} from './page.mjs';import fs from 'node:fs';
const flags=['--enable-unsafe-webgpu','--enable-precise-memory-info','--js-flags=--expose-gc'];
const BODY=`(async()=>{
const R=n0.rust,T=n0.app.terrain,G=n0.app.grass,wait=ms=>new Promise(r=>setTimeout(r,ms));
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},p=(a,q)=>{a=[...a].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.round((a.length-1)*q))]};
const time=(fn,n)=>{const ts=[];for(let i=0;i<n;i++){const t=performance.now();fn();ts.push(performance.now()-t);}return +med(ts).toFixed(3)};
const out={env:{ua:navigator.userAgent,cores:navigator.hardwareConcurrency,gpuApi:!!navigator.gpu,info:R.info()}};
await wait(3000);
// frame times over 6 s of the real running page (Rust on, then the same page with Rust off is measured by a second run)
const frames=[];let last=performance.now();await new Promise(res=>{const t0=last;const f=n=>{frames.push(n-last);last=n;if(n-t0<6000)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});
frames.shift();out.frames={n:frames.length,avgMs:+(frames.reduce((a,b)=>a+b)/frames.length).toFixed(2),medianMs:+med(frames).toFixed(2),p95Ms:+p(frames,.95).toFixed(2),p99Ms:+p(frames,.99).toFixed(2),maxMs:+Math.max(...frames).toFixed(2),rustRing:R.summary()};
out.gen={};for(const pr of ['coast','blank','city','desert','highlands']){
  const was=R.ok;R.ok=true;const rs=time(()=>T.generate(101,pr),15);R.ok=false;const js=time(()=>T.generate(101,pr),15);R.ok=was;out.gen[pr]={jsMs:js,rustMs:rs,x:+(js/rs).toFixed(1)};}
T.generate(101,'coast');
R.ok=true;G.scatter(101,T);const rsc=time(()=>G.scatter(101,T),20),n=G.mesh.count;R.ok=false;const jsc=time(()=>G.scatter(101,T),20);R.ok=true;
out.scatter={instances:n,jsMs:jsc,rustMs:rsc,x:+(jsc/rsc).toFixed(1)};
const heapPer=(ok)=>{R.ok=ok;gc();const a=performance.memory.usedJSHeapSize;for(let i=0;i<20;i++)G.scatter(101,T);const b=performance.memory.usedJSHeapSize;R.ok=true;return Math.round((b-a)/20/1024)};
out.scatter.jsHeapKBPerCall=heapPer(false);out.scatter.rustHeapKBPerCall=heapPer(true);
n0.exec({cmd:'terrain.stroke',tool:'raise',center:[-30,20],radius:20,strength:0.9,duration:1});
R.ok=true;const pr=time(()=>{R.deltaEncode(T.h,T.base)},40);R.ok=false;const pj=time(()=>{const idx=[];for(let i=0;i<T.h.length;i++)if(Math.abs(T.h[i]-T.base[i])>1e-3)idx.push(i);const iu=Uint32Array.from(idx),vu=Float32Array.from(idx,i=>T.h[i]);},40);R.ok=true;
out.pack={jsMs:pj,rustMs:pr,x:+(pj/pr).toFixed(1)};
out.erode={};const base=T.h.slice();
for(const it of [30,100,400]){
  T.h.set(base);R.ok=false;const t1=performance.now();T.erode(it,0.3);const js=performance.now()-t1;R.ok=true;
  T.h.set(base);const t2=performance.now();R.erodeCpu(T.h,it,0.3);const cpu=performance.now()-t2;const cpuH=T.h.slice();
  let gpu=null,gpuMs=null,maxd=null;if(R.gpuState==='ready'){await R.erodeGpu(T.h.slice(),2,0.3);const ws=[];let gms=null;for(let k=0;k<5;k++){T.h.set(base);const r=await R.erodeGpu(T.h,it,0.3);ws.push(r.ms);gms=r.gpuMs;}gpu=+med(ws).toFixed(2);gpuMs=gms;maxd=0;for(let i=0;i<T.h.length;i++)maxd=Math.max(maxd,Math.abs(T.h[i]-cpuH[i]));}
  out.erode[it]={jsMs:+js.toFixed(2),rustCpuMs:+cpu.toFixed(2),gpuWallMs:gpu,gpuDeviceMs:gpuMs,gpuVsCpuMaxDiff:maxd};}
out.engine=R.info();return JSON.stringify(out);})()`;
const run=async url=>JSON.parse(await withPage(url,{flags,mobile:false,size:[1280,800]},ev=>ev(BODY)));
const rustRun=await run('/core.html?start=coast');
const jsFrames=await withPage('/core.html?start=coast&rust=0',{flags,mobile:false,size:[1280,800]},async ev=>JSON.parse(await ev(`(async()=>{await new Promise(r=>setTimeout(r,3000));const frames=[];let last=performance.now();await new Promise(res=>{const t0=last;const f=n=>{frames.push(n-last);last=n;if(n-t0<6000)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});frames.shift();const a=[...frames].sort((x,y)=>x-y),p=q=>a[Math.min(a.length-1,Math.round((a.length-1)*q))];return JSON.stringify({n:a.length,avgMs:+(frames.reduce((x,y)=>x+y)/a.length).toFixed(2),medianMs:+p(.5).toFixed(2),p95Ms:+p(.95).toFixed(2),p99Ms:+p(.99).toFixed(2),maxMs:+a[a.length-1].toFixed(2)})})()`)));
const res={...rustRun,framesJsFallback:jsFrames};console.log(JSON.stringify(res,null,1));
const j=process.argv.indexOf('--json');if(j>0)fs.writeFileSync(process.argv[j+1],JSON.stringify(res,null,1));
