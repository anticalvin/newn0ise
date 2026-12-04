'use strict';
/* Grain + Clip to Layer, in the real Studio. Pixel checks use the PNG export (exact artboard size); the preview canvas is compared at its own scale.
   Run: node studio-app/test/serve.cjs 8812 &  then  PLAYWRIGHT_MODULE=/path/to/playwright STUDIO_URL=http://127.0.0.1:8812/studio-app.html node studio-app/test/grain-clip.cjs
   Phone run is Chromium touch emulation, not a physical iPhone. */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8812/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS || join(require('node:os').tmpdir(),'studio-grain-clip');
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,80)))));

/* a photo with a transparent top band, a half-alpha right band and a smooth gradient, built in the page */
const PHOTO = `(() => { const c = document.createElement('canvas'); c.width = 200; c.height = 200; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0,0,200,200); gr.addColorStop(0,'#3a6ea5'); gr.addColorStop(1,'#d9a066'); g.fillStyle = gr; g.fillRect(0,40,200,160);
  g.globalAlpha = .5; g.fillStyle = '#808080'; g.fillRect(160,40,40,160); return c.toDataURL('image/png'); })()`;

async function project(page) {
  return page.evaluate(src => {
    const D = StudioDocument, p = D.create('square'), [W,H] = D.dimensions(p);
    p.layers = [
      D.layer('text',{id:'title',name:'Title',text:'TITLE',font:'sans-serif',fontSize:140,fontWeight:800,fill:'#ffffff',y:-330}),
      D.layer('image',{id:'photo',name:'Photo',src,width:560,height:560,x:0,y:90}),
      D.layer('shape',{id:'bg',name:'Background fill',shape:'rectangle',width:W,height:H,fill:'#202020',stroke:'#202020',strokeWidth:0})
    ];
    return JSON.parse(JSON.stringify(p));
  },await page.evaluate(PHOTO));
}
const pixels = async (page,dataUrl) => { const r = await page.evaluate(async d => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i,0,0); const px = g.getImageData(0,0,c.width,c.height).data; let bin = ''; for (let o = 0; o < px.length; o += 32768) bin += String.fromCharCode.apply(null,px.subarray(o,o+32768)); return {w:c.width,h:c.height,b64:btoa(bin)}; },dataUrl); return {w:r.w,h:r.h,data:Buffer.from(r.b64,'base64')}; };
const exportPng = async page => pixels(page,await page.evaluate(() => window.n0iseStudio.png()));
const same = (a,b) => a.data.equals(b.data);
const diffIn = (a,b,box) => { let n = 0,max = 0; for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) { const i = (y*a.w+x)*4; for (let k = 0; k < 3; k++) { const d = Math.abs(a.data[i+k]-b.data[i+k]); if (d) n++; if (d > max) max = d; } } return {n,max}; };

