// Quick pictures of the streamed world, for judging a look. node tools/world/look.mjs OUT name[,name] [--w=1280 --h=720]
// A view: lat, lon, time, yaw, pitch, dist, sky (a climate state), js (run before the picture). Stays under a minute for two or three views in one city.
import { launch } from '../cdp.mjs';
import { mkdirSync } from 'node:fs';
export const VIEWS = {
  tablecloth: { lat: -33.9249, lon: 18.4241, time: 10.5, sky: 'windy', js: 'g.skies.pour=1', cam: [-900, 230, 3300, -2300, 780, 9000] }, above: { lat: -33.9249, lon: 18.4241, time: 17.4, sky: 'windy', js: 'g.skies.pour=1', cam: [-5200, 1900, 5200, -1500, 900, 9500] }, clouds: { lat: -33.9249, lon: 18.4241, time: 15.2, yaw: .6, pitch: -.18, dist: 8, sky: 'fine' }, dusk: { lat: -33.9085, lon: 18.401, time: 17.75, yaw: 1.9, pitch: -.08, dist: 9, sky: 'fine' },
  storm: { lat: -26.2041, lon: 28.0473, time: 15.5, yaw: .6, pitch: -.14, dist: 8, sky: 'storm' }, night: { lat: -33.9249, lon: 18.4241, time: 20.5, yaw: .6, pitch: .06, dist: 8, sky: 'fair' }, mist: { lat: -33.9249, lon: 18.4241, time: 20.5, yaw: .6, pitch: .04, dist: 8, sky: 'rain' },
  roofs: { lat: -33.9249, lon: 18.4241, time: 15, yaw: .6, pitch: .55, dist: 70, sky: 'fine' }, bokaap: { lat: -33.9213, lon: 18.4149, time: 14.5, yaw: 2.2, pitch: .1, dist: 8, sky: 'fine' }, suburb: { lat: -33.9385, lon: 18.4675, time: 14.5, yaw: 1, pitch: .28, dist: 26, sky: 'fine' },
};
const args = process.argv.slice(2), num = (k, d) => +(args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1] || d, [out, names] = args.filter(a => !a.startsWith('--'));
if (process.argv[1].endsWith('look.mjs')) {
  mkdirSync(out, { recursive: true }); const extra = args.find(a => a.startsWith('--views=')); if (extra) Object.assign(VIEWS, JSON.parse(extra.slice(8))); const b = await launch({ width: num('w', 1280), height: num('h', 720), gl: 'metal', args: ['--use-angle=metal', '--enable-gpu'] });
  const wait = (ms) => `(async()=>{const g=n0.geo,t=performance.now();while(performance.now()-t<${ms}){if(g.ready&&g.tiles.size>3){const f=g.focus(),k=g.tileAt(f.x,f.z);if(k&&k.state==='ready'&&[...g.tiles.values()].filter(q=>q.state==='ready').length>=4)return true}await new Promise(r=>setTimeout(r,200))}return false})()`;
  try {
    await b.open('/core.html?start=world'); await b.eval(wait(40000)); await b.eval(`(()=>{n0.app.ui.hideStart&&n0.app.ui.hideStart();const s=document.createElement('style');s.textContent='#hud,.hud,#gplay,.gplay,#ghud{opacity:0!important}';window.__s=s;void 0})()`);
    for (const n of names.split(',')) { const v = VIEWS[n], t0 = Date.now();
      console.log(n, await b.eval(`(async()=>{const g=n0.geo,a=n0.app;n0.exec({cmd:'world.goto',lat:${v.lat},lon:${v.lon}});await new Promise(r=>setTimeout(r,500));await ${wait(16000)};g.climate.set('${v.sky || 'fine'}');Object.assign(g.climate.now,{});n0.exec({cmd:'environment.set',time:${v.time}});g.nightfall&&g.nightfall();const w=g.walker,r=${v.road === false ? 'null' : 'g.graph.nearest(w.x,w.z,400,true)'};if(r){w.x=r.x;w.z=r.z}w.y=g.groundAt(w.x,w.z)+.1;const V=${JSON.stringify(v.cam || null)};if(!window.__draw)window.__draw=a.post.render;a.post.render=V?()=>{const c=a.camera,o=g.origin;c.position.set(V[0]-o.x,V[1],V[2]-o.z);c.up.set(0,1,0);c.lookAt(V[3]-o.x,V[4],V[5]-o.z);c.updateMatrixWorld(true);a.env.sky.position.copy(c.position);a.env.sky.updateMatrixWorld();window.__draw()}:window.__draw;document.head.append(window.__s);${v.js || ''};const hold=setInterval(()=>{${v.js || ''};a.fine=true;if(!V){a.cam.yaw=${v.yaw};a.cam.pitch=${v.pitch};a.cam.dist=${v.dist}}},16);await new Promise(r=>setTimeout(r,3600));setTimeout(()=>clearInterval(hold),2500);a.fine=true;await new Promise(r=>setTimeout(r,250));return JSON.stringify({fps:Math.round(a.fps||0),cloud:a.env.p.cloud,wind:a.env.p.wind,vol:!!a.post.clouds,pour:g.skies&&g.skies.pour,pr:a.renderer.getPixelRatio()})})()`), Date.now() - t0, 'ms');
      await b.shot(`${out}/${n}.png`); }
    console.log([...new Set(b.errors)].slice(0, 6).join('\n') || 'no errors');
  } finally { await b.close(); }
}
