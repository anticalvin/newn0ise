import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.glb':'model/gltf-binary','.n0world':'application/json','.wasm':'application/wasm'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('core-smoke: no Chrome found. Set CHROME=/path/to/chrome.');process.exit(1);}
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const b=await readFile(join(root,p.endsWith('/')?p+'index.html':p));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0core-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<240&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('core-smoke: Chrome did not start.');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}
  if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n')[0]);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console.error: '+(m.params.args[0]&&(m.params.args[0].value||m.params.args[0].description)||'').toString().slice(0,200));});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await send('Runtime.enable');await send('Page.enable');
// the page is fully bundled (no import map); tests that import src/ modules directly get the vendored three from node_modules
await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{const add=()=>{const s=document.createElement('script');s.type='importmap';s.textContent=JSON.stringify({imports:{three:'/node_modules/three/build/three.module.js',fflate:'/node_modules/fflate/esm/browser.js','three/addons/':'/node_modules/three/examples/jsm/'}});(document.head||document.documentElement).appendChild(s);};if(document.documentElement)add();else{const o=new MutationObserver(()=>{if(document.documentElement){o.disconnect();add();}});o.observe(document,{childList:true});}})();`});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:120000});if(r.exceptionDetails)return 'threw: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text).split('\n')[0];return r.result.value;};
const open=async url=>{errors.length=0;await send('Page.navigate',{url:base+url});for(let i=0;i<60;i++){await sleep(500);if(await ev('!!(window.__hum||(window.n0&&window.n0.app&&window.n0.app.phys&&(window.n0.app.phys.ready||window.n0.app.phys.failed)))'))break;}await sleep(500);};

// usage: node tools/vehicle-run.mjs <script.js> [--url=/core.html?start=blank] [--mobile] [--shot=prefix]
// Runs the script's async body in the page (n0 is available), prints its JSON result. Script may call `await shot(name)` to save PNGs into ui-shots/.
const args=process.argv.slice(2),file=args.find(a=>!a.startsWith('--')),opt=k=>(args.find(a=>a.startsWith('--'+k+'='))||'').slice(k.length+3);
if(!args.includes('--desktop'))await send('Emulation.setDeviceMetricsOverride',{width:+opt('w')||390,height:+opt('h')||844,deviceScaleFactor:1,mobile:true});else await send('Emulation.setDeviceMetricsOverride',{width:+opt('w')||1280,height:+opt('h')||720,deviceScaleFactor:1,mobile:false});
await open(opt('url')||'/core.html?start=blank');
await mkdir(join(root,'ui-shots'),{recursive:true});
// the file is split into segments at lines "//--- name"; each runs in the same page (share state on window.S) and a PNG named after the segment is saved when --shots is given
const src=await readFile(file,'utf8'),segs=src.split(/^\/\/---\s*(\S*)\s*$/m);const parts=[];for(let i=0;i<segs.length;i+=2){const body=segs[i].trim();if(!body&&i)continue;parts.push([i?segs[i-1]:'init',body]);}
for(const [name,body] of parts){if(!body)continue;
  const r=await send('Runtime.evaluate',{expression:'(async()=>{window.S=window.S||{};'+body+'})()',awaitPromise:true,returnByValue:true,timeout:280000});
  if(r.exceptionDetails){console.log(name,'threw:',r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text);break;}
  if(r.result.value!==undefined)console.log(name+':',typeof r.result.value==='string'?r.result.value:JSON.stringify(r.result.value));
  if(args.includes('--shots')&&name!=='init'){await sleep(250);const sh=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'ui-shots',(opt('p')||'veh')+'-'+name+'.png'),Buffer.from(sh.data,'base64'));}
}
if(errors.length)console.log('page errors:',errors.slice(0,5));
proc.kill();srv.close();process.exit(0);
