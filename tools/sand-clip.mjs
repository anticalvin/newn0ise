// Sand clips: run a scenario script in Core (headless Chrome, real GPU) while grabbing frames, then make a GIF and a contact sheet with Pillow.
//   node tools/sand-clip.mjs <scenario.js> <out-dir> <name> [fps=8] [seconds=12]
// The scenario body runs in the page (`n0`, `n0.app`); frames are captured until it resolves.
import {withPage} from './engine/page.mjs';import fs from 'node:fs';import os from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
const [,, scen, out, name, fps='8'] = process.argv;const body=fs.readFileSync(scen,'utf8');fs.mkdirSync(out,{recursive:true});
const tmp=fs.mkdtempSync(join(os.tmpdir(),'n0sand-'));let n=0,t0=0,res;
try{
await withPage('/core.html?start=blank',{flags:['--ignore-gpu-blocklist','--use-angle=metal'],size:[960,540],mobile:false},async(ev,send)=>{
  let done=false;const run=ev('(async()=>{'+body+'})()').then(r=>{done=true;return r;});t0=Date.now();
  while(!done){const s=await send('Page.captureScreenshot',{format:'jpeg',quality:72});if(s&&s.data)fs.writeFileSync(join(tmp,'f'+String(n++).padStart(4,'0')+'.jpg'),Buffer.from(s.data,'base64'));await new Promise(r=>setTimeout(r,Math.max(0,1000/+fps-30)));}
  res=await run;
});
const el=(Date.now()-t0)/1000;console.log(name,'frames',n,'capture fps',(n/el).toFixed(1),'result',typeof res==='string'?res:JSON.stringify(res));
const py=`import sys,glob;from PIL import Image
fr=sorted(glob.glob(sys.argv[1]+'/f*.jpg'));im=[Image.open(f).convert('RGB') for f in fr]
g=[i.resize((640,360)).quantize(96) for i in im];g[0].save(sys.argv[2]+'/'+sys.argv[3]+'.gif',save_all=True,append_images=g[1:],duration=int(1000/${+fps}),loop=0,optimize=True)
k=min(6,len(im));pick=[im[int(i*(len(im)-1)/max(1,k-1))].resize((480,270)) for i in range(k)];W=Image.new('RGB',(480*3,270*2))
for i,p in enumerate(pick):W.paste(p,((i%3)*480,(i//3)*270))
W.save(sys.argv[2]+'/'+sys.argv[3]+'-sheet.jpg',quality=85)`;
const r=spawnSync('python3',['-c',py,tmp,out,name]);console.log('gif',r.status,String(r.stderr).slice(0,300));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
