'use strict';
/* Typing on a phone must not move the canvas. Measures Studio's canvas zoom, the board's on-screen rectangle and visualViewport.scale before and after
   the inline text editor opens, with the artboard fitted and manually zoomed, text near the bottom, and a keyboard-sized viewport change.
   EMULATION: Chromium with the iPhone 13 profile and touch. Chromium cannot show the iOS keyboard, so the keyboard is stood in for by shrinking the
   viewport height (what the layout sees when a keyboard shrinks the visual area). Real iPhone Safari was NOT tested; no device is available here.
   Run: node studio-app/test/serve.cjs 8812 &  then  PLAYWRIGHT_MODULE=/path/to/playwright STUDIO_URL=http://127.0.0.1:8812/studio-app.html node studio-app/test/text-keyboard.cjs
   MEASURE=1 prints the table only (no assertions). */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8812/studio-app.html';
const out = process.env.STUDIO_ARTIFACTS || join(require('node:os').tmpdir(),'studio-text-keyboard');
const measureOnly = !!process.env.MEASURE;
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,120)))));
const snap = page => page.evaluate(() => { const b = document.querySelector('#artboard').getBoundingClientRect(), vv = window.visualViewport; return {zoom:+document.querySelector('#dimension').textContent.match(/(\d+)%/)[1],board:[b.left,b.top,b.width,b.height].map(Math.round),vvScale:vv.scale,vvTop:Math.round(vv.offsetTop)}; });
const same = (a,b) => a.zoom === b.zoom && a.vvScale === b.vvScale && a.board.every((v,i) => Math.abs(v-b.board[i]) <= 1);
const rows = [];

