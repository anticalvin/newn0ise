const {chromium, devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = process.env.STUDIO_ARTIFACTS || require('node:os').tmpdir();
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME});
  try {
    const p = await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on('pageerror',e => { console.error(e.message); errors.push(e.message); });
    await p.goto(process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html');
    await p.locator('#launchPoster').tap();
    await p.locator('[data-view=split]').tap();
    await p.locator('.pnode').first().waitFor();
    const button = name => p.locator('.procbox').getByText(name,{exact:true});
    for (const name of ['Solar ink','Tidal lines']) {
      await p.locator('[aria-label="Start from a template"]').selectOption(name);
      await p.waitForFunction(() => document.querySelectorAll('.pnode').length === 5);
      await p.waitForTimeout(1000);
      const png = await p.locator('#preview').evaluate(c => c.toDataURL());
      assert.ok(png.length > 10000);
      fs.writeFileSync(out+'/'+name+'.png',Buffer.from(png.split(',')[1],'base64'));
    }
    await p.screenshot({path:out+'/split.png'});
    assert.ok((await p.locator('.procsvg').boundingBox()).height > 150);
    const tapNode = i => p.locator('.pnode .phead').nth(i).tap({force:true});
    await tapNode(2);
    await button('Pin preview').tap();
    await button('Unpin Noise').waitFor();
    await button('Multi').tap();
    await tapNode(3);
    await button('Edit').tap();
    await button('Duplicate group').tap();
    assert.equal(await p.locator('.pnode').count(),7);
    await button('Edit').tap();
    await p.locator('[data-view=graph]').tap();
    assert.ok(await p.locator('.procpreview').isVisible());
    assert.deepEqual(errors,[]);
    console.log('Mobile graph passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
