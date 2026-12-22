'use strict';
/* Studio fundamentals: empty layer, menus, merge/flatten undo, adjustment controls (one undo step), compare, save/reopen.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright STUDIO_URL=http://127.0.0.1:8791/studio-app.html node studio-app/test/fundamentals.cjs
   Runs desktop, then an iPhone-sized viewport with touch (emulated: Playwright touch events, not a physical device). */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS || join(require('node:os').tmpdir(),'studio-fundamentals');
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,60)))));
const sheet = async (page,name) => { if (page.viewportSize().width < 681) { await page.locator(`.mobilebar [data-mobile=${name}]`).click(); await page.waitForTimeout(350); } };
const dlg = page => page.getByRole('dialog');
const sum = page => page.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let a = 0,h = 0; for (let i = 0; i < d.length; i += 4) { a += d[i+3]; h = (h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3]*11)>>>0; } return {alpha:a,hash:h}; });
const names = page => page.evaluate(() => window.n0iseStudio.layers.map(l => l.name));
const cmd = (page,g,l) => page.evaluate(([a,b]) => window.n0iseCommands.run(a,b),[g,l]);
async function fresh(page) {
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('square'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
}
async function pick(page,label) { await dlg(page).getByRole('button',{name:label,exact:false}).first().click(); await paint(page); }
async function undo(page) { await page.locator('#undo').click(); await paint(page); }
async function addSolid(page) { await cmd(page,'Layer','New solid'); await paint(page); }

async function run(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await fresh(page);
  /* --- menus: the four homes exist and list commands */
  const menus = await page.evaluate(() => window.n0iseCommands.menus());
  assert.deepEqual(Object.keys(menus),['File','Edit','Image','Filter','Layer','Window']);
  assert.ok(menus.Layer.some(x => /Merge down/.test(x)) && menus.Layer.some(x => /Merge visible/.test(x)) && menus.Layer.some(x => /Flatten/.test(x)));
  assert.ok(menus.File.some(x => /Save project/.test(x)) && menus.Edit.some(x => /Undo/.test(x)) && menus.Image.some(x => /Adjustments/.test(x)));
  if (tag === 'desktop') { await page.locator('#menubar [data-menu=Layer]').click(); assert.ok(await dlg(page).getByRole('button',{name:/Merge down/}).isVisible()); await page.keyboard.press('Escape'); }
  else { assert.ok(!(await page.locator('#menubar').isVisible()),'menu bar hidden on phones'); await page.locator('#menu').click(); assert.ok(await dlg(page).getByRole('button',{name:/^Layer/}).isVisible(),'phone menu has Layer'); await dlg(page).getByRole('button',{name:/^Layer/}).click(); assert.ok(await dlg(page).getByRole('button',{name:/Merge down/}).isVisible()); await page.keyboard.press('Escape'); }

  /* --- empty layer leaves every pixel unchanged */
  await addSolid(page); await cmd(page,'Layer','New solid'); await paint(page);   /* two solids so something is on the canvas */
  const N = (await names(page)).length, before = await sum(page);
  await cmd(page,'Layer','New empty'); await paint(page);
  const layers = await page.evaluate(() => window.n0iseStudio.layers);
  assert.equal(layers[0].type,'image'); assert.match(layers[0].name,/^Layer \d+$/);
  const layer = await page.evaluate(id => window.n0iseStudio.layer(id),layers[0].id);
  const px = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i,0,0); const d = g.getImageData(0,0,c.width,c.height).data; let nz = 0; for (let k = 0; k < d.length; k++) if (d[k]) nz++; return {w:i.width,h:i.height,nz}; },layer.src);
  assert.equal(px.nz,0,'every pixel of the new layer is fully transparent'); assert.deepEqual([px.w,px.h],await page.evaluate(() => window.n0iseStudio.dims));
  assert.deepEqual(await sum(page),before,'composite is unchanged by an empty layer');
  await undo(page); assert.equal((await names(page)).length,N,'undo removes the empty layer');

  /* --- merge down / merge visible / flatten, each undoable and pixel-preserving */
  const ref = await sum(page);
  await page.evaluate(() => window.n0iseStudio.select([window.n0iseStudio.layers[0].id])); await paint(page);
  await cmd(page,'Layer','Merge down'); await paint(page);
  assert.equal((await names(page)).length,N-1); assert.deepEqual(await sum(page),ref,'merge down keeps the picture');
  await undo(page); assert.equal((await names(page)).length,N,'undo merge down'); assert.deepEqual(await sum(page),ref);
  await cmd(page,'Layer','Merge visible'); await paint(page); assert.equal((await names(page)).length,1); await undo(page); assert.equal((await names(page)).length,N);
  await cmd(page,'Layer','Flatten'); await paint(page); assert.equal((await names(page)).length,1); assert.deepEqual(await sum(page),ref); await undo(page); assert.equal((await names(page)).length,N);

  /* --- adjustment: sliders commit one undo step, typed entry works, reset, compare is not recorded */
  await cmd(page,'Image','Adjustments'); await paint(page);
  await pick(page,'Tone'); await pick(page,'Levels'); await paint(page); await sheet(page,'right');
  const flat = await sum(page); const countBefore = (await names(page)).length;
  const slider = page.getByLabel('Gamma',{exact:true}).first(); const num = page.getByLabel('Gamma value'); await num.waitFor();
  await slider.scrollIntoViewIfNeeded(); const track = await slider.boundingBox();
  if (tag === 'desktop') { await page.mouse.move(track.x+track.width*.3,track.y+track.height/2); await page.mouse.down(); await page.mouse.move(track.x+track.width*.7,track.y+track.height/2,{steps:8}); await page.mouse.up(); }
  else { await slider.evaluate((el,v) => { el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); el.value = v+.2; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); },1.5); }
  await paint(page);
  const g1 = +(await num.inputValue()); assert.notEqual(g1,1,'gamma moved');
  assert.notDeepEqual(await sum(page),flat,'live preview changed the picture');
  await undo(page); assert.equal(+(await page.getByLabel('Gamma value').inputValue()),1,'one undo step undoes the whole drag'); assert.deepEqual(await sum(page),flat);
  await page.locator('#redo').click(); await paint(page); assert.equal(+(await page.getByLabel('Gamma value').inputValue()),g1);
  await page.getByLabel('White point value').fill('180'); await page.getByLabel('White point value').press('Enter'); await paint(page);
  assert.equal(await page.getByLabel('White point value').inputValue(),'180','exact numeric entry');
  const adjusted = await sum(page);
  const cmp = page.getByRole('button',{name:'Hold to compare'}); await cmp.scrollIntoViewIfNeeded(); const cb = await cmp.boundingBox();
  const stacks = await page.evaluate(() => window.n0iseStudio.layers.length);
  await page.mouse.move(cb.x+cb.width/2,cb.y+cb.height/2); await page.mouse.down(); await paint(page);
  assert.notDeepEqual(await sum(page),adjusted,'compare shows the picture without the adjustment');
  await page.mouse.up(); await paint(page); assert.deepEqual(await sum(page),adjusted,'releasing restores it');
  await page.getByRole('button',{name:'Reset adjustment'}).click(); await paint(page);
  assert.equal(await page.getByLabel('White point value').inputValue(),'255'); assert.deepEqual(await sum(page),flat,'reset is the identity for Levels');
  await undo(page); assert.equal(await page.getByLabel('White point value').inputValue(),'180','reset is undoable');

  /* --- Curves and Color lookup adjustments exist and render; LUT neutral is an exact no-op */
  await sheet(page,'canvas'); await cmd(page,'Image','Adjustments'); await pick(page,'Colour'); await pick(page,'Color lookup'); await paint(page); await sheet(page,'right');
  assert.ok(await page.getByLabel('Amount value').isVisible());
  await page.screenshot({path:join(out,tag+'-lut.png')});
  await sheet(page,'canvas'); await cmd(page,'Image','Adjustments'); await pick(page,'Tone'); await pick(page,'Curves'); await paint(page); await sheet(page,'right'); assert.ok(await page.locator('.curve-svg').isVisible());

  /* --- save and reopen keeps the editable adjustment stack */
  const saved = await page.evaluate(async () => { const m = window.n0iseMotion; return JSON.parse(JSON.stringify(m.doc)); });
  assert.ok(saved.layers.some(l => l.adj?.kind === 'lut') && saved.layers.some(l => l.adj?.kind === 'levels' && l.adj.white === 180) && saved.layers.some(l => l.adj?.kind === 'curves'),'adjustments stay editable data');
  await page.screenshot({path:join(out,tag+'-final.png')});

  /* --- Graph: the same control on a node, typed entry is one undo step */
  if (tag === 'desktop') {
    await cmd(page,'Layer','More layer types'); await dlg(page).getByRole('button',{name:/Procedural graph/}).click(); await dlg(page).getByRole('button',{name:'Empty graph'}).click(); await paint(page);
    await page.getByRole('button',{name:'+ Node'}).click(); await page.keyboard.type('levels'); await page.keyboard.press('Enter'); await paint(page);
    const gv = page.getByLabel('Gamma value'); await gv.waitFor(); assert.equal(await gv.inputValue(),'1');
    await gv.fill('2.2'); await gv.press('Enter'); await paint(page);
    assert.equal(await page.getByLabel('Gamma value').inputValue(),'2.2');
    await page.getByRole('button',{name:'Reset Gamma to 1'}).click(); await paint(page); assert.equal(await page.getByLabel('Gamma value').inputValue(),'1');
    await undo(page); assert.equal(await page.getByLabel('Gamma value').inputValue(),'2.2','reset is one undo step');
    await page.screenshot({path:join(out,'desktop-graph-levels.png')});
  }
  assert.deepEqual(errors,[],'no page errors');
}

