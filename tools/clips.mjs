// Matched gameplay clips: the same scripted run (accelerate 3 s, then full brake) in the level car with braking 1 and braking 2, from the live render loop (real GPU, 1280x720).
//   node tools/clips.mjs   -> docs/clips/brake-1.gif, brake-2.gif
import {withPage} from './engine/page.mjs';import fs from 'node:fs';import {join} from 'node:path';import {spawnSync} from 'node:child_process';import os from 'node:os';
const out=join(import.meta.dirname,'../docs/clips');fs.mkdirSync(out,{recursive:true});
for(const braking of [1,2]){
  const tmp=fs.mkdtempSync(join(os.tmpdir(),'n0clip-'));
  await withPage('/core.html?start=vehicles',{flags:['--ignore-gpu-blocklist'],size:[1280,720],mobile:false},async(ev,send)=>{
    await ev(`(async()=>{const a=n0.app;for(let i=0;i<120&&!(a.vlab&&a.vlab.cars.length);i++)await new Promise(r=>setTimeout(r,200));n0.exec({cmd:'mechanics.set',scope:'project',field:'braking',value:${braking}});const L=a.vlab;L.cur.reset(80,0,-110,0);L.ctl={thr:0,str:0,brk:0,hb:0};return 1})()`);
    await new Promise(r=>setTimeout(r,1500));const t0=Date.now();let n=0,state=0;
    while(Date.now()-t0<9000){const t=Date.now()-t0;if(state===0&&t>1000){await ev('n0.app.vlab.ctl.thr=1');state=1}if(state===1&&t>4500){await ev('n0.app.vlab.ctl.thr=0;n0.app.vlab.ctl.brk=1');state=2}
      const s=await send('Page.captureScreenshot',{format:'jpeg',quality:70});if(s&&s.data)fs.writeFileSync(join(tmp,'f'+String(n++).padStart(4,'0')+'.jpg'),Buffer.from(s.data,'base64'));}
    const d=await ev('(()=>{const k=n0.app.vlab.cur;return JSON.stringify({speed:k.speed,z:k.cp.z})})()');console.log('braking',braking,d,'frames',n,'fps',(n/9).toFixed(1));
  });
  // ffmpeg on this Mac is broken (missing libx265), so frames become a GIF with Pillow
  const py="import sys,glob;from PIL import Image;fr=[Image.open(f).convert('RGB').resize((480,270)) for f in sorted(glob.glob(sys.argv[1]+'/f*.jpg'))];fr=[f.quantize(64) for f in fr];fr[0].save(sys.argv[2],save_all=True,append_images=fr[1:],duration=int(9000/len(fr)),loop=0,optimize=True)";
  const r=spawnSync('python3',['-c',py,tmp,join(out,'brake-'+braking+'.gif')]);console.log('gif',r.status,String(r.stderr).slice(0,200));
  fs.rmSync(tmp,{recursive:true,force:true});
}
