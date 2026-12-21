// Phase 0 baseline: runs the ?bench=1 flythrough on the open-world city and horde in Chrome (the machine's GPU, WebGPU enabled),
// saves numbers + same-camera screenshots to docs/bench/<label>/. Every later PR posts its numbers against this.
//   node tools/bench.mjs [label=baseline] [--seconds 20]
import {withPage} from './engine/page.mjs';import fs from 'node:fs';import {join} from 'node:path';
const args=process.argv.slice(2),ri=args.indexOf('--rs'),rsq=ri>=0?'&rs='+args[ri+1]:'',label=args.find(a=>!a.startsWith('--')&&!/^\d+$/.test(a)&&args[args.indexOf(a)-1]!=='--rs')||'baseline',si=args.indexOf('--seconds'),secs=si>=0?+args[si+1]:20;
const out=join(import.meta.dirname,'../docs/bench',label);fs.mkdirSync(out,{recursive:true});
const quality=args.includes('--quality');
const SCENES=quality?[['long-street','/core.html?start=world&route=long-street'],['horde','/core.html?start=horde&q=med&hero=0']]:args.includes('--street')?[['long-street','/core.html?start=world&route=long-street']]:[['open-world','/core.html?start=world'],['horde','/core.html?start=horde&q=med&hero=0']];   // --street: the street-following Long Street walk only
const res={label,date:new Date().toISOString(),seconds:secs,scenes:{}};
res.runScope='desktop browser, not physical iPhone';
res.cacheState='unverified';
for(const [name,url] of SCENES){
  await withPage(url+rsq+'&bench='+secs,{flags:['--enable-unsafe-webgpu','--enable-precise-memory-info','--ignore-gpu-blocklist'],size:[1280,720],mobile:false},async(ev,send)=>{
    for(let i=0;i<(secs+60)*2;i++){await new Promise(r=>setTimeout(r,500));const b=await ev('window.__bench&&!window.__bench.running?window.__bench:null').catch(()=>null);if(b){res.scenes[name]=b;break;}}
    const shot=await send('Page.captureScreenshot',{format:'png'});if(shot&&shot.data)fs.writeFileSync(join(out,name+'.png'),Buffer.from(shot.data,'base64'));
    if(!res.scenes[name])res.scenes[name]={error:'bench did not finish'};
  });
  if(quality){const b=res.scenes[name];const issues=[];
    if(!Number.isInteger(b.frames)||b.frames<2)issues.push('insufficient frames');
    if(![b.p50,b.p95,b.p99,b.max].every((x,i,a)=>Number.isFinite(x)&&x>0&&(i===0||x>=a[i-1])))issues.push('invalid frame timing');
    if(b.scene!==(name==='long-street'?'world':'horde'))issues.push('wrong scene');
    if(!b.renderer||!b.triangles?.max)issues.push('no rendered geometry');
    if(issues.length)process.exitCode=1;
    b.quality={status:issues.length?'invalid':'captured',issues,gpuTimingAvailable:(b.gpuMs?.n??0)>0,hardware:'not independently verified',routeTraversal:'not independently verified'};
  }
  console.log(name,JSON.stringify(res.scenes[name]));
}
fs.writeFileSync(join(out,'bench.json'),JSON.stringify(res,null,1)+'\n');console.log('wrote',out);