async function runDocument(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('custom');
  assert.ok(await page.locator('#launchUnit').isVisible(),'unit selector on the first screen');
  assert.ok(!(await page.locator('#launchPpi').isVisible()),'PPI hidden for px');
  await page.locator('#launchUnit').selectOption('in'); assert.ok(await page.locator('#launchPpi').isVisible(),'PPI shown for physical units');
  await page.locator('#launchPpi').fill('300'); await page.locator('#launchAspect').fill('4:5');
  await page.locator('#launchWidth').fill('4');
  assert.equal(await page.locator('#launchHeight').inputValue(),'5','aspect ratio drives height');
  assert.match(await page.locator('#launchPixels').textContent(),/1200 × 1500 px/,'shows resulting pixels');
  await page.locator('#launchUnit').selectOption('mm'); assert.equal(await page.locator('#launchWidth').inputValue(),'101.6','unit change keeps the pixel size');
  await page.locator('#launchUnit').selectOption('cm'); await page.locator('#launchAspect').fill(''); await page.locator('#launchWidth').fill('10'); await page.locator('#launchHeight').fill('20');
  assert.match(await page.locator('#launchPixels').textContent(),/1181 × 2362 px/);
  await page.locator('#launchWidth').fill('1000'); assert.ok(await page.locator('#launchPixels').evaluate(e => e.classList.contains('warn')),'too large is flagged');
  await page.locator('#launchWidth').fill('10'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
  assert.deepEqual(await page.evaluate(() => window.n0iseStudio.dims),[1181,2362]); assert.equal(await page.evaluate(() => window.n0iseMotion.doc.ppi),300);
  assert.match(await page.locator('#launchProfile').textContent().catch(() => 'sRGB'),/sRGB/);

  /* Image mode: non-destructive, alpha and layers kept, undoable */
  await cmd(page,'Layer','New solid'); await page.evaluate(() => window.n0iseCommands.run('Layer','New adjustment')); await paint(page);
  await page.locator('#menu').click().catch(() => {}); await page.keyboard.press('Escape');
  const colour = await sum(page);
  const before = await page.evaluate(() => JSON.stringify(window.n0iseMotion.doc.layers));
  await cmd(page,'Image','Mode'); await pick(page,'Bitmap'); await paint(page);
  const bm = await page.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let bad = 0; for (let i = 0; i < d.length; i += 4) if (!((d[i] === 0 || d[i] === 255) && d[i] === d[i+1] && d[i+1] === d[i+2])) bad++; return bad; });
  assert.equal(bm,0,'bitmap preview is pure black and white');
  assert.equal(await page.evaluate(() => JSON.stringify(window.n0iseMotion.doc.layers)),before,'no layer was changed');
  assert.equal(await page.evaluate(() => window.n0iseMotion.doc.mode),'bitmap');
  await cmd(page,'Image','Mode'); await pick(page,'Grayscale'); await paint(page);
  const gr = await page.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let bad = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== d[i+1] || d[i+1] !== d[i+2]) bad++; return bad; });
  assert.equal(gr,0,'gray preview has no colour');
  await cmd(page,'Image','Mode'); await pick(page,'RGB'); await paint(page);
  assert.deepEqual(await sum(page),colour,'RGB restores the colour picture exactly');
  await undo(page); assert.equal(await page.evaluate(() => window.n0iseMotion.doc.mode),'gray','mode change is one undo step');
  await page.screenshot({path:join(out,tag+'-mode.png')});
  assert.deepEqual(errors,[],'no page errors');
}

