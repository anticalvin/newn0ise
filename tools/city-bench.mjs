// Repeatable CITY benchmark. Boots seeded generated cities in headless Chrome, flies a fixed camera path (a pure function of time, so before/after runs see the same frames)
// at street level and from a rooftop while pedestrians and traffic run, and prints frame-time percentiles, hitch counts, draw calls, triangles, geometries, textures and heap as JSON.
//   node tools/city-bench.mjs [--seeds=7,11,23] [--views=street,rooftop] [--seconds=10] [--gpu=metal|sw] [--size=5] [--label=name] [--out=file.json] [--check]
//   --gpu=metal (default) uses this machine's real GPU through ANGLE/Metal; --gpu=sw is SwiftShader (software GL: numbers are a floor, labelled as such in the output).
//   --check compares against tools/fixtures/city-perf-budget.json and exits 1 on a regression: structural numbers (draw calls, triangles, geometries, textures, heap) always; frame times only with --frames on a real GPU
//   (frame times depend on what else the machine is doing, so they are advisory by default; run on an idle machine).
import {withCity} from './lib/citypage.mjs';
import {writeFileSync, readFileSync, existsSync, mkdirSync} from 'node:fs';
import {execSync} from 'node:child_process';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const seeds = arg('seeds', '7,11,23').split(',').map(Number), views = arg('views', 'street,rooftop').split(','), seconds = +arg('seconds', 10), gpu = arg('gpu', 'metal'), size = +arg('size', 5), label = arg('label', 'run'), out = arg('out', ''), check = process.argv.includes('--check');
const cpu = (() => { try { return execSync('sysctl -n machdep.cpu.brand_string').toString().trim(); } catch (e) { return process.platform; } })();

// in-page: install the camera path, run `seconds` of frames, return the measurements
const measure = (view, secs) => `(async()=>{
  const a=n0.app,THREE=a.camera.position.constructor,T0=performance.now(),cam=a.camera;
  const path={ // each view: a pure function of seconds -> [px,py,pz, lx,ly,lz]
    street:t=>{const u=t/${secs};return [-20+u*40,2.1,-24+Math.sin(u*6.283)*3, -20+u*40+Math.sin(u*3.1)*6,1.6,-24+14*Math.cos(u*4)]},
    rooftop:t=>{const u=t/${secs},a1=u*6.283;return [-34+Math.cos(a1)*6,26,-30+Math.sin(a1)*6, -10+Math.cos(a1*.5)*20,5,-24+Math.sin(a1*.5)*18]},
    aerial:t=>{const u=t/${secs},a1=u*6.283;return [Math.cos(a1)*70,60,Math.sin(a1)*70, 0,4,0]}}['${view}'];
  const base=a.player.pos,start=path(0);
  if('${view}'==='street'){a.player.respawn(start[0],start[2],0,a.terrain.hAt(start[0],start[2])+.2);}else{a.player.respawn(-24,-24,0,a.terrain.hAt(-24,-24)+.2);}
  const u=a.rig.update;a.rig.update=function(dt,c){u.call(this,dt,c);const t=(performance.now()-T0)/1000,p=path(t);cam.position.set(p[0],p[1],p[2]);cam.lookAt(p[3],p[4],p[5]);};
  const longs=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>longs.push(e.duration))).observe({entryTypes:['longtask']})}catch(e){}
  await new Promise(r=>setTimeout(r,2500));   // settle: streaming, culling and the first frames after the move are not measured
  const ft=[],heap=[];let last=await new Promise(requestAnimationFrame);const t0=last,end=last+${secs}*1000,calls=[],tris=[];
  while(last<end){const n=await new Promise(requestAnimationFrame);ft.push(n-last);last=n;const i=a.renderer.info;calls.push(i.render.calls);tris.push(i.render.triangles);if(performance.memory)heap.push(performance.memory.usedJSHeapSize/1048576);}
  a.rig.update=u;
  const s=[...ft].sort((x,y)=>x-y),q=p=>+s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2),mean=ft.reduce((x,y)=>x+y,0)/ft.length,med=s[s.length>>1];
  const i=a.renderer.info,hp=[...heap].sort((x,y)=>x-y);
  // GC / periodic stall signature: frames more than 3x the median, and the longest run of frames over 33 ms
  let run=0,maxRun=0;for(const x of ft){if(x>33){run++;maxRun=Math.max(maxRun,run)}else run=0}
  return {frames:ft.length,fps:+(1000/mean).toFixed(1),p50:q(.5),p90:q(.9),p95:q(.95),p99:q(.99),max:+s[s.length-1].toFixed(1),
   hitches:{over33:ft.filter(x=>x>33.4).length,over50:ft.filter(x=>x>50).length,over100:ft.filter(x=>x>100).length,over3xMedian:ft.filter(x=>x>3*med).length,longestRunOver33:maxRun},
   longTasks:{n:longs.length,maxMs:+(Math.max(0,...longs)).toFixed(0)},
   drawCalls:{p50:calls.sort((x,y)=>x-y)[calls.length>>1],max:Math.max(...calls)},triangles:{p50:tris.sort((x,y)=>x-y)[tris.length>>1],max:Math.max(...tris)},
   geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs?i.programs.length:null,heapMB:{p50:+(hp[hp.length>>1]||0).toFixed(0),max:+(hp[hp.length-1]||0).toFixed(0)},pixelRatio:a.pr,perfLevel:a.perfLevel||0}
})()`;

