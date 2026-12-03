/* The preview is drawn by Studio itself: a headless Chromium opens the real studio-app.html, imports the compiled project through the same
   normalize/prepare/useDocument path as File > Open, and exports a PNG with Studio's own exporter. One page, one job at a time.
   Playwright is a tool, not a dependency of the site: point PLAYWRIGHT_MODULE at an installed copy (default: `playwright` resolved from node_modules). */
export function createRenderer({studioUrl,env = process.env}) {
  let browser, page, queue = Promise.resolve();
  async function boot() {
    if (page && !page.isClosed()) return page;
    const mod = await import(env.PLAYWRIGHT_MODULE || 'playwright').then(m => m.chromium ? m : m.default);
    browser ||= await mod.chromium.launch();
    const ctx = await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,serviceWorkers:'block'});
    page = await ctx.newPage(); await page.goto(studioUrl+'/studio-app.html',{waitUntil:'load'}); await page.waitForFunction(() => window.n0iseStudio?.open,null,{timeout:30000});
    return page;
  }
  const render = project => (queue = queue.catch(() => {}).then(async () => {
    const p = await boot();
    const url = await p.evaluate(async project => { await window.n0iseStudio.open(project); return await window.n0iseStudio.png(); },project);
    return Buffer.from(url.split(',')[1],'base64');
  }));
  render.close = async () => { await browser?.close(); browser = page = null; };
  return render;
}
