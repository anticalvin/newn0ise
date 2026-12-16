// Character benchmark renders: identical cameras and lighting for before/after comparison, in headless Chrome (SwiftShader).
// Run: node tools/char-shots.mjs <outdir> <label> [looks=male,female] [views=front,profile,three,full,face,face3]
// Output: <outdir>/<label>-<look>-<view>.png. Needs Chrome (CHROME=/path/to/chrome). UI is hidden; lighting is the neutral "Studio" preset.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary','.bin':'application/octet-stream'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('char-shots: no Chrome found.');process.exit(1);}
const [out,label='shot',looksArg='male,female',viewsArg='front,profile,three,full,face,face3']=process.argv.slice(2);
if(!out){console.error('usage: node tools/char-shots.mjs <outdir> <label> [looks] [views]');process.exit(1);}
const LOOKS={
  male:{base:'male',stature:178,age:.5,muscle:.58,weight:.46,skin:'#a8714f',eye:'#4a3020',hair:{style:'short01',color:'#2b1b12'},top:{style:'tank',color:'#d8d4cc'},bottom:{style:'shorts',color:'#2a2d33'}},
  female:{base:'female',stature:166,age:.46,muscle:.4,weight:.45,skin:'#e0b08f',eye:'#3f5f4a',hair:{style:'bob01',color:'#5a3a24'},top:{style:'tank',color:'#d8d4cc'},bottom:{style:'shorts',color:'#2a2d33'}},
  deep:{base:'female',stature:170,age:.5,muscle:.45,weight:.55,skin:'#5a3a28',eye:'#2a1a10',hair:{style:'toigo_curled_under_bob',color:'#15100d'},top:{style:'croptank',color:'#e8e4dc'},bottom:{style:'shorts',color:'#2a2d33'}},
  heavy:{base:'male',stature:175,age:.62,muscle:.5,weight:.9,skin:'#d9a984',eye:'#5a6a7a',hair:{style:'short01',color:'#8a8a8a'},top:{style:'tee',color:'#2e3a46'},bottom:{style:'trousers',color:'#3a3a3a'}},
};
const VIEWS={ // [targetY as fraction of height or 'eye', distance(m) or 'fit', direction]
  front:['body',[0,.06,1]],profile:['body',[1,.06,0]],profileR:['body',[-1,.06,0]],three:['body',[.62,.08,.78]],full:['body',[0,.0,1]],face:['eye',[0,.03,1],.62],face3:['eye',[.55,.05,.83],.62],face_profile:['eye',[1,.03,0],.62],back:['body',[0,.06,-1]],head3:['eye',[.55,.05,.83],1.1],headback:['eye',[0,.03,-1],1.1],headprofile:['eye',[1,.03,0],1.1],headtop:['eye',[0,1,.08],1.1],
};
if(process.env.NEW){ /* the new pipeline: groomed hair cards, tone-fitted skin with layers, beard */
  Object.assign(LOOKS.male,{skinFit:1,skin:'#b98560',hair:{style:'g:texcrop',color:'#2b1b12'},beard:{style:'b:short',color:'#2b1b12'},skinx:{pigment:.6,veins:.5,bodyHair:.5,wrinkles:.1,lips:.4,blush:.15}});
  Object.assign(LOOKS.female,{beard:{style:'none',color:'#000000'},skinFit:1,skin:'#e3b896',hair:{style:'g:longlayer',color:'#5a3a24'},skinx:{pigment:.6,veins:.4,freckles:.5,freckleColor:'#9a5a35',lips:.6,blush:.3,makeup:{lip:'#b5555f',lipAmt:.5,liner:1,wing:1}}});}
