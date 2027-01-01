// How smoothly the room really runs, and whether it keeps its look under load: frame pacing, picture size and shadows.
//   node tools/room-bench.mjs [--seconds=6] [--cpu=1] [--size=1440x900] [--dpr=2] [--hour=21] [--shots=DIR] [--root=DIR]
// One browser only; it is closed on every way out.
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=') || d;
const seconds = +arg('seconds', 5), cpu = +arg('cpu', 1), [W, H] = arg('size', '1440x900').split('x').map(Number), dpr = +arg('dpr', 2), shots = arg('shots', '');
if (shots) mkdirSync(shots, { recursive: true });
const b = await launch({ width: W, height: H, gl: 'metal', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows'] });
const dog = setTimeout(async () => { console.error('gave up: the machine is too busy to measure on'); await Promise.race([b.close?.(), new Promise(r => setTimeout(r, 3000))]); process.exit(2); }, +arg('limit', 100) * 1000);
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: dpr, mobile: false });
  await b.open('/index.html?skip=1&hour=' + arg('hour', 21), '!!window.N0ISE_ROOM');
  const up = await b.eval(`(async()=>{const t=performance.now();while(performance.now()-t<45000){const r=window.N0ISE_ROOM;if(r?.state()==='room'&&(!r.glow||r.glow()))return Math.round(performance.now()-t);await new Promise(r=>setTimeout(r,200))}return -1})()`);
  await b.eval(`[...document.querySelectorAll('button')].find(e=>/continue as guest/i.test(e.textContent))?.click()`); await b.sleep(+arg('settle', 6) * 1000);
  console.log('ready after', up, 'ms'); if (cpu > 1) await b.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  for (const view of ['room', 'park', 'skate']) {
    await b.eval(view === 'skate' ? `N0ISE_ROOM.enterSkate()` : `N0ISE_ROOM.goView('${view}')`); await b.sleep(3500);
    const r = await b.eval(`(async()=>{const R=N0ISE_ROOM,F=[],sizes=new Set(),sh=new Set();let last=await new Promise(requestAnimationFrame);const end=last+${seconds * 1000};while(last<end){const n=await new Promise(requestAnimationFrame);F.push(n-last);last=n;const L=R.lighting();sizes.add(L.pixelRatio);let c=0;R.scene.traverse(o=>{if(o.isLight&&o.castShadow&&o.visible)c++});sh.add(c)}
      F.sort((a,b)=>a-b);const L=R.lighting();return{fps:+(1000*F.length/F.reduce((a,b)=>a+b,0)).toFixed(1),median:+F[F.length>>1].toFixed(1),p99:+F[Math.floor(F.length*.99)].toFixed(1),worst:+F.at(-1).toFixed(0),canvasSizes:[...sizes].map(v=>+v.toFixed(2)),shadowLamps:[...sh],quality:L.quality,draws:R.stillRoom?.saved,scale:L.scale,rung:L.rung,perf:L.perf,cpu:L.cpu&&+L.cpu.toFixed(1),bound:L.bound}})()`);
    console.log(view.padEnd(6), JSON.stringify(r)); if (shots) await b.shot(`${shots}/${view}.png`);
  }
} finally { clearTimeout(dog); await b.close(); }
