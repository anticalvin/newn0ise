'use strict';
/* Phase 1 anatomy data: breast macro (size, firmness) and breast detail targets, pelvis targets, and the unclothed switch (off by default, adults only).
   Numeric checks on mesh vertices; it writes no screenshots of the unclothed view. Headless software GL, not a device.
   Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ node studio-app/test/anatomy.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8831/';
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:1000,height:900}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem('n0.hairmode','cards'));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__body,null,{timeout:90000}); await p.waitForTimeout(3000);
  /* rest-pose position snapshot of the vertices in a box, as a Float32Array copy */
  const snap = () => p.evaluate(() => Array.from(window.__hum.body.geometry.attributes.position.array));
  const set = async f => { await p.evaluate(async f => { const H = window.__hum; (new Function('H',f))(H); await H.apply(); },f); };
  const maxd = (a,b) => { let m = 0, n = 0; for (let i = 0; i < a.length; i += 3) { const d = Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]); if (d > m) m = d; if (d > 1e-5) n++; } return {m,n}; };
  const bbox = (a,b) => { let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m,Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2])); return m; };

  /* defaults: clothed, off */
  ok(await p.evaluate(() => window.__hum.S.nude === false && window.__hum.isNude(window.__hum.S) === false),'the unclothed view is off by default');
  /* female base */
  await set(`H.S.gender=0;H.S.age=.5;H.S.nude=false;for(const k of Object.keys(H.S.detail))delete H.S.detail[k];`);
  const f0 = await snap();
  await set(`H.S.detail['breast/breast-size-decr-incr']=1`); const fBig = await snap();
  await set(`H.S.detail['breast/breast-size-decr-incr']=-1`); const fSmall = await snap();
  const dBig = maxd(f0,fBig), dSmall = maxd(f0,fSmall);
  ok(dBig.n > 300 && dBig.m > .01,`female: Bust size +1 moves ${dBig.n} vertices by up to ${(dBig.m*100).toFixed(1)} cm`);
  ok(dSmall.n > 300 && dSmall.m > .005,`female: Bust size -1 moves ${dSmall.n} vertices by up to ${(dSmall.m*100).toFixed(1)} cm`);
  await set(`H.S.detail['breast/breast-size-decr-incr']=0;H.S.detail['breast/breast-firmness-decr-incr']=1`); const fFirm = await snap();
  await set(`H.S.detail['breast/breast-firmness-decr-incr']=-1`); const fSoft = await snap();
  ok(maxd(f0,fFirm).m > .003 && maxd(f0,fSoft).m > .003 && maxd(fFirm,fSoft).m > .008,`firmness changes the shape (firm vs soft differ by up to ${(maxd(fFirm,fSoft).m*100).toFixed(1)} cm)`);
  /* macro is blended: half size sits between none and full */
  await set(`H.S.detail['breast/breast-firmness-decr-incr']=0;H.S.detail['breast/breast-size-decr-incr']=.5`); const fHalf = await snap();
  const dh = maxd(f0,fHalf).m; ok(dh > .2*dBig.m && dh < .9*dBig.m,`half size is between: ${(dh*100).toFixed(1)} cm of ${(dBig.m*100).toFixed(1)} cm`);
  /* detail targets */
  for (const id of ['breast/breast-trans-down-up','breast/breast-dist-decr-incr','breast/breast-point-decr-incr','breast/breast-volume-vert-down-up','breast/nipple-size-decr-incr','breast/nipple-point-decr-incr']) {
    await set(`for(const k of Object.keys(H.S.detail))delete H.S.detail[k];H.S.detail['${id}']=1`); const a = await snap(); const d = maxd(f0,a);
    ok(d.n > 20 && d.m > .0005,`female: ${id} moves ${d.n} vertices (up to ${(d.m*1000).toFixed(1)} mm)`);
  }
  /* male: the female blend does nothing */
  await set(`H.S.gender=1;for(const k of Object.keys(H.S.detail))delete H.S.detail[k];`); const m0 = await snap();
  await set(`H.S.detail['breast/breast-size-decr-incr']=1;H.S.detail['breast/breast-firmness-decr-incr']=1`); const mB = await snap();
  ok(maxd(m0,mB).m < 1e-4,'male body: breast size and firmness have no effect');
  /* pelvis tone is a body shape, always on; genital targets are gated */
  await set(`for(const k of Object.keys(H.S.detail))delete H.S.detail[k];H.S.detail['pelvis/pelvis-tone-decr-incr']=1`); const pt = await snap();
  ok(maxd(m0,pt).n > 20,'pelvis tone moves the body');
  await set(`for(const k of Object.keys(H.S.detail))delete H.S.detail[k];H.S.detail['genitals/penis-length-decr-incr']=1;H.S.detail['genitals/penis-circ-decr-incr']=1;H.S.detail['genitals/penis-testicles-decr-incr']=1;H.S.detail['pelvis/bulge-decr-incr']=1`);
  ok(maxd(m0,await snap()).m < 1e-6,'genital targets do nothing while the unclothed view is off');
  /* age gate: nude on at 12 years is refused, at 25 it is allowed */
  await set(`H.S.age=.25;H.S.nude=true`);
  ok(await p.evaluate(() => window.__hum.isNude(window.__hum.S) === false),'unclothed view stays off for a minor even when the saved flag is on');
  const minorOn = await snap(); await set(`H.S.nude=false`); ok(maxd(minorOn,await snap()).m < 1e-6,'a minor body is identical with the switch on or off'); await set(`H.S.nude=true`);
  await set(`H.S.age=.5`); /* adult, flag still on */
  ok(await p.evaluate(() => window.__hum.isNude(window.__hum.S) === true),'unclothed view is on for an adult when the switch is on');
  await set(`H.S.detail['genitals/penis-length-decr-incr']=1;H.S.detail['genitals/penis-circ-decr-incr']=1;H.S.detail['genitals/penis-testicles-decr-incr']=1`);
  const adultG = await snap();
  await set(`H.S.nude=false`); const adultOff = await snap();
  const prox = async () => p.evaluate(() => { const g = window.__hum.root.getObjectByName('AdultAnatomy'); if (!g) return null; g.updateMatrixWorld(true); const T = g.position.constructor, bb = new T(), n = []; g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); n.push(o.name); } }); return {visible:g.visible, parts:n.sort().join(',')}; });
  await set(`H.S.nude=true;H.S.gender=1;H.S.age=.5`); const pa = await prox(); ok(pa && pa.visible && pa.parts === 'Scrotum,Shaft,Testis.L,Testis.R','adult male unclothed view shows the anatomy proxy (shaft, scrotum, two testes)');
  await set(`H.S.detail['genitals/penis-length-decr-incr']=-1`); const shortLen = await p.evaluate(() => { const s = window.__hum.root.getObjectByName('Shaft'); s.geometry.computeBoundingBox(); return s.geometry.boundingBox.max.y - s.geometry.boundingBox.min.y; });
  await set(`H.S.detail['genitals/penis-length-decr-incr']=1`); const longLen = await p.evaluate(() => { const s = window.__hum.root.getObjectByName('Shaft'); s.geometry.computeBoundingBox(); return s.geometry.boundingBox.max.y - s.geometry.boundingBox.min.y; });
  ok(longLen > shortLen * 1.3 && shortLen > .05 && longLen < .14,`the length slider scales the shaft (${(shortLen*100).toFixed(1)} to ${(longLen*100).toFixed(1)} cm)`);
  await set(`H.S.nude=false`); const pb = await prox(); ok(pb && !pb.visible,'the proxy is hidden when the unclothed view is off');
  /* clothes: with the switch on nothing is worn, with it off the default tee is back */
  await set(`for(const k of Object.keys(H.S.detail))delete H.S.detail[k];H.S.nude=false;H.S.gender=1;`);
  const worn = () => p.evaluate(() => { const names = []; window.__hum.root.traverse(o => { if (o.isMesh && o.visible !== false && ['Top','Bottom','Suit'].includes(o.name)) names.push(o.name); }); return names; });
  const clothed = await worn(); await set(`H.S.nude=true`); await p.evaluate(()=>window.__hum.outfit()); await p.waitForTimeout(1500); const bare = await worn();
  ok(clothed.length > 0 && bare.length === 0,`default view is clothed (${clothed.join(',')}); the unclothed view shows no garment meshes`);
  await set(`H.S.nude=false`); await p.evaluate(()=>window.__hum.outfit());
  ok(errs.length === 0,'no page errors: '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} checks passed`); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
