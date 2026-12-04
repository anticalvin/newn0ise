'use strict';
/* Body customization (Body tab, src/bodysculpt.js): presets for both bodies change the measured shape, limbs are per side, old unified Arms/Legs values migrate, reset, extreme range, reload.
   Headless software GL, not a device. Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=docs/body-custom node studio-app/test/body-custom.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/body';
fs.mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:1000,height:900}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem('n0.hairmode','cards'));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__body,null,{timeout:90000}); await p.waitForTimeout(4000);
  await p.evaluate(() => { for (const id of ['panel','top']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } });
  const cam = () => p.evaluate(() => { const T = window.__r.camera.position.constructor; window.__cam.goCam(new T(0,.95,0),3.4,new T(.15,.02,1)); });
  const settle = ms => p.waitForTimeout(ms || 5000);
  const meas = () => p.evaluate(() => window.__body.measure());
  const shot = async n => { await cam(); await settle(5500); await p.screenshot({path:`${out}/${n}.png`}); };
  const preset = async n => { await p.evaluate(async n => { window.__body.applyPreset(n); await new Promise(r => setTimeout(r,200)); },n); await settle(5000); };
  /* male presets */
  const m0 = await meas(); await shot('male-base');
  const res = {};
  for (const n of ['Lean','Athletic','Bodybuilder','Stocky','Heavy','Tall and slim']) { await preset(n); res[n] = await meas(); await shot('male-'+n.replace(/ /g,'-').toLowerCase()); }
  ok(res.Bodybuilder.chest > m0.chest + 10 && res.Bodybuilder.shoulder > m0.shoulder + 6,`male Bodybuilder: chest ${m0.chest.toFixed(0)} to ${res.Bodybuilder.chest.toFixed(0)} cm, shoulders ${m0.shoulder.toFixed(0)} to ${res.Bodybuilder.shoulder.toFixed(0)} cm`);
  ok(res.Heavy.waist > res.Lean.waist + 12,`male Heavy waist ${res.Heavy.waist.toFixed(0)} cm vs Lean ${res.Lean.waist.toFixed(0)} cm`);
  ok(res['Tall and slim'].waist < m0.waist + 1,'Tall and slim stays slim at the waist');
  /* per side: a bigger left arm */
  await p.evaluate(async () => { const H = window.__hum; window.__body.resetBody(); H.S.detail['armslegs/upperarm-fat-decr-incr@L'] = 1; H.S.detail['armslegs/upperarm-muscle-decr-incr@L'] = 1; await H.apply(); });
  await settle(2500);
  const arms = await p.evaluate(() => { const H = window.__hum, P = H.body.geometry.attributes.position.array, SI = H.body.geometry.attributes.skinIndex.array, SW = H.body.geometry.attributes.skinWeight.array, nm = H.bones.map(b => b.name), r = {L:[0,0,0,0],R:[0,0,0,0]};
    /* girth of each upper arm: bounding box depth of vertices dominated by upperarm01 */
    const box = {L:[1e9,-1e9,1e9,-1e9],R:[1e9,-1e9,1e9,-1e9]}; const n = P.length/3;
    for (let i = 0; i < n; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) if (SW[i*4+k] > bw) { bw = SW[i*4+k]; bi = SI[i*4+k]; } const b = nm[bi]; const s = b === 'upperarm01.L' ? 'L' : b === 'upperarm01.R' ? 'R' : null; if (!s) continue; const bb = box[s]; bb[0] = Math.min(bb[0],P[i*3+1]); bb[1] = Math.max(bb[1],P[i*3+1]); bb[2] = Math.min(bb[2],P[i*3+2]); bb[3] = Math.max(bb[3],P[i*3+2]); }
    return {L:box.L[3]-box.L[2],R:box.R[3]-box.R[2]}; });
  ok(arms.L > arms.R * 1.04,`left and right arms are independent: left upper arm ${ (arms.L*100).toFixed(1) } cm deep vs right ${ (arms.R*100).toFixed(1) } cm`);
  await shot('male-asym-arm');
  /* migrate an old unified value */
  await p.evaluate(async () => { const H = window.__hum; window.__body.resetBody(); H.S.detail['armslegs/upperleg-fat-decr-incr'] = .6; window.__body.migrate(); await H.apply(); });
  const mig = await p.evaluate(() => { const d = window.__hum.S.detail; return {u:d['armslegs/upperleg-fat-decr-incr'],l:d['armslegs/upperleg-fat-decr-incr@L'],r:d['armslegs/upperleg-fat-decr-incr@R']}; });
  ok(mig.u === undefined && Math.abs(mig.l - .6) < 1e-9 && Math.abs(mig.r - .6) < 1e-9,'an older look with the unified Legs value moves onto both sides');
  /* reset */
  await p.evaluate(async () => { const H = window.__hum; window.__body.resetBody(); H.S.weight = H.S.muscle = H.S.prop = .5; await H.apply(); });
  await settle(3000); const mr = await meas(); ok(Math.abs(mr.chest - m0.chest) < 1.5 && Math.abs(mr.waist - m0.waist) < 1.5,'Reset body returns to the base measurements');
  /* female */
  await p.evaluate(async () => { window.__hum.setBase('female'); await window.__hum.apply(); }); await settle(5000);
  const f0 = await meas(); await shot('female-base'); const fr = {};
  for (const n of ['Slim','Athletic','Hourglass','Pear','Apple','Plus']) { await preset(n); fr[n] = await meas(); await shot('female-'+n.toLowerCase()); }
  ok(fr.Pear.hip > f0.hip + 5,`female Pear hips ${f0.hip.toFixed(0)} to ${fr.Pear.hip.toFixed(0)} cm`);
  ok(fr.Plus.waist > fr.Slim.waist + 15,`female Plus waist ${fr.Plus.waist.toFixed(0)} cm vs Slim ${fr.Slim.waist.toFixed(0)} cm`);
  ok(fr.Hourglass.whr < fr.Apple.whr,`Hourglass waist to hip ${fr.Hourglass.whr.toFixed(2)} is lower than Apple ${fr.Apple.whr.toFixed(2)}`);
  /* random stays finite, extreme range allowed */
  const rnd = await p.evaluate(async () => { window.__body.randomise(); await new Promise(r => setTimeout(r,5000)); const P = window.__hum.body.geometry.attributes.position.array; let bad = 0; for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) bad++; return {bad,m:window.__body.measure()}; });
  ok(rnd.bad === 0 && rnd.m.chest > 60 && rnd.m.chest < 160,'Randomise body gives a finite, believable mesh (chest '+rnd.m.chest.toFixed(0)+' cm)');
  const ext = await p.evaluate(async () => { const H = window.__hum; window.__body.resetBody(); H.S.detail['torso/torso-scale-horiz-decr-incr'] = 1.6; H.S.detail['hip/hip-scale-horiz-decr-incr'] = 1.6; await H.apply(); const P = H.body.geometry.attributes.position.array; let bad = 0; for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) bad++; return bad; });
  ok(ext === 0,'extreme range (160 percent) keeps the mesh finite');
  /* reload keeps it */
  await p.evaluate(() => { const H = window.__hum; window.__body.resetBody(); H.S.detail['hip/hip-scale-horiz-decr-incr'] = .7; H.S.detail['armslegs/upperarm-fat-decr-incr@R'] = .5; });
  await p.evaluate(() => new Promise(r => window.__body.commit(r))); await p.waitForTimeout(500);
  await p.reload(); await p.waitForFunction(() => window.__body,null,{timeout:90000}); await p.waitForTimeout(4000);
  const kept = await p.evaluate(() => ({h:window.__hum.S.detail['hip/hip-scale-horiz-decr-incr'],a:window.__hum.S.detail['armslegs/upperarm-fat-decr-incr@R']}));
  ok(kept.h === .7 && kept.a === .5,'body values survive a reload');
  ok(errs.length === 0,'no page errors'+(errs.length?': '+errs[0]:''));
  console.log(pass+' checks passed'); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
