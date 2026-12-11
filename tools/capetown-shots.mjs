// Cape Town fixed-camera screenshots + frame-time percentiles. Usage: node tools/capetown-shots.mjs --out=DIR [--sw] [--only=name,name] [--seconds=4]
// Fixed viewpoints (lat, lon, camera yaw/pitch/dist) so before/after sets are comparable. Names the GL backend in output.
import { launch } from './cdp.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2), arg = (k, d) => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1] || d;
const out = arg('out', 'shots'), sw = args.includes('--sw'), seconds = +arg('seconds', 4), only = arg('only', '').split(',').filter(Boolean);
mkdirSync(out, { recursive: true });
export const VIEWS = [
  { n: 'street-cbd', road: 1, lat: -33.9249, lon: 18.4241, yaw: 0.6, pitch: 0.12, dist: 7 },
  { n: 'street-longst', road: 1, lat: -33.9227, lon: 18.4186, yaw: 2.2, pitch: 0.1, dist: 8 },
  { n: 'waterfront', road: 1, lat: -33.9035, lon: 18.4205, yaw: 1.2, pitch: 0.14, dist: 9 },
  { n: 'coast-seapoint', road: 1, lat: -33.9085, lon: 18.4010, yaw: 1.9, pitch: 0.1, dist: 12 },
  { n: 'mountain-base', lat: -33.9560, lon: 18.4100, yaw: 3.1, pitch: 0.12, dist: 14 },
  { n: 'mountain-gorge', lat: -33.9610, lon: 18.4075, yaw: 0.3, pitch: 0.2, dist: 18 },
  { n: 'summit-table', lat: -33.9628, lon: 18.4098, yaw: 2.0, pitch: 0.12, dist: 10 },
  { n: 'air-table-north', lat: -33.9500, lon: 18.4100, yaw: 0, pitch: 0.55, dist: 1400, god: true },
  { n: 'air-bay', lat: -33.9200, lon: 18.4200, yaw: 0, pitch: 0.7, dist: 2600, god: true },
];
const b = await launch({ width: 1280, height: 720, gl: sw ? 'swiftshader' : 'metal', args: sw ? [] : ['--use-angle=metal', '--enable-gpu', '--disable-frame-rate-limit'] });
const res = { gl: sw ? 'SwiftShader (software)' : 'Chrome headless ANGLE/Metal', views: [], errors: [] };
try {
  await b.open('/core.html?start=world');
  const up = `(async()=>{const g=n0.geo,t0=performance.now();while(performance.now()-t0<90000){if(g.ready&&[...g.tiles.values()].filter(x=>x.state==='ready').length>=4&&![...g.tiles.values()].some(t=>t.state!=='ready'))return true;await new Promise(r=>setTimeout(r,250))}return false})()`;
  console.log('ready', await b.eval(up));
  await b.eval(`(()=>{n0.app.ui.hideStart&&n0.app.ui.hideStart();void 0})()`);
  for (const v of VIEWS) {
    if (only.length && !only.includes(v.n)) continue;
    await b.eval(`(async()=>{const g=n0.geo,a=n0.app;g.exitGod&&g.exitGod(true);n0.exec({cmd:'world.goto',lat:${v.lat},lon:${v.lon}});await new Promise(r=>setTimeout(r,800));while(!g.ready||[...g.tiles.values()].some(t=>t.state!=='ready'))await new Promise(r=>setTimeout(r,250));
      n0.exec({cmd:'environment.set',time:${v.time||11}});const w=g.walker;${v.road?'const r=g.graph.nearest(w.x,w.z,400,true);if(r){w.x=r.x;w.z=r.z}':''}w.y=g.groundAt(w.x,w.z)+0.1;a.cam.yaw=${v.yaw};a.cam.pitch=${v.pitch};a.cam.dist=${v.dist};${v.god ? 'g.enterGod();a.cam.dist=' + v.dist + ';a.cam.pitch=' + v.pitch + ';' : ''}await new Promise(r=>setTimeout(r,2500));return true})()`);
    await b.sleep(1500);
    await b.shot(`${out}/${v.n}.png`);
    const m = await b.eval(`(async()=>{const t=[];let last=await new Promise(requestAnimationFrame);const end=last+${seconds * 1000};while(last<end){const n=await new Promise(requestAnimationFrame);t.push(n-last);last=n}t.sort((x,y)=>x-y);const q=p=>t[Math.min(t.length-1,Math.floor(t.length*p))];const i=n0.app.renderer.info;return {frames:t.length,p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),p99:+q(.99).toFixed(1),worst:+t[t.length-1].toFixed(1),calls:i.render.calls,tris:i.render.triangles}})()`, 60000);
    res.views.push({ n: v.n, ...m }); console.log(v.n, JSON.stringify(m));
  }
  res.errors = b.errors.slice(0, 20);
} finally { writeFileSync(out + '/frame-times.json', JSON.stringify(res, null, 1)); await b.close(); }
