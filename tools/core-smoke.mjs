// Core smoke test: loads core.html in headless Chrome and exercises the real page (renderer, physics, commands, saves, world import, entities, assets, store).
// Each test runs inside the page and returns true or a string describing the failure. Also records a performance baseline (software GL, so frame rates are a floor, not a target).
// Run: node tools/core-smoke.mjs   Needs Chrome (CHROME=/path/to/chrome).   Writes tools/out/core-baseline.json.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=fileURLToPath(new URL('..',import.meta.url));
const metal = process.argv.includes('--city-gpu') || process.argv.includes('--gpu');   // --gpu: the real graphics card, much faster
const part = (process.argv.find(a => a.startsWith('--part='))?.slice(7) || '1/1').split('/').map(Number);   // --part=1/3: every third test, to run parts side by side
const baselineBundle = process.env.N0_CITY_BASELINE_BUNDLE;
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.glb':'model/gltf-binary','.n0world':'application/json','.wasm':'application/wasm'};
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!chrome){console.error('core-smoke: no Chrome found. Set CHROME=/path/to/chrome.');process.exit(1);}
// an exported player is posted here and opened from a folder with nothing else in it, so a file it forgot to bring is a 404
let player=null;
const srv=createServer(async(q,r)=>{if(q.url==='/__player/game.html'){if(q.method==='POST'){const b=[];for await(const c of q)b.push(c);player=Buffer.concat(b);r.end('ok');}else{r.writeHead(player?200:404,{'content-type':'text/html; charset=utf-8'});r.end(player||'');}return;}try{const p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/,'');const b=await readFile(p==='/assets/core.js' && baselineBundle ? baselineBundle : join(root,p.endsWith('/')?p+'index.html':p));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream'});r.end(b);}catch(e){r.writeHead(404);r.end('nf');}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+srv.address().port;
const prof=mkdtempSync(join(tmpdir(),'n0core-'));
const proc=spawn(chrome,['--headless=new','--no-sandbox',...(metal ? ['--enable-gpu','--use-angle=metal'] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+prof,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
process.on('exit',()=>{for(let i=0;i<5;i++)try{proc.kill('SIGKILL');rmSync(prof,{recursive:true,force:true,maxRetries:4,retryDelay:120});break;}catch(e){/* Chrome is still letting go of a file */}});   // the throwaway profile is ~100 MB: never leave it behind
let port=0;for(let i=0;i<240&&!port;i++){await new Promise(r=>setTimeout(r,250));try{port=+readFileSync(join(prof,'DevToolsActivePort'),'utf8').split('\n')[0];}catch(e){}}
if(!port){console.error('core-smoke: Chrome did not start.');proc.kill();process.exit(1);}
const tab=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const wait=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m.result||m.error);wait.delete(m.id);}
  if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text).split('\n').slice(0,6).map(l=>l.trim().replace(/https?:\/\/[^/]+\//,'')).join(' | '));
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console.error: '+(m.params.args[0]&&(m.params.args[0].value||m.params.args[0].description)||'').toString().slice(0,200));});
const send=(method,params={})=>new Promise(ok=>{const i=++id;wait.set(i,ok);ws.send(JSON.stringify({id:i,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// a page that runs out of memory never answers: say so and go on, instead of hanging the whole run
let ended=false;ws.addEventListener('close',()=>{if(!ended){console.error('core-smoke: Chrome went away before the tests ended');process.exit(1);}});
const crashed=()=>{for(const [i,f] of [...wait]){wait.delete(i);f({exceptionDetails:{text:'the page crashed (out of memory?)'}});}};
ws.addEventListener('message',e=>{if(e.data.includes('"Inspector.targetCrashed"'))crashed();});
await send('Inspector.enable');await send('Runtime.enable');await send('Page.enable');
// Headless Chrome can mark the new target hidden, suspending the world frame loop.
await send('Emulation.setFocusEmulationEnabled',{enabled:true});
// the page is fully bundled (no import map); tests that import src/ modules directly get the vendored three from node_modules
await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{const add=()=>{const s=document.createElement('script');s.type='importmap';s.textContent=JSON.stringify({imports:{three:'/node_modules/three/build/three.module.js',fflate:'/node_modules/fflate/esm/browser.js','three/addons/':'/node_modules/three/examples/jsm/'}});(document.head||document.documentElement).appendChild(s);};if(document.documentElement)add();else{const o=new MutationObserver(()=>{if(document.documentElement){o.disconnect();add();}});o.observe(document,{childList:true});}})();`});
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:120000});if(r.exceptionDetails)return 'threw: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text).split('\n')[0];return r.result.value;};
const open=async url=>{errors.length=0;await send('Page.navigate',{url:base+url});for(let i=0;i<60;i++){await sleep(500);if(await ev('!!(window.__hum||(window.n0&&window.n0.app&&window.n0.app.phys&&(window.n0.app.phys.ready||window.n0.app.phys.failed)))'))break;}await sleep(500);};

// A repeatable browser capture of the generated city and its live frame timings.
const capture = process.argv.find(arg => arg.startsWith('--city-capture=') || arg.startsWith('--city-stills='));
if (capture) {
  try {
    const stills = capture.startsWith('--city-stills=');
    const directory = capture.slice(capture.indexOf('=') + 1);
    await mkdir(directory, { recursive: true });
    for (const [label, width, height, mobile] of [['desktop', 1280, 720, false], ['mobile', 390, 844, true]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
      await open('/core.html?start=island' + (stills ? '' : '&debug=1'));
      const setup = await ev(`(async () => {
        const r = n0.exec({cmd:'biome.build', biome:'city', seed:7});
        if (!r.ok) return r;
        const a = n0.app;
        for (let i = 0; i < 120 && !a.lv.rt; i++) await new Promise(r => setTimeout(r, 50));
        a.ui.hideStart();
        a.guns.give('pistol');
        if (!a.guns.cur) a.guns.equip('pistol');
        a.cam.target.copy(a.player.pos);
        a.cam.target.y += 1.5 * a.player.scale;
        a.rig.setView(Math.PI, .16, 5.2);
        a.rig.snap();
        return { ok: !!a.lv.rt, city: r.stats, bodies: a.phys.world.bodies.len(),
          cars: a.lv.rt?.cars.length, actors: a.lv.rt?.actors.length, props: a.boulders.items.length };
      })()`);
      if (!setup?.ok) throw new Error(JSON.stringify(setup));
      await sleep(1200);
      if (stills) await ev('(async()=>{for(let i=0;i<8;i++)await new Promise(requestAnimationFrame);return true})()');
      const sample = stills ? null : await ev(`(async () => {
        const a = n0.app, times = [];
        const gl = a.renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
        const gpuName = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable';
        const count = ${metal ? 42 : 75};
        let last = await new Promise(requestAnimationFrame);
        for (let i = 0; i < count; i++) {
          const now = await new Promise(requestAnimationFrame);
          times.push(now - last);
          last = now;
        }
        times.sort((a, b) => a - b);
        return { gpuName, p50: times[Math.floor(count * .5)], p95: times[Math.floor(count * .95)], ...n0.telemetry(),
          corePhysicsMs: a.session.systems.timing.physics,
          heapBytes: performance.memory?.usedJSHeapSize };
      })()`);
      for (const pose of ['carry', 'aim']) {
        if (pose === 'aim') { await ev('n0.app.aimv.press(true)'); await sleep(650); }
        if (stills) await ev(`(async()=>{
          for(let i=0;i<48;i++){
            await new Promise(requestAnimationFrame);
            const a=n0.app, d=a.camera.position.distanceTo(a.rig.f);
            if (a.camera.position.y>a.player.pos.y && d>1.5 && d<6 &&
                (${JSON.stringify(pose)}==='carry' || a.aimv.sh>.8)) return true;
          }
          return false;
        })()`);
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(join(directory, label + '-' + pose + '.png'), Buffer.from(shot.data, 'base64'));
      }
      if (!stills && process.env.N0_CITY_FRAMES && label === 'desktop') {
        const frames = join(directory, 'frames');
        await mkdir(frames, { recursive: true });
        await ev('n0.app.aimv.press(false); n0.app.input.keys.add("w"); void 0');
        try {
          for (let i = 0; i < 60; i++) {
            if (i === 30) await ev('n0.app.input.keys.delete("w"); n0.app.aimv.press(true); void 0');
            const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
            await writeFile(join(frames, String(i).padStart(3, '0') + '.jpg'), Buffer.from(shot.data, 'base64'));
            await sleep(55);
          }
        } finally { await ev('n0.app.input.keys.delete("w"); n0.app.aimv.press(false); void 0'); }
      }
      const data = { setup, sample, errors: [...errors] };
      await writeFile(join(directory, label + '.json'), JSON.stringify(data, null, 2));
      console.log('city', label, JSON.stringify(data));
      if (errors.length) process.exitCode = 1;
    }
  } finally { ws.close(); proc.kill(); srv.close(); }
  process.exit(process.exitCode || 0);
}

/* tests: [name, url, async body]. The body sees `n0` and returns true or a failure string. */
const T=[];const t=(name,url,body)=>T.push([name,url,body]);
t('page loads, renders, physics ready','/core.html?start=island',`async()=>{const a=n0.app;await new Promise(r=>setTimeout(r,800));const i=a.renderer.info.render;if(!i.calls)return 'no draw calls';if(!a.phys.ready)return 'physics: '+a.phys.error;if(a.terrain.preset!=='blank')return 'preset '+a.terrain.preset;return true}`);
t('rng: seeded streams are reproducible from one seed','/core.html?start=island',`async()=>{const r=n0.exec({cmd:'rng.seed',seed:12345});if(!r.ok)return 'rng.seed failed';const m=await import('/src/core/rng.js');const a=m.stream('test/a'),b=m.stream('test/b');m.reseed(777);const x=[a(),a(),b()];m.reseed(777);const y=[a(),a(),b()];if(x.join()!==y.join())return 'not reproducible '+x+' vs '+y;if(x[0]===x[2])return 'streams not independent';const s=m.snapshot();const n=a();m.restore(s);return a()===n||'snapshot/restore did not replay'}`);
t('describe lists the command set','/core.html?start=island',`async()=>{const d=n0.exec({cmd:'describe'});const need=['scene.new','terrain.stroke','environment.set','scatter.add','world.import','spawn.set','undo','redo'];const miss=need.filter(k=>!d.commands[k]);return miss.length?'missing '+miss:true}`);
t('terrain stroke, undo, redo','/core.html?start=island',`async()=>{const a=n0.app,h0=a.terrain.hAt(0,0);n0.exec({cmd:'terrain.stroke',tool:'raise',center:[0,0],radius:8,strength:1,duration:1});const h1=a.terrain.hAt(0,0);if(!(h1>h0+0.5))return 'raise did nothing '+h0+' '+h1;n0.exec({cmd:'undo'});if(Math.abs(a.terrain.hAt(0,0)-h0)>1e-4)return 'undo failed';n0.exec({cmd:'redo'});return Math.abs(a.terrain.hAt(0,0)-h1)<1e-4||'redo failed'}`);
t('physics heightfield matches terrain','/core.html?start=coast',`async()=>{const a=n0.app;for(const [x,z] of [[-60,30],[40,-70],[10,90],[70,55]]){const c=a.phys.castDown(x,z),h=a.terrain.hAt(x,z);if(c==null||Math.abs(c-h)>0.05)return 'at '+x+','+z+' physics '+c+' terrain '+h}return true}`);
t('save v3+, reload round trip','/core.html?start=island',`async()=>{const a=n0.app,c=n0.core;n0.exec({cmd:'terrain.stroke',tool:'raise',center:[-30,20],radius:10,strength:0.6});n0.exec({cmd:'scatter.add',center:[40,40],radius:20,count:6});n0.exec({cmd:'environment.set',time:19.5});const h=a.terrain.hAt(-30,20),p=a.palms.items.length,j=JSON.stringify(await c.serialize());n0.exec({cmd:'scene.new',preset:'coast'});await c.load(JSON.parse(j));if(a.terrain.preset!=='blank')return 'preset lost';if(Math.abs(a.terrain.hAt(-30,20)-h)>1e-3)return 'terrain lost';if(a.palms.items.length!==p)return 'palms lost';return Math.abs(a.env.p.time-19.5)<1e-6||'env lost'}`);
t('v3 scene file still loads','/core.html?start=island',`async()=>{const a=n0.app,c=n0.core;const d=await c.serialize();d.version=3;delete d.entities;delete d.assetsUsed;await c.load(JSON.parse(JSON.stringify(d)));return true}`);
t('.n0world import reports unsupported parts','/core.html?start=island',`async()=>{const w=await (await fetch('/worlds/room-with-door.n0world')).json();const r=n0.exec({cmd:'world.import',world:w});if(!r.ok)return r.msg;if(!(r.report||[]).some(x=>x.level==='unsupported'))return 'no unsupported report';n0.exec({cmd:'undo'});return n0.app.worlds.length===0||'undo left the world'}`);
t('bad commands fail without changing the scene','/core.html?start=island',`async()=>{const a=n0.app;const h=a.terrain.hAt(0,0),n=n0.core.hist.length;const rs=[n0.exec({cmd:'terrain.stroke',tool:'nuke',center:[0,0]}),n0.exec({cmd:'scene.new',preset:'moon'}),n0.exec({cmd:'nope'}),n0.exec({})];if(rs.some(r=>r.ok))return 'a bad command succeeded';return a.terrain.hAt(0,0)===h&&n0.core.hist.length===n||'state changed'}`);
t('api batch + render + camera','/core.html?start=island',`async()=>{const {createCoreApi}=await import('/src/core/api.js');const api=createCoreApi(n0.app);const b=await api.run({cmd:'batch',ops:[{cmd:'environment.set',time:9},{cmd:'state'}]});if(b.results.some(x=>x.error))return 'batch error';const r=await api.run({cmd:'render',width:320});if(!(r.base64&&r.base64.length>2000))return 'render empty';return true}`);

const only=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const fs=await import('node:fs');let extra=[];
try{const ex=await import('./core-smoke-extra.mjs');extra=ex.tests||[];}catch(e){}
try{const wx=await import('./core-smoke-world.mjs');extra=extra.concat(wx.tests||[]);}catch(e){}
try{const kt=await import("./core-smoke-kits.mjs");extra=extra.concat(kt.tests||[]);}catch(e){console.error("kits tests failed to load:",e.message);}
try{const bw=await import('./core-smoke-blackwater.mjs');extra=extra.concat(bw.tests||[]);}catch(e){console.error('blackwater tests failed to load:',e.message);}
try{const mv=await import("./core-smoke-moves.mjs");extra=extra.concat(mv.tests||[]);}catch(e){console.error("moves tests failed to load:",e.message);}
try{const sm=await import('./core-smoke-summit.mjs');extra=extra.concat(sm.tests||[]);}catch(e){console.error('summit tests failed to load:',e.message);}
try{const pk=await import('./core-smoke-peaks.mjs');extra=extra.concat(pk.tests||[]);}catch(e){console.error('peaks tests failed to load:',e.message);}
try{const sd=await import('./core-smoke-sand.mjs');extra=extra.concat(sd.tests||[]);}catch(e){console.error('sand tests failed to load:',e.message);}
try{const ct=await import('./core-smoke-city.mjs');extra=extra.concat(ct.tests||[]);}catch(e){console.error('city tests failed to load:',e.message);}
try{const sf=await import('./core-smoke-surface.mjs');extra=extra.concat(sf.tests||[]);}catch(e){console.error('surface tests failed to load:',e.message);}
try{const wp=await import('./core-smoke-weapons.mjs');extra=extra.concat(wp.tests||[]);}catch(e){console.error('weapon tests failed to load:',e.message);}
try{const jb=await import('./core-smoke-jobs.mjs');extra=extra.concat(jb.tests||[]);}catch(e){console.error('job tests failed to load:',e.message);}
try{const lf=await import('./core-smoke-life.mjs');extra=extra.concat(lf.tests||[]);}catch(e){console.error('life tests failed to load:',e.message);}
try{const fl=await import('./core-smoke-flow.mjs');extra=extra.concat(fl.tests||[]);}catch(e){console.error('flow tests failed to load:',e.message);}
try{const pr=await import('./core-smoke-prowl.mjs');extra=extra.concat(pr.tests||[]);}catch(e){console.error('prowl tests failed to load:',e.message);}
try{const ic=await import('./core-smoke-icons.mjs');extra=extra.concat(ic.tests||[]);}catch(e){console.error('icons tests failed to load:',e.message);}
try{const dn=await import('./core-smoke-dens.mjs');extra=extra.concat(dn.tests||[]);}catch(e){console.error('dens tests failed to load:',e.message);}
try{const yd=await import('./core-smoke-yards.mjs');extra=extra.concat(yd.tests||[]);}catch(e){console.error('yards tests failed to load:',e.message);}
try{const lv=await import('./core-smoke-living.mjs');extra=extra.concat(lv.tests||[]);}catch(e){}
try{const lv2=await import('./core-smoke-level.mjs');extra=extra.concat(lv2.tests||[]);}catch(e){}
try{const fx=await import('./core-smoke-files.mjs');extra=extra.concat(fx.tests||[]);}catch(e){console.error('files tests failed to load:',e.message);}
try{const sv=await import('./core-smoke-save.mjs');extra=extra.concat(sv.tests||[]);}catch(e){console.error('save tests failed to load:',e.message);}
try{const rs=await import('./core-smoke-resources.mjs');extra=extra.concat(rs.tests||[]);}catch(e){console.error('resources tests failed to load:',e.message);}
try{const pf=await import('./core-smoke-prefabs.mjs');extra=extra.concat(pf.tests||[]);}catch(e){console.error('prefabs tests failed to load:',e.message);}
try{const pl=await import('./core-smoke-play.mjs');extra=extra.concat(pl.tests||[]);}catch(e){console.error('play tests failed to load:',e.message);}
try{const bl=await import('./core-smoke-building.mjs');extra=extra.concat(bl.tests||[]);}catch(e){console.error('building tests failed to load:',e.message);}
try{const sg=await import('./core-smoke-storage.mjs');extra=extra.concat(sg.tests||[]);}catch(e){console.error('storage tests failed to load:',e.message);}
try{const ms=await import('./core-smoke-modelscript.mjs');extra=extra.concat(ms.tests||[]);}catch(e){console.error('modelscript tests failed to load:',e.message);}
try{const gg=await import('./core-smoke-geo.mjs');extra=extra.concat(gg.tests||[]);}catch(e){console.error('geo tests failed to load:',e.message);}
try{const ww=await import('./core-smoke-workspace.mjs');extra=extra.concat(ww.tests||[]);}catch(e){}
try{const sx=await import('./core-smoke-studio.mjs');extra=extra.concat(sx.tests||[]);}catch(e){}
try{const fl=await import('./core-smoke-firstlight.mjs');extra=extra.concat(fl.tests||[]);}catch(e){}
try{const ch=await import('./core-smoke-character.mjs');extra=extra.concat(ch.tests||[]);}catch(e){}
try{const ix=await import('./core-smoke-interact.mjs');extra=extra.concat(ix.tests||[]);}catch(e){console.error('interact tests failed to load:',e.message);}
try{const sy=await import('./core-smoke-story.mjs');extra=extra.concat(sy.tests||[]);}catch(e){console.error('story tests failed to load:',e.message);}
try{const al=await import('./core-smoke-behaviour.mjs');extra=extra.concat(al.BEHAVIOUR_TESTS);}catch(e){console.error('life tests failed to load:',e.message);}
try{const m=await import('./core-smoke-edit.mjs');extra=extra.concat(m.EDIT_TESTS);}catch(e){console.error('editing tests failed to load:',e.message);}
try{const m=await import('./core-smoke-mood.mjs');extra=extra.concat(m.MOOD_TESTS);}catch(e){console.error('mood tests failed to load:',e.message);}
try{const st=await import('./core-smoke-starters.mjs');extra=extra.concat(st.tests||[]);}catch(e){console.error('starter tests failed to load:',e.message);}
try{const cp=await import('./core-smoke-components.mjs');extra=extra.concat(cp.tests||[]);}catch(e){console.error('component tests failed to load:',e.message);}
try{const sd=await import('./core-smoke-sdf.mjs');extra=extra.concat(sd.tests||[]);}catch(e){console.error('sdf tests failed to load:',e.message);}
try{const md=await import('./core-smoke-models.mjs');extra=extra.concat(md.tests||[]);}catch(e){console.error('model tests failed to load:',e.message);}
try{const vh=await import('./core-smoke-vehicles.mjs');extra=extra.concat(vh.tests||[]);}catch(e){console.error('vehicle tests failed to load:',e.message);}
try{const ph=await import('./core-smoke-phone.mjs');extra=extra.concat(ph.tests||[]);}catch(e){console.error('phone tests failed to load:',e.message);}
try{const ah=await import('./core-smoke-afterhours.mjs');extra=extra.concat(ah.tests||[]);}catch(e){console.error('after hours tests failed to load:',e.message);}
try{const hd=await import('./core-smoke-horde.mjs');extra=extra.concat(hd.tests||[]);}catch(e){console.error('horde tests failed to load:',e.message);}
try{const en=await import('./core-smoke-engine.mjs');extra=extra.concat(en.tests||[]);}catch(e){console.error('engine tests failed to load:',e.message);}
try{const mo=await import('./core-smoke-modules.mjs');extra=extra.concat(mo.tests||[]);}catch(e){console.error('module tests failed to load:',e.message);}
try{const vx=await import('./core-smoke-voxel.mjs');extra=extra.concat(vx.tests||[]);}catch(e){console.error('voxel tests failed to load:',e.message);}
try{const mo2=await import('./core-smoke-motion.mjs');extra=extra.concat(mo2.tests||[]);}catch(e){console.error('motion tests failed to load:',e.message);}
try{const me=await import('./core-smoke-mechanics.mjs');extra=extra.concat(me.tests||[]);}catch(e){console.error('mechanics tests failed to load:',e.message);}
try{const de=await import("./core-smoke-direction.mjs");extra=extra.concat(de.tests||[]);}catch(e){console.error("direction tests failed to load:",e.message);}
try{const am=await import('./core-smoke-aim.mjs');extra=extra.concat(am.tests||[]);}catch(e){console.error('aim tests failed to load:',e.message);}
try{const ml=await import('./core-smoke-mmaloop.mjs');extra=extra.concat(ml.tests||[]);}catch(e){console.error('mma loop tests failed to load:',e.message);}
try{const mm=await import('./core-smoke-mma.mjs');extra=extra.concat(mm.tests||[]);}catch(e){console.error('mma tests failed to load:',e.message);}
try{const ec=await import('./core-smoke-encounters.mjs');extra=extra.concat(ec.tests||[]);}catch(e){console.error('encounter tests failed to load:',e.message);}
try{const pp=await import('./core-smoke-people.mjs');extra=extra.concat(pp.tests||[]);}catch(e){console.error('people tests failed to load:',e.message);}
try{const ws=await import('./core-smoke-worldsvc.mjs');extra=extra.concat(ws.tests||[]);}catch(e){console.error('worldsvc tests failed to load:',e.message);}
try{const ac=await import('./core-smoke-access.mjs');extra=extra.concat(ac.tests||[]);}catch(e){console.error('access tests failed to load:',e.message);}
try{const cl=await import('./core-smoke-clips.mjs');extra=extra.concat(cl.tests||[]);}catch(e){console.error('clips tests failed to load:',e.message);}
try{const nv=await import('./core-smoke-nav.mjs');extra=extra.concat(nv.tests||[]);}catch(e){console.error('nav tests failed to load:',e.message);}
try{const rl=await import('./core-smoke-realism.mjs');extra=extra.concat(rl.tests||[]);}catch(e){console.error('realism tests failed to load:',e.message);}
extra=extra.concat((await import('./core-smoke-soma.mjs')).tests);
extra=extra.concat((await import('./core-smoke-unified.mjs')).tests);
extra=extra.concat((await import('./core-smoke-film.mjs')).tests);
for(const [n,u,b,vp] of extra)T.push([n,u,b,vp]);   // vp: an optional [width,height] phone screen for that one test
let fail=0,turn=0;const base0={};
for(const [name,url,body,vp] of T){
  if(only.length&&!only.some(o=>name.includes(o)))continue;
  if(turn++%part[1]!==part[0]-1)continue;
  if(vp)await send('Emulation.setDeviceMetricsOverride',{width:vp[0],height:vp[1],deviceScaleFactor:1,mobile:true});
  await open(url);
  let r=await Promise.race([ev('('+body+')()'),sleep(180000).then(()=>'no answer after 3 minutes')]);
  if(vp)await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  if(r===true && name.startsWith('soma-03:')) console.log('  SOMA',JSON.stringify(await ev('window.somaBench')));
  if(r===true&&errors.length)r='console errors: '+errors[0];
  console.log((r===true?'  ok   ':'  FAIL ')+name+(r===true?'':'  → '+r)+(r!==true&&errors.length?'  [page error: '+errors[0]+']':''));if(r!==true)fail++;
}
/* screenshots of the store (software GL; for a human to look at, not asserted): node tools/core-smoke.mjs --shots */
if(process.argv.includes('--shots')){
  await mkdir(join(root,'ui-shots'),{recursive:true});
  await open('/core.html?start=island&debug=1');
  await ev(`(async()=>{const a=n0.app;n0.exec({cmd:'environment.set',time:12,cloud:0.2});const r=n0.exec({cmd:'prefab.build',type:'retail.convenience',id:'store001',seed:42,at:[0,0],parameters:{condition:'worn'}});n0.exec({cmd:'store.door',id:'store001',open:true});a.setMode('edit');a.cam.target.set(0,1,0);a.cam.dist=22;a.cam.pitch=0.5;a.cam.yaw=0.5;await new Promise(r=>setTimeout(r,2500));return r.ok})()`);
  let shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'ui-shots','core-store-outside.png'),Buffer.from(shot.data,'base64'));
  await ev(`(async()=>{const a=n0.app;a.cam.dist=7;a.cam.pitch=0.9;a.cam.target.set(-3,0.8,-0.5);await new Promise(r=>setTimeout(r,2500));return 1})()`);
  shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'ui-shots','core-store-inside.png'),Buffer.from(shot.data,'base64'));
  console.log('  shots written to ui-shots/core-store-*.png');
}
if(process.argv.includes('--shots-surface')){
  const wsx=await import('./core-smoke-world.mjs');await mkdir(join(root,'docs','city'),{recursive:true});
  for(const [nm,q] of [['before','&surface=0'],['after','']]){
    for(const [vp,w,h,mob] of [['phone',390,844,true],['desktop',1280,800,false]]){
      await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:mob});
      await open('/core.html?start=world'+q);const m=await ev('('+wsx.SURFACE_FRAME+')()');
      const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'docs','city','surface-'+nm+'-'+vp+'.png'),Buffer.from(shot.data,'base64'));
      console.log('  surface frame',nm,vp,JSON.stringify(m));
    }
  }
}
if(process.argv.includes('--shots-junction')){
  await mkdir(join(root,'docs','city'),{recursive:true});await send('Emulation.setDeviceMetricsOverride',{width:1000,height:700,deviceScaleFactor:1,mobile:false});
  await open('/core.html?start=world');
  const r=await ev(`(async()=>{const g=n0.geo,a=n0.app;const t0=performance.now();while(performance.now()-t0<60000){if(g.ready&&[...g.tiles.values()].filter(x=>x.state==='ready').length>=6)break;await new Promise(r=>setTimeout(r,250));}
   const rm=await import('/projects/templates/open-world/roads.js');let best=null;for(const t of g.tiles.values()){if(t.state!=='ready')continue;for(const n of rm.junctionNodes(t.data)){if(n.deg>=4&&n.w>=8&&(!best||n.w>best.w))best={x:t.ox+n.x,z:t.oz+n.z,w:n.w,deg:n.deg};}}
   if(!best)return 'no junction';g.god={x:best.x,z:best.z,yaw:0,speed:0,dist:34,high:false};a.cam.dist=34;a.cam.pitch=1.35;a.cam.yaw=0.3;const f0=a.renderer.info.render.frame;while(a.renderer.info.render.frame<f0+40)await new Promise(r=>setTimeout(r,100));return best})()`);
  const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'docs','city','junction-after.png'),Buffer.from(shot.data,'base64'));console.log('  junction frame',JSON.stringify(r));
}
if(process.argv.includes('--shots-models')){
  await mkdir(join(root,'ui-shots'),{recursive:true});
  for(const [nm,w,h,mob] of [['desktop',1280,800,false],['mobile',390,844,true]]){
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:mob});
    await open('/core.html?start=blank');await sleep(2500);
    await ev(`(async()=>{const a=n0.app;await n0.exec({cmd:'model.add',name:'table',at:[0,3]});await n0.exec({cmd:'model.add',name:'chair',at:[0.9,3],yawDeg:-90});await n0.exec({cmd:'model.add',name:'sofa',at:[-2.2,3.5],yawDeg:90});await n0.exec({cmd:'model.add',name:'bookshelf',at:[0,6]});a.setMode('edit');a.cam.target.set(0,0.8,3.5);a.cam.dist=7;a.cam.pitch=0.6;a.cam.yaw=0.4;await new Promise(r=>setTimeout(r,1500));return 1})()`);
    const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(root,'ui-shots','core-models-'+nm+'.png'),Buffer.from(shot.data,'base64'));
  }
  console.log('  shots written to ui-shots/core-models-*.png');
}
{const sw=process.argv.find(a=>a.startsWith('--shots-weapons'));if(sw){const m=await import('./weapon-shots.mjs');await m.shots(sw.split('=')[1]||'game',{ev,send,open,sleep,writeFile,mkdir,join,root});}}
/* performance baseline */
if(only.length){ended=true;ws.close();proc.kill();srv.close();if(fail){console.error('core-smoke: '+fail+' failed');process.exit(1);}console.log('core-smoke: ok');process.exit(0);}   // a named run is only after its own tests
for(const [label,url] of [['blank','/core.html?start=island'],['coast','/core.html?start=coast']]){
  await open(url);await sleep(2500);const tl=await ev('n0.telemetry()');base0[label]=tl;console.log('  base',label.padEnd(6),JSON.stringify(tl));
}
await mkdir(join(root,'tools','out'),{recursive:true});
await writeFile(join(root,'tools','out','core-baseline.json'),JSON.stringify({when:new Date().toISOString(),note:'headless Chrome, software GL (SwiftShader), 1280x800. Frame rates are a floor for CI, not a device target.',chrome:await ev('navigator.userAgent'),baseline:base0},null,1));
ended=true;ws.close();proc.kill();srv.close();
if(fail){console.error('core-smoke: '+fail+' failed');process.exit(1);}
console.log('core-smoke: ok');
