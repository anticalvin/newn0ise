// Run against a local static server with STUDIO_URL set to studio-app.html.
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html';
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try {
    const errors = [];
    for (const width of [390,1280]) {
      const phone = width === 390;
      const p = await browser.newPage({viewport:{width,height:844},isMobile:phone,hasTouch:phone,serviceWorkers:'block'});
      p.on('pageerror',e => errors.push(e.message));
      p.setDefaultTimeout(10000);
      await p.route('https://**/*',r => r.abort());
      if (!phone) {
        await p.goto(new URL('/',url).href);
        await p.focus('.en-dock [data-mode=studio]');
        await p.click('#editSignal');
        await p.waitForFunction(() => window.__studioDoc?.doc.name === 'Signal study');
        assert.equal(await p.evaluate(() => window.__studioDoc.doc.layers.filter(l => l.type === 'path').length),27);
      } else {
        await p.goto(url);
        await p.tap('#launchPoster');
        await p.waitForSelector('#stage.viewcanvas .xhud');
        await p.tap('.all-tools');
        await p.getByRole('button',{name:'Brush',exact:true}).tap();
        await p.locator('.xhud input[type=range]').fill('48');
        assert.equal(await p.locator('.xhud output').innerText(),'48px');
        await p.tap('.xhud button:text-is("Options")');
        assert.equal(await p.locator('#shapePalette input').first().inputValue(),'48');
        await p.keyboard.press('Escape');
        await p.tap('#tools [data-tool=select]');
        const c = await p.context().newCDPSession(p);
        const touch = (type,points) => c.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        await touch('touchStart',[{x:195,y:370}]);
        await touch('touchMove',[{x:198,y:372}]);
        await p.waitForSelector('#studioContext.peek');
        await touch('touchEnd',[]);
        await p.locator('#studioContext button:text-is("Select below…")').tap();
        assert.ok(await p.locator('#studioContext button').count() >= 2);
      }
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Canvas tools, touch hold and vector handoff passed');
  } finally { await browser.close(); }
})();
