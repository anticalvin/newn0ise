// Drives the Table Mountain hike in headless Chrome and saves screenshots. Usage: node tools/summit-drive.mjs --out=DIR [--sw] [--shots=name,name]
import { launch } from './cdp.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2), arg = (k, d) => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1] || d;
const out = arg('out', 'shots'), sw = args.includes('--sw'); mkdirSync(out, { recursive: true });
const b = await launch({ width: 1280, height: 720, gl: sw ? 'swiftshader' : 'metal', args: sw ? [] : ['--use-angle=metal', '--enable-gpu', '--disable-frame-rate-limit'] });
const E = x => b.eval(x, 120000);
try {
  console.log('open', await b.open('/core.html?start=world'));
  console.log('ready', await E(`(async()=>{const g=n0.geo,t0=performance.now();while(performance.now()-t0<90000){if(g.ready&&g.summit.active&&![...g.tiles.values()].some(t=>t.state!=='ready'))return true;await new Promise(r=>setTimeout(r,250))}return 'timeout '+g.msg})()`));
  await E(`n0.app.ui.hideStart&&n0.app.ui.hideStart();n0.exec({cmd:'environment.set',time:11});void 0`);
  const go = async (name, st, yaw, pitch, dist, wx) => {
    await E(`(async()=>{const g=n0.geo,a=n0.app;${wx ? `n0.exec({cmd:'world.summit.weather',state:'${wx}'});` : ''}const r=n0.exec({cmd:'world.summit.goto',station:'${st}'});a.cam.yaw=${yaw};a.cam.pitch=${pitch};a.cam.dist=${dist};await new Promise(r=>setTimeout(r,500));for(let i=0;i<120&&[...g.tiles.values()].some(t=>t.state!=='ready');i++)await new Promise(r=>setTimeout(r,250));await new Promise(r=>setTimeout(r,2500));return r})()`);
    await b.shot(`${out}/${name}.png`); console.log('shot', name, JSON.stringify(await E(`(()=>{const s=n0.exec({cmd:'world.summit.status'});return {tread:s.tread,veg:s.veg,weather:s.weather&&s.weather.state,errs:0}})()`)));
  };
  await go('trailhead', 'trailhead', 3.14, 0.18, 9);
  await go('lower', 'lower', 0.2, 0.22, 10);
  await go('gorge', 'gorge', 0.3, 0.25, 12);
  await go('upper', 'upper', 0.3, 0.25, 12);
  await go('plateau', 'plateau', 2.0, 0.15, 10);
  await go('beacon', 'beacon', 2.2, 0.12, 9);
  await go('cloud', 'beacon', 2.2, 0.12, 9, 'tablecloth');
  console.log('errors', JSON.stringify(b.errors.slice(0, 12)));
} finally { await b.close(); }
