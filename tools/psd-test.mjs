// Photoshop file check in headless Chrome: builds a PSD with ag-psd (groups, nested group, mask, text, blend, opacity, hidden, an effect and an adjustment layer),
// opens it in Studio, checks the layers and the plain-words report, saves it back as .psd and reads that file again. Also the memory fallback and the error messages.
// Needs Chrome (CHROME=/path). Run: node tools/psd-test.mjs
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('no Chrome found; set CHROME=/path/to/chrome');process.exit(1);}
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0]));const b=await readFile(join(root,p));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('404');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0psd-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+prof,'about:blank'],{stdio:'ignore'});
let dp=0;for(let i=0;i<80&&!dp;i++){await new Promise(r=>setTimeout(r,250));try{dp=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch{}}
const tab=await (await fetch(`http://127.0.0.1:${dp}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:390,height:664,deviceScaleFactor:2,mobile:true});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails).slice(0,500));return r.result&&r.result.value;};
await send('Page.navigate',{url:base+'/studio-app.html'});await new Promise(r=>setTimeout(r,3000));
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}else console.log('ok  ',m);};
const res=JSON.parse(await ev(`(async()=>{
 await StudioPsd.load();const A=window.agPsd;
 const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c;};
 const psd={width:1200,height:800,children:[
  {name:'Background',canvas:mk(1200,800,g=>{g.fillStyle='#345';g.fillRect(0,0,1200,800);})},
  {name:'Photo',left:100,top:100,canvas:mk(600,400,g=>{g.fillStyle='#fc6';g.fillRect(0,0,600,400);}),mask:{left:100,top:100,right:700,bottom:500,defaultColor:0,canvas:mk(600,400,g=>{g.fillStyle='#fff';g.fillRect(0,0,300,400);})}},
  {name:'Title',text:{text:'Night market',transform:[1,0,0,1,640,160],style:{font:{name:'Georgia-Bold'},fontSize:90,fillColor:{r:255,g:240,b:200}}},left:640,top:90,right:1100,bottom:180,canvas:mk(460,90,g=>{g.fillStyle='#ffe';g.fillRect(0,0,460,90);})},
  {name:'Mixed',text:{text:'ab',transform:[1,0,0,1,10,10],style:{fontSize:20},styleRuns:[{length:1,style:{fontSize:20}},{length:1,style:{fontSize:40}}]},left:10,top:10,right:60,bottom:60,canvas:mk(50,50,g=>{g.fillStyle='#f0f';g.fillRect(0,0,50,50);})},
  {name:'Styled',left:800,top:400,canvas:mk(200,200,g=>{g.fillStyle='#4af';g.fillRect(0,0,200,200);}),effects:{dropShadow:[{enabled:true,distance:{value:10,units:'Pixels'},size:{value:8,units:'Pixels'},opacity:.5,color:{r:0,g:0,b:0}}]}},
  {name:'Group A',opened:true,opacity:.8,children:[
     {name:'Multiply',left:300,top:500,canvas:mk(300,200,g=>{g.fillStyle='#8c8';g.fillRect(0,0,300,200);}),blendMode:'multiply',opacity:.7},
     {name:'Hidden',hidden:true,left:0,top:0,canvas:mk(100,100,g=>{g.fillStyle='#f0f';g.fillRect(0,0,100,100);})},
     {name:'Inner',children:[{name:'Deep',left:900,top:600,canvas:mk(100,100,g=>{g.fillStyle='#0ff';g.fillRect(0,0,100,100);}),blendMode:'vivid light'}]}]},
  {name:'Curves',adjustment:{type:'brightness/contrast',brightness:20,contrast:10,useLegacy:false}}]};
 const file=new File([A.writePsd(psd,{generateThumbnail:false})],'Night market.psd');window.__file=file;
 const r=await StudioPsd.open(file,{});
 return JSON.stringify({mode:r.report.mode,size:r.size,lines:r.report.lines,notes:r.report.notes,layers:r.layers.map(l=>({n:l.name,t:l.type,v:l.visible,o:l.opacity,b:l.blend,g:!!l.group,m:!!l.mask,txt:l.text}))});})()`));
const L=Object.fromEntries(res.layers.map(l=>[l.n,l]));
ok(res.mode==='layers'&&res.size[0]===1200,'opens as layers at full size');
ok(L.Background&&L.Photo.m,'raster layer and its mask');ok(L.Title.t==='text'&&L.Title.txt==='Night market','plain text stays editable text');
ok(L.Mixed.t==='image'&&res.notes.some(n=>/Mixed/.test(n)),'mixed-style text becomes pixels and says so');
ok(L.Multiply.b==='multiply'&&Math.abs(L.Multiply.o-70)<1&&L.Multiply.g,'blend, opacity, group membership');ok(L.Hidden.v===false,'hidden stays hidden');ok(L.Deep.b==='vivid-light'&&L.Deep.g,'nested group merged into the outer one');
ok(L['Group A'].t==='group'&&L['Group A'].o===80,'group opacity');ok(res.layers[0].n.startsWith('Photoshop merged picture')&&res.layers[0].v===false,'hidden merged picture added because styles and adjustments were dropped');
ok(res.lines.some(l=>/adjustment layer/.test(l))&&res.lines.some(l=>/layer styles/.test(l)),'report names what was not carried over');
// through the app, then save it back
const out=JSON.parse(await ev(`(async()=>{
 const dt=new DataTransfer();dt.items.add(window.__file);const inp=document.getElementById('launchFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,4000));
 const reportOpen=document.getElementById('reportDialog').open;document.getElementById('reportOk').click();
 window.__dl=null;const orig=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__dl={name:this.download,href:this.href};return;}return orig.call(this);};
 [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Export').click();await new Promise(r=>setTimeout(r,500));
 const item=[...document.querySelectorAll('button')].find(b=>/Export for Photoshop/.test(b.textContent));if(!item)return JSON.stringify({err:'no menu item'});
 item.click();await new Promise(r=>setTimeout(r,6000));if(!window.__dl)return JSON.stringify({err:'no download'});
 const buf=await (await fetch(window.__dl.href)).arrayBuffer(),r=window.agPsd.readPsd(buf,{skipThumbnail:true});
 const sum=l=>({n:l.name,hidden:!!l.hidden,op:+(l.opacity).toFixed(2),bm:l.blendMode,mask:!!l.mask,text:l.text&&l.text.text,kids:l.children&&l.children.map(sum)});
 return JSON.stringify({reportOpen,name:window.__dl.name,size:[r.width,r.height],comp:!!r.canvas,layers:r.children.map(sum)});})()`));
ok(!out.err,'export ran '+(out.err||''));ok(out.reportOpen,'open report shown');ok(out.name==='Night market.psd'&&out.size[0]===1200&&out.comp,'file name, size, merged picture');
const flat=[];const walk=a=>a.forEach(l=>{flat.push(l);if(l.kids)walk(l.kids);});walk(out.layers||[]);const F=Object.fromEntries(flat.map(l=>[l.n,l]));
ok(F.Photo&&F.Photo.mask,'mask written as a layer mask');ok(F.Title&&F.Title.text==='Night market','text layer written as text');ok(F['Group A']&&F['Group A'].kids.length===3&&F['Group A'].op===0.8,'group with 3 members and opacity');
ok(F.Multiply&&F.Multiply.bm==='multiply'&&F.Hidden&&F.Hidden.hidden,'blend and visibility written');
// memory fallback and errors
const fb=JSON.parse(await ev(`(async()=>{const m0=StudioPsd.LIMITS.memory;StudioPsd.LIMITS.memory=()=>1000;const r=await StudioPsd.open(window.__file,{});StudioPsd.LIMITS.memory=m0;
 let e1='',e2='';try{await StudioPsd.open(new File(['garbage bytes'],'x.psd'),{});}catch(e){e1=e.message;}
 const f0=StudioPsd.LIMITS.file;StudioPsd.LIMITS.file=()=>10;try{await StudioPsd.open(window.__file,{});}catch(e){e2=e.message;}StudioPsd.LIMITS.file=f0;
 return JSON.stringify({mode:r.report.mode,n:r.layers.length,e1,e2});})()`));
ok(fb.mode==='composite'&&fb.n===1,'over the memory budget opens the merged picture only');ok(/Couldn’t read this Photoshop file/.test(fb.e1),'damaged file gives a plain message');ok(/more than this device can open/.test(fb.e2),'too-large file gives a plain message');
console.log(bad?bad+' failed':'psd ok');ws.close();proc.kill();srv.close();process.exit(bad?1:0);
