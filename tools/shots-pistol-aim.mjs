// Third-person pistol reticle: relaxed at the hip, tight when aimed. Software GL (not a GPU capture). Run: node tools/shots-pistol-aim.mjs -> docs/pistol-aim/
import { launch } from './cdp.mjs';
const wait = ms => new Promise(r => setTimeout(r, ms));
const b = await launch({ width: 1280, height: 720, gl: 'swiftshader' });
await b.open('/core.html?start=island'); await wait(1500);
await b.eval(`(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;for(let i=0;i<60&&!a.phys.ready;i++)await w(250);a.guns.give('pistol');if(a.guns.cur!=='pistol')a.guns.equip('pistol');return 1})()`);
for (const [name, aim] of [['reticle-hip', false], ['reticle-aimed', true]]) { await b.eval(`n0.app.aimv.press(${aim})`); await wait(3500); await b.shot(`docs/pistol-aim/${name}.png`); }
process.exit(0);