if(process.env.EXTRA){const X=JSON.parse(process.env.EXTRA.startsWith('{')?process.env.EXTRA:readFileSync(process.env.EXTRA,'utf8'));for(const k in X)LOOKS[k]=Object.assign(LOOKS[k]||{},X[k]);}
const looks=looksArg.split(','),views=viewsArg.split(',');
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
await send('Runtime.enable');await send('Page.enable');await mkdir(out,{recursive:true});
const W=+(process.env.W||840),Hh=+(process.env.H||1200);
await send('Emulation.setDeviceMetricsOverride',{width:W,height:Hh,deviceScaleFactor:1,mobile:false});
await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('n0.figlight','"+(process.env.LIGHT||'Showroom')+"');localStorage.setItem('n0.figtier','"+(process.env.TIER||'High')+"');"+(process.env.INIT||'')});
await send('Page.navigate',{url:base+'/character.html'});
for(let i=0;i<240;i++){await sleep(500);if(await ev('!!(window.__hum&&window.__cam)'))break;}
await ev("(()=>{const s=document.createElement('style');s.textContent='#panel,#top,#fload,#ft,#n-launch,#fsh,#fsring{opacity:0!important;pointer-events:none!important}';document.head.appendChild(s);})()");
for(const lk of looks){
  const L=LOOKS[lk];if(!L){console.log('unknown look',lk);continue;}
  await ev(`(async()=>{const H=window.__hum;const S=Object.assign(structuredClone(H.S),${JSON.stringify(L)});S.pose=${JSON.stringify(process.env.POSE||'Normal')};S.expr=${JSON.stringify(L.expr||{})};await window.__setState(S);await H.setBase&&0;return 1})()`);
  await sleep(+(process.env.SETTLE||9000));
  if(process.env.PRE){await ev(readFileSync(process.env.PRE,'utf8'));await sleep(1500);}
  if(process.env.PROBE&&(!process.env.PROBE_LAST||lk===looks[looks.length-1])){const r=await ev(readFileSync(process.env.PROBE,'utf8'));if(typeof r==='string'&&r.startsWith('data:image')){await writeFile(join(out,'probe-'+lk+'.png'),Buffer.from(r.split(',')[1],'base64'));console.log(lk,'PROBE png');}else console.log(lk,'PROBE',typeof r==='string'?r:JSON.stringify(r));if(!process.env.PROBE_LAST)continue;}
  for(const v of views){const V=VIEWS[v];if(!V){console.log('unknown view',v);continue;}
    await ev(`(()=>{const H=window.__hum,C=window.__cam,T=H.root.position.constructor,V=${JSON.stringify(V)};
      const THREE_V=(a)=>new T(a[0],a[1],a[2]);const hgt=H.stature?H.stature():null;
      const box=(()=>{let mx=0;H.body.geometry.computeBoundingBox();const b=H.body.geometry.boundingBox;return b.max.y})();
      const eL=H.root.getObjectByName('Eye.L'),eR=H.root.getObjectByName('Eye.R'),a=new T(),b=new T();eL.getWorldPosition(a);eR.getWorldPosition(b);const ep=a.add(b).multiplyScalar(.5);
      let t,d;if(V[0]==='eye'){t=new T(ep.x,ep.y-.012,ep.z);d=V[2];}else{const top=ep.y+.11;t=new T(0,top*.52,0);d=${v==='full'?'top_()':'top_()'};}
      function top_(){return Math.max(3,(ep.y+.11)*2.3)}
      const dir=THREE_V(V[1]).normalize();C.snapCam(t,d,dir);if(window.__three){window.__three.camera.clearViewOffset();window.__three.camera.updateProjectionMatrix();}else{/* older bundle: the view offset stays */}return 1})()`);
    await sleep(1800);
    let shot=null;for(let k=0;k<3&&!(shot&&shot.data);k++)shot=await Promise.race([send('Page.captureScreenshot',{format:'png'}),sleep(30000).then(()=>null)]);
    if(!shot||!shot.data){console.log(lk+'/'+v,'screenshot failed');continue;}
    await writeFile(join(out,`${label}-${lk}-${v}.png`),Buffer.from(shot.data,'base64'));console.log(`${label}-${lk}-${v}.png`);
  }}
console.log(errors.length?'errors: '+errors.slice(0,5).join(' | '):'no page errors');
ws.close();proc.kill();srv.close();try{rmSync(prof,{recursive:true,force:true});}catch(e){}