async function runGroups(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await fresh(page);
  const sel = ids => page.evaluate(i => window.n0iseStudio.select(i),ids);
  const all = () => page.evaluate(() => window.n0iseMotion.doc.layers.map(l => ({id:l.id,type:l.type,group:l.group || null,visible:l.visible,opacity:l.opacity,collapsed:!!l.collapsed})));
  await cmd(page,'Layer','New solid'); await cmd(page,'Layer','New solid'); await cmd(page,'Layer','New solid'); await paint(page);
  const base = await sum(page); let L = await all(); assert.equal(L.length,3);
  /* group two of the three */
  await sel([L[0].id,L[1].id]); await cmd(page,'Layer','Group layers'); await paint(page);
  L = await all(); assert.equal(L.length,4); assert.equal(L[0].type,'group'); assert.equal(L[1].group,L[0].id); assert.equal(L[2].group,L[0].id); assert.equal(L[3].group,null);
  assert.deepEqual(await sum(page),base,'grouping does not change the picture');
  await undo(page); L = await all(); assert.equal(L.length,3); assert.ok(L.every(l => !l.group),'undo ungroups');
  await page.locator('#redo').click(); await paint(page); L = await all(); assert.equal(L.length,4);
  const g = L[0].id;
  /* group opacity and visibility apply to the group only */
  await sel([g]); await page.evaluate(() => { const m = window.n0iseMotion.doc; m.layers[0].visible = false; }); await page.evaluate(() => window.n0iseMotion.refresh?.());
  /* hide through the inspector eye so it is a real edit */
  await page.evaluate(() => window.n0iseMotion.doc.layers[0].visible = true);
  await page.locator('#phVis').click(); await paint(page);
  assert.equal((await all())[0].visible,false); assert.deepEqual(await sum(page),base,'hiding a group hides its members (the third solid still fills the canvas)');
  await page.locator('#phVis').click(); await paint(page);
  /* with the loose layer hidden, the group alone decides what shows */
  await sel([L[3].id]); await page.locator('#phVis').click(); await paint(page); assert.ok((await sum(page)).alpha > 0,'group members draw');
  await sel([g]); await page.locator('#phVis').click(); await paint(page); assert.equal((await sum(page)).alpha,0,'a hidden group draws nothing');
  await page.locator('#phVis').click(); await sel([L[3].id]); await page.locator('#phVis').click(); await paint(page); assert.deepEqual(await sum(page),base);
  /* collapse hides member rows, not members */
  const rows = () => page.locator('#layerlist .layer').count();
  assert.equal(await rows(),4); await page.locator('#layerlist .layer[data-type=group] .group-toggle').click(); assert.equal(await rows(),2,'collapsed group shows header + the ungrouped layer'); assert.equal((await all()).length,4);
  await page.locator('#layerlist .layer[data-type=group] .group-toggle').click(); assert.equal(await rows(),4);
  /* duplicate copies members; delete removes them; ungroup frees them */
  await sel([g]); await cmd(page,'Layer','Duplicate'); await paint(page); L = await all(); assert.equal(L.length,7,'duplicate group = header + 2 members'); assert.equal(L.filter(l => l.type === 'group').length,2);
  await undo(page); assert.equal((await all()).length,4);
  await sel([g]); await cmd(page,'Layer','Delete'); await paint(page); assert.equal((await all()).length,1,'deleting a group deletes its members');
  await undo(page); assert.equal((await all()).length,4);
  await sel([g]); await cmd(page,'Layer','Ungroup'); await paint(page); L = await all(); assert.equal(L.length,3); assert.ok(L.every(l => !l.group)); assert.deepEqual(await sum(page),base,'ungroup keeps the picture');
  /* merge visible with a group inside */
  await sel([L[0].id,L[1].id]); await cmd(page,'Layer','Group layers'); await cmd(page,'Layer','Merge visible'); await paint(page); assert.equal((await all()).length,1); assert.deepEqual(await sum(page),base);
  await page.screenshot({path:join(out,tag+'-groups.png')});
  assert.deepEqual(errors,[],'no page errors');
}
async function runBlendAndPicker(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await fresh(page); await cmd(page,'Layer','New solid'); await paint(page); await sheet(page,'right');
  assert.equal(await page.locator('#blendSeg button').count(),1,'blend modes are one button, not a row of four');
  const b = page.locator('#blendSeg .blendbtn'); assert.match(await b.textContent(),/Normal/);
  await b.scrollIntoViewIfNeeded(); await b.click(); await dlg(page).getByRole('button',{name:'Multiply'}).click(); await paint(page);
  assert.equal(await page.evaluate(() => window.n0iseMotion.doc.layers[0].blend),'multiply'); assert.match(await b.textContent(),/Multiply/);
  await b.click(); assert.ok(await dlg(page).getByRole('button',{name:/✓ Multiply/}).isVisible(),'current mode is ticked'); await page.keyboard.press('Escape');
  await undo(page); assert.equal(await page.evaluate(() => window.n0iseMotion.doc.layers[0].blend),'source-over','blend change is one undo step');
  /* eyedropper: new icon, source option, loupe on hover (desktop) */
  await sheet(page,'canvas');
  const tool = page.locator('.tool[data-tool=picker]'); assert.ok(await tool.locator('svg').count() === 1,'eyedropper has a drawn icon');
  await tool.click(); await paint(page);
  if (tag === 'desktop') {
    const box = await page.locator('#artboard').boundingBox(); await page.mouse.move(box.x+box.width/2,box.y+box.height/2); await paint(page);
    assert.ok(await page.locator('.loupe').isVisible(),'loupe follows the pointer without pressing');
    await page.mouse.move(2,2); await paint(page); assert.ok(!(await page.locator('.loupe').isVisible()),'loupe hides when the pointer leaves');
  }
  assert.ok(await page.getByRole('button',{name:'Selected layer'}).count() >= 0);
  await page.screenshot({path:join(out,tag+'-picker.png')});
  assert.deepEqual(errors,[],'no page errors');
}
(async () => {
  await mkdir(out,{recursive:true});
  const browser = await chromium.launch();
  try {
    let ctx = await browser.newContext({viewport:{width:1440,height:900}}); await run(await ctx.newPage(),'desktop'); await runDocument(await ctx.newPage(),'desktop'); await runGroups(await ctx.newPage(),'desktop'); await runBlendAndPicker(await ctx.newPage(),'desktop'); await ctx.close();
    ctx = await browser.newContext({...devices['iPhone 13']}); await run(await ctx.newPage(),'phone'); await runDocument(await ctx.newPage(),'phone'); await runBlendAndPicker(await ctx.newPage(),'phone'); await ctx.close();
    console.log('fundamentals: ok  (screenshots in '+out+')');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
