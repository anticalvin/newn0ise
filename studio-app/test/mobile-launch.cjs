'use strict';
// Mobile chooser regression: actual Studio entry point with touch input,
// delayed and failed poster requests, unsupported optional companion, and desktop order.
const assert = require('node:assert/strict');
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const poster = readFileSync(join(__dirname,'..','starter','poster.n0studio.json'));
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const context = await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1,viewport:{width:390,height:844}});
    const page = await context.newPage(); page.setDefaultTimeout(20000);
    const errors = []; page.on('pageerror',e => errors.push(e.message));
    const opener = () => page.locator('#launcher').waitFor({state:'visible'});
    const hidden = () => page.locator('#launcher').waitFor({state:'hidden'});
    const tap = id => page.locator(id).tap();
    await page.goto(url); await opener();
    await tap('[data-format=custom]');
    await page.locator('#launchWidth').fill('-5');
    await tap('#launchCreate');
    assert.match(await page.locator('#launchStatus').textContent(),/64–8192/,'manual validation keeps an invalid custom canvas in the chooser');
    await tap('[data-format=square]');
    await tap('#launchCreate'); await hidden();
    await page.waitForFunction(() => window.n0iseStudio?.project().ratio === 'square');
    assert.equal(await page.locator('#studioFailure').isVisible(),false);
    await page.reload(); await opener();

    // A broken network response must be actionable inside the native dialog.
    const pattern='**/studio-app/starter/poster.n0studio.json';
    await page.route(pattern,r => r.fulfill({status:503,body:'offline'}),{times:1});
    await tap('#launchPoster');
    await page.waitForFunction(() => /Try again or choose another option/.test(document.getElementById('launchStatus').textContent));
    assert.equal(await page.locator('#launcher').isVisible(),true);
    let release,started;
    const gate=new Promise(r => { release=r; }), incoming=new Promise(r=>{started=r;});
    const hold=async route => { started(); await gate; try {await route.fulfill({status:200,contentType:'application/json',body:poster});} catch {/* canceled launch */} };
    await page.route(pattern,hold);
    await tap('#launchPoster'); await incoming;
    assert.match(await page.locator('#launchStatus').textContent(),/Opening poster/);
    // Choose another option while the request is still outstanding. Let the
    // old response return afterward, then prove it cannot replace this canvas.
    await tap('[data-format=square]');await tap('#launchCreate');await hidden();
    await page.waitForFunction(() => window.n0iseStudio?.project().ratio === 'square');
    const created = await page.evaluate(() => window.n0iseStudio.project());
    release();await page.unroute(pattern,hold); await pause(800);
    assert.deepEqual(await page.evaluate(() => window.n0iseStudio.project()),created,'late starter cannot replace a different project');
    await page.reload();await opener();await tap('#launchPoster');await hidden();
    await page.waitForFunction(() => window.n0iseStudio?.layers.some(l=>l.type==='image'));
    assert.deepEqual(errors,[]); await page.close();await context.close();
    console.log('phone: custom/preset validation, retryable starter error, canceled late result, and actual starter success');

    const degraded = await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
    const low = await degraded.newPage();
    await low.route('**/studio-app/n0body-ui.js',async r => {const response=await r.fetch();await r.fulfill({response,body:(await response.text())+'\nStudioN0body.mount = () => { throw Error("Companion unavailable"); };\n'});});
    await low.goto(url);await low.locator('#launcher').waitFor();
    await low.locator('[data-format=square]').tap();await low.locator('#launchCreate').tap();
    await low.locator('#launcher').waitFor({state:'hidden'});
    await low.waitForFunction(() => window.n0iseStudio?.project().ratio==='square');
    await low.waitForFunction(() => document.getElementById('n0bodySlot').hidden);
    assert.equal(await low.locator('#studioFailure').isVisible(),false,'optional companion failure cannot brick Studio');
    await low.locator('#firstLayer').tap();
    await low.getByRole('button',{name:'Centered shape',exact:true}).tap();
    await low.waitForFunction(() => window.n0iseStudio?.layers.some(l=>l.type==='shape'));
    await degraded.close();
    console.log('phone: unavailable companion leaves a usable editor');

    const desk = await browser.newPage({viewport:{width:1280,height:800}});
    await desk.goto(url); await desk.locator('#launcher').waitFor();
    await desk.locator('[data-format=square]').click();await desk.locator('#launchCreate').click();
    await desk.locator('#launcher').waitFor({state:'hidden'});
    await desk.waitForFunction(() => !!window.n0iseStudio?.n0body);
    const pos = await desk.evaluate(() => {
      const dod=document.getElementById('n0bodySlot'),r=dod.getBoundingClientRect(),head=document.getElementById('inspHead').getBoundingClientRect();
      return {first:dod.parentElement.firstElementChild===dod,top:r.top,headBottom:head.bottom};
    });
    assert.ok(pos.first && pos.top>=pos.headBottom-1 && pos.top<pos.headBottom+40,'n0body is directly under desktop inspector header');
    await desk.close(); console.log('desktop: n0body restored to inspector top');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
