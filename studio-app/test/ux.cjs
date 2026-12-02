'use strict';
/* Studio UX acceptance: selection that stays, sticky tools, silhouette hover, colour popover, n0body.
   Standalone:  STUDIO_URL=http://127.0.0.1:8790/studio-app.html node studio-app/test/ux.cjs
   Also called from integration.cjs (run(page,helpers)). */

const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');

const forPaint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const bridge = page => page.evaluate(() => ({tool:window.n0iseStudio.tool,selection:window.n0iseStudio.selection,builds:window.n0iseStudio.inspectorBuilds,layers:window.n0iseStudio.layers}));

async function fresh(page,url) {
  await page.goto(url);
  await page.locator('#launcher').waitFor();
  await page.locator('#launchCreate').click();
  await page.locator('#launcher').waitFor({state:'hidden'});
  await forPaint(page);
}
async function stagePoint(page,fx,fy) {
  const b = await page.locator('#artboard').boundingBox();
  return {x:b.x+b.width*fx,y:b.y+b.height*fy};
}
async function drawShape(page,from,to) {
  const a = await stagePoint(page,...from), b = await stagePoint(page,...to);
  await page.mouse.move(a.x,a.y); await page.mouse.down(); await page.mouse.move(b.x,b.y,{steps:6}); await page.mouse.up();
  await forPaint(page);
}

const tests = {
  async 'select one shape, panels never clear it'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.3,.3],[.5,.5]);
    let s = await bridge(page);
    assert.equal(s.selection.length,1,'new object is selected');
    /* blank inspector, blank layers panel, toolbar, document bar */
    const clicks = ['#right .inspector-scroll','#left .list','#left .footerrail','.documentbar','#tools'];
    for (const sel of clicks) {
      const b = await page.locator(sel).first().boundingBox();
      await page.mouse.click(b.x+b.width-3,b.y+b.height-3);
      await forPaint(page);
      assert.equal((await bridge(page)).selection.length,1,'selection survives a click on '+sel);
    }
  },
  async 'tools stay after drawing, Esc returns to Select'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.1,.1],[.25,.25]);
    await drawShape(page,[.3,.1],[.45,.25]);
    await drawShape(page,[.5,.1],[.65,.25]);
    const s = await bridge(page);
    assert.equal(s.tool,'shape','tool stays Shape');
    assert.equal(s.layers.filter(l => l.type === 'shape').length,3);
    assert.equal(s.selection.length,1,'last shape stays selected');
    assert.equal(s.selection[0],s.layers[0].id,'it is the newest');
    await page.keyboard.press('Escape');
    assert.equal((await bridge(page)).tool,'select','Esc returns to Select');
  },
  async 'pick-through: Cmd/Ctrl-click selects under a drawing tool, the tool stays'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.2,.2],[.4,.4]);
    await drawShape(page,[.6,.6],[.8,.8]);
    const first = (await bridge(page)).layers[1].id;
    const p = await stagePoint(page,.3,.3);
    await page.keyboard.down('Control'); await page.mouse.click(p.x,p.y); await page.keyboard.up('Control');
    await forPaint(page);
    const s = await bridge(page);
    assert.deepEqual(s.selection,[first]);
    assert.equal(s.tool,'shape');
    assert.equal(await page.locator('.xhud .xlabel').textContent(),'Shape · stays on · Esc to exit');
    /* the touch quick toggle selects the next tap, then disarms */
    await page.locator('.xhud button',{hasText:'Select'}).click();
    const q = await stagePoint(page,.7,.7);
    await page.mouse.click(q.x,q.y); await forPaint(page);
    assert.equal((await bridge(page)).selection[0],(await bridge(page)).layers[0].id);
    assert.equal((await bridge(page)).layers.length,2,'nothing was drawn');
    assert.equal(await page.locator('.xhud button[aria-pressed=true]').count(),0);
  },
  async 'empty stage click with Select deselects'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.3,.3],[.45,.45]);
    await page.keyboard.press('v');
    assert.equal((await bridge(page)).tool,'select');
    assert.equal((await bridge(page)).selection.length,1);
    const p = await stagePoint(page,.9,.9);
    await page.mouse.click(p.x,p.y);
    await forPaint(page);
    assert.equal((await bridge(page)).selection.length,0);
  }
};

async function run(page,url,only) {
  const results = [];
  for (const [name,fn] of Object.entries(tests)) {
    if (only && !name.includes(only)) continue;
    await fresh(page,url);
    try { await fn(page); results.push([name,true]); console.log('  ok   '+name); }
    catch (e) { results.push([name,false,e]); console.log('  FAIL '+name+'\n       '+String(e.message).split('\n')[0]); }
  }
  return results;
}
module.exports = {run,tests,fresh,stagePoint,drawShape,bridge,forPaint};

if (require.main === module) (async () => {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const url = process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html';
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const mobile = process.argv.includes('--mobile');
  const page = await browser.newPage({viewport:mobile ? {width:390,height:844} : {width:1280,height:800},hasTouch:mobile,isMobile:mobile});
  const errors = []; page.on('pageerror',e => errors.push(e.message));
  const only = process.argv.find(a => !a.startsWith('-') && !a.endsWith('.cjs') && a !== process.argv[0]);
  const results = await run(page,url,only);
  await browser.close();
  if (errors.length) console.log('page errors:',errors);
  process.exitCode = results.some(r => !r[1]) || errors.length ? 1 : 0;
})();
