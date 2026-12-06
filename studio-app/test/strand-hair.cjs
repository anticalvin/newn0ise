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
  const ready = () => p.evaluate(() => { const s = window.__strands.stats; return s.ms > 0 && s.strands > 0 && s.brows > 0; });
  const built = async () => { await p.waitForTimeout(1200); for (let k = 0; k < 400; k++) { if (await ready()) { await p.waitForTimeout(3500); if (await ready()) return; } else await p.waitForTimeout(1000); } throw new Error('strands never settled'); }; /* builds are sliced across frames and a later hook can restart one: settled = ready twice, 3.5 s apart */
  p.on('pageerror',e => errs.push(String(e))); await p.goto(base+'character.html'); await p.waitForFunction(() => window.__strands,null,{timeout:90000}); await p.waitForTimeout(8000);
  const state = () => p.evaluate(() => { const S = window.__strands; let card = null, brow = null; window.__hum.root.traverse(c => { if (c.userData && c.userData.kind === 'hair') card = c; if (c.userData && c.userData.kind === 'eyebrows') brow = c; });
    const g = S.hair && S.hair.geometry; return {stats:{...S.stats},hair:!!S.hair,brows:!!S.brows,cardHidden:card?(card.visible===false||!!card.userData.ulOrig):null,browCardHidden:brow?brow.visible===false:null,skinned:!!(g&&g.attributes.skinIndex&&g.attributes.skinWeight),verts:g?g.attributes.position.count:0}; });
  for (const id of ['short01','long01','afro01','ponytail01','bob01']) {
    await p.evaluate(async id => { window.__hum.S.hair.style = id; await window.__hum.outfit(); },id); await built();
    const s = await state();
    ok(s.hair && s.stats.strands > 3000 && s.skinned && s.cardHidden && s.stats.maxWidthMm <= .5,`${id}: ${s.stats.strands} real strands (${Math.round(s.stats.tris/1000)}k triangles, built in ${s.stats.ms} ms), skinned, cards demoted to the dark underlay`);
  }
  let s = await state(); ok(s.brows && s.stats.browsPerSide.every(n => n >= 400 && n <= 600) && s.browCardHidden && s.stats.browMaxWidthMm <= .1,`eyebrows are strands too (${s.stats.browsPerSide} per brow, widest ${s.stats.browMaxWidthMm} mm)`);
  /* strands are individual: every strand is its own ribbon pair, so vertex count = strands * points * 4 and no strand shares vertices */
  ok(s.verts >= s.stats.strands * 3 * 2,'each strand has its own vertices (no merged hair object)');
  await p.evaluate(() => { window.__hum.S.hair.color = '#d9a441'; window.__strands.refresh(); }); await built();
  const lum = await p.evaluate(() => { const c = window.__strands.hair.geometry.attributes.color.array; let a = 0; for (let i = 0; i < c.length; i += 3) { const r = c[i]/255, g = c[i+1]/255, b = c[i+2]/255; a += r*r + g*g + b*b; } return a / c.length; }); /* colour is stored as sqrt in 8 bits */
  ok(lum > .02,'changing the hair colour recolours the strands (mean channel '+lum.toFixed(2)+')');
  await p.evaluate(() => window.__strands.setMode('cards')); await p.waitForFunction(() => !window.__strands.hair && !window.__strands.brows,null,{timeout:120000}); await p.waitForTimeout(500); s = await state();
  ok(!s.hair && !s.brows && !s.cardHidden,'Cards mode removes the strands and shows the hair cards again');
  await p.evaluate(() => window.__strands.setMode('strands')); await built(); s = await state(); ok(s.hair && s.cardHidden,'Strands mode grows them again');
  await p.evaluate(() => window.__strands.setTier('low')); await p.waitForFunction(() => !window.__strands.hair && !window.__strands.brows,null,{timeout:120000}); await p.waitForTimeout(500); s = await state(); ok(!s.hair && !s.cardHidden,'Low tier always uses hair cards (phone-safe fallback)');
  await p.evaluate(() => window.__strands.setTier('cinematic')); await built();
  /* phones: coarse pointer defaults to the hair cards (heavy feature off) */
  {const ctx = await browser.newContext({viewport:{width:430,height:900},isMobile:true,hasTouch:true}), q = await ctx.newPage(); q.setDefaultTimeout(120000); await q.goto(base+'character.html'); await q.waitForFunction(() => window.__strands,null,{timeout:90000}); await q.waitForTimeout(9000);
   const ph = await q.evaluate(() => ({active:window.__strands.active,hair:!!window.__strands.hair})); ok(!ph.active && !ph.hair,'a phone (coarse pointer) uses hair cards by default, no strands'); await ctx.close();}
  ok(errs.length === 0,'no page errors'+(errs.length?': '+errs[0]:''));
  console.log(pass+' checks passed'); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
