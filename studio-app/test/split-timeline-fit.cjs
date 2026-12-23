'use strict';
// Exercise the real Studio launch, gradient tool, view tabs, and timeline at
// desktop and touch viewports. This is a browser test, not a CSS string check.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {createServer} = require('node:http');
const {chromium} = require(process.env.PW || 'playwright');
const root = path.resolve(__dirname,'../..');
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const server = createServer((req,res) => {
  const file = path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream'); fs.createReadStream(file).pipe(res);
});
const rects = page => page.evaluate(() => Object.fromEntries(['stage','stagebody','artboard','tools','graph','nst-timeline','xhud'].map(name => {
  const e = name === 'xhud' ? document.querySelector('.xhud') : document.getElementById(name), r = e.getBoundingClientRect();
  return [name,{top:r.top,bottom:r.bottom,width:r.width,height:r.height}];
})));
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function run({width,height,touch,focused}) {
  const args = ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'];
  if (process.env.N0_BROWSER_SINGLE_PROCESS) args.push('--single-process','--no-zygote');
  const browser = await chromium.launch({executablePath:process.env.CHROME,args});
  try {
    const context = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch && width < 681,deviceScaleFactor:1});
    const p = await context.newPage(), url = process.env.STUDIO_URL || 'http://127.0.0.1:'+server.address().port+'/studio-app.html';
    await p.goto(url); await p.waitForFunction(() => !!window.n0iseMotion && !!window.n0iseMotionUI);
    await p.locator('#launchRatio').selectOption('custom'); await p.locator('#launchWidth').fill('400'); await p.locator('#launchHeight').fill('400'); await p.locator('#launchCreate').click();
    const activate = target => touch ? target.tap() : target.click();
    await activate(p.getByRole('button',{name:'Add first layer',exact:true}));
    await activate(p.getByRole('dialog',{name:'Add to composition'}).getByRole('button',{name:'Gradient fill',exact:true}));
    const q = await p.locator('#preview').boundingBox(); await p.mouse.move(q.x+q.width*.5,q.y+q.height*.3); await p.mouse.down(); await p.mouse.move(q.x+q.width*.7,q.y+q.height*.7,{steps:6}); await p.mouse.up();
    await p.waitForFunction(() => n0iseMotion.doc.layers.some(l => l.type === 'gradient'));
    const initial = await rects(p), initialDoc = await p.evaluate(() => JSON.stringify(n0iseMotion.doc.layers));
    const view = p.getByRole('group',{name:'Workspace view'}), split = view.getByRole('button',{name:'Split',exact:true}), toggle = p.getByRole('button',{name:'◷ Timeline',exact:true});
    await activate(split); await settle(p); await activate(toggle); await settle(p);
    // Wait for ResizeObserver-driven re-fit and HUD position, not an arbitrary timeout.
    await p.waitForFunction(({focused}) => {
      const t = document.querySelector('#nst-timeline').getBoundingClientRect(), host = document.querySelector('#stage').getBoundingClientRect();
      return t.height >= 150 && t.bottom <= host.bottom+1 && (focused || document.querySelector('#artboard').getBoundingClientRect().height >= 150);
    },{focused});
    const open = await rects(p);
    assert.ok(open['nst-timeline'].bottom <= open.stage.bottom+1); assert.ok(open['nst-timeline'].height>=150);
    assert.equal(await split.getAttribute('aria-pressed'),'true','opening timeline must not silently change view');
    if (focused) {
      assert.equal(open.stagebody.height,0); assert.equal(open.graph.height,0); assert.ok(open['nst-timeline'].height>=200,'short landscape must keep a usable timeline');
    } else {
      assert.ok(open.artboard.height >= 150,'visible artwork must not collapse to a strip');
      assert.ok(open.graph.height >= 100); assert.ok(open.xhud.bottom <= open.graph.top+1,'context tools must not cover graph or timeline');
      assert.ok(open.graph.bottom <= open['nst-timeline'].top+1);
    }
    if(process.env.OUT){fs.mkdirSync(process.env.OUT,{recursive:true});await p.screenshot({path:path.join(process.env.OUT,width+'x'+height+'.png')});}
    await activate(toggle); await settle(p); assert.equal(await split.getAttribute('aria-pressed'),'true'); assert.ok((await rects(p)).graph.height>0);
    await activate(view.getByRole('button',{name:'Canvas',exact:true})); await settle(p);
    await p.waitForFunction(expected => Math.abs(document.querySelector('#artboard').getBoundingClientRect().height-expected)<=2,initial.artboard.height);
    assert.equal(await p.evaluate(() => JSON.stringify(n0iseMotion.doc.layers)),initialDoc,'view changes must preserve editable layers');
    console.log(JSON.stringify({width,height,touch,focused,initialArtboard:Math.round(initial.artboard.height),combinedArtboard:Math.round(open.artboard.height),timeline:Math.round(open['nst-timeline'].height),restored:true}));
  } finally { await browser.close(); }
}
(async () => {
  await new Promise(ok => server.listen(0,'127.0.0.1',ok));
  const sizes = [{width:1280,height:800,touch:false},{width:390,height:844,touch:true},{width:844,height:390,touch:true,focused:true}];
  for (const size of sizes) if (!process.env.ONLY_WIDTH || Number(process.env.ONLY_WIDTH)===size.width) await run({...size,focused:!!size.focused});
})().catch(e => { console.error(e); process.exitCode=1; }).finally(() => server.close());
