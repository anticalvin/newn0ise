// City frame-time profiler: boots the generated city in headless Chrome (real GPU via Metal by default) and reports fps plus a CPU/GPU breakdown.
// Run: node tools/city-perf.mjs [--sw] [--seconds=5] [--probe]   --sw uses software GL.  --probe toggles shadows / post / culling to find the cost.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const args=process.argv.slice(2),sw=args.includes('--sw'),probe=args.includes('--probe');
const seconds=+((args.find(a=>a.startsWith('--seconds='))||'--seconds=5').split('=')[1]);
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('no Chrome; set CHROME');process.exit(1);}
const srv=createServer(async(q,r)=>{try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const b=await readFile(join(root,p.endsWith('/')?p+'index.html':p));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0perf-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox',...(sw?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-gpu','--use-angle=metal']),'--ignore-gpu-blocklist','--disable-frame-rate-limit','--remote-debugging-port=0','--user-data-dir='+prof,'--mute-audio','about:blank'],{stdio:'ignore'});
let port=0;for(let i=0;i<240&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:180000});if(r.exceptionDetails)return 'threw: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text).split('\n')[0];return r.result.value;};
await send('Runtime.enable');await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:base+'/core.html?start=island&debug=1'});
for(let i=0;i<80;i++){await sleep(500);if(await ev('!!(window.n0&&n0.app&&n0.app.phys&&n0.app.phys.ready)'))break;}
const setup=await ev(`(async()=>{const r=n0.exec({cmd:'biome.build',biome:'city',seed:7});if(!r.ok)return r;const a=n0.app;for(let i=0;i<120&&!a.lv.rt;i++)await new Promise(r=>setTimeout(r,50));a.ui.hideStart();a.cam.target.copy(a.player.pos);a.rig.snap();await new Promise(r=>setTimeout(r,1500));return true})()`);
if(setup!==true){console.log('setup failed',JSON.stringify(setup));process.exit(1);}
const settle=+((args.find(a=>a.startsWith('--settle='))||'--settle=0').split('=')[1]);if(settle)await sleep(settle*1000);
if(args.includes('--street')){await ev(`(async()=>{const a=n0.app;a.player.respawn(0,0,0);a.rig.setView(Math.PI,.2,6);a.rig.snap();await new Promise(r=>setTimeout(r,1500));return true})()`);}
// walk forward so the sample includes streaming and culling in motion
const measure=label=>ev(`(async()=>{const a=n0.app;const t=[];let last=await new Promise(requestAnimationFrame);const end=last+${seconds*1000};while(last<end){const n=await new Promise(requestAnimationFrame);t.push(n-last);last=n}t.sort((x,y)=>x-y);const q=p=>t[Math.min(t.length-1,Math.floor(t.length*p))];const i=a.renderer.info;
 return {label:${JSON.stringify(label)},fps:+(1000/(t.reduce((s,x)=>s+x,0)/t.length)).toFixed(1),p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),worst:+t[t.length-1].toFixed(1),calls:i.render.calls,tris:i.render.triangles,pr:a.pr,perfLevel:a.perfLevel||0,sys:a.session&&a.session.systems&&a.session.systems.timing}})()`);
await ev('n0.app.input.keys.add("w");void 0');
console.log(JSON.stringify(await measure('baseline')));
if(probe){
  const P=async(label,js)=>{await ev(js);await sleep(600);console.log(JSON.stringify(await measure(label)))};
  await P('no sun shadow',`(()=>{const s=n0.app.env.sun;s.castShadow=false;void 0})()`);
  await P('+ no post',`(()=>{n0.app.post.on=false;void 0})()`);
  await P('+ half res',`(()=>{n0.app.renderer.setPixelRatio(.5);void 0})()`);
}
if(args.some(x=>x.startsWith('--eval='))){const f=args.find(x=>x.startsWith('--eval=')).slice(7);console.log(JSON.stringify(await ev(readFileSync(f,'utf8')),null,1));}
if(args.includes('--split')){
  console.log(JSON.stringify(await ev(`(async()=>{const a=n0.app,R=a.renderer,T={};const wrap=(o,k,name)=>{const f=o[k];o[k]=function(...x){const t=performance.now();const r=f.apply(this,x);T[name]=(T[name]||0)+performance.now()-t;T[name+'#']=(T[name+'#']||0)+1;return r}};
   wrap(R,'render','render');wrap(a,'fixedStep','fixedStep');wrap(a.phys,'step','phys.step');wrap(a.phys.world,'step','rapier.step');wrap(a.combat,'step','combat.step');wrap(a.lightpool,'update','lightpool');wrap(a.env,'update','env.update');wrap(a.weather,'update','weather');wrap(a.fx,'update','fx');wrap(a.phys,'interp','interp');wrap(a.combat.cityActors,'tick','cityActors.tick');wrap(a.combat,'propDamage','propDamage');wrap(a.combat,'enemies','enemies');wrap(Object.getPrototypeOf(a.player),'step','actor.step');for(const x of a.combat.actors){if(x.brain&&!x.__w){x.__w=1;wrap(x.brain,'update','brain');if(x.social)wrap(x.social,'update','social');}}wrap(a.phys.cc,'computeColliderMovement','cc.compute');wrap(a.phys,'moveActor','moveActor');wrap(a.phys.world,'updateSceneQueries','updSQ');wrap(a.phys,'suspendActor','suspendActor');wrap(a.phys.impacts,'collect','impacts.collect');wrap(a.phys.impacts,'dispatch','impacts.dispatch');if(a.lv.rt&&a.lv.rt.cull)wrap(a.lv.rt.cull,'update','cull');if(a.lv.rt)wrap(a.lv.rt,'step','rt.step');
   let fr=0;const t0=performance.now();await new Promise(r=>{const f=()=>{fr++;if(performance.now()-t0<${seconds*1000})requestAnimationFrame(f);else r()};requestAnimationFrame(f)});
   const o={frames:fr,ms:+(performance.now()-t0).toFixed(0)};for(const k in T)o[k]=k.endsWith('#')?T[k]:+(T[k]/fr).toFixed(2);return o})()`)));
}
if(args.includes('--cpu')){
  await send('Profiler.enable');await send('Profiler.setSamplingInterval',{interval:500});await send('Profiler.start');
  await sleep(seconds*1000);const {profile}=await send('Profiler.stop');
  const self=new Map(),byId=new Map(profile.nodes.map(n=>[n.id,n]));const dt=profile.timeDeltas;
  profile.samples.forEach((sid,i)=>{const n=byId.get(sid),cf=n.callFrame,k=cf.functionName+' '+cf.url.split('/').pop()+':'+cf.lineNumber;self.set(k,(self.get(k)||0)+(dt[i]||0));});
  const tot=[...self.values()].reduce((a,b)=>a+b,0);
  console.log('CPU self time (top 25), total ms',(tot/1000).toFixed(0));
  [...self.entries()].sort((a,b)=>b[1]-a[1]).slice(0,25).forEach(([k,v])=>console.log((v/1000).toFixed(0).padStart(7)+'ms '+(100*v/tot).toFixed(1).padStart(5)+'% '+k));
}
const shotArg=args.find(a=>a.startsWith('--shot='));if(shotArg){const {data}=await send('Page.captureScreenshot',{format:'png'});(await import('node:fs')).writeFileSync(shotArg.slice(7),Buffer.from(data,'base64'));}
await ev('n0.app.input.keys.delete("w");void 0');
ws.close();proc.kill();srv.close();process.exit(0);
