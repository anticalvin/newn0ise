'use strict';
/* Evolved materials must survive panel rebuilds, section changes, and full page reload.
   Run against local server: PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/3d-evolve-state.cjs */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8791/';
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext({viewport:{width:1100,height:800}});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const start=async()=>{
    await page.goto(base+'studio.html');
    await page.waitForFunction(()=>window.__studio&&window.__studio.MS,null,{timeout:30000});
    await page.evaluate(()=>{document.getElementById('launch').hidden=true;const s=window.__studio;s.addPrimitive('Sphere');s.setTab('mat');});
    await page.waitForSelector('.ms-nav button[data-k="evolve"]');
    await page.locator('.ms-nav button[data-k="evolve"]').click();
  };
  await start();
  await page.getByRole('button',{name:'Evolve',exact:true}).last().click();
  await page.waitForTimeout(350);
  const count=()=>page.locator('.ms-tiles button:not([hidden])').count();
  assert.equal(await count(),6,'six generated tiles visible');
  await page.locator('.ms-tiles button').first().click();
  await page.waitForTimeout(300);
  assert.equal(await count(),6,'tiles remain after applying a variation and rebuilding panel');
  assert.equal(await page.locator('.ms-tiles button[aria-pressed="true"]').count(),1,'selected variant remains highlighted');
  await page.locator('.ms-nav button[data-k="quick"]').click();
  await page.locator('.ms-nav button[data-k="evolve"]').click();
  assert.equal(await count(),6,'tiles survive leaving and returning to Evolve');
  const prior=await page.evaluate(()=>JSON.parse(localStorage.getItem('n0.mat-evolve.v1')));
  assert.equal(prior.history[0].vars.length,6,'all six variants stored durably');
  await page.reload(); await page.waitForFunction(()=>window.__studio&&window.__studio.MS,null,{timeout:30000});
  await page.evaluate(()=>{document.getElementById('launch').hidden=true;window.__studio.addPrimitive('Sphere');window.__studio.setTab('mat');});
  await page.waitForSelector('.ms-nav button[data-k="evolve"]');
  await page.locator('.ms-nav button[data-k="evolve"]').click();
  assert.equal(await count(),6,'tiles survive a full page reload');
  await page.locator('.ms-tiles button').first().click();
  await page.waitForTimeout(200);
  page.once('dialog',d=>d.accept('Evolution Test'));
  await page.getByRole('button',{name:'Save chosen',exact:true}).click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('n0.matlib')||'[]'));
  assert.ok(saved.some(x=>x.name==='Evolution Test'&&x.pbr),'chosen variant can be saved directly to My materials');
  assert.deepEqual(errors,[],'no browser errors');
  await browser.close();
  console.log('PASS: 3D Evolve persistence, navigation, reload and library save');
})().catch(e=>{console.error(e);process.exit(1);});
