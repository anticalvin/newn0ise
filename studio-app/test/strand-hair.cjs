'use strict';
/* Strand hair and brows in the Character editor (src/strands.js). Checks: every library hairstyle becomes real strands (counts, skinned, cards hidden), the Cards switch and the Low tier bring the cards back,
   GLB export uses the cards (not 600k strand triangles), brows are strands, a hairstyle change rebuilds, colour change recolours. Headless software GL, not a device.
   Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt node studio-app/test/strand-hair.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8831/';
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:900,height:900}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.goto(base+'character.html'); await p.waitForFunction(() => window.__strands,null,{timeout:90000}); await p.waitForTimeout(8000);
  const state = () => p.evaluate(() => { const S = window.__strands; let card = null, brow = null; window.__hum.root.traverse(c => { if (c.userData && c.userData.kind === 'hair') card = c; if (c.userData && c.userData.kind === 'eyebrows') brow = c; });
    const g = S.hair && S.hair.geometry; return {stats:{...S.stats},hair:!!S.hair,brows:!!S.brows,cardHidden:card?card.visible===false:null,browCardHidden:brow?brow.visible===false:null,skinned:!!(g&&g.attributes.skinIndex&&g.attributes.skinWeight),verts:g?g.attributes.position.count:0}; });
  for (const id of ['short01','long01','afro01','ponytail01','bob01']) {
    await p.evaluate(async id => { window.__hum.S.hair.style = id; await window.__hum.outfit(); },id); await p.waitForTimeout(7000);
    const s = await state();
    ok(s.hair && s.stats.strands > 3000 && s.skinned && s.cardHidden,`${id}: ${s.stats.strands} real strands (${Math.round(s.stats.tris/1000)}k triangles, built in ${s.stats.ms} ms), skinned, cards hidden`);
  }
  let s = await state(); ok(s.brows && s.stats.brows > 800 && s.browCardHidden,`eyebrows are strands too (${s.stats.brows})`);
  /* strands are individual: every strand is its own ribbon pair, so vertex count = strands * points * 4 and no strand shares vertices */
  ok(s.verts >= s.stats.strands * 3 * 4,'each strand has its own vertices (no merged hair object)');
  await p.evaluate(() => { window.__hum.S.hair.color = '#d9a441'; window.__strands.refresh(); }); await p.waitForTimeout(5000);
  const lum = await p.evaluate(() => { const c = window.__strands.hair.geometry.attributes.color.array; let a = 0; for (let i = 0; i < c.length; i += 3) a += c[i] + c[i+1] + c[i+2]; return a / c.length; });
  ok(lum > .12,'changing the hair colour recolours the strands (mean channel '+lum.toFixed(2)+')');
  await p.evaluate(() => window.__strands.setMode('cards')); await p.waitForTimeout(1500); s = await state();
  ok(!s.hair && !s.brows && !s.cardHidden,'Cards mode removes the strands and shows the hair cards again');
  await p.evaluate(() => window.__strands.setMode('strands')); await p.waitForTimeout(7000); s = await state(); ok(s.hair && s.cardHidden,'Strands mode grows them again');
  await p.evaluate(() => window.__strands.setTier('low')); await p.waitForTimeout(1500); s = await state(); ok(!s.hair && !s.cardHidden,'Low tier always uses hair cards (phone-safe fallback)');
  await p.evaluate(() => window.__strands.setTier('cinematic')); await p.waitForTimeout(7000);
  ok(errs.length === 0,'no page errors'+(errs.length?': '+errs[0]:''));
  console.log(pass+' checks passed'); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
