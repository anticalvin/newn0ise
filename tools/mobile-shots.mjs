// Before/after screenshots for the phone pass. node tools/mobile-shots.mjs <outDir> [root] [name,name]
// Serves <root> (default: this repo), drives headless Chrome over CDP with phone emulation, and writes small JPGs.
// Scenarios use the same fixtures a person would: a portrait photo + headline for Studio, the camera's sample picture, demo hub records.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const OUT=resolve(process.argv[2]||'docs/mobile-pass/after'),root=resolve(process.argv[3]||fileURLToPath(new URL('..',import.meta.url))),ONLY=(process.argv[4]||'').split(',').filter(Boolean);
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('no Chrome (set CHROME=)');process.exit(1);}
const FIX=`window.mk=async()=>{const c=document.createElement('canvas');c.width=800;c.height=1200;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,1200);g.addColorStop(0,'#335577');g.addColorStop(1,'#c98a4b');x.fillStyle=g;x.fillRect(0,0,800,1200);x.fillStyle='#e8d9b8';x.beginPath();x.arc(400,420,180,0,7);x.fill();x.fillStyle='#222';x.fillRect(0,800,800,400);x.fillStyle='#fff';for(let i=0;i<8;i++)x.fillRect(60+i*90,830,40,300);
const src=c.toDataURL('image/jpeg',.85),d=JSON.parse(__studioDoc.serialize()),base={visible:true,locked:false,opacity:100,blend:'source-over',scale:100,rotation:0,x:0,y:0};d.ratio='portrait';
d.layers=[{...base,id:'txt1',type:'text',name:'Headline',text:'NIGHT\\nDRIVE',font:'sans-serif',fontWeight:800,fontSize:220,fill:'#fff',y:-500},{...base,id:'img1',type:'image',name:'Photo',src,width:1080,height:1620},{...base,id:'bg1',type:'background',name:'Background',fill:'#1d1e20'}];
__studioDoc.open(JSON.stringify(d));await new Promise(r=>setTimeout(r,900));__studioDoc.select('img1');};
(async()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith('Blank canvas'));b&&b.click();await new Promise(r=>setTimeout(r,900));await mk();})()`;
const W=ms=>`await new Promise(r=>setTimeout(r,${ms}))`;
const PHONE=[390,664,true],SMALL=[320,640,true],LAND=[664,390,true],DESK=[1440,900,false];
const S=[ // [name, view, url, js to run after load, wait ms]
 ['studio-portrait',PHONE,'/studio-app.html',FIX+`;await new Promise(r=>setTimeout(r,1500));document.querySelector('[data-mobile=adjust]')?document.querySelector('[data-mobile=adjust]').click():document.querySelector('[data-mobile=right]').click();await new Promise(r=>setTimeout(r,900))`],
 ['studio-320',SMALL,'/studio-app.html',FIX+`;await new Promise(r=>setTimeout(r,1500));document.querySelector('[data-mobile=adjust]')?document.querySelector('[data-mobile=adjust]').click():document.querySelector('[data-mobile=right]').click();await new Promise(r=>setTimeout(r,900))`],
 ['studio-landscape',LAND,'/studio-app.html',FIX+`;await new Promise(r=>setTimeout(r,1500));document.querySelector('[data-mobile=adjust]')?document.querySelector('[data-mobile=adjust]').click():document.querySelector('[data-mobile=right]').click();await new Promise(r=>setTimeout(r,900))`],
 ['studio-grain',PHONE,'/studio-app.html',FIX+`;await new Promise(r=>setTimeout(r,1500));const a=document.querySelector('[data-mobile=adjust]');if(a){a.click();await new Promise(r=>setTimeout(r,700));[...document.querySelectorAll('.adjchip')].find(c=>c.textContent.includes('Grain')).click();await new Promise(r=>setTimeout(r,500));[...document.querySelectorAll('.adjchip')].find(c=>c.textContent==='Grain').click();await new Promise(r=>setTimeout(r,300));const s=document.querySelector('#adjTray input[type=range]');s.value=60;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,600));}else{document.querySelector('[data-mobile=right]').click();await new Promise(r=>setTimeout(r,800))}`],
 ['studio-desktop',DESK,'/studio-app.html',FIX+`;await new Promise(r=>setTimeout(r,1500))`],
 ['board-320',SMALL,'/board.html','await new Promise(r=>setTimeout(r,1200));document.getElementById("demoBtn")&&document.getElementById("demoBtn").click();await new Promise(r=>setTimeout(r,2000))'],
 ['board-desktop',DESK,'/board.html','await new Promise(r=>setTimeout(r,1200));document.getElementById("demoBtn")&&document.getElementById("demoBtn").click();await new Promise(r=>setTimeout(r,2000))'],
 ['effects',PHONE,'/effects.html','await new Promise(r=>setTimeout(r,4000))'],
 ['camera',PHONE,'/effects.html?cam=1','await new Promise(r=>setTimeout(r,2500));[...document.querySelectorAll("button")].find(b=>/demo picture/i.test(b.textContent))?.click();await new Promise(r=>setTimeout(r,3500))'],
 ['lab',PHONE,'/lab.html','await new Promise(r=>setTimeout(r,2500));document.querySelector("[data-drawer=params]").click();await new Promise(r=>setTimeout(r,600))'],
 ['3d',PHONE,'/studio.html','await new Promise(r=>setTimeout(r,2500));document.querySelector("#launch .skip")?.click();await new Promise(r=>setTimeout(r,2200));[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Add shape")?.click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll("button")].filter(b=>b.offsetParent&&/Cube/i.test(b.textContent))[0]?.click();await new Promise(r=>setTimeout(r,900))'],
 ['nodes',PHONE,'/nodes.html',`await new Promise(r=>setTimeout(r,1500));const hub=await import('/src/hub.js');await hub.record({tool:'studio',name:'Night drive poster',layers:[{name:'Headline',kind:'text'},{name:'Photo',kind:'image'}],to:'effects'});await hub.record({tool:'effects',name:'Night drive poster',layers:[{name:'Cross Process',kind:'effect'}],to:'3d'});await hub.record({tool:'lab',name:'Flow field',layers:[{name:'Sketch',kind:'p5'}]});location.reload();await new Promise(r=>setTimeout(r,2000))`],
 ['character',PHONE,'/character.html','await new Promise(r=>setTimeout(r,3500))'],
 ['character-desktop',DESK,'/character.html','await new Promise(r=>setTimeout(r,4500))'],
 ['human',PHONE,'/human.html','await new Promise(r=>setTimeout(r,3500))'],
 ['launcher',PHONE,'/desktop.html',`await new Promise(r=>setTimeout(r,2500))`],
].filter(([n])=>!ONLY.length||ONLY.includes(n));
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);const b=await readFile(f);r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0ms-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('Chrome did not start');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
await send('Runtime.enable');await send('Page.enable');await mkdir(OUT,{recursive:true});
for(const [name,[w,h,mobile],path,js] of S){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile});
  await send('Emulation.setEmulatedMedia',{features:[{name:'pointer',value:mobile?'coarse':'fine'}]}).catch(()=>{});
  await send('Page.navigate',{url:base+path+(path.includes('?')?'&':'?')+(mobile?'mobile=1':'desktop=1')});await new Promise(r=>setTimeout(r,3500));
  const r=await send('Runtime.evaluate',{expression:`(async()=>{${js}})()`,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)console.log(name,'script error:',(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text).split('\n')[0]);
  await new Promise(r=>setTimeout(r,500));
  const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:62});await writeFile(join(OUT,name+'.jpg'),Buffer.from(shot.data,'base64'));console.log(name);
}
ws.close();proc.kill();srv.close();
