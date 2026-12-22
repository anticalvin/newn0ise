/* PDF import + start screen drop: node studio-app/test/pdf.cjs   (needs network for pdf.js from jsDelivr; server: node studio-app/test/serve.cjs 8790) */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const {chromium} = require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const URL = process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html', PDF = path.join(__dirname,'sample.pdf');
const dropFile = (page,sel,file,type) => page.evaluate(async ([sel,name,b64,type]) => {
  const bytes = Uint8Array.from(atob(b64),c => c.charCodeAt(0)), f = new File([bytes],name,{type}), dt = new DataTransfer(); dt.items.add(f);
  const el = document.querySelector(sel); el.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true})); el.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
},[sel,path.basename(file),fs.readFileSync(file).toString('base64'),type]);
(async () => {
  const b = await chromium.launch(), errs = [];
  const mk = async () => { const c = await b.newContext({viewport:{width:1280,height:800}}), p = await c.newPage(); p.on('pageerror',e => errs.push(e.message)); await p.goto(URL); await p.locator('#launcher').waitFor(); return p; };
  /* 1. drop a PDF on the start screen: page picker, then a document sized to the page with a picture and editable text */
  let p = await mk();
  await dropFile(p,'#launcher',PDF,'application/pdf');
  await p.locator('#pdfDialog[open]').waitFor({timeout:30000}).catch(async e => { throw Error(e.message.split('\n')[0]+' | status: '+await p.locator('#launchStatus').textContent()+' | errs '+errs.join(';')); });
  assert.equal(await p.locator('#pdfPages button').count(),2,'two pages listed');
  await p.locator('#pdfPages button').nth(0).click(); await p.locator('#pdfGo').click();
  await p.locator('#launcher').waitFor({state:'hidden',timeout:30000}); await p.waitForTimeout(800);
  let layers = await p.evaluate(() => window.n0iseStudio.layers);
  assert.ok(layers.some(l => l.type === 'image'),'page picture'); const texts = layers.filter(l => l.type === 'text');
  assert.ok(texts.length >= 2 && texts.some(l => /Hello Studio/.test(l.name)),'text lifted: '+JSON.stringify(layers.map(l => l.name)));
  const dims = await p.evaluate(() => window.n0iseStudio.dims); assert.ok(Math.abs(dims[0]/dims[1]-400/600) < .02,'canvas matches the page shape '+dims);
  const t = await p.evaluate(id => window.n0iseStudio.layer(id),texts[0].id); assert.ok(t.fontSize > 5 && /^#/.test(t.fill),'font size and colour');
  await p.screenshot({path:'docs/ui/after-studio/pdf-import.png'});
  /* 2. drop a PNG with "fit": the chosen size is kept */
  await p.close(); p = await mk();
  await p.selectOption('#launchRatio','square'); await p.evaluate(() => { document.querySelector('.profile-options').open = true; }); await p.selectOption('#launchFit','fit');
  const png = path.join(__dirname,'..','torus-preview.webp');
  await dropFile(p,'#launcher',png,'image/webp'); await p.locator('#launcher').waitFor({state:'hidden',timeout:15000}); await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(() => window.n0iseStudio.dims),[1440,1440],'square canvas kept, image fitted inside');
  /* 3. drop a PDF on the stage of an open project adds a page */
  await p.keyboard.press('Escape');
  await dropFile(p,'#stagebody',PDF,'application/pdf'); await p.locator('#pdfDialog[open]').waitFor({timeout:30000}); await p.locator('#pdfPages button').nth(1).click(); await p.locator('#pdfGo').click(); await p.waitForTimeout(2500);
  layers = await p.evaluate(() => window.n0iseStudio.layers); assert.ok(layers.some(l => l.type === 'text' && /Page two/.test(l.name)),'page two text added to the project');
  console.log('  ok   PDF import (pages, editable text, drop on start screen and stage, fit mode)'); console.log(errs.length ? errs : ''); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('FAIL',e.message.slice(0,600)); process.exit(1); });
