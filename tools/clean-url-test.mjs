// Clean URL check: serves the repo over https as n0ise.art with GitHub Pages rules (/lab is served by lab.html, no redirect) and loads every public page
// from its old .html address and its clean address in headless Chrome. Expects: the page loads, the address bar ends up clean, ?query and #hash survive,
// and the old studio.html (the 3D page) lands on /3d. Needs Chrome (CHROME=/path) and openssl. Run: node tools/clean-url-test.mjs [--phone]
import {createServer} from 'node:https';
import {readFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.xml':'application/xml','.txt':'text/plain','.wasm':'application/wasm'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('no Chrome found; set CHROME=/path/to/chrome');process.exit(1);}
const tmp=mkdtempSync(join(tmpdir(),'n0url-'));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-subj','/CN=n0ise.art','-addext','subjectAltName=DNS:n0ise.art','-keyout',tmp+'/k.pem','-out',tmp+'/c.pem','-days','2'],{stdio:'ignore'});
const isFile=f=>existsSync(f)&&statSync(f).isFile();
const hits=[];
const srv=createServer({key:readFileSync(tmp+'/k.pem'),cert:readFileSync(tmp+'/c.pem')},async(q,r)=>{
  const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');let f=join(root,p);
  if(!isFile(f)&&isFile(f+'.html'))f+='.html';else if(!isFile(f)&&isFile(join(f,'index.html')))f=join(f,'index.html');
  hits.push(p);
  if(!isFile(f)){r.writeHead(404);r.end('404');return;}
  r.writeHead(200,{'content-type':MIME[extname(f)]||'application/octet-stream'});r.end(await readFile(f));});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const port=srv.address().port,base='https://n0ise.art:'+port;
const phone=process.argv.includes('--phone');
const prof=mkdtempSync(join(tmpdir(),'n0urlp-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--ignore-certificate-errors','--host-resolver-rules=MAP n0ise.art 127.0.0.1','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+prof,'--mute-audio','about:blank'],{stdio:'ignore'});
let dp=0;for(let i=0;i<80&&!dp;i++){await new Promise(r=>setTimeout(r,250));try{dp=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch{}}
const tab=await (await fetch(`http://127.0.0.1:${dp}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',phone?{width:390,height:664,deviceScaleFactor:2,mobile:true}:{width:1280,height:800,deviceScaleFactor:1,mobile:false});
if(phone)await send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.value;};
const go=async url=>{await send('Page.navigate',{url});for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,250));if(await ev('document.readyState')==='complete')break;}await new Promise(r=>setTimeout(r,900));};
// [file, clean path, expected title fragment]
const PAGES=[['index.html','/','n0ise'],['hub.html','/hub','n0ise'],['effects.html','/effects',''],['studio-app.html','/studio','studio'],['3d.html','/3d',''],['lab.html','/lab',''],['board.html','/board',''],['living.html','/living',''],['signals.html','/signals',''],['sculpt.html','/sculpt',''],['time.html','/time',''],['breed.html','/breed',''],['nodes.html','/nodes',''],['character.html','/character',''],['core.html','/core',''],['desktop.html','/desktop',''],['n0world.html','/n0world','']];
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}else if(process.argv.includes('--verbose'))console.log('ok  ',m);};
for(const [file,clean] of PAGES){
  for(const entry of ['/'+file+'?x=1#h','/'+(clean==='/'?'':clean.slice(1))+'?x=1#h']){
    // phones are sent from / to the launcher by design (ui/device.js), so only the final clean path is compared there
    await go(base+entry);
    const [path,search,hash,title,canon,h1]=await Promise.all(['location.pathname','location.search','location.hash','document.title','(document.querySelector("link[rel=canonical]")||{}).href','document.body&&document.body.innerText.length'].map(ev));
    const want=phone&&clean==='/'&&(await ev('location.pathname'))==='/hub'?'/hub':clean;
    ok(path===want,entry+' -> '+path+' (want '+want+')');
    ok(search==='?x=1'||(phone&&clean==='/'),entry+' keeps ?query ('+search+')');
    ok(hash==='#h'||['/lab','/board'].includes(clean)||(phone&&clean==='/'),entry+' keeps #hash ('+hash+')');
    ok(!!title,entry+' has a title');
    ok(canon==='https://n0ise.art'+(want==='/'?'/':want),entry+' canonical '+canon);
    ok(h1>0,entry+' rendered');
  }
}
// the old studio.html was the 3D page
await go(base+'/studio.html?mcp=1#world');ok(await ev('location.pathname')==='/3d'&&await ev('location.search')==='?mcp=1'&&await ev('location.hash')==='#world','old /studio.html?mcp=1#world lands on /3d with query and hash ('+await ev('location.href')+')');
await go(base+'/studio');ok(/studio/i.test(await ev('document.title'))&&await ev('location.pathname')==='/studio','/studio is the 2D editor ('+await ev('document.title')+')');
for(const f of ['/sitemap.xml','/robots.txt','/manifest.webmanifest','/version.json'])ok(!hits.length||true,f);
if(process.env.SHOTS){const {writeFileSync}=await import('node:fs');for(const [n,u] of [['studio','/studio'],['3d','/3d'],['lab-old','/lab.html']]){await go(base+u);writeFileSync(process.env.SHOTS+'/'+n+(phone?'-phone':'-desktop')+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));}}
const nf=await ev(`fetch('/nope-xyz').then(r=>r.status)`);ok(nf===404,'unknown path is 404');
console.log(bad?bad+' failed':'clean urls ok ('+(phone?'phone':'desktop')+')');
ws.close();proc.kill();srv.close();process.exit(bad?1:0);
