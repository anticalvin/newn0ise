// Room functional check in headless Chrome: splash paints without the room bundle, Enter loads and starts the room, the Rust ambient kernels
// come up, Rust-assisted hit testing agrees with the full Three.js test on a grid of points, and WebGPU/Rust-GPU state is reported honestly.
//   node tools/room-check.mjs [--phone] [--gpu] [--shot=out.png]     (software GL: the room takes a while to initialise on a loaded machine)
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
const phone=process.argv.includes('--phone'),shot=(process.argv.find(a=>a.startsWith('--shot='))||'').slice(7);
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);const b=await readFile(f);r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream'});r.end(b)}catch(e){r.writeHead(404);r.end('nf')}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0rc-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0]}catch(e){}}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map(),errors=[],reqs=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id)}
 if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n')[0]);
 if(m.method==='Network.requestWillBeSent')reqs.push(m.params.request.url.replace(base,''))});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails).slice(0,300));return r.result&&r.result.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
if(phone){await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})}
const out={};const t0=Date.now();
const gpuMode=process.argv.includes('--gpu');
await send('Page.navigate',{url:base+'/index.html'+(gpuMode?'?gpu=1':phone?'?desktop=1':'')});
for(let i=0;i<200&&!(await ev(`!!document.getElementById('splash')&&document.getElementById('splash').classList.contains('ready')`));i++)await sleep(50);
out.splashReadyMs=Date.now()-t0;
out.roomBundleRequestedBeforeEnter=reqs.some(u=>/assets\/room\.js/.test(u));
out.enterButtonText=await ev(`document.getElementById('sEnter').textContent`);
await ev(`document.getElementById('sEnter').click()`);
for(let i=0;i<1800&&!(await ev(`!!window.N0ISE_ROOM`));i++)await sleep(100);
out.roomReadyMs=Date.now()-t0;out.roomLoaded=await ev(`!!window.N0ISE_ROOM`);
if(out.roomLoaded){
  for(let i=0;i<150&&!(await ev(`window.N0ISE_ROOM.rust().ambient`));i++)await sleep(100);
  out.rust=await ev(`window.N0ISE_ROOM.rust()`);
  if(gpuMode)for(let i=0;i<600;i++){const g=await ev(`window.N0ISE_ROOM.rust().gpu`);if(g==='ready'||g==='unavailable')break;await sleep(200)}
  await sleep(4000);
  if(gpuMode){out.rustAfterGpu=await ev(`window.N0ISE_ROOM.rust()`);out.rsFrame=await ev(`(()=>{const c=document.getElementById('rsframe');return c?{w:c.width,h:c.height}:null})()`)}
  out.state=await ev(`window.N0ISE_ROOM.state()`);
  out.pick=await ev(`(()=>{let n=0,bad=0,hits=0;for(let x=40;x<innerWidth;x+=Math.round(innerWidth/18))for(let y=40;y<innerHeight;y+=Math.round(innerHeight/14)){const r=window.N0ISE_ROOM.pickCheck(x,y);n++;if(r[0]!==r[1])bad++;if(r[0])hits++}return {points:n,hits,mismatches:bad}})()`);
  // Optional real-input inspect regression; run against the freshly built room bundle.
  if(process.argv.includes('--inspect')){
    const point=await ev(`(()=>{for(let y=innerHeight*.2;y<innerHeight*.85;y+=8)for(let x=innerWidth*.10;x<innerWidth*.92;x+=8){if(document.elementFromPoint(x,y)?.id==='gl'&&window.N0ISE_ROOM.pickCheck(x,y)[0]==='item')return [x,y]}return null})()`);
    if(!point)throw Error('No visible interactive item in room');
    const mouse=async(type,x,y,buttons=0)=>send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons,clickCount:1});
    // Do not use the test API to pick up/drop: click actual projected item and canvas.
    await mouse('mousePressed',...point,1);await mouse('mouseReleased',...point,0);
    for(let n=0;n<100&&(await ev(`window.N0ISE_ROOM.state()`))!=='inspect';n++)await sleep(100);
    if(await ev(`window.N0ISE_ROOM.state()`)!=='inspect')throw Error('Click failed to enter inspect');
    const blank=await ev(`(()=>{for(let y=innerHeight*.24;y<innerHeight*.65;y+=12)for(let x=innerWidth*.24;x<innerWidth*.65;x+=12){if(document.elementFromPoint(x,y)?.id==='gl'&&document.elementFromPoint(x+40,y)?.id==='gl')return [x,y]}return null})()`);
    if(!blank)throw Error('No canvas area to inspect');
    const [x,y]=blank;
    await mouse('mousePressed',x,y,1);await mouse('mouseMoved',x+40,y,1);await mouse('mouseMoved',x,y,1);await mouse('mouseReleased',x,y);
    if(await ev(`!!window.N0ISE_ROOM.ex.held`)!==true)throw Error('Returning to initial pixel after drag incorrectly dropped item');
    await mouse('mousePressed',x,y,1);await mouse('mouseReleased',x,y);
    for(let n=0;n<100&&(await ev(`window.N0ISE_ROOM.ex.busy`));n++)await sleep(100);
    out.inspectClickDrop=await ev(`window.N0ISE_ROOM.state()==='room'&&!window.N0ISE_ROOM.ex.busy&&!document.getElementById('inspect').classList.contains('on')`);
    if(!out.inspectClickDrop)throw Error('Ordinary click did not place item back');
  }
  out.webgpu=await ev(`(async()=>{try{if(!navigator.gpu)return 'no navigator.gpu';const a=await navigator.gpu.requestAdapter();return a?'adapter ok':'no adapter'}catch(e){return 'error '+e.message}})()`);
  out.splashGone=await ev(`!document.getElementById('splash')`);
  if(shot){const b=await send('Page.captureScreenshot',{format:'png'});await writeFile(shot,Buffer.from(b.data,'base64'))}
}
out.errors=errors.slice(0,6);
console.log(JSON.stringify(out,null,1));
proc.kill();srv.close();process.exit(out.roomLoaded&&out.pick&&out.pick.mismatches===0&&!out.roomBundleRequestedBeforeEnter?0:1);
