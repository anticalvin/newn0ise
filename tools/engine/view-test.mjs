// Real-Chrome (real GPU) test of the Rust WebGPU view: turns it on, checks it drew pixels, collects draw calls and GPU time, saves a screenshot.
//   node tools/engine/view-test.mjs [out.png]
import {withPage} from './page.mjs';import fs from 'node:fs';
const out=process.argv[2]||'docs/engine/rust-view.png';
const r=await withPage('/core.html?start=coast',{flags:['--enable-unsafe-webgpu'],mobile:false,size:[1280,800]},async(ev,send)=>{
  await new Promise(r=>setTimeout(r,2500));
  const on=await ev(`(async()=>JSON.stringify(await n0.exec({cmd:'renderer.preview',on:true})))()`);
  await new Promise(r=>setTimeout(r,2500));
  const info=await ev(`JSON.stringify(n0.rust.viewInfo())`);
  const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out,Buffer.from(shot.data,'base64'));
  // frame cost with the view on, measured over 4 s of the real page
  const f=await ev(`(async()=>{const fr=[];let l=performance.now();await new Promise(res=>{const t0=l;const f=n=>{fr.push(n-l);l=n;if(n-t0<4000)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});fr.shift();const a=[...fr].sort((x,y)=>x-y),p=q=>a[Math.min(a.length-1,Math.round((a.length-1)*q))];return JSON.stringify({n:a.length,medianMs:+p(.5).toFixed(2),p95Ms:+p(.95).toFixed(2),p99Ms:+p(.99).toFixed(2)})})()`);
  const off=await ev(`JSON.stringify(n0.exec({cmd:'renderer.preview',on:false}))`);
  return {on:JSON.parse(on),info:JSON.parse(info),framesWithView:JSON.parse(f),off:JSON.parse(off)};});
console.log(JSON.stringify(r,null,1));
if(!r.on.ok||!r.info.on||!(r.info.frames>10)||r.info.drawCalls!==3){console.error('view-test: FAIL');process.exit(1);}console.log('view-test: ok ->',out);
