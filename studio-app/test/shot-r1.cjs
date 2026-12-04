'use strict';
/* Release 1 demo screenshots (iPhone 13 emulation, Chromium): typing into a zoomed artboard, then grain on just the photo. Writes docs/ui/studio-desk/. */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8812/studio-app.html', out = path.join(__dirname,'..','..','docs','ui','studio-desk');
const photo = 'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'..','starter','poster-photo.jpg')).toString('base64');
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,200)))));
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 13']}), page = await ctx.newPage();
  await page.goto(url); await page.locator('#launcher').waitFor(); await page.locator('#launchRatio').selectOption('portrait'); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await paint(page);
  await page.evaluate(async src => {
    const D = StudioDocument, p = D.create('portrait'), [W,H] = D.dimensions(p), im = new Image(); im.src = src; await im.decode();
    const w = 900, h = Math.round(w*im.naturalHeight/im.naturalWidth);
    p.layers = [D.layer('text',{id:'t',name:'Title',text:'NIGHT SHIFT',font:'sans-serif',fontSize:150,fontWeight:800,fill:'#ffffff',y:-H/2+260}),
      D.layer('image',{id:'photo',name:'Photo',src,width:w,height:h,y:60}),
      D.layer('shape',{id:'bg',name:'Fill',shape:'rectangle',width:W,height:H,fill:'#1a1a1a',stroke:'#1a1a1a',strokeWidth:0}),
      D.layer('text',{id:'cap',name:'Caption',text:'Bottom caption',font:'sans-serif',fontSize:70,fontWeight:600,fill:'#ffffff',y:H/2-150})];
    D.repairGroups; return window.n0iseStudio.open(JSON.parse(JSON.stringify(p)));
  },photo); await paint(page);
  await page.screenshot({path:path.join(out,'1-before.png')});
  /* typing into a zoomed artboard near the bottom; the keyboard is stood in for by a shorter viewport */
  await page.evaluate(() => { const s = document.querySelector('#stagebody'), r = s.getBoundingClientRect(); s.dispatchEvent(new WheelEvent('wheel',{deltaY:-300,ctrlKey:true,clientX:r.left+r.width/2,clientY:r.top+r.height*.85,bubbles:true,cancelable:true})); }); await paint(page);
  await page.screenshot({path:path.join(out,'2-zoomed.png')});
  await page.locator('.mobilebar [data-mobile=right]').click(); await paint(page);
  await page.evaluate(() => window.n0iseStudio.select(['cap'])); await paint(page);
  await page.getByRole('button',{name:'Edit on canvas'}).first().evaluate(x => x.click()); await paint(page);
  await page.setViewportSize({width:390,height:490}); await paint(page); await page.keyboard.type(' typed'); await paint(page);
  await page.screenshot({path:path.join(out,'3-typing-keyboard-sized.png')});
  await page.evaluate(() => document.querySelector('#inlineText').blur()); await page.setViewportSize({width:390,height:844}); await paint(page);
  await page.locator('#fit').click(); await paint(page);
  /* grain on the photo only: title above is not grained, the dark fill around the photo is not grained */
  await page.locator('.mobilebar [data-mobile=right]').click(); await paint(page);
  await page.evaluate(() => window.n0iseStudio.select(['photo'])); await paint(page);
  await page.getByRole('button',{name:'Add grain'}).first().evaluate(x => x.click()); await paint(page);
  await page.locator('input.slider[aria-label=Amount]').first().evaluate(el => { el.value = 70; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); });
  await page.locator('input.slider[aria-label=Size]').first().evaluate(el => { el.value = 4; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }); await paint(page);
  await page.screenshot({path:path.join(out,'4-grain-inspector.png')});
  await page.locator('.mobilebar [data-mobile=canvas]').click(); await paint(page); await page.evaluate(() => window.n0iseStudio.select([])); await paint(page);
  await page.screenshot({path:path.join(out,'5-grain-clipped-to-photo.png')});
  const png = await page.evaluate(() => window.n0iseStudio.png()); fs.writeFileSync(path.join(out,'6-export.png'),Buffer.from(png.split(',')[1],'base64'));
  await b.close(); console.log('shots written to',out);
})();
