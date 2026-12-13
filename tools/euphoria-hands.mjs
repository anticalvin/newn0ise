// Close-ups of the hands: unarmed relaxed, pistol and rifle grips, a fight guard. GL=angle node tools/euphoria-hands.mjs [outDir] [label]
import { launch } from './cdp.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const out = process.argv[2] || 'ui-shots/euphoria', label = process.argv[3] || 'hands'; mkdirSync(out, { recursive: true });
const b = await launch({ width: 640, height: 480, gl: process.env.GL || 'swiftshader' }); await b.open('/core.html?start=blank'); const ev = b.eval;
await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));window.__w=wait;const a=n0.app;for(let i=0;i<120&&!(a.phys.ready&&a.bchars&&a.bchars.userT);i++)await wait(500);await wait(2500);a.ui.hideStart&&a.ui.hideStart();await n0.exec({cmd:'level.play'});await wait(3000);
 document.querySelectorAll('#ui > *').forEach(e=>{e.style.visibility='hidden'});window.__cam=(y,p,d)=>{a.rig.setView(y,p,d)};})()`);
const frames = []; let n = 0;
const snap = async tag => { const f = `${out}/${label}-${String(n++).padStart(2, '0')}-${tag}.png`; const r = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 170, y: 150, width: 300, height: 260, scale: 1.6 } }); writeFileSync(f, Buffer.from(r.data, 'base64')); frames.push(f); };
const cam = (y, p = 0.3, d = 2.0) => ev(`__cam(${y},${p},${d})`);
await ev(`n0.app.guns.reset()`);
for (const [yaw, nm] of [[0, 'back'], [1.2, 'side'], [3.14, 'front']]) { await cam(yaw); await b.sleep(900); await snap('unarmed-' + nm); }
for (const g of ['pistol', 'rifle']) { await ev(`(async()=>{const G=n0.app.guns;G.reset();G.give('${g}');if(G.cur!=='${g}')G.equip('${g}');await __w(1800)})()`); for (const [yaw, nm] of [[1.2, 'side'], [3.14, 'front']]) { await cam(yaw); await b.sleep(900); await snap(g + '-' + nm); } }
console.log('errors', JSON.stringify(b.errors.slice(0, 5))); await b.close();
writeFileSync(`${out}/${label}-frames.txt`, frames.join('\n'));
execSync(`python3 -c "
from PIL import Image
fs=open('${out}/${label}-frames.txt').read().split()
ims=[Image.open(f) for f in fs]
cols=3; w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
m=Image.new('RGB',(w*cols,h*rows),(255,255,255))
for i,im in enumerate(ims): m.paste(im,((i%cols)*w,(i//cols)*h))
m.save('${out}/${label}-sheet.png')"`);
