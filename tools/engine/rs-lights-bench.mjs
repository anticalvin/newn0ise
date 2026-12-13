// Clustered lights: GPU ms of the Rust renderer from the Long Street camera with N synthetic neon/shop lights along the street, plus a screenshot at 150 lights.
//   node tools/engine/rs-lights-bench.mjs [label=rs-lights-bench]
import {withPage} from './page.mjs';import fs from 'node:fs';import {join} from 'node:path';
const label=process.argv[2]||'rs-lights-bench',out=join(import.meta.dirname,'../../docs/bench',label);fs.mkdirSync(out,{recursive:true});
const SETUP=n=>`(async()=>{const a=n0.app;await new Promise(r=>setTimeout(r,4000));const R=await (await fetch('data/world/za/capetown/bench-route.json')).json(),p=R.pts[40],q2=R.pts[41];
 a.geo.exec({cmd:'world.goto',x:p[0],z:p[1]},a.core);for(let i=0;i<200&&!(a.geo.ready&&i>20);i++)await new Promise(r=>setTimeout(r,250));
 a.geo.walker.yaw=Math.atan2(q2[0]-p[0],q2[1]-p[1]);a.geo.walker.x=p[0];a.geo.walker.z=p[1];a.cam.yaw=a.geo.walker.yaw+Math.PI;a.cam.pitch=0.16;await new Promise(r=>setTimeout(r,6000));
 n0.exec({cmd:'environment.set',time:18.04});a.weather.rain=a.weather.target=1;a.weather.wet=1;
 const cam=a.camera.position,pal=[[1,.2,.55],[.15,.8,1],[1,.7,.25],[1,.9,.7],[.5,.35,1]],ex=[];let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const yw=a.geo.walker.yaw,fx=Math.sin(yw),fz=Math.cos(yw),nx=-fz,nz=fx;   // street direction from the walker's heading; lights are placed relative to the camera in world space
 for(let i=0;i<${n};i++){const d=4+rnd()*150,side=rnd()<.5?-1:1,off=side*(5+rnd()*4),c=pal[Math.floor(rnd()*5)];
  ex.push([cam.x-fx*0+fx*d+nx*off,cam.y-3+1+rnd()*3,cam.z+fz*d+nz*off,13,c[0]*9,c[1]*9,c[2]*9])}
 a.rs.extra=ex;await new Promise(r=>setTimeout(r,3000));const xs=[];for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,250));const q=a.rs.info();if(q.gpuMs!=null)xs.push(q.gpuMs)}xs.sort((x,y)=>x-y);
 const i=a.rs.info();return {lights:i.lights,p50:xs[xs.length>>1],p90:xs[Math.floor(xs.length*.9)],drawCalls:i.drawCalls}})()`;
const res={};for(const n of [0,150,600,1000]){await withPage('/core.html?start=world&rs=render',{flags:['--enable-unsafe-webgpu','--ignore-gpu-blocklist'],size:[1280,720],mobile:false},async(ev,send)=>{
  res['lights='+n]=await ev(SETUP(n)).catch(e=>({error:String(e.message)}));if(n===150){const shot=await send('Page.captureScreenshot',{format:'png'});if(shot&&shot.data)fs.writeFileSync(join(out,'longstreet-150-lights.png'),Buffer.from(shot.data,'base64'));}
  if(n===0){const shot=await send('Page.captureScreenshot',{format:'png'});if(shot&&shot.data)fs.writeFileSync(join(out,'longstreet-0-lights.png'),Buffer.from(shot.data,'base64'));}});console.log(n,JSON.stringify(res['lights='+n]));}
fs.writeFileSync(join(out,'info.json'),JSON.stringify(res,null,1)+'\n');
