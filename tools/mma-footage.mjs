// Slice 1 footage and numbers: drives the real page (software GL, so frame rates are a floor), steps the fixed benchmark replay to named moments for matched stills in
// phone landscape and desktop, runs live real key presses for input-to-visible latency, and measures frame times while the replay plays live.
//   node tools/mma-footage.mjs [label]  -> docs/mma/slice1/<label>-*.png and docs/mma/slice1/<label>.json
import { launch } from './cdp.mjs';
import { writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { readdirSync } from 'node:fs';
const label = process.argv[2] || 'run';
const rep = JSON.parse(await readFile('projects/mma/replay-round1.json', 'utf8'));
const out = { label, date: new Date().toISOString().slice(0, 10), replay: { ticks: rep.ticks, expect: rep.expect }, views: {} };
async function view(name, opts) {
  const b = await launch(opts);
  try {
    await b.open('/core.html?start=island'); await b.eval(`(async()=>{for(let i=0;i<60&&!window.n0;i++)await new Promise(r=>setTimeout(r,100));n0.exec({cmd:'mma.start',debug:true,muted:true,manual:true,${opts.mobile ? 'touch:true,' : ''}});await new Promise(r=>setTimeout(r,500))})()`);
    await b.eval(`(async()=>{const doc=${JSON.stringify(rep)};const {unpack}=await import('/projects/templates/mma/replayfile.js');window.__fr=unpack(doc);window.__fr.seed=doc.seed;const g=window.__mma;g.startReplay(window.__fr);g.hud.hideBanner();window.__ev=[];g.hud.say=()=>{};})()`);
    // find moments in the replay (first miss, guarded, clean, near the wall, the finish) by running it once headless in the sim
    const marks = await b.eval(`(()=>{const g=window.__mma,m={};const fr=window.__fr;for(let i=0;i<fr.length;i++){g.sim.step(fr[i][0],fr[i][1]);for(const e of g.sim.events){if(['miss','guarded','clean','ko'].includes(e.type)&&!m[e.type]&&(e.type!=='clean'||i>200))m[e.type]=i}const w=Math.max(Math.hypot(g.sim.a.x,g.sim.a.z),Math.hypot(g.sim.b.x,g.sim.b.z));if(w>3.5&&!m.wall)m.wall=i}m.end=fr.length-1;return m})()`);
    out.views[name] = { marks, size: opts.width + 'x' + opts.height, shots: [] };
    for (const [k, tick] of Object.entries(marks)) {
      if (tick == null) continue; await b.eval(`(()=>{const g=window.__mma;g.startReplay(window.__fr);g.hud.hideBanner();g.mode='replay';for(let i=0;i<${tick + 2};i++)g.tick(0);g.hud.hideBanner();for(let i=0;i<10;i++)g.present(1,1/60);})()`);
      await b.sleep(350); const f = `docs/mma/slice1/${label}-${name}-${k}.png`; await b.shot(f); out.views[name].shots.push(f);
    }
    // frame times while the replay plays through the live loop
    await b.eval(`(()=>{const g=window.__mma;g.manual=false;g.startReplay(window.__fr);window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)})()`);
    await b.sleep(8000);
    out.views[name].frames = await b.eval(`(()=>{const f=window.__ft.slice(3).sort((a,b)=>a-b),q=p=>f[Math.min(f.length-1,Math.floor(f.length*p))];const m=performance.memory;const g=window.__mma;return {n:f.length,p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),p99:+q(.99).toFixed(1),max:+f[f.length-1].toFixed(1),heapMB:m?+(m.usedJSHeapSize/1048576).toFixed(1):null,dropped:g.stepper.dropped,calls:n0.app.renderer.info.render.calls,tris:n0.app.renderer.info.render.triangles}})()`);
    // real key presses -> visible swing
    await b.eval(`(()=>{const g=window.__mma;g.reset(5);})()`); await b.sleep(300);
    for (let i = 0; i < 12; i++) { const k = ['u', 'i', 'j', 'k'][i % 4]; await b.key(k, 'keyDown'); await b.sleep(30); await b.key(k, 'keyUp'); await b.sleep(650); }
    out.views[name].latency = await b.eval(`window.__mma.latency()`); out.views[name].lastFrameMs = await b.eval(`+(window.__mma.lastDt*1000).toFixed(1)`);
    out.views[name].errors = b.errors.slice(0, 3);
  } finally { b.close(); }
}
await view('phone', { width: 844, height: 390, mobile: true });
await view('desktop', { width: 1280, height: 720 });
await writeFile(`docs/mma/slice1/${label}.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify({ phone: out.views.phone.frames, phoneLat: out.views.phone.latency, desk: out.views.desktop.frames, deskLat: out.views.desktop.latency, marks: out.views.phone.marks }));
for (const d of readdirSync(tmpdir())) if (/^n0cdp-/.test(d)) await rm(tmpdir() + '/' + d, { recursive: true, force: true });
