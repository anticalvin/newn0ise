// Before/after frames for the shared surface mask. "before" = the mask switched off (the old rule: grass from height, slope and the paint layer only).
// Real GPU not required: runs on headless Chrome software GL unless GL=angle. Frames go to docs/core-overhaul/. Run: node tools/shots-core-surface.mjs
import { launch } from './cdp.mjs';
const out = 'docs/core-overhaul/';
const b = await launch({ width: 1280, height: 720, gl: process.env.GL === 'angle' ? 'angle' : 'swiftshader' });
await b.open('/core.html?start=island'); await new Promise(r => setTimeout(r, 1500));
await b.eval(`(async()=>{await n0.app.biomes.create('city',{size:3});await new Promise(r=>setTimeout(r,1500));})()`);
const view = (name, tgt, dist, pitch, yaw) => b.eval(`(()=>{const a=n0.app;a.cam.target.set(${tgt});a.cam.dist=${dist};a.rig.tPitch=${pitch};a.rig.tYaw=${yaw};a.rig.snap&&a.rig.snap();return 1})()`);
const views = { street: ['-24,0,0', 22, 0.35, 1.2], aerial: ['0,0,0', 110, 1.1, 0.8], corner: ['24,0,-24', 30, 0.5, 2.4] };
const rows = [];
for (const mode of ['before', 'after']) {
  await b.eval(`(()=>{const a=n0.app;a.grass.mask=${mode === 'after' ? 'a.surface()' : 'null'};a.grass.scatter(a.terrain.seed,a.terrain);return a.grass.mesh.count})()`);
  for (const [k, v] of Object.entries(views)) { await view(k, ...v); await new Promise(r => setTimeout(r, 900)); await b.shot(`${out}surface-${mode}-${k}.png`); }
  rows.push([mode, await b.eval(`a=n0.app,a.grass.mesh.count`).catch(() => null)]);
}
console.log(JSON.stringify(rows)); await b.close();
