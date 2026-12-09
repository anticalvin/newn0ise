// Sand probe: opens Core in headless Chrome and runs a script body in the page. Screenshots: call `await __shot('name')` from the body (saved to SAND_OUT).
//   SAND_OUT=/some/dir node tools/sand-probe.mjs script.js
import {withPage} from './engine/page.mjs';import fs from 'node:fs';
const body=fs.readFileSync(process.argv[2],'utf8'),out=process.env.SAND_OUT||'.';fs.mkdirSync(out,{recursive:true});
await withPage('/core.html?start=blank',{flags:['--ignore-gpu-blocklist','--use-angle=metal'],size:[1280,720],mobile:false},async(ev,send)=>{
  const poll=async(n)=>{const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+n+'.png',Buffer.from(s.data,'base64'));};
  // the page body asks for shots by pushing names to window.__q; we drain it while the body runs
  let done=false;const run=ev('(async()=>{window.__q=[];'+body+'})()').then(r=>{done=true;return r;});
  while(!done){const q=await ev('window.__q.splice(0)');for(const n of q)await poll(n);await new Promise(r=>setTimeout(r,60));}
  const r=await run;console.log(typeof r==='string'?r:JSON.stringify(r));
});
