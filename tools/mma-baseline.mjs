// Baseline for the MMA work: an OLDER, non-fighting project (vehicle-yard) driven on a fixed scripted route. Run before and after engine changes:
//   node tools/mma-baseline.mjs [label]   -> docs/mma/baseline-<label>.json (+ tools/out/mma-baseline-<label>.png)
// Records frame-time p50/p95/p99, longest stall, the car's end position (route fidelity) and JS heap. Software GL: a floor, not a target.
import { launch } from './cdp.mjs';
import { writeFile, mkdir } from 'node:fs/promises';
const label = process.argv[2] || 'before';
const b = await launch({ width: 1280, height: 720 });
try {
  await b.open('/core.html?start=island');
  const o = await b.eval(`(async()=>{const r=await n0.exec({cmd:'project.open',id:'vehicle-yard'});n0.exec({cmd:'level.play'});await new Promise(r=>setTimeout(r,2500));return JSON.stringify(r).slice(0,120)})()`); console.log('open', o);
  await b.eval(`n0.exec({cmd:'player.teleport',x:2,z:6})`); await b.sleep(500); await b.tap('f'); await b.sleep(1200);
  console.log('driving', await b.eval('!!n0.app.driving'));
  await b.eval(`(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)})()`);
  const route = [['w', 2500, null], ['w', 1800, 'd'], ['w', 2500, null], ['w', 1800, 'a'], ['w', 2000, null]];
  for (const [k, ms, steer] of route) { await b.key(k, 'keyDown'); if (steer) await b.key(steer, 'keyDown'); await b.sleep(ms); if (steer) await b.key(steer, 'keyUp'); await b.key(k, 'keyUp'); }
  await b.shot(`tools/out/mma-baseline-${label}.png`);
  const r = await b.eval(`(()=>{const f=window.__ft.slice(5).sort((a,b)=>a-b),q=p=>f[Math.min(f.length-1,Math.floor(f.length*p))];const m=performance.memory;return {frames:f.length,p50:q(.5),p95:q(.95),p99:q(.99),max:f[f.length-1],heapMB:m?m.usedJSHeapSize/1048576:null}})()`);
  const car = await b.eval(`(()=>{try{const d=n0.app.driving;return d?{x:+d.pos.x.toFixed(2),z:+d.pos.z.toFixed(2),speed:+(d.speed||0).toFixed(2)}:'not driving'}catch(e){return String(e)}})()`);
  const out = { label, project: 'vehicle-yard', route: 'W 2.5s, W+D 1.8s, W 2.5s, W+A 1.8s, W 2s', viewport: '1280x720 swiftshader', frame: r, car, errors: b.errors.slice(0, 5) };
  await mkdir('docs/mma', { recursive: true }); await writeFile(`docs/mma/baseline-${label}.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
} finally { b.close(); }
