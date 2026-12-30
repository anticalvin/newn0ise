'use strict';
/* Run with serve.cjs and STUDIO_URL; optional CHROME, PLAYWRIGHT_MODULE, STUDIO_ARTIFACTS.
   Chromium touch emulation (not Safari). Only visible UI actions modify the project. */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {readFile,mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS;
const tint = '#4078d9';

async function run(browser,label,width,height,touch) {
  const context = await browser.newContext({...touch ? devices['iPhone 13'] : {},viewport:{width,height},deviceScaleFactor:1});
  try {
    const p = await context.newPage(); p.setDefaultTimeout(8000);
    const errors = []; p.on('pageerror',error => errors.push(error.message));
    const press = target => touch ? target.tap() : target.click();
    const loc = selector => p.locator(selector);
    const dlg = name => p.getByRole('dialog',{name});
    const named = (name,scope = p) => scope.getByRole('button',{name,exact:true});
    const frame = () => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const state = () => p.evaluate(() => ({project:window.n0iseStudio.project(),selection:[...window.n0iseStudio.selection],zoom:window.n0iseViewport.zoom,pan:window.n0iseViewport.pan,locked:window.n0iseViewport.locked}));
    const capture = async name => { if (out) await p.screenshot({path:join(out,label+'-'+name+'.png')}); };
    async function hit(control,min = 1) {
      const measure = await control.evaluate(async el => {
        await Promise.all((el.closest('dialog')?.getAnimations() || []).map(a => a.finished));
        const r = el.getBoundingClientRect();
        return {w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      });
      assert.ok(measure.hit && measure.w >= min && measure.h >= min,`${label}: centre and touch size ${JSON.stringify(measure)} (${await control.getAttribute('aria-label') || await control.textContent()})`);
    }
    async function download(format) {
      await press(loc('#export'));
      const result = p.waitForEvent('download');
      await press(named(format,dlg('Export artwork')));
      const file = await result;
      return {filename:file.suggestedFilename(),bytes:await readFile(await file.path())};
    }
    async function noOverlap() {
      const [board,hud,toolbar] = await Promise.all(['#artboard','.xhud','#tools'].map(q => loc(q).boundingBox()));
      assert.ok(board?.height >= 105,`${label}: artwork retains at least 105 px of fitted height`);
      assert.ok(hud && board.y+board.height <= hud.y+1 && hud.y+hud.height <= toolbar.y+1,`${label}: canvas, selection actions and tool strip do not overlap (${JSON.stringify({board,hud,toolbar})})`);
      return Math.round(board.height);
    }

    await p.goto(url); await loc('#launcher').waitFor();
    await press(loc('[data-format=square]')); await press(loc('[data-paper=clear]')); await press(loc('#launchCreate')); await loc('#launcher').waitFor({state:'hidden'}); await frame();
    assert.equal((await state()).project.layers.length,0);
    await hit(loc('#firstLayer'),touch ? 44 : 1);
    if (touch) await hit(named('Add to composition'),44);
    await capture('blank');
    await press(loc('#firstLayer'));
    await press(named('Centered shape',dlg('Add to composition'))); await frame();
    assert.equal(await loc('#canvasEmpty').isVisible(),false,'the empty hint disappears after creation');
    const afterCreate = await state();
    assert.equal(afterCreate.project.layers[0].type,'shape');
    assert.deepEqual(afterCreate.selection,[afterCreate.project.layers[0].id]);
    const colour = p.locator('.xhud').getByLabel('Fill colour'); await hit(colour,touch ? 44 : 1); await colour.fill(tint); await frame();
    const artHeight = touch ? await noOverlap() : null;
    await capture('editing');
    const beforeSheet = await state();
    if (label === 'portrait') {
      await press(loc('[data-mobile=right]'));
      await hit(named('Close Inspector'),44);
    }
    await loc('#sAppearance .sect-head').scrollIntoViewIfNeeded();
    await hit(loc('#sAppearance .sect-head'));
    const companionFirst = await loc('#n0bodySlot').evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector('#sAppearance')) & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.ok(companionFirst,'the companion precedes Appearance in the inspector');
    assert.equal(await p.getByLabel('Fill hex',{exact:true}).inputValue(),tint,'canvas and Inspector show the same committed fill');
    if (label === 'portrait') {
      await press(named('Close Inspector')); await frame();
      assert.equal(await loc('#right').isVisible(),false);
      assert.deepEqual(await state(),beforeSheet,'closing Inspector keeps selection and the canvas view');
      await press(loc('[data-mobile=left]'));
      await hit(named('Close Layers'),44);
      await press(named('Close Layers')); await frame();
      assert.equal(await loc('#left').isVisible(),false);
      assert.deepEqual(await state(),beforeSheet,'closing Layers leaves the document and viewport alone');
    }
    if (touch) {
      // Even after horizontal tool scrolling, the two key actions don't move.
      await loc('#tools').evaluate(el => { el.scrollLeft = el.scrollWidth; });
      await hit(named('All tools'),44); await hit(named('Add to composition'),44);
      await press(named('All tools'));
      for (const tool of ['Wand','Pen','Gradient','Pick colour']) assert.ok(await named(tool,dlg('Canvas tools')).isVisible(),`${tool} is still discoverable`);
      await press(named('Close',dlg('Canvas tools')));
      const beforeLibrary = await state();
      await press(named('Add to composition'));
      await hit(named('Close',dlg('Add to composition')),44);
      await capture('add-menu');
      await press(named('From your Library…',dlg('Add to composition')));
      await dlg('Library').getByRole('searchbox').waitFor();
      await press(named('Close',dlg('Library'))); await frame();
      assert.deepEqual(await state(),beforeLibrary,'opening and dismissing Library leaves the selected artwork alone');
    } else assert.equal(await loc('#tools').evaluate(el => el.parentElement.id),'stagebody','desktop toolbar remains dockable');

    await press(loc('#zoomLock')); const beforeExport = await state(); assert.ok(beforeExport.locked);
    const {bytes:png} = await download('Download PNG');
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1440,1440]);
    const pixel = await p.evaluate(async bytes => {
      const image = new Image(); image.src = 'data:image/png;base64,'+bytes; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
      const g = canvas.getContext('2d'); g.drawImage(image,720,720,1,1,0,0,1,1);
      return [...g.getImageData(0,0,1,1).data];
    },png.toString('base64'));
    assert.deepEqual(pixel,[64,120,217,255],'changed fill reaches the actual exported raster');
    const native = await download('Save editable project');
    assert.match(native.filename,/\.n0studio\.json$/);
    assert.equal(JSON.parse(native.bytes).layers[0].fill,tint);
    assert.deepEqual(await state(),beforeExport,'normal exports leave selection and locked viewport untouched');
    assert.deepEqual(errors,[]);

    const reopen = await browser.newContext({...touch ? devices['iPhone 13'] : {},viewport:{width,height},deviceScaleFactor:1});
    try {
      const q = await reopen.newPage(); q.setDefaultTimeout(8000); await q.goto(url);
      const pick = q.waitForEvent('filechooser'); const upload = q.locator('#launchUpload'); await (touch ? upload.tap() : upload.click());
      await (await pick).setFiles({name:native.filename,mimeType:'application/json',buffer:native.bytes});
      await q.locator('#launcher').waitFor({state:'hidden'});
      assert.deepEqual(await q.evaluate(() => window.n0iseStudio.project().layers.map(l => [l.type,l.fill])),[['shape',tint]]);
      assert.equal(await q.locator('#canvasEmpty').isVisible(),false);
    } finally { await reopen.close(); }
    console.log(`PASS ${label} ${width}×${height}: first layer, edit, accessible tools, ${artHeight ? artHeight+'px fitted artwork without HUD overlap, ' : ''}PNG pixels and editable reopen`);
  } finally { await context.close(); }
}
(async () => {
  if (out) await mkdir(out,{recursive:true});
  const b = await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try { for (const opt of [['portrait',390,844,true],['landscape',844,390,true],['desktop',1280,800,false]]) await run(b,...opt); }
  finally { await b.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
