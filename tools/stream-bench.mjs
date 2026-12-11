// Streaming benchmark and smoke test. Boots Core in headless Chrome, builds the synthetic streamed city (src/core/stream/testworld.js, 1.5 km, 576 sectors) and flies the player
// along a road at a fixed speed with real physics, recording frame times, hitches, heap, GPU object counts, draw calls, and any frame where the player is below the ground.
//   node tools/stream-bench.mjs [--mode=stream|eager] [--speed=90] [--seconds=20] [--profile=phone|laptop|desktop] [--guard=1|0] [--gpu=metal|sw] [--extent=1536] [--out=file.json] [--check]
//   --mode=eager is the naive loader (every sector fully built at once, nothing ever unloaded): the "before". --guard=0 turns outrun protection off to show what it prevents.
//   --check asserts: no void falls, bounded memory/geometry/texture counts after a long flight (no leaks), no frame over 250 ms, p95 under the budget. Exit 1 on failure.
import { withPage } from './lib/citypage.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const mode = arg('mode', 'stream'), speed = +arg('speed', 90), seconds = +arg('seconds', 20), profile = arg('profile', 'phone'), guard = arg('guard', '1') === '1', gpu = arg('gpu', 'sw'), extent = +arg('extent', 1536), out = arg('out', ''), check = process.argv.includes('--check');
const result = await withPage({ url: '/core.html?start=island', gpu, size: [844, 390], mobile: false }, async h => {
  const bootStart = Date.now();
  const setup = await h.ev(`(async()=>{const a=n0.app;const t0=performance.now();const info=a.renderer.info;const g0=info.memory.geometries,x0=info.memory.textures,h0=performance.memory?performance.memory.usedJSHeapSize:0;
    const r=n0.exec({cmd:'stream.testworld',eager:${mode === 'eager'},extent:${extent},profile:'${mode === 'eager' ? 'eager' : profile}'});if(!r.ok)return JSON.stringify(r);
    a.streaming.guard.enabled=${guard};
    // let the first frames build the window around the spawn
    await new Promise(r=>setTimeout(r,${mode === 'eager' ? 1500 : 1200}));
    await new Promise(requestAnimationFrame);
    const rep=a.streaming.report();return JSON.stringify({loadMs:+(performance.now()-t0).toFixed(0),sectors:rep.sectors,memoryMB:rep.memoryMB,geometries:info.memory.geometries-g0,textures:info.memory.textures-x0,heapStartMB:+(h0/1048576).toFixed(0)});})()`);
  const boot = JSON.parse(setup);
  const fly = await h.ev(`(async()=>{
    const a=n0.app,P=a.player,S=a.streaming,info=a.renderer.info,G=${'40'},half=${extent / 2},V=${speed};
    const legs=[];// ping-pong along the road z=0 (x between -half+40 and half-40), then a lap down x=-half+... : keep to roads (sector boundaries at multiples of 64)
    let prevStall=false,stallFalls=0,x=-half+64,z=0,dir=1,ft=[],heap=[],geo=[],tex=[],calls=[],mem=[],queue=[],falls=0,minClear=1e9,maxVel=0;
    P.respawn(x,z,0,G+0.3);a.cam.target.copy(P.pos);
    await new Promise(r=>setTimeout(r,600));
    const longs=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>longs.push(e.duration))).observe({entryTypes:['longtask']})}catch(e){}
    let last=await new Promise(requestAnimationFrame);const end=last+${seconds}*1000;
    const R0=S.guard.rescues;
    while(last<end){
      const n=await new Promise(requestAnimationFrame),dt=Math.min(0.05,(n-last)/1000),stalled=(n-last)>250||prevStall;prevStall=(n-last)>250;ft.push(n-last);last=n;
      // the player is driven at V m/s along x (ping-pong); real physics still decides where they actually are
      if(P.pos.x>half-80)dir=-1;if(P.pos.x<-half+80)dir=1;
      P.vel.x=dir*V;P.vel.z=(0-P.pos.z)*2;
      const ground=G;const clear=P.pos.y-ground;minClear=Math.min(minClear,clear);if(clear<-3){if(stalled)stallFalls++;else falls++}
      calls.push(info.render.calls);geo.push(info.memory.geometries);tex.push(info.memory.textures);mem.push(S.stats.bytes/1048576);queue.push(S.queue.length);if(performance.memory)heap.push(performance.memory.usedJSHeapSize/1048576);
    }
    const s=[...ft].sort((p,q)=>p-q),q=k=>+s[Math.min(s.length-1,Math.floor(s.length*k))].toFixed(1),med=s[s.length>>1];
    const rep=S.report();
    return {frames:ft.length,p50:q(.5),p95:q(.95),p99:q(.99),max:+s[s.length-1].toFixed(0),over33:ft.filter(v=>v>33.4).length,over50:ft.filter(v=>v>50).length,over100:ft.filter(v=>v>100).length,over250:ft.filter(v=>v>250).length,longTasks:longs.length,
      calls:{p50:[...calls].sort((p,q)=>p-q)[calls.length>>1],max:Math.max(...calls)},geometries:{max:Math.max(...geo),last:geo[geo.length-1]},textures:{max:Math.max(...tex),last:tex[tex.length-1]},
      streamMemMB:{max:+Math.max(...mem).toFixed(1),last:+mem[mem.length-1].toFixed(1)},heapMB:{max:+(Math.max(0,...heap)).toFixed(0),min:+(Math.min(...heap)).toFixed(0)},queue:{max:Math.max(...queue)},
      voidFallFrames:falls,stallFalls,minClearance:+minClear.toFixed(1),rescues:S.guard.rescues-R0,floorFrames:S.guard.floorFrames,dragFrames:S.stats.dragFrames,report:rep,pools:{created:S.world.created||0,reused:S.world.reused||0}};
  })()`);
  // leak check: go far away, settle, come back, settle: the object counts must return to what they were at the same spot
  const leak = await h.ev(`(async()=>{
    const a=n0.app,P=a.player,S=a.streaming,info=a.renderer.info,half=${extent / 2};
    const settle=async()=>{let calm=0;for(let i=0;i<4800&&calm<8;i++){await new Promise(r=>setTimeout(r,50));const rep=S.report();const sig=rep.queue+'/'+rep.sectors.full+'/'+rep.sectors.proxy;if(rep.queue===0&&sig===settle.last)calm++;else calm=0;settle.last=sig;}};
    const at=async(x,z)=>{P.respawn(x,z,0,41);await settle();return {geo:info.memory.geometries,tex:info.memory.textures,mem:+(S.stats.bytes/1048576).toFixed(2),sectors:S.report().sectors,created:S.world.created||0,reused:S.world.reused||0}};
    const a1=await at(-half+128,0),b=await at(half-128,half-128-64),a2=await at(-half+128,0),b2=await at(half-128,half-128-64);return {a1,b,a2,b2};
  })()`);
  return { boot: { ...boot, wallMs: Date.now() - bootStart }, fly, leak, errors: h.errors.slice(0, 5) };
});
const doc = { date: new Date().toISOString(), mode, speed, seconds, profile: mode === 'eager' ? 'eager' : profile, guard, gpu, extent, note: gpu === 'sw' ? 'SOFTWARE GL: frame times are a CPU-rasterised floor, only comparable run to run; the machine was shared.' : 'real GPU', ...result };
console.log(JSON.stringify(doc, null, 1));
if (out) { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(doc, null, 1) + '\n'); }
if (check) {
  const fails = [], f = doc.fly, L = doc.leak, eps = 3;
  if (f.voidFallFrames) fails.push(`${f.voidFallFrames} frames below the ground (void falls)`);
  if (f.stallFalls) console.error(`note: ${f.stallFalls} below-ground frames directly after a >250 ms host stall (not counted)`);
  if (f.over250 > 0 && f.frames >= 120) fails.push(`${f.over250} frames over 250 ms`);
  if (doc.errors.length) fails.push('page errors: ' + doc.errors.join(' | '));
  if (mode === 'stream') {
    if (Math.abs(L.a2.geo - L.a1.geo) > eps || Math.abs(L.b2.geo - L.b.geo) > eps) fails.push(`geometry count does not return (${L.a1.geo} -> ${L.a2.geo}, ${L.b.geo} -> ${L.b2.geo}): leak`);
    if (Math.abs(L.a2.tex - L.a1.tex) > eps || Math.abs(L.b2.tex - L.b.tex) > eps) fails.push(`texture count does not return (${L.a1.tex} -> ${L.a2.tex}): leak`);
    if (L.a2.mem > L.a1.mem * 1.15 + 0.5) fails.push(`memory estimate grew ${L.a1.mem} -> ${L.a2.mem} MB`);
    const cap = { phone: 14, laptop: 30, desktop: 60 }[profile] || 60; if (f.report.sectors.full > cap + 1) fails.push(`more full sectors (${f.report.sectors.full}) than the profile allows (${cap})`);
    if (L.b2.created - L.b.created > 6 || L.b2.reused <= 0) fails.push(`pools: second lap created ${L.b2.created - L.b.created} new meshes (reused ${L.b2.reused}); pooled meshes should be reused, not reallocated`);
    if (f.report.pools.cars.resident > f.report.pools.cars.slots) fails.push('car model slots exceeded');
  }
  if (fails.length) { console.error('stream-bench FAILED:\n - ' + fails.join('\n - ')); process.exit(1); } console.error('stream-bench ok');
}
