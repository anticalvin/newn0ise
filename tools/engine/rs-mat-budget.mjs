// GPU ms of the Rust renderer from the Long Street camera at each material level (?rsmat=0..3): median and p90 of 40 samples, 250 ms apart.
//   node tools/engine/rs-mat-budget.mjs [out.json]   (a loaded machine makes these noisy: run twice and compare)
import {withPage} from './page.mjs';import fs from 'node:fs';
const SETUP=`(async()=>{const a=n0.app;await new Promise(r=>setTimeout(r,4000));const R=await (await fetch('data/world/za/capetown/bench-route.json')).json(),p=R.pts[40],q2=R.pts[41];
 a.geo.exec({cmd:'world.goto',x:p[0],z:p[1]},a.core);for(let i=0;i<200&&!(a.geo.ready&&i>20);i++)await new Promise(r=>setTimeout(r,250));
 a.geo.walker.yaw=Math.atan2(q2[0]-p[0],q2[1]-p[1]);a.geo.walker.x=p[0];a.geo.walker.z=p[1];a.cam.yaw=a.geo.walker.yaw+Math.PI;a.cam.pitch=0.16;await new Promise(r=>setTimeout(r,6000));
 n0.exec({cmd:'environment.set',time:18.04});a.weather.rain=a.weather.target=1;a.weather.wet=1;await new Promise(r=>setTimeout(r,3000));
 const xs=[];for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,250));const s=a.rs.info();if(s.gpuMs!=null)xs.push(s.gpuMs)}xs.sort((x,y)=>x-y);
 const i=a.rs.info();return {n:xs.length,p50:xs[xs.length>>1],p90:xs[Math.floor(xs.length*0.9)],drawCalls:i.drawCalls,maps:a.rs.maps,matQ:a.rs.matQ}})()`;
const out={};for(const q of [0,1,2,3]){await withPage('/core.html?start=world&rs=render&rsmat='+q,{flags:['--enable-unsafe-webgpu','--ignore-gpu-blocklist'],size:[1280,720],mobile:false},async ev=>{out['rsmat='+q]=await ev(SETUP).catch(e=>({error:String(e.message)}));});console.log('rsmat='+q,JSON.stringify(out['rsmat='+q]));}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)+'\n');
