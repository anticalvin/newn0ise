// Launcher + room load benchmark (headless Chrome over CDP, local gzip server). One page at a time, cold cache then warm cache.
//   node tools/launch-bench.mjs [--pages=index,hub] [--views=desktop,phone] [--out=docs/launch-bench.json] [--shots=dir]
// "phone" is an EMULATION on this machine: 390x844 @3x, touch, CPU x4 slowdown, network 4 Mbps down / 150 ms RTT. It is not a real phone.
// Metrics: FCP, LCP, DOMContentLoaded, load, "interactive" (index: #sEnter handler armed and clickable; hub: first door link present),
// bytes on the wire (gzip, from Network.loadingFinished), request count, JS parse+compile+run (ScriptDuration, V8 compile via trace), heap after settle, and
// frame time p50/p95 over 3 s of rAF with the page idle.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d;};
const root=arg('root',fileURLToPath(new URL('..',import.meta.url)));   // --root=dir benchmarks another checkout (for before/after)
const QUERY=arg('query','');
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary','.ktx2':'image/ktx2'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('launch-bench: no Chrome. Set CHROME=/path.');process.exit(1);}
const PAGES={index:'/index.html',hub:'/hub.html',launcher:'/launcher.html'};
const pages=arg('pages','index,hub').split(',').filter(p=>PAGES[p]);
const VIEWS={desktop:{w:1440,h:900,dpr:1,mobile:false,cpu:1,down:null},phone:{w:390,h:844,dpr:3,mobile:true,cpu:4,down:4e6/8}};
const views=arg('views','desktop,phone').split(',').filter(v=>VIEWS[v]);
const shots=arg('shots','');
const cache=new Map();
const srv=createServer(async(q,r)=>{try{
  const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);
  let b=cache.get(f);if(!b){b=await readFile(f);cache.set(f,b);}
  const ext=extname(f),zip=/^(\.html|\.js|\.css|\.json|\.svg|\.wasm|\.webmanifest)$/.test(ext);
  const hashed=/[?&]v=/.test(q.url);
  const h={'content-type':MIME[ext]||'application/octet-stream','cache-control':hashed?'public,max-age=31536000,immutable':'no-cache'};
  if(zip&&b.length>400){let z=cache.get(f+'.gz');if(!z){z=gzipSync(b,{level:6});cache.set(f+'.gz',z);}h['content-encoding']='gzip';b=z;}
  r.writeHead(200,h);r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0lb-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('launch-bench: Chrome did not start');proc.kill();process.exit(1);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function session(){
  const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
  const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
  let id=0;const wait=new Map(),ev=[];
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}else ev.push(m);});
  const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
  return {send,ev,close:async()=>{ws.close();await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`).catch(()=>{});}};
}
const PROBE=`(()=>{window.__m={fcp:null,lcp:null,long:0};
new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')__m.fcp=e.startTime}).observe({type:'paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.long+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});})()`;
const READY={index:`!!(document.getElementById('splash')&&document.getElementById('splash').classList.contains('ready'))`,hub:`!!document.querySelector('.door')`,launcher:`!!document.querySelector('[data-app]')`};
async function run(pk,vk,cold){
  const V=VIEWS[vk],s=await session(),{send,ev}=s;
  await send('Page.enable');await send('Network.enable');await send('Runtime.enable');await send('Performance.enable');
  if(cold)await send('Network.setCacheDisabled',{cacheDisabled:true});
  await send('Emulation.setDeviceMetricsOverride',{width:V.w,height:V.h,deviceScaleFactor:V.dpr,mobile:V.mobile});
  if(V.mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  if(V.cpu>1)await send('Emulation.setCPUThrottlingRate',{rate:V.cpu});
  if(V.down)await send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:V.down,uploadThroughput:V.down/2});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:PROBE});
  const errors=[];
  const t0=Date.now();
  await send('Page.navigate',{url:base+PAGES[pk]+(QUERY?'?'+QUERY:'')});
  let ready=null;
  for(let i=0;i<400;i++){await sleep(50);const r=await send('Runtime.evaluate',{expression:READY[pk],returnByValue:true});if(r.result&&r.result.value===true){ready=Date.now()-t0;break;}}
  await sleep(1500);
  const nav=(await send('Runtime.evaluate',{expression:`JSON.stringify({m:window.__m,nav:performance.getEntriesByType('navigation')[0].toJSON()})`,returnByValue:true})).result.value;
  const {m,nav:n}=JSON.parse(nav);
  const mets=Object.fromEntries((await send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const fr=(await send('Runtime.evaluate',{expression:`new Promise(res=>{const d=[];let p=performance.now();const t=p;const f=n=>{d.push(n-p);p=n;if(n-t<3000)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);res(JSON.stringify({p50:d[d.length>>1],p95:d[Math.floor(d.length*.95)],n:d.length}))}};requestAnimationFrame(f)})`,awaitPromise:true,returnByValue:true})).result.value;
  const heap=(await send('Performance.getMetrics')).metrics.find(x=>x.name==='JSHeapUsedSize').value;
  let bytes=0,reqs=0,js=0,wasm=0;const urls=new Map();
  for(const e of ev){if(e.method==='Network.responseReceived')urls.set(e.params.requestId,e.params.response.url);
    if(e.method==='Network.loadingFinished'){bytes+=e.params.encodedDataLength;reqs++;const u=urls.get(e.params.requestId)||'';if(/\.js(\?|$)/.test(u))js+=e.params.encodedDataLength;if(/\.wasm/.test(u))wasm+=e.params.encodedDataLength;}}
  if(shots&&!cold){await mkdir(shots,{recursive:true});const b=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(shots,`${pk}-${vk}.png`),Buffer.from(b.data,'base64'));}
  const out={page:pk,view:vk,cache:cold?'cold':'warm',fcp:r1(m.fcp),lcp:r1(m.lcp),dcl:r1(n.domContentLoadedEventEnd),load:r1(n.loadEventEnd),interactiveMs:ready,wireKB:Math.round(bytes/1024),jsKB:Math.round(js/1024),wasmKB:Math.round(wasm/1024),requests:reqs,scriptMs:Math.round(mets.ScriptDuration*1000),taskMs:Math.round(mets.TaskDuration*1000),longTaskOverMs:Math.round(m.long),heapMB:+(heap/1048576).toFixed(1),frame:JSON.parse(fr)};
  await s.close();return out;
}
const r1=x=>x==null?null:Math.round(x);
const results=[];
for(const pk of pages)for(const vk of views){
  const cold=await run(pk,vk,true);results.push(cold);console.log(JSON.stringify(cold));
  await run(pk,vk,false);const warm2=await run(pk,vk,false);results.push(warm2);console.log(JSON.stringify(warm2));   // first warm run primes the cache, second is reported
}
const out=arg('out','');if(out)await writeFile(out,JSON.stringify({when:new Date().toISOString(),chrome:'headless, swiftshader (software GL), shared loaded machine',results},null,1));
proc.kill();srv.close();process.exit(0);