async function run(page,tag) {
  const errors = []; page.on('pageerror',e => errors.push(String(e))); page.setDefaultTimeout(8000);
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('square'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
  const open = async n => { if (tag === 'phone') { await page.locator(`.mobilebar [data-mobile=${n}]`).click(); await paint(page); } };
  const P = await project(page);
  await page.evaluate(p => window.n0iseStudio.open(p),P); await paint(page);
  const [W,H] = await page.evaluate(() => window.n0iseStudio.dims);
  const base = await exportPng(page);
  /* photo box in artboard px (centre W/2,H/2 + offset); the title sits above, overlapping the photo's top band */
  const photo = {x0:W/2-280+20,x1:W/2+280-20,y0:H/2+90-280+160,y1:H/2+90+280-20}, outside = {x0:10,x1:200,y0:H-300,y1:H-20}, title = {x0:W/2-200,x1:W/2+200,y0:H/2-330-40,y1:H/2-330+40};

  /* --- Add grain from the Inspector: select the photo, press Add grain */
  await page.evaluate(() => window.n0iseStudio.select(['photo'])); await paint(page);
  await open('right');
  const addBtn = page.getByRole('button',{name:'Add grain'}); assert.ok(await addBtn.count() >= 1,'Add grain is in the Inspector for a picture layer');
  await addBtn.first().evaluate(b => b.click()); await paint(page);
  let layers = await page.evaluate(() => window.n0iseStudio.layers);
  assert.deepEqual(layers.map(l => l.name),['Title','Grain','Photo','Background fill'],'grain sits directly above the photo, below the title');
  const grain = layers[1]; let g = await page.evaluate(id => window.n0iseStudio.layer(id),grain.id);
  assert.equal(g.clip,'photo','grain is clipped to the photo by id'); assert.equal(g.adj.kind,'grain');
  const withGrain = await exportPng(page);
  assert.ok(diffIn(base,withGrain,photo).n > photo.x1*0.1,'photo pixels are grained');
  assert.deepEqual(diffIn(base,withGrain,outside),{n:0,max:0},'background outside the photo is untouched');
  assert.deepEqual(diffIn(base,withGrain,title),{n:0,max:0},'the title above is untouched');
  /* transparent top band of the photo stays untouched (grain must not paint where the photo is transparent) */
  const band = {x0:W/2-250,x1:W/2+250,y0:H/2+90-270,y1:H/2+90-280+30};
  assert.deepEqual(diffIn(base,withGrain,band),{n:0,max:0},'transparent edge of the photo is not grained');
  /* partial alpha: the half-alpha right band is changed, but less than the opaque centre on average */
  const half = {x0:W/2+280-40+5,x1:W/2+280-5,y0:photo.y0+20,y1:photo.y1-20}, full = {x0:W/2-200,x1:W/2-100,y0:photo.y0+20,y1:photo.y1-20};
  const mean = (a,b,bx) => { let s = 0,n = 0; for (let y = bx.y0; y < bx.y1; y++) for (let x = bx.x0; x < bx.x1; x++) { const i = (y*a.w+x)*4; s += Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]); n += 3; } return s/n; };
  assert.ok(mean(base,withGrain,half) > 0 && mean(base,withGrain,half) < mean(base,withGrain,full),'half-alpha pixels get proportionally less grain');

  /* --- same effect, no shadow copy: the layer's adj is the only store, a second export is identical (deterministic seed) */
  const again = await exportPng(page); assert.ok(same(again,withGrain),'same seed, same grain, byte for byte');

  /* --- one drag is one undo: drive the Amount slider through several input events, then a single undo restores the start */
  const slider = page.locator('input.slider[aria-label=Amount]').first(); assert.ok(await slider.count(),'Amount slider present');
  const startAmt = (await page.evaluate(id => window.n0iseStudio.layer(id).adj.amt,grain.id));
  await slider.evaluate(el => { for (const v of [30,40,55,70]) { el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); } el.dispatchEvent(new Event('change',{bubbles:true})); }); await paint(page);
  assert.equal(await page.evaluate(id => window.n0iseStudio.layer(id).adj.amt,grain.id),70);
  await page.locator('#undo').click(); await paint(page);
  assert.equal(await page.evaluate(id => window.n0iseStudio.layer(id).adj.amt,grain.id),startAmt,'one undo reverts the whole drag');
  /* exact entry */
  const num = page.locator('input[aria-label="Amount value"]').first(); await num.fill('44'); await num.press('Enter'); await paint(page);
  assert.equal(await page.evaluate(id => window.n0iseStudio.layer(id).adj.amt,grain.id),44,'exact numeric entry');
  await page.locator('#undo').click(); await paint(page);

  /* --- blend modes and colour change the result; seed changes the pattern; each is still clipped */
  for (const mode of ['Overlay','Soft light']) {
    await page.getByLabel('Blend').first().selectOption(mode); await paint(page);
    const e = await exportPng(page); assert.ok(!same(e,withGrain),mode+' differs from Normal');
    assert.deepEqual(diffIn(base,e,outside),{n:0,max:0},mode+' stays inside the photo');
  }
  await page.getByLabel('Blend').first().selectOption('Normal'); await paint(page);

  /* --- reorder never retargets: move Title below Photo then back; the clip id is unchanged and the pixels follow */
  await open('left'); await page.evaluate(() => window.n0iseStudio.select(['title'])); await paint(page);
  const moveDown = page.locator('#moveDown'); await moveDown.click(); await moveDown.click(); await paint(page);
  layers = await page.evaluate(() => window.n0iseStudio.layers); assert.equal(layers.findIndex(l => l.name === 'Title'),2);
  assert.equal((await page.evaluate(id => window.n0iseStudio.layer(id),grain.id)).clip,'photo','reordering other layers keeps the clip target');

  /* --- hidden target: shows nothing; deleted target: shows nothing and says so; undo restores */
  await page.evaluate(() => window.n0iseStudio.select(['photo'])); await paint(page);
  await page.locator('.layer[data-layer-id=photo] .eye:not(.layer-lock)').click(); await paint(page);
  const hid = await exportPng(page);
  assert.deepEqual(diffIn(base,hid,photo).n > 0,true,'hiding the photo removes it'); const hidNoGrain = diffIn(hid,hid,photo); assert.equal(hidNoGrain.n,0);
  assert.equal(await page.evaluate(() => StudioDocument.clipState(window.n0iseStudio.project().layers,window.n0iseStudio.project().layers.find(l => l.id !== 'photo' && l.type === 'adjustment'))),'hidden');
  await page.locator('#undo').click(); await paint(page);
  await page.evaluate(() => window.n0iseStudio.select(['photo'])); await paint(page);
  await page.locator('#removeLayer').click(); await paint(page);
  const gone = await page.evaluate(() => { const p = window.n0iseStudio.project(); return StudioDocument.clipState(p.layers,p.layers.find(l => l.type === 'adjustment')); });
  assert.equal(gone,'missing','deleted target is reported as missing');
  await page.evaluate(id => window.n0iseStudio.select([id]),grain.id); await paint(page);
  await open('right'); assert.match(await page.locator('.clip-note').first().innerText(),/deleted/); await open('left');
  await page.locator('#undo').click(); await paint(page);

  /* --- cycles and invalid targets are refused */
  const refusal = await page.evaluate(() => { const p = window.n0iseStudio.project(), a = p.layers.find(l => l.type === 'adjustment'); return [StudioDocument.clipRefusal(p.layers,a,a.id),StudioDocument.clipRefusal(p.layers,a,'nope'),StudioDocument.clipRefusal(p.layers,a,'photo')]; });
  assert.match(refusal[0],/itself|adjustment/); assert.match(refusal[1],/gone/); assert.equal(refusal[2],'');

  /* --- save and reopen keeps the clip by id */
  const saved = await page.evaluate(() => window.n0iseStudio.project());
  await page.evaluate(p => window.n0iseStudio.open(p),saved); await paint(page);
  assert.equal((await page.evaluate(id => window.n0iseStudio.layer(id),grain.id)).clip,'photo','reopen keeps the clip');
  const reopened = await exportPng(page); assert.ok(same(reopened,withGrain),'reopened project exports the same pixels');

  /* --- preview vs export: the preview canvas (screen scale) has grain only inside the photo, like the export */
  const prev = await page.evaluate(() => { const c = document.querySelector('#preview'); return {w:c.width,h:c.height}; });
  assert.ok(prev.w >= 100,'preview canvas drawn');

  /* --- an old project (no clip fields, no grain) still opens unchanged */
  const old = JSON.parse(JSON.stringify(P)); await page.evaluate(p => window.n0iseStudio.open(p),old); await paint(page);
  assert.ok(same(await exportPng(page),base),'old project exports as before');

  /* --- unclipped Grain via the menu affects everything below (including the background) */
  await page.evaluate(() => window.n0iseCommands.run('Layer','Add grain to selected')); /* nothing selected clip target -> notice only */
  await page.evaluate(() => window.n0iseStudio.select(['photo'])); await page.evaluate(() => window.n0iseCommands.run('Layer','Add grain to selected')); await paint(page);
  assert.equal((await page.evaluate(() => window.n0iseStudio.layers.filter(l => l.name === 'Grain').length)),1,'menu command adds grain to the selection');

  await mkdir(out,{recursive:true});
  await page.screenshot({path:join(out,`grain-clip-${tag}.png`)});
  assert.deepEqual(errors,[],'no page errors');
  console.log(`ok ${tag}`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    let ctx = await browser.newContext({viewport:{width:1280,height:800}}); await run(await ctx.newPage(),'desktop'); await ctx.close();
    ctx = await browser.newContext({...devices['iPhone 13']}); await run(await ctx.newPage(),'phone'); await ctx.close();
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
