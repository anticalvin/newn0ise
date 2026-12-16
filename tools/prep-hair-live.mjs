// Living-hair prep: runs the auto analysis (src/hx/hair-live.js) on every library hairstyle in headless Chrome and writes assets/human/hair-live.json.
// Run: node tools/char-shots.mjs <outdir> <label> [looks=male,female] [views=front,profile,three,full,face,face3]
// Output: <outdir>/<label>-<look>-<view>.png. Needs Chrome (CHROME=/path/to/chrome). UI is hidden; lighting is the neutral "Studio" preset.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary','.bin':'application/octet-stream'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('char-shots: no Chrome found.');process.exit(1);}
const outFile=process.argv[2]||join(root,'assets/human/hair-live.json');const only=process.argv[3]?process.argv[3].split(','):null;
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const f=join(root,p.endsWith('/')?p+'index.html':p);const b=await readFile(f);r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0char-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<80&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('char-shots: Chrome did not start.');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const pend=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m.result||m.error);pend.delete(m.id);}
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console: '+(m.params.args||[]).map(a=>a.value||a.description||'').join(' ').split('\n')[0].slice(0,200));
  if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n')[0]);});
const send=(method,params={})=>new Promise(ok=>{const i=++id;pend.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r&&r.exceptionDetails)errors.push('js: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||'').split('\n')[0]);return r&&r.result&&r.result.value;};
await send('Runtime.enable');await send('Page.enable');
const W=+(process.env.W||840),Hh=+(process.env.H||1200);
await send('Emulation.setDeviceMetricsOverride',{width:W,height:Hh,deviceScaleFactor:1,mobile:false});
await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('n0.figlight','"+(process.env.LIGHT||'Showroom')+"');localStorage.setItem('n0.figtier','"+(process.env.TIER||'High')+"');"});
await send('Page.navigate',{url:base+'/character.html'});
for(let i=0;i<240;i++){await sleep(500);if(await ev('!!(window.__hum&&window.__cam)'))break;}
const lib=await ev("window.__hum.lib.hair.map(h=>h.id)");
const prev=existsSync(outFile)?JSON.parse(readFileSync(outFile,'utf8')):{version:1,defaults:{},styles:{}};
const styles={...prev.styles};
const bodies={female:{base:'female',hair:{style:'x',color:'#5a3a24'}},male:{base:'male',hair:{style:'x',color:'#2b1b12'}}};
for(const id of lib){
  if(only&&!only.includes(id))continue;
  if(styles[id]&&styles[id].provenance==='manual'){console.log(id,'manual: kept');continue;}
  const verdicts={};
  for(const [bn,B] of Object.entries(bodies)){
    await ev(`(async()=>{const H=window.__hum;const S=structuredClone(H.S);S.base=${JSON.stringify(B.base)};S.hair={style:${JSON.stringify(id)},color:${JSON.stringify(B.hair.color)}};S.liveHair=undefined;delete S.liveHair;S.hairLive={on:false};S.pose='A-pose';await window.__setState(S);return 1})()`);
    let info=null;for(let i=0;i<50&&!info;i++){await sleep(300);info=await ev(`(()=>{const H=window.__hum,m=H.root.getObjectByName(${JSON.stringify(id)});if(!m||!m.isSkinnedMesh||!m.geometry.attributes.position.count)return null;
      const L=window.__hairLive.create(),v=L.build(m,{});const o=JSON.parse(JSON.stringify(v));if(L.state)o.dynamicFraction=0;L.detach();return o})()`);}
    verdicts[bn]=info||{strategy:"static",reason:"no verdict",raw:await ev("JSON.stringify(window.__hairLive.verdict())")};
  }
  const f=verdicts.female,m=verdicts.male,agree=f.strategy===m.strategy;
  const v=f.reliable===false||m.reliable===false?{strategy:'static',reason:'unreliable on '+(f.reliable===false?'female':'male')+' body'}:agree?f:{...f,strategy:f.strategy==='static'||m.strategy==='static'?'static':f.strategy};
  styles[id]={strategy:v.strategy,provenance:'auto',reason:v.reason||'ok',chains:v.chains||0,dynamicFraction:v.dynamicFraction||0,metrics:{female:f.metrics||null,male:m.metrics||null},tuned:{}};
  console.log(id,styles[id].strategy,styles[id].chains,styles[id].reason);
}
writeFileSync(outFile,JSON.stringify({version:1,generated:'tools/prep-hair-live.mjs',defaults:prev.defaults||{},styles},null,1)+'\n');
console.log('wrote',outFile,errors.length?'errors: '+errors.slice(0,5).join(' | '):'no page errors');
ws.close();proc.kill();srv.close();try{rmSync(prof,{recursive:true,force:true});}catch(e){}