const results = [];
for (const seed of seeds) {
  const t0 = Date.now();
  await withCity({seed, blocks: size, gpu, size: [1280, 720]}, async h => {
    const buildMs = Date.now() - t0;
    const gl = await h.ev(`(()=>{const g=n0.app.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown'})()`);
    const ents = await h.ev(`({entities:n0.app.entities.recs.size,cars:n0.app.lv.rt.cars.length,actors:n0.app.lv.rt.actors.length,pr:n0.app.pr})`);
    for (const view of views) { const r = await h.ev(measure(view, seconds)); results.push({seed, view, gl, buildAndBootMs: buildMs, world: ents, ...r}); console.error(`seed ${seed} ${view}: p50 ${r.p50} p95 ${r.p95} p99 ${r.p99} max ${r.max} ms, ${r.drawCalls.p50} calls, ${(r.triangles.p50 / 1000).toFixed(0)}k tris`); }
  });
}
const worst = k => Math.max(...results.map(r => k(r))), swGL = results.some(r => /swiftshader|software/i.test(r.gl));
const doc = {label, date: new Date().toISOString(), hardware: {cpu, gpuMode: gpu, glRenderer: results[0] && results[0].gl, softwareRendering: swGL, note: swGL ? 'SOFTWARE GL (SwiftShader): frame times are a CPU-rasteriser floor, not a measure of a real GPU' : 'real GPU via headless Chrome ANGLE/Metal; uncapped frame rate, 1280x720 at the adaptive pixel ratio the game chose'},
  config: {seeds, views, seconds, size, viewport: [1280, 720]}, summary: {p50: worst(r => r.p50), p95: worst(r => r.p95), p99: worst(r => r.p99), max: worst(r => r.max), drawCallsP50: worst(r => r.drawCalls.p50), trianglesP50: worst(r => r.triangles.p50), geometries: worst(r => r.geometries), textures: worst(r => r.textures), heapMaxMB: worst(r => r.heapMB.max), over50ms: results.reduce((s, r) => s + r.hitches.over50, 0), over100ms: results.reduce((s, r) => s + r.hitches.over100, 0)}, runs: results};
console.log(JSON.stringify(doc, null, 1));
if (out) { mkdirSync(dirname(out), {recursive: true}); writeFileSync(out, JSON.stringify(doc, null, 1) + '\n'); }
if (check) {
  const f = join(root, 'tools/fixtures/city-perf-budget.json'); if (!existsSync(f)) { console.error('no budget file'); process.exit(1); }
  const B = JSON.parse(readFileSync(f, 'utf8')), fails = [], S = doc.summary;
  for (const [k, lim] of Object.entries(B.structural)) if (S[k] > lim) fails.push(`${k} ${S[k]} > budget ${lim}`);
  if (!swGL && process.argv.includes('--frames')) for (const [k, lim] of Object.entries(B.frameMs)) if (S[k] > lim) fails.push(`${k} ${S[k]} ms > budget ${lim} ms`);
  if (fails.length) { console.error('CITY PERF BUDGET FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
  console.error('city perf budget ok' + (swGL ? ' (structural only: software GL)' : ''));
}
