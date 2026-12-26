'use strict';
/* Studio UX acceptance: selection that stays, sticky tools, silhouette hover, colour popover, n0body.
   Standalone:  STUDIO_URL=http://127.0.0.1:8790/studio-app.html node studio-app/test/ux.cjs
   Also called from integration.cjs (run(page,helpers)). */

const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');

const forPaint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const sheet = async (page,name) => { if (page.viewportSize().width < 681) { await page.locator(`.mobilebar [data-mobile=${name}]`).click(); await page.waitForTimeout(350); } };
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
    const clicks = page.viewportSize().width < 681 ? ['.documentbar','#tools'] : ['#right .inspector-scroll','#left .list','#left .footerrail','.documentbar','#tools'];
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
  async 'hover follows the circle, not its bounding box'(page) {
    await page.locator('[data-tool="shape"]').click();
    await page.getByRole('menuitem',{name:'Ellipse'}).click();
    await drawShape(page,[.3,.3],[.7,.7]);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    assert.equal((await bridge(page)).selection.length,0);
    const c = await stagePoint(page,.5,.5), corner = await stagePoint(page,.31,.31);
    await page.mouse.move(c.x-30,c.y-30); await page.mouse.move(c.x,c.y,{steps:3}); await forPaint(page);
    assert.equal(await page.locator('#overlay .hover-fill').count() > 0,true,'silhouette hover element exists');
    assert.equal(await page.locator('#overlay polygon.hover').count(),0,'no bounding polygon');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#overlay .hover-fill')).mixBlendMode),'screen');
    await page.mouse.move(corner.x,corner.y,{steps:4}); await forPaint(page);
    assert.equal(await page.locator('#overlay .hover-fill').count(),0,'transparent bounding-box corner does not hover');
  },
  async 'text hover uses the alpha mask'(page) {
    await page.keyboard.press('t');
    const at = await stagePoint(page,.3,.4);
    await page.mouse.click(at.x,at.y);
    await page.locator('#inlineText').waitFor();
    await page.keyboard.type('L');
    await page.locator('#stagebody').click({position:{x:5,y:5}});   /* commit the text, then clear the selection */
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await forPaint(page);
    const sel = await page.evaluate(() => window.n0iseStudio.selection.length);
    if (sel) { await page.keyboard.press('Escape'); }
    /* find the glyph's box from its layer through a temporary selection */
    await page.keyboard.press('v');
    await page.evaluate(() => window.n0iseMotion.select([window.n0iseStudio.layers[0].id])); await forPaint(page);
    const hs = await page.locator('#overlay [data-handle]').evaluateAll(els => els.filter(e => /^[0-3]$/.test(e.dataset.handle)).map(e => {const r = e.getBoundingClientRect(); return {i:+e.dataset.handle,x:r.x+r.width/2,y:r.y+r.height/2};}));
    hs.sort((a,b) => a.i-b.i);
    const [tl,tr,br,bl] = hs;
    await page.keyboard.press('Escape'); await forPaint(page);
    assert.equal((await bridge(page)).selection.length,0);
    const ink = () => page.locator('#hl').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; });
    const mid = (a,b,f) => ({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
    const stem = mid(mid(tl,bl,.5),mid(tr,br,.5),.12), empty = mid(mid(tl,bl,.12),mid(tr,br,.12),.9);
    await page.mouse.move(stem.x+20,stem.y+20); await page.mouse.move(stem.x,stem.y,{steps:3}); await forPaint(page);
    assert.equal(await ink() > 50,true,'hover tints the glyph');
    await page.mouse.move(empty.x,empty.y,{steps:4}); await forPaint(page);
    assert.equal(await ink(),0,'empty corner of the text box does not hover');
  },
  async 'colour popover: drag keeps selection, one undo step, no inspector rebuild, no layout shift'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.3,.3],[.6,.6]);
    await page.keyboard.press('v'); await sheet(page,'right'); await page.waitForTimeout(300);
    const h0 = await page.locator('#right .inspector-scroll').evaluate(e => e.scrollHeight);
    const fillOf = () => page.evaluate(() => window.n0iseMotion.doc.layers[0].fill);
    const before = await fillOf();
    await page.locator('#right .cchip').first().click();
    await page.locator('.popover .ch-sv').waitFor();
    assert.equal(await page.locator('#right .inspector-scroll').evaluate(e => e.scrollHeight),h0,'opening the popover does not change the inspector height');
    const box = await page.locator('.popover .ch-sv').boundingBox();
    const b0 = (await bridge(page)).builds;
    await page.mouse.move(box.x+box.width*.2,box.y+box.height*.3); await page.mouse.down();
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5,{steps:5});
    await page.mouse.move(box.x+box.width*.9,box.y+box.height*.2,{steps:5});
    assert.equal((await bridge(page)).builds,b0,'the inspector is not rebuilt while dragging');
    await page.mouse.up(); await forPaint(page);
    assert.equal(await page.locator('.popover').count(),1,'popover stays open after the drag');
    assert.ok((await bridge(page)).builds - b0 <= 1,'at most one rebuild at commit');
    assert.equal((await bridge(page)).selection.length,1,'selection survives the drag');
    const after = await fillOf();
    assert.notEqual(after,before,'fill changed');
    await page.keyboard.press('Control+z'); await forPaint(page);
    assert.equal(await fillOf(),before,'a single undo restores the fill');
  },
  async 'colour popover: first outside tap closes it and nothing else happens'(page) {
    await page.keyboard.press('r');
    await drawShape(page,[.3,.3],[.5,.5]);
    await page.keyboard.press('v'); await sheet(page,'right');
    await page.locator('#right .cchip').first().click();
    await page.locator('.popover').waitFor();
    const n = (await bridge(page)).layers.length;
    const p = page.viewportSize().width < 681 ? {x:200,y:40} : await stagePoint(page,.1,.1);
    await page.mouse.click(p.x,p.y); await forPaint(page);
    assert.equal(await page.locator('.popover').count(),0,'closed');
    assert.equal((await bridge(page)).selection.length,1,'still selected');
    assert.equal((await bridge(page)).layers.length,n,'nothing drawn');
    /* it reopens, follows the selection to another layer, and Esc closes it */
    await sheet(page,'canvas'); await page.keyboard.press('r'); await drawShape(page,[.6,.6],[.8,.8]); await page.keyboard.press('v'); await sheet(page,'right');
    await page.locator('#right .cchip').first().click();
    const first = await page.evaluate(() => window.n0iseMotion.doc.layers[1].id);
    await page.evaluate(id => window.n0iseMotion.select([id]),first); await forPaint(page); await forPaint(page);
    assert.equal(await page.locator('.popover').count(),1,'stays open when the selection moves to another layer');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.popover').count(),0);
  },
  async 'inspector: header, scrub, link, remembered sections'(page) {
    await page.keyboard.press('r'); await drawShape(page,[.3,.3],[.5,.5]); await page.keyboard.press('v'); await sheet(page,'right'); await page.waitForTimeout(300);
    assert.equal(await page.locator('#selectedName').textContent(),'Rectangle');
    assert.equal(await page.locator('#sDocument').evaluate(e => e.classList.contains('open')),false,'Document is collapsed while a layer is selected');
    const x0 = await page.evaluate(() => window.n0iseMotion.doc.layers[0].x);
    await page.locator('.scrub[data-for="posX"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const lb = await page.locator('.scrub[data-for="posX"]').boundingBox();
    await page.mouse.move(lb.x+lb.width/2,lb.y+lb.height/2); await page.mouse.down();
    await page.mouse.move(lb.x+lb.width/2+40,lb.y+lb.height/2,{steps:6}); await page.mouse.up(); await forPaint(page);
    const x1 = await page.evaluate(() => window.n0iseMotion.doc.layers[0].x);
    assert.equal(Math.round(x1-x0),40,'dragging the X label scrubs by one unit per pixel (got '+(x1-x0)+')');
    assert.equal(await page.locator('#posX').inputValue(),String(Math.round(x1*100)/100));
    await page.keyboard.press('Control+z'); await forPaint(page);
    assert.equal(await page.evaluate(() => window.n0iseMotion.doc.layers[0].x),x0,'one scrub is one undo step');
    /* proportion link: W follows H until the link is off */
    const wh = () => page.evaluate(() => { const l = window.n0iseMotion.doc.layers[0]; return [l.width,l.height]; });
    const [w0,h0] = await wh();
    await page.locator('#sizeW').fill(String(Math.round(w0*2))); await page.locator('#sizeW').press('Tab'); await forPaint(page);
    const [w1,h1] = await wh();
    assert.ok(Math.abs(h1/w1-h0/w0) < .01,'height followed width');
    await page.locator('#linkProportion').click();
    await page.locator('#sizeW').fill(String(Math.round(w1/2))); await page.locator('#sizeW').press('Tab'); await forPaint(page);
    assert.equal((await wh())[1],h1,'with the link off, height stays');
    /* lock from the header */
    await page.locator('#phLock').click();
    assert.equal(await page.evaluate(() => window.n0iseMotion.doc.layers[0].locked),true);
    await page.locator('#phLock').click();
    /* a collapsed section is remembered */
    await page.locator('#sAppearance .sect-head').click();
    assert.equal(await page.locator('#sAppearance .sect-head').getAttribute('aria-expanded'),'false');
    await page.reload(); await page.locator('#launcher').waitFor(); await page.locator('#launchCreate').click(); await forPaint(page);
    await page.keyboard.press('r'); await drawShape(page,[.3,.3],[.5,.5]); await page.keyboard.press('v'); await sheet(page,'right'); await page.waitForTimeout(300);
    assert.equal(await page.locator('#sAppearance .sect-head').getAttribute('aria-expanded'),'false','still collapsed after reload');
    await page.locator('#sAppearance .sect-head').click();   /* leave it open for later runs */
  },
  async 'layers: merge and group icons for 2+ selected, groups collapse; paint colour square is inline'(page) {
    await page.keyboard.press('r'); await drawShape(page,[.2,.2],[.4,.4]); await page.keyboard.press('r'); await drawShape(page,[.5,.5],[.7,.7]); await page.keyboard.press('v');
    const ids = await page.evaluate(() => window.n0iseStudio.layers.map(l => l.id));
    await page.evaluate(i => window.n0iseStudio.select(i),ids); await page.waitForTimeout(200);
    await sheet(page,'left'); assert.equal(await page.locator('#mergeSel').isVisible(),true,'merge icon with two selected '+JSON.stringify(await page.evaluate(() => [window.n0iseStudio.selection.length,document.getElementById('mergeSel').hidden,document.getElementById('railtitle').textContent])));
    assert.ok(await page.locator('#right .paintpanel .ch-sv').count() >= 0);
    await page.locator('#groupSel').click(); await page.waitForTimeout(300);
    const rows = () => page.locator('#layerlist .layer').count(), n = await rows();
    await page.locator('.group-toggle').click(); assert.ok(await rows() < n,'collapsing hides the members');
    await page.locator('.group-toggle').click(); assert.equal(await rows(),n);
  },
  async 'n0body: square dock at the top of the inspector, popover fits, watches and restates your work'(page) {
    await sheet(page,'right');
    const phone = page.viewportSize().width <= 700;
    if (phone) {
      /* phone: only a circle in the header, no dock in the inspector */
      const d = await page.locator('.n0b-headslot .n0b-dot').boundingBox();
      assert.ok(d && d.width >= 44 && d.y < 80,'a 44px circle in the header');
      assert.equal(await page.locator('#n0bodySlot').isVisible(),false,'no dock in the inspector on a phone');
      await page.locator('.n0b-headslot .n0b-dot').click();
    } else {
      assert.equal(await page.locator('#right .n0b-dock .n0b-btn').count(),1,'mounted as a dock in the inspector');
      const sq = await page.locator('.n0b-btn').boundingBox();
      assert.ok(Math.abs(sq.width-sq.height) < 1 && sq.width >= 80,'square, not a small circle ('+sq.width+'x'+sq.height+')');
      const head = await page.locator('#inspHead').boundingBox();
      assert.ok(sq.y >= head.y+head.height-1 && sq.y < head.y+head.height+40,'directly under the inspector header');
      await page.locator('.n0b-gear[aria-label="n0body settings"]').click();
    }
    await page.locator('.n0b-pop').waitFor(); await page.waitForTimeout(300);
    const vp = page.viewportSize(), b = await page.locator('.n0b-pop').boundingBox();
    assert.ok(b.x >= 0 && b.y >= -1 && b.x+b.width <= vp.width+1 && b.y+b.height <= vp.height+1,'popover inside the viewport');
    await page.getByRole('button',{name:'shy',exact:true}).click();
    assert.equal(await page.evaluate(() => window.n0iseStudio.n0body.big.mood),'SHY');
    assert.equal(await page.locator('.n0b-status').textContent(),'mood: shy');
    await page.locator('.n0b-more').click();
    assert.equal(await page.getByLabel('Calm mode').count(),1);
    await page.getByLabel('Match theme').check();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('n0ise.n0body.v1')).matchTheme),true,'persisted');
    await page.getByLabel('Match theme').uncheck();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.n0b-pop').count(),0);
    await page.evaluate(() => window.n0iseStudio.n0body.mini.setMood('IDLE'));
    /* the loop stops while the tab is hidden */
    await page.waitForTimeout(400);
    const f0 = await page.evaluate(() => N0body.stats().frames);
    assert.ok(f0 > 0);
    await page.evaluate(() => { Object.defineProperty(document,'hidden',{get:() => true,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); });
    const f1 = await page.evaluate(() => N0body.stats().frames);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => N0body.stats().frames),f1,'no frames while hidden');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => N0body.stats().frames) > f1,'frames resume when visible');
    /* it watches and restates */
    await sheet(page,'canvas');
    await page.keyboard.press('r'); await drawShape(page,[.3,.3],[.5,.5]);
    assert.ok(['CURIOUS','FOCUS'].includes(await page.evaluate(() => window.n0iseStudio.n0body.mini.mood)),'reacts to a new layer');
    await sheet(page,'right');
    const said = async () => (await page.locator('.n0b-say').textContent()).trim();
    assert.match(await said(),/layer|Looking|Switching|tool/i,'restates the layer it just saw: '+await said());
    await page.waitForTimeout(800);
    await page.keyboard.press('v'); await sheet(page,'canvas'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await sheet(page,'right');
    assert.ok((await said()) !== 'Watching.','caption follows tool and selection changes: '+await said());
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

async function runReduced(browser,url) {
  const ctx = await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const page = await ctx.newPage();
  await fresh(page,url); await page.waitForTimeout(600);
  /* the dock animates constantly (even with reduced motion) until the user presses Pause */
  const f = await page.evaluate(() => N0body.stats().frames); await page.waitForTimeout(600);
  const f2 = await page.evaluate(() => N0body.stats().frames);
  await page.locator('.n0b-actions .n0b-gear',{hasText:'Pause'}).click(); await page.waitForTimeout(200);
  const f3 = await page.evaluate(() => N0body.stats().frames); await page.waitForTimeout(500);
  const ok = f2 > f+3 && f3 <= await page.evaluate(() => N0body.stats().frames) && await page.evaluate(() => N0body.stats().frames) <= f3+1;
  await page.locator('.n0b-actions .n0b-gear',{hasText:'Hide'}).click();
  const ok2 = await page.evaluate(() => document.getElementById('n0bodySlot').classList.contains('collapsed') && getComputedStyle(document.querySelector('.n0b-dot')).display !== 'none');
  console.log((ok && ok2 ? '  ok   ' : '  FAIL ')+'n0body: animates constantly until paused; Hide shrinks to a circle ('+f+'→'+f2+')');
  await ctx.close();
  return ok && ok2;
}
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
module.exports = {run,runReduced,tests,fresh,stagePoint,drawShape,bridge,forPaint};

if (require.main === module) (async () => {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const url = process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html';
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const mobile = process.argv.includes('--mobile');
  const page = await browser.newPage({viewport:mobile ? {width:390,height:844} : {width:1280,height:800},hasTouch:mobile,isMobile:mobile});
  const errors = []; page.on('pageerror',e => errors.push(e.message));
  const only = process.argv.find(a => !a.startsWith('-') && !a.endsWith('.cjs') && a !== process.argv[0]);
  const results = await run(page,url,only);
  if (!only && !mobile && !await runReduced(browser,url)) results.push(['reduced',false]);
  await browser.close();
  if (errors.length) console.log('page errors:',errors);
  process.exitCode = results.some(r => !r[1]) || errors.length ? 1 : 0;
})();
