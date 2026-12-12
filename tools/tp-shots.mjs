// Third-person gun shots with the builder character (hands follow the weapon hand, fingers close on the grip). Run: node tools/tp-shots.mjs [outDir] [ids]
import { launch } from './cdp.mjs'; import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'docs/ascension/tp'; mkdirSync(out, { recursive: true });
const ids = (process.argv[3] || 'pistol,rifle').split(',');
const b = await launch({ width: 1000, height: 640, mobile: false }); await b.open('/core.html?start=blank'); const ev = b.eval;
console.log(await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;window.__w=wait;for(let i=0;i<120&&!(a.phys.ready&&a.bchars&&a.bchars.userT);i++)await wait(500);await wait(2000);return JSON.stringify({user:a.bchars.state().user,worn:a.player.modelAsset})})()`));
for (const id of ids) for (const [view, yaw] of [['back', 0], ['side', 1.4], ['front', 2.9]]) {
  console.log(id, view, await ev(`(async()=>{const a=n0.app,P=a.player,G=a.guns,V=a.aimv;a.ui.hideStart&&a.ui.hideStart();if(a.shooter.active)a.shooter.exit();a.mode!=='explore'&&a.setMode('explore');G.reset();G.give('${id}');if(G.cur!=='${id}')G.equip('${id}');V.locked=true;V.press(true);a.cam.yaw=0.5;await window.__w(2500);G.faceAim=()=>{};a.cam.yaw+=${yaw};await window.__w(1500);const c=P.character,f=c.model&&c.model.fingers;const g=c.gun;return JSON.stringify({cur:G.cur,fingers:f,gun:g&&{vis:g.visible,kids:g.children.length,par:g.parent&&g.parent.name}})})()`));
  const c = await ev(`(()=>{const a=n0.app,P=a.player;const v=P.character.chest.getWorldPosition(new (P.pos.constructor)()).project(a.camera);return {x:(v.x*.5+.5)*innerWidth,y:(-v.y*.5+.5)*innerHeight}})()`);
  await b.shot(`${out}/tp-${id}-${view}.png`); await ev(`window.__c=${JSON.stringify(c)}`); console.log('chest at', JSON.stringify(c));
}
await b.close();
