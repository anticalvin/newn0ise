// Page screenshots at desktop (1440x900) and phone (390x844) in headless Chrome, for design review and the README.
// Run: node tools/page-shots.mjs <outdir> name=path[::js-to-run-before-the-shot] ...   e.g.  node tools/page-shots.mjs ui-shots/p hub=/hub.html "pal=/hub.html::n0ui.palette()"
// Prints console errors per shot. Needs Chrome (CHROME=/path/to/chrome).
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('page-shots: no Chrome found. Set CHROME=/path/to/chrome.');process.exit(1);}
const [out,...specs]=process.argv.slice(2);if(!out||!specs.length){console.error('usage: node tools/page-shots.mjs <outdir> name=path[::js] ...');process.exit(1);}
const only=process.env.VIEWS?process.env.VIEWS.split(','):null;
const VIEWS=[['desktop',1440,900,false],['phone',390,844,true]].filter(v=>!only||only.includes(v[0]));
const wait=+(process.env.WAIT||4000);
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);const b=await readFile(f);r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0shots-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('page-shots: Chrome did not start.');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const pend=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m.result||m.error);pend.delete(m.id);}
  if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n')[0]);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console.error: '+(m.params.args[0]&&(m.params.args[0].value||m.params.args[0].description)||'').toString().slice(0,160));});
const send=(method,params={})=>new Promise(ok=>{const i=++id;pend.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await send('Runtime.enable');await send('Page.enable');
await mkdir(join(root,out),{recursive:true});
for(const spec of specs){const eq=spec.indexOf('=');const name=spec.slice(0,eq);const [path,js]=spec.slice(eq+1).split('::');
  for(const [vn,w,h,mobile] of VIEWS){errors.length=0;
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
    await send('Emulation.setTouchEmulationEnabled',{enabled:mobile});
    await send('Emulation.setEmulatedMedia',{features:[{name:'pointer',value:mobile?'coarse':'fine'},{name:'hover',value:mobile?'none':'hover'}]}).catch(()=>{});
    await send('Page.navigate',{url:base+path});await sleep(wait);
    if(js){const r=await send('Runtime.evaluate',{expression:js,awaitPromise:true});if(r&&r.exceptionDetails)errors.push('js: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||'').split('\n')[0]);await sleep(900);}
    let shot=null;for(let k=0;k<3&&!(shot&&shot.data);k++)shot=await Promise.race([send('Page.captureScreenshot',{format:'png'}),sleep(20000).then(()=>null)]);
    if(!shot||!shot.data){console.log((name+'/'+vn).padEnd(28),'screenshot failed');continue;}
    const f=join(root,out,`${name}-${vn}.png`);await writeFile(f,Buffer.from(shot.data,'base64'));
    console.log((name+'/'+vn).padEnd(28),errors.length?'errors '+errors.length+' · '+errors[0].slice(0,140):'ok');
  }}
ws.close();proc.kill();srv.close();