async function fresh(page,fontSize = 90) {
  await page.goto(url); await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('portrait'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
  await page.evaluate(fs => {
    const D = StudioDocument, p = D.create('portrait'), [, H] = D.dimensions(p);
    p.layers = [D.layer('text',{id:'t',name:'Caption',text:'Bottom caption',font:'sans-serif',fontSize:fs,fontWeight:700,fill:'#ffffff',y:H/2-260}),
      D.layer('shape',{id:'bg',name:'Fill',shape:'rectangle',width:p.size?.[0] || D.dimensions(p)[0],height:H,fill:'#202020',stroke:'#202020',strokeWidth:0})];
    return window.n0iseStudio.open(JSON.parse(JSON.stringify(p)));
  },fontSize);
  await paint(page);
}
async function pinchIn(page) { /* intentional zoom, the same wheel path as a trackpad pinch */
  await page.evaluate(() => { const s = document.querySelector('#stagebody'), r = s.getBoundingClientRect(); s.dispatchEvent(new WheelEvent('wheel',{deltaY:-420,ctrlKey:true,clientX:r.left+r.width/2,clientY:r.top+r.height*.8,bubbles:true,cancelable:true})); });
  await paint(page);
}
async function startEdit(page) {
  await page.locator('.mobilebar [data-mobile=right]').click(); await paint(page);   /* the inspector sheet is open, as it is when someone taps Edit on canvas */
  await page.evaluate(() => window.n0iseStudio.select(['t'])); await paint(page);
  await page.getByRole('button',{name:'Edit on canvas'}).first().evaluate(b => b.click());
}

async function scenario(browser,name,{zoomed,keyboard}) {
  const ctx = await browser.newContext({...devices['iPhone 13']}), page = await ctx.newPage(), errors = [];
  page.on('pageerror',e => errors.push(String(e))); page.setDefaultTimeout(8000);
  await fresh(page);
  if (zoomed) await pinchIn(page);
  const before = await snap(page);
  await startEdit(page); await paint(page);
  assert.ok(await page.locator('#inlineText').count(),'inline editor open');
  const opened = await snap(page);
  let kb = opened;
  if (keyboard) { const {width,height} = page.viewportSize(); await page.setViewportSize({width,height:Math.round(height*.58)}); await paint(page); kb = await snap(page); }
  await page.keyboard.type(' x'); await paint(page); const typed = await snap(page);
  const caret = await page.evaluate(() => { const r = document.querySelector('#inlineText').getBoundingClientRect(), vv = window.visualViewport; return {top:Math.round(r.top),bottom:Math.round(r.bottom),vvBottom:Math.round(vv.offsetTop+vv.height)}; });
  await page.keyboard.press('Enter').catch(() => {}); await page.locator('#inlineText').evaluate(el => el.blur()).catch(() => {}); await paint(page);
  const {width} = devices['iPhone 13'].viewport; if (keyboard) { await page.setViewportSize({width,height:devices['iPhone 13'].viewport.height}); await paint(page); }
  const closed = await snap(page);
  rows.push({name,before,opened,kb,typed,closed,caret});
  await mkdir(out,{recursive:true}); await page.screenshot({path:join(out,name.replace(/\W+/g,'-')+'.png')});
  assert.deepEqual(errors,[]);
  await ctx.close();
  return {before,opened,kb,typed,closed,caret};
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name,opt] of [['fitted, no keyboard resize',{zoomed:false,keyboard:false}],['fitted, keyboard shrinks viewport',{zoomed:false,keyboard:true}],['zoomed, no keyboard resize',{zoomed:true,keyboard:false}],['zoomed, keyboard shrinks viewport',{zoomed:true,keyboard:true}]]) {
      const r = await scenario(browser,name,opt);
      console.log(name.padEnd(36),'zoom',[r.before.zoom,r.opened.zoom,r.kb.zoom,r.typed.zoom,r.closed.zoom].join(' > '),'| board',JSON.stringify(r.before.board),'>',JSON.stringify(r.kb.board),'| vv.scale',r.before.vvScale,r.typed.vvScale,'| caret bottom',r.caret.bottom,'vv bottom',r.caret.vvBottom);
      if (measureOnly) continue;
      assert.equal(r.opened.zoom,r.before.zoom,name+': opening the editor keeps the zoom');
      assert.equal(r.kb.zoom,r.before.zoom,name+': the keyboard does not refit or rezoom');
      assert.equal(r.typed.zoom,r.before.zoom,name+': typing keeps the zoom');
      assert.equal(r.typed.vvScale,r.before.vvScale,name+': visualViewport scale unchanged');
      assert.ok(r.caret.bottom <= r.caret.vvBottom+1,name+': the caret stays above the keyboard');
      if (!opt.zoomed) assert.ok(same(r.closed,r.before) || r.closed.zoom === r.before.zoom,name+': closing leaves the fitted view');
      else assert.equal(r.closed.zoom,r.before.zoom,name+': closing keeps the intentional zoom');
    }
    if (!measureOnly) {
      /* Fit, intentional zoom and artboard changes still work after an edit */
      const ctx = await browser.newContext({...devices['iPhone 13']}), page = await ctx.newPage(); page.setDefaultTimeout(8000);
      await fresh(page); await pinchIn(page); const z = (await snap(page)).zoom;
      await startEdit(page); await paint(page); await page.locator('#inlineText').evaluate(el => el.blur()); await paint(page);
      await page.locator('#fit').click(); await paint(page); assert.notEqual((await snap(page)).zoom,z,'Fit refits after typing');
      await pinchIn(page); assert.ok((await snap(page)).zoom > 0,'pinch zoom still works');
      await ctx.close();
      /* small type at a low zoom: the editor field stays >= 16px so iOS does not zoom the page on focus, and still lines up with the canvas text */
      const c2 = await browser.newContext({...devices['iPhone 13']}), p2 = await c2.newPage(); p2.setDefaultTimeout(8000);
      await fresh(p2,36); await startEdit(p2); await paint(p2);
      const f = await p2.locator('#inlineText').evaluate(el => ({px:parseFloat(getComputedStyle(el).fontSize),vv:window.visualViewport.scale}));
      assert.ok(f.px >= 16,'editor font is at least 16px (was '+f.px+')'); assert.equal(f.vv,1);
      await p2.locator('#inlineText').evaluate(el => el.blur()); await paint(p2);
      /* rotation while editing: the width changed, so a fitted view refits to the new orientation */
      await startEdit(p2); await paint(p2); const portrait = (await snap(p2)).zoom;
      await p2.setViewportSize({width:844,height:390}); await paint(p2);
      assert.notEqual((await snap(p2)).zoom,portrait,'rotating refits a fitted view');
      await p2.locator('#inlineText').evaluate(el => el.blur()); await paint(p2);
      await p2.setViewportSize({width:390,height:844}); await paint(p2);
      const back = (await snap(p2)).zoom; await p2.locator('#fit').click(); await paint(p2); assert.equal(back,(await snap(p2)).zoom,'after rotating back the view is the fitted view');
      await c2.close();
    }
    console.log(measureOnly ? 'measured' : 'ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
