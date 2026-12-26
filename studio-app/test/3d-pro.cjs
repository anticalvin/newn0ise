'use strict';
/* 3D page pro tools on a phone and a desktop: find any tool, materials with real surfaces, new modifiers, exact size, files, tap-to-build.
   Serve the site first (node studio-app/test/serve.cjs 8791), then: node studio-app/test/3d-pro.cjs [phone|desktop] */
const assert = require('node:assert/strict'), fs = require('node:fs'), {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.N0_BASE || 'http://127.0.0.1:8791/', only = process.argv[2];
async function run(browser,phone) {
  const {defaultBrowserType,...iphone} = devices['iPhone 14'], ctx = await browser.newContext({...(phone ? {...iphone,deviceScaleFactor:1} : {viewport:{width:1360,height:860}}),acceptDownloads:true}), p = await ctx.newPage(), errors = []; void defaultBrowserType;
  p.setDefaultTimeout(12000); p.on('pageerror',e => errors.push(e.message)); await p.addInitScript(() => { navigator.canShare = () => false; });
  await p.goto(base+'3d.html'); await p.locator('.card[data-go=scene]').click(); await p.waitForFunction(() => window.__pro3d,null,{timeout:25000}); await p.waitForTimeout(500);
  const tool = id => p.evaluate(async i => { await __pro3d.commands().find(m => m.id === i).run(); },id), size = l => p.getByRole('textbox',{name:l+' in metres'});
  await p.locator(phone ? '#p3find' : '#p3findwide').click(); await p.getByRole('searchbox',{name:'Find a tool or material'}).fill('cube'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); assert.equal(await p.locator('.olist > *').count(),1,'Find adds a cube');
  await tool('look.brick'); await tool('open.material'); await p.waitForFunction(() => document.querySelector('.ms-lib [aria-pressed=true]')?.textContent === 'Brick');
  await p.getByRole('searchbox',{name:'Search materials'}).first().fill('leather'); const seen = await p.locator('.ms-lib button:visible').allTextContents(); assert(seen.length >= 2 && seen.every(t => /leather/i.test(t)),seen.join());
  const bad = await p.evaluate(() => { const out = []; for (const m of ['shear','wave','relief','slice','grow','wrap','rebuild']) { const q = __pro3d.commands().find(x => x.id === 'mod.'+m); q.run(); const e = document.querySelector('.mod-err'); if (e) out.push(m+': '+e.textContent); document.querySelector('.mod-foot button:last-child').click(); } return out; }); assert.deepEqual(bad,[],'every new modifier works on a cube');
  await tool('tool.exact'); await size('Height').fill('45cm'); await size('Height').press('Tab'); await p.waitForTimeout(200); assert.equal(await size('Height').inputValue(),'0.45'); assert.equal(await size('Width').inputValue(),'0.45','proportions kept');
  for (const k of ['stl','obj','usdz']) { const [d] = await Promise.all([p.waitForEvent('download'),tool('out.'+k)]); assert.equal(d.suggestedFilename(),'n0ise-scene.'+k); assert(fs.statSync(await d.path()).size > 300,k); }
  await tool('open.script'); await p.evaluate(() => { const t = document.querySelector('.mk-ta'); t.value = ''; t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(700); const q = p.locator('.mk-q'), tap = async t => { await q.getByRole('button',{name:t,exact:true}).click(); await p.waitForTimeout(150); };
  await tap('Vase'); await tap('Change'); await tap('Taper'); await tap('Material'); await tap('Marble'); const src = await p.locator('.mk-ta').inputValue(); assert.match(src,/^vase_part = [^\n]+\n  \| taper\(0\.6\)\n  \| mat\("marble"\)/); assert.match(await p.locator('.mk-st').textContent(),/^1 part/);
  if (phone) { const small = await p.evaluate(() => [...document.querySelectorAll('.mk-q button,.p3f button,#p3find')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43).map(b => b.textContent)); assert.deepEqual(small,[],'every control is big enough to hit'); }
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'no sideways scroll'); assert.deepEqual(errors,[]); await ctx.close();
}
(async () => { const b = await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']}); try { for (const k of ['phone','desktop']) if (!only || only === k) { await run(b,k === 'phone'); console.log(k+' ok'); } } finally { await b.close(); } })().catch(e => { console.error(e); process.exitCode = 1; });
