// Screenshots and frame-time samples for the view / hands / aim states. Run: node tools/aim-shots.mjs [outDir] [level]
// Software GL, so frame times are a floor on a laptop-class GPU-less run, not a target. Level defaults to the island starter (an older Core scene).
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'tools/out/aim', level = process.argv[3] || 'island'; mkdirSync(out, { recursive: true });
const b = await launch({ width: 390, height: 844, mobile: true });
await b.open('/core.html?start=' + level);
const ev = b.eval;
await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);window.__w=wait;a.player.pos.set(0,a.player.groundAt(0,0),0);a.phys.teleport(a.player);await wait(300);
window.__upd=n=>wait(n*17);window.__draw=()=>wait(150);return 1})()`);
const run = code => ev('(async()=>{const a=n0.app,V=a.aimv,S=a.shooter,G=a.guns,P=a.player,w=__w;' + code + '})()');
const shot = async name => { await ev('__draw()'); await b.shot(out + '/' + name + '.png'); console.log('shot', name); };
await run('await __upd(120)'); await shot('01-tp-unarmed');
await run("G.give('rifle');if(G.cur!=='rifle')G.equip('rifle');await w(600)"); await shot('02-tp-armed-hip');
await run('V.press(true);await __upd(70)'); await shot('03-tp-shoulder');
await run('V.press(false);await w(200);V.press(true);V.press(false);V.press(true);V.press(false);await w(900)'); await shot('04-sight-view');
await run('V.press(true);V.press(false);await w(900)'); await shot('05-back-in-tp');
await run('await S.enter({});S.unequip();await w(700)'); await shot('06-fp-unarmed-hands');
await run('S.equip("pistol");await w(900)'); await shot('07-fp-armed-hip');
await run('S.adsHold=true;await w(700)'); await shot('08-fp-ads');
await run('S.adsHold=false;S.exit();await w(500);const y=a.cam.yaw;n0.exec({cmd:"entity.create",prefab:"build.block",position:[P.pos.x-Math.sin(y)*0.55,P.pos.y,P.pos.z-Math.cos(y)*0.55],parameters:{size:[4,3,0.4]}});await w(900);return V.obstruct'); await shot('09-tp-wall-blocked');
await run('await S.enter({});await w(900)'); await shot('10-fp-wall-lowered');
await b.close();
