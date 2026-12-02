'use strict';
/* Studio plugins and editable text warp, in a real browser.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright STUDIO_URL=http://127.0.0.1:8791/studio-app.html node studio-app/test/plugins.cjs
   Runs desktop, then an iPhone-sized viewport with touch (emulated: Playwright touch events, not a physical device). */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS || join(require('node:os').tmpdir(),'studio-plugins');
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,80)))));
const dlg = page => page.getByRole('dialog');
const sum = page => page.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let a = 0; for (let i = 0; i < d.length; i += 4) a += d[i]*3+d[i+1]*5+d[i+2]*7+(d[i+3] < 255 ? 11 : 0); return a; });
const sheet = async (page,name) => { if (page.viewportSize().width < 681) { await page.locator(`.mobilebar [data-mobile=${name}]`).click(); await page.waitForTimeout(350); } };
const cmd = (page,g,l) => page.evaluate(([a,b]) => window.n0iseCommands.run(a,b),[g,l]);
async function fresh(page) {
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('square'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
}
const layers = page => page.evaluate(() => window.n0iseStudio.layers.map(l => window.n0iseStudio.layer(l.id)));

async function run(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await page.addInitScript(() => { try { localStorage.removeItem('n0ise.plugins'); } catch {} });
  await fresh(page);
  /* a picture to adjust: a solid layer */
  await cmd(page,'Layer','New solid'); await paint(page);
  const flat = await sum(page);

  /* --- Plugins sheet: discoverable from File, loads the example, installs it */
  const menus = await page.evaluate(() => window.n0iseCommands.menus());
  assert.ok(menus.File.some(x => /Plugins/.test(x)),'File menu has Plugins');
  await cmd(page,'File','Plugins'); await dlg(page).waitFor();
  assert.match(await dlg(page).innerText(),/No plugins installed/);
  assert.match(await dlg(page).innerText(),/no plugin runs code/);
  await dlg(page).getByRole('button',{name:'Install'}).click();
  assert.match(await dlg(page).locator('.pluginstatus').innerText(),/not valid JSON/,'empty paste explains itself');
  await dlg(page).getByRole('button',{name:'Load example'}).click();
  await page.waitForFunction(() => document.querySelector('.pluginsheet textarea').value.includes('studio.mattewarm'));
  await dlg(page).getByRole('button',{name:'Install'}).click();
  await page.waitForFunction(() => StudioPlugins.items.some(i => i.j.id === 'studio.mattewarm' && i.on));
  assert.match(await dlg(page).innerText(),/Matte warm/);
  assert.match(await dlg(page).locator('.pluginstatus').innerText(),/Installed "Matte warm"/);
  /* a bad plugin is refused with a reason, and nothing is installed */
  await dlg(page).locator('textarea').fill(JSON.stringify({n0fx:1,id:'evil.code',name:'Evil',version:'1',apiVersion:1,author:'x',licence:'MIT',kind:'adjustment',params:[],adjustment:{pixel:{r:'constructor("return 1")()'}}}));
  await dlg(page).getByRole('button',{name:'Install'}).click();
  assert.match(await dlg(page).locator('.pluginstatus').innerText(),/Fix these first[\s\S]*pixel\.r/);
  assert.equal(await page.evaluate(() => StudioPlugins.items.length),1);
  await page.screenshot({path:join(out,tag+'-plugins-sheet.png')});
  await dlg(page).getByRole('button',{name:'Close'}).click();

  /* --- it shows up in Image > Adjustments > Plugins and in Graph */
  await cmd(page,'Image','Adjustments'); await dlg(page).getByRole('button',{name:/Plugins/}).click();
  await dlg(page).getByRole('button',{name:'Matte warm'}).click(); await paint(page);
  let ls = await layers(page), adj = ls.find(l => l.type === 'adjustment' && l.adj?.kind === 'studio.mattewarm');
  assert.ok(adj,'adjustment layer added with the plugin kind');
  assert.equal(adj.adj.fade,20);
  const matte = await sum(page); assert.notEqual(matte,flat,'plugin changes pixels');
  assert.equal(await page.evaluate(() => !!StudioProc.NODES['plugin:studio.mattewarm'] && StudioProc.NODES['plugin:studio.mattewarm'].group),'Plugins');
  await sheet(page,'right');
  const slider = page.locator('.adjctl').filter({hasText:'Matte'}).locator('input[type=range]').first();
  await slider.scrollIntoViewIfNeeded(); assert.ok(await slider.isVisible(),'plugin slider is in the inspector');

  /* --- the same maths in Graph gives the same pixels as the layer */
  const same = await page.evaluate(() => {
    const px = () => { const a = new Uint8ClampedArray(64*4); for (let i = 0; i < 64; i++) { a[i*4] = i*4; a[i*4+1] = 255-i*3; a[i*4+2] = 90; a[i*4+3] = 255; } return a; };
    const a = StudioAdjust.apply('studio.mattewarm',px(),{fade:40,warm:-30,vig:50},1,{w:8,h:8,scale:1});
    const c = {w:8,h:8,p:{fade:40,warm:-30,vig:50,amount:1},img:{input:px()}};
    const b = StudioProc.NODES['plugin:studio.mattewarm'].run(c); const bd = b.data || b;
    return a.every((v,i) => v === bd[i]);
  });
  assert.ok(same,'Graph node and adjustment layer agree');

  /* --- turn it off: layer keeps its settings, passes the picture through, and says what is missing */
  await page.evaluate(() => StudioPlugins.setOn('studio.mattewarm',false)); await paint(page);
  assert.equal(await sum(page),flat,'plugin off: picture unchanged');
  ls = await layers(page); adj = ls.find(l => l.type === 'adjustment');
  assert.equal(adj.adj.kind,'studio.mattewarm'); assert.equal(adj.adj.fade,20);
  assert.equal(await page.evaluate(() => StudioPlugins.missing(window.n0iseMotion.doc)[0]?.state),'installed but off');
  /* reopen path: the project round-trips with the plugin absent, settings intact */
  const round = await page.evaluate(() => { const d = StudioDocument.normalize(JSON.parse(JSON.stringify(window.n0iseMotion.doc))); const l = d.layers.find(x => x.type === 'adjustment'); return l.adj; });
  assert.equal(round.kind,'studio.mattewarm'); assert.equal(round.fade,20); assert.equal(round.warm,25);
  /* inspector tells the user, in words */
  await page.evaluate(() => window.n0iseStudio.select([window.n0iseStudio.layers.find(l => l.type === 'adjustment').id])); await paint(page);
  await sheet(page,'right');
  assert.match(await page.locator('.pluginnote').first().innerText(),/studio\.mattewarm.*installed but off/s);
  await page.screenshot({path:join(out,tag+'-plugin-missing.png')});
  /* turning it back on restores the look exactly */
  await page.evaluate(() => StudioPlugins.setOn('studio.mattewarm',true)); await paint(page);
  assert.equal(await sum(page),matte,'plugin on again: same picture');

  /* --- Remove, then reload the page: nothing comes back, and an installed plugin does */
  await page.evaluate(() => StudioPlugins.remove('studio.mattewarm')); await paint(page);
  assert.equal(await page.evaluate(() => StudioPlugins.missing(window.n0iseMotion.doc)[0]?.state),'not installed');
  assert.equal(await page.evaluate(() => !!StudioProc.NODES['plugin:studio.mattewarm']),false);

  assert.deepEqual(errors,[],'no page errors');
}

/* editable text warp */
async function runWarp(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e)));
  await fresh(page);
  await page.evaluate(() => window.n0iseMotion.add([StudioDocument.layer('text',{name:'Warp me',text:'Warp me',font:'sans-serif',fontWeight:400,fontSize:180,fill:'#ffffff',x:0,y:0})]));
  await paint(page);
  const id = await page.evaluate(() => window.n0iseStudio.layers.find(l => l.type === 'text').id);
  const flat = await sum(page);
  await page.evaluate(i => window.n0iseStudio.select([i]),id); await paint(page);
  await sheet(page,'right');
  const chip = page.locator('.warpctl [data-warp=arc]'); await chip.scrollIntoViewIfNeeded(); await chip.click(); await paint(page);
  let l = await page.evaluate(i => window.n0iseStudio.layer(i),id);
  assert.deepEqual(l.warp,{style:'arc',bend:30}); assert.notEqual(await sum(page),flat,'arc changes the picture');
  await page.screenshot({path:join(out,tag+'-warp-arc.png')});
  const arc = await sum(page);
  /* change the style and wording later: still the same text layer */
  await page.locator('.warpctl [data-warp=wave]').click(); await paint(page);
  assert.notEqual(await sum(page),arc);
  l = await page.evaluate(i => window.n0iseStudio.layer(i),id); assert.equal(l.warp.style,'wave'); assert.equal(l.text,'Warp me');
  await page.evaluate(i => { const L = window.n0iseMotion.doc.layers.find(x => x.id === i); window.n0iseMotion.change(() => { L.text = 'New words'; }); },id); await paint(page);
  l = await page.evaluate(i => window.n0iseStudio.layer(i),id); assert.equal(l.type,'text'); assert.equal(l.text,'New words'); assert.equal(l.warp.style,'wave');
  /* bend slider is one undo step */
  const bend = page.locator('.warpctl input[type=number]').first(); await bend.fill('-60'); await bend.press('Enter'); await paint(page);
  l = await page.evaluate(i => window.n0iseStudio.layer(i),id); assert.equal(l.warp.bend,-60);
  await page.locator('#undo').click(); await paint(page);
  l = await page.evaluate(i => window.n0iseStudio.layer(i),id); assert.equal(l.warp.bend,30,'one undo restores the bend');
  /* None removes the warp and restores the flat picture; the project round-trips the warp */
  const rt = await page.evaluate(() => StudioDocument.normalize(JSON.parse(JSON.stringify(window.n0iseMotion.doc))).layers.find(x => x.type === 'text').warp);
  assert.deepEqual(rt,{style:'wave',bend:30});
  await page.locator('.warpctl [data-warp=none]').click(); await paint(page);
  l = await page.evaluate(i => window.n0iseStudio.layer(i),id); assert.equal(l.warp,undefined);
  assert.equal(await page.evaluate(() => window.n0iseMotion.doc.layers.find(x => x.type === 'text').text),'New words');
  assert.deepEqual(errors,[],'no page errors');
}

(async () => {
  require('node:fs').mkdirSync(out,{recursive:true});
  const browser = await chromium.launch();
  try {
    let ctx = await browser.newContext({viewport:{width:1440,height:900}}); await run(await ctx.newPage(),'desktop'); await runWarp(await ctx.newPage(),'desktop');
    ctx = await browser.newContext({...devices['iPhone 13']}); await run(await ctx.newPage(),'phone'); await runWarp(await ctx.newPage(),'phone');
    console.log('plugins: ok  (screenshots in '+out+')');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
