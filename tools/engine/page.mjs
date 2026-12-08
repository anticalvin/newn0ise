// Tiny headless-Chrome driver for engine benchmarks: withPage(url, {flags, size}, async (ev, send) => ...). `ev(expr)` evaluates in the page.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {existsSync,mkdtempSync,readFileSync} from 'node:fs';import {extname,join,normalize} from 'node:path';import {spawn} from 'node:child_process';import {tmpdir} from 'node:os';
const root=join(import.meta.dirname,'../..');
const MIME={'.wasm':'application/wasm','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.glb':'model/gltf-binary'};
export async function withPage(url,{flags=[],size=[390,844],mobile=true}={},fn){
  const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));if(!chrome)throw new Error('no Chrome (set CHROME=)');
  const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const b=await readFile(join(root,p.endsWith('/')?p+'index.html':p));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;const prof=mkdtempSync(join(tmpdir(),'n0eng-'));
  const proc=spawn(chrome,['--headless=new','--no-sandbox','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','--autoplay-policy=no-user-gesture-required',...flags,'about:blank'],{stdio:'ignore'});
  try{
    let port=0;for(let i=0;i<240&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
    const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
    let id=0;const wait=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}});
    const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
    await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:1,mobile});
    const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:300000});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
    await send('Page.navigate',{url:base+url});for(let i=0;i<120;i++){await new Promise(r=>setTimeout(r,500));if(await ev('!!(window.n0&&window.n0.app&&window.n0.app.phys&&window.n0.app.phys.ready)').catch(()=>false))break;}
    return await fn(ev,send);
  }finally{proc.kill();srv.close();}
}
