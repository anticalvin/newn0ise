// Euphoria-pass probe: boots blank Core, closes in on the player and captures stand / walk / gun poses as a contact sheet.
// Run: GL=angle node tools/euphoria-shots.mjs [outDir] [label] [scenarios comma list: stand,walk,pistol,rifle,aim,punch]
import { launch } from './cdp.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const out = process.argv[2] || 'ui-shots/euphoria', label = process.argv[3] || 'x', want = (process.argv[4] || 'stand,walk,pistol').split(','); mkdirSync(out, { recursive: true });
const b = await launch({ width: 640, height: 480, gl: process.env.GL || 'swiftshader' }); await b.open('/core.html?start=blank'); const ev = b.eval;
await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));window.__w=wait;const a=n0.app;for(let i=0;i<120&&!(a.phys.ready&&a.bchars&&a.bchars.userT);i++)await wait(500);await wait(2500);a.ui.hideStart&&a.ui.hideStart();await n0.exec({cmd:'level.play'});await wait(3000);
 document.querySelectorAll('#ui > *').forEach(e=>{if(!/cross/.test(e.id||''))e.style.visibility='hidden'});window.__cam=(y,p,d)=>{a.rig.setView(y,p,d)};})()`);
const frames = []; let n = 0;
const snap = async tag => { const f = `${out}/${label}-${String(n++).padStart(2, '0')}-${tag}.png`; const r = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 170, y: 90, width: 300, height: 300, scale: 1.6 } }); writeFileSync(f, Buffer.from(r.data, 'base64')); frames.push(f); };
const cam = (y, p = 0.1, d = 2.7) => ev(`__cam(${y},${p},${d})`);
if (want.includes('stand')) { await cam(0); await b.sleep(900); await snap('stand-back'); await b.key('d', 'keyDown'); await b.sleep(500); await b.key('d', 'keyUp'); await b.sleep(1200); await snap('stand-side'); await cam(2.6); await b.sleep(900); await snap('stand-front34'); }
if (want.includes('walk')) { await cam(0); await b.key('z', 'keyDown'); await b.key('d', 'keyDown'); await b.sleep(1800); for (let i = 0; i < 4; i++) { await snap('walk' + i); await b.sleep(140); } await b.key('d', 'keyUp'); await b.key('z', 'keyUp'); await b.sleep(900); await snap('walk-stop'); }
for (const g of ['pistol', 'rifle']) if (want.includes(g)) { await ev(`(async()=>{const a=n0.app,G=a.guns;G.reset();G.give('${g}');if(G.cur!=='${g}')G.equip('${g}');await __w(1800)})()`);
  await cam(0); await b.sleep(900); await snap(g + '-stand-side'); await cam(0.7); await b.sleep(600); await snap(g + '-stand-back34');
  await cam(0); await b.key('d', 'keyDown'); await b.sleep(1500); await snap(g + '-walk-side'); await b.sleep(150); await snap(g + '-walk-side2'); await b.key('d', 'keyUp'); await b.sleep(900); }
console.log('errors', JSON.stringify(b.errors.slice(0, 5))); await b.close();
writeFileSync(`${out}/${label}-frames.txt`, frames.join('\n'));
try { execSync(`python3 -c "
from PIL import Image
fs=open('${out}/${label}-frames.txt').read().split()
ims=[Image.open(f) for f in fs]
cols=4; w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
m=Image.new('RGB',(w*cols,h*rows),(255,255,255))
for i,im in enumerate(ims): m.paste(im,((i%cols)*w,(i//cols)*h))
m.save('${out}/${label}-sheet.png')"`); } catch (e) { console.log('sheet failed', e.message); }
