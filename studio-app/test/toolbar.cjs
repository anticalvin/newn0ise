'use strict';
/* Movable toolbar, tool order/visibility, layout file import: behaviour in a real browser (desktop) plus an emulated iPhone.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/toolbar.cjs */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {mkdir,writeFile} = require('node:fs/promises');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS || join(__dirname,'..','..','ui-shots','workspaces');
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,60)))));
const KEY = 'n0ise.studio.workspace.v1';
async function fresh(page) {
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('square'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
}
const box = (page,sel) => page.locator(sel).evaluate(e => { const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom,shown:getComputedStyle(e).display !== 'none' && r.width > 0}; });
const tb = page => page.evaluate(() => JSON.parse(JSON.stringify(StudioWorkspace.api.store().working.desktop.toolbar)));
const ids = page => page.locator('#tools .tool').evaluateAll(els => els.map(e => e.dataset.tool || e.id));
const modal = page => page.locator('#modal');
const pick = async (page,name) => { await modal(page).getByRole('button',{name,exact:false}).first().click(); await paint(page); };
const inside = (a,host) => a.x >= host.x-1 && a.y >= host.y-1 && a.r <= host.r+1 && a.b <= host.b+1;

(async () => {
  await mkdir(out,{recursive:true});
  const browser = await chromium.launch(), errors = [];
  const watch = p => { p.on('pageerror',e => errors.push(e.message)); p.on('console',m => { if (m.type() === 'error') errors.push(m.text()); }); };
  const ctx = await browser.newContext({viewport:{width:1360,height:820},acceptDownloads:true}), page = await ctx.newPage(); watch(page);
  await page.addInitScript(k => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.removeItem(k); } },KEY);
  await fresh(page);
  const naturalOrder = await ids(page);
  assert.deepEqual(await tb(page),{edge:'bottom',order:[],hidden:[]});
  assert.ok(await page.locator('.tb-grip').isVisible(),'toolbar handle is there');
  const art = () => page.evaluate(() => JSON.stringify(window.n0iseMotion.doc));
  const art0 = await art(), undo0 = await page.locator('#undo').isDisabled();
  const host = () => box(page,'#stagebody');
  let r = await box(page,'#tools'); const h0 = await host();
  assert.ok(r.y > h0.y+h0.h/2,'default: bottom'); await page.screenshot({path:join(out,'toolbar-bottom.png')});

  /* ---- drag the handle to another edge: exact preview, cancel, commit ---- */
  const grip = await box(page,'.tb-grip');
  await page.mouse.move(grip.x+grip.w/2,grip.y+grip.h/2); await page.mouse.down(); await page.mouse.move(h0.x+30,h0.y+h0.h/2,{steps:10}); await page.waitForTimeout(220);
  const pv = await box(page,'.dockpreview'); assert.ok(pv.shown,'preview while dragging');
  assert.match(await page.locator('.dockpreview-label').textContent(),/Move toolbar to the left/);
  assert.ok(pv.w < 80 && pv.h > 300 && pv.x < h0.x+20,'preview is a vertical strip at the left edge');
  await page.keyboard.press('Escape'); await page.mouse.up(); await paint(page);
  assert.equal((await tb(page)).edge,'bottom','Escape cancels'); assert.equal(await page.locator('.dockpreview').count(),0);
  await page.mouse.move(grip.x+grip.w/2,grip.y+grip.h/2); await page.mouse.down(); await page.mouse.move(h0.x+30,h0.y+h0.h/2,{steps:10}); await page.waitForTimeout(220);
  const pv2 = await box(page,'.dockpreview'); await page.mouse.up(); await paint(page);
  assert.equal((await tb(page)).edge,'left','dropped on the left'); r = await box(page,'#tools');
  assert.ok(Math.abs(r.x-pv2.x) < 3 && Math.abs(r.w-pv2.w) < 3 && Math.abs(r.h-pv2.h) < 3,'result matches the preview exactly');
  assert.equal(await page.locator('#tools').evaluate(e => getComputedStyle(e).flexDirection),'column','vertical');
  assert.ok(inside(r,await host()),'vertical toolbar stays inside the canvas area'); await page.screenshot({path:join(out,'toolbar-left.png')});
  /* tools still work from a vertical bar, and their palette stays on screen */
  await page.locator('#tools [data-tool=shape]').click(); await paint(page);
  const pal = await box(page,'#shapePalette'); assert.ok(pal.shown && pal.x >= 0 && pal.r <= 1360 && pal.y >= 0 && pal.b <= 820,'shape palette on screen from the left bar');
  await page.screenshot({path:join(out,'toolbar-left-palette.png')}); await page.locator('#tools [data-tool=select]').click(); await paint(page);
  /* keyboard: arrows on the handle */
  await page.locator('.tb-grip').focus();
  for (const [k,e] of [['ArrowUp','top'],['ArrowRight','right'],['ArrowDown','bottom']]) { await page.keyboard.press(k); await paint(page); assert.equal((await tb(page)).edge,e,'arrow '+k); assert.ok(inside(await box(page,'#tools'),await host()),e+' inside'); if (e === 'top') await page.screenshot({path:join(out,'toolbar-top.png')}); }
  /* menu: no dragging needed */
  await page.locator('.tb-grip').click(); await pick(page,'Move toolbar'); await pick(page,'Dock on the top'); assert.equal((await tb(page)).edge,'top');
  assert.equal(await art(),art0,'moving the toolbar leaves the artwork alone'); assert.equal(await page.locator('#undo').isDisabled(),undo0,'no undo entry');

  /* ---- customize: hide, reorder, restore; hidden tools stay reachable ---- */
  await page.locator('.tb-grip').click(); await pick(page,'Customize tools');
  const dlg = page.locator('dialog.tbdialog');
  assert.equal(await dlg.getByLabel('Show Select in the toolbar').isDisabled(),true,'Select cannot be hidden');
  await dlg.getByLabel('Show Freehand vector in the toolbar').or(dlg.getByLabel(/Show Draw vector stroke/)).first().uncheck();
  await dlg.getByRole('button',{name:/Move Text earlier/}).click(); await paint(page);
  assert.ok((await tb(page)).hidden.includes('brush')); 
  const order = await ids(page); assert.equal(await page.locator('#tools [data-tool=brush]').isVisible(),false,'brush hidden');
  assert.ok(order.indexOf('text') < order.indexOf('pen'),'Text now before Pen: '+order);
  assert.ok(await dlg.isVisible(),'dialog stays open while editing');
  await dlg.getByRole('button',{name:'Done'}).click(); await paint(page);
  await page.screenshot({path:join(out,'toolbar-customized.png')});
  /* keyboard shortcut and menu both reach the hidden tool */
  await page.locator('#stagebody').focus(); await page.keyboard.press('b'); await paint(page);
  assert.equal(await page.evaluate(() => window.n0iseStudio.tool),'brush','shortcut B activates the hidden Brush');
  await page.keyboard.press('v'); await paint(page);
  await page.locator('[data-menu=Window]').click(); await pick(page,'Toolbar'); await pick(page,'All tools'); await pick(page,'Draw vector stroke'); 
  assert.equal(await page.evaluate(() => window.n0iseStudio.tool),'brush','menu activates the hidden Brush');
  await page.locator('#tools [data-tool=select]').click();
  /* persists: marker, reload, workspace save */
  assert.equal(await page.locator('#wsBtn .wsdot').isVisible(),true);
  await page.locator('#wsBtn').click(); await pick(page,'Save as'); await page.getByLabel('Workspace name').fill('Tools top'); await page.locator('dialog:has(input[aria-label="Workspace name"])').getByRole('button',{name:'Save',exact:true}).click(); await paint(page);
  await page.reload(); await page.locator('#launcher').waitFor(); await paint(page);
  assert.equal((await tb(page)).edge,'top'); assert.deepEqual((await tb(page)).hidden,['brush']); assert.equal(await page.locator('#tools [data-tool=brush]').isVisible(),false,'reload restores hidden tool and edge');
  await page.locator('#launchClose').click(); await paint(page); const art1 = await art();
  await page.locator('#wsBtn').click(); await pick(page,'Studio Default'); await paint(page);
  assert.deepEqual(await tb(page),{edge:'bottom',order:[],hidden:[]},'another workspace has its own toolbar'); assert.deepEqual(await ids(page),naturalOrder);
  await page.locator('#wsBtn').click(); await pick(page,'Tools top'); await paint(page); assert.equal((await tb(page)).edge,'top');
  await page.locator('.tb-grip').click(); await pick(page,'Restore default toolbar'); await paint(page);
  assert.deepEqual(await tb(page),{edge:'bottom',order:[],hidden:[]}); assert.deepEqual(await ids(page),naturalOrder,'restore default: order back'); assert.equal(await page.locator('#tools [data-tool=brush]').isVisible(),true);

  /* ---- lock stops toolbar drags ---- */
  await page.evaluate(() => StudioWorkspace.api.lock(true)); await paint(page);
  const g2 = await box(page,'.tb-grip'); await page.mouse.move(g2.x+g2.w/2,g2.y+g2.h/2); await page.mouse.down(); await page.mouse.move(h0.x+30,h0.y+300,{steps:8}); await page.mouse.up(); await paint(page);
  assert.equal((await tb(page)).edge,'bottom','locked: toolbar does not move'); await page.evaluate(() => StudioWorkspace.api.lock(false));

  /* ---- layout file: export has only the arrangement; import validates ---- */
  await page.evaluate(() => StudioWorkspace.api.moveToolbar('right'));
  await page.locator('#wsBtn').click();
  const dl = page.waitForEvent('download'); await pick(page,'Export layout file'); const file = await dl;
  const path = join(out,'exported.n0layout.json'); await file.saveAs(path);
  const text = require('node:fs').readFileSync(path,'utf8'); const parsed = JSON.parse(text);
  assert.equal(parsed.n0iseStudioLayout,1); assert.equal(parsed.desktop.toolbar.edge,'right'); assert.ok(!/layers"\s*:\s*\[\s*\{/.test(text) && !('layers' in parsed) && !('assets' in parsed),'no artwork in a layout file');
  await page.evaluate(() => StudioWorkspace.api.reset()); await paint(page); assert.equal((await tb(page)).edge,'bottom');
  await page.locator('#wsBtn').click(); const fc = page.waitForEvent('filechooser'); await pick(page,'Import layout file'); await (await fc).setFiles(path); await paint(page);
  assert.equal((await tb(page)).edge,'right','import applies the layout');
  const bad = await page.evaluate(() => [StudioWorkspace.api.readLayoutFile('nope').error,StudioWorkspace.api.readLayoutFile('{"a":1}').error,StudioWorkspace.api.readLayoutFile('{"n0iseStudioLayout":1,"desktop":{"version":7}}').error,!!StudioWorkspace.api.readLayoutFile('{"n0iseStudioLayout":1,"desktop":{"version":1,"edges":{"left":{"groups":[{"tabs":["ghost"]}]}}}}').layout]);
  assert.ok(bad[0] && bad[1] && bad[2] && bad[3] === true,'junk files give a message, partial files are repaired: '+bad);
  assert.equal(await art(),art1,'artwork never touched by workspace, toolbar or import actions'); await page.evaluate(() => StudioWorkspace.api.reset());
  await ctx.close();

  /* ---- phone: toolbar stays in the footer whatever edge is stored; handle hidden ---- */
  const pctx = await browser.newContext({...devices['iPhone 13']}), ph = await pctx.newPage(); watch(ph);
  await ph.addInitScript(([k,v]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem(k,v); } },[KEY,JSON.stringify({version:1,active:'Studio Default',working:{desktop:{version:1,edges:{left:{size:194,groups:[{tabs:['layers']}]},right:{size:220,groups:[{tabs:['inspector']}]}},hidden:[],toolbar:{edge:'left',order:[],hidden:['brush']}}},presets:{}})]);
  await fresh(ph);
  assert.equal(await ph.locator('#tools').evaluate(e => e.parentElement.className.includes('stagefoot')),true,'phone: toolbar in the footer');
  assert.equal(await ph.locator('.tb-grip').isVisible(),false,'phone: no desktop handle');
  const pr = await box(ph,'#tools'); assert.ok(pr.w > 300 && pr.y > 450 && pr.h < 80,'phone: still a bottom strip '+JSON.stringify(pr));
  assert.equal(await ph.locator('#tools [data-tool=select]').isVisible(),true);
  await ph.screenshot({path:join(out,'toolbar-phone.png')});
  await pctx.close();
  await browser.close();
  const known = /no longer a child of this node|reading 'removeEventListener'/;
  assert.deepEqual(errors.filter(e => !known.test(e)),[],'no new console or page errors');
  console.log('toolbar.cjs: ok');
})().catch(e => { console.error(e); process.exit(1); });
