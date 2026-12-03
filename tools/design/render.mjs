/* The preview is drawn by Studio itself: a headless Chromium opens the real studio-app.html, imports the compiled project through the same
   normalize/prepare/useDocument path as File > Open, and exports a PNG with Studio's own exporter. One page, one job at a time.
   Playwright is a tool, not a dependency of the site: point PLAYWRIGHT_MODULE at an installed copy (default: `playwright` resolved from node_modules). */
async function loadPlaywright(env) {
  const here = new URL('../../',import.meta.url);
  const tries = [env.PLAYWRIGHT_MODULE,'playwright',new URL('../node_modules/playwright/index.mjs',here).href].filter(Boolean);
  let err; for (const t of tries) { try { const m = await import(t); return m.chromium ? m : m.default; } catch (e) { err = e; } }
  throw Error('Playwright was not found. Run "npm i playwright" somewhere, or set PLAYWRIGHT_MODULE to its index.mjs. ('+err.message.slice(0,80)+')');
}
export function createRenderer({studioUrl,env = process.env}) {
  let browser, page, queue = Promise.resolve();
  async function boot() {
    if (page && !page.isClosed()) return page;
    const mod = await loadPlaywright(env);
    browser ||= await mod.chromium.launch();
    const ctx = await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,serviceWorkers:'block'});
    page = await ctx.newPage(); await page.goto(studioUrl+'/studio-app.html',{waitUntil:'load'}); await page.waitForFunction(() => window.n0iseStudio?.open,null,{timeout:30000});
    return page;
  }
  const render = project => (queue = queue.catch(() => {}).then(async () => {
    const p = await boot();
    const {url,warnings} = await p.evaluate(async project => { await window.n0iseStudio.open(project); return {url:await window.n0iseStudio.png(),warnings:await window.n0iseStudio.audit()}; },project);
    return {png:Buffer.from(url.split(',')[1],'base64'),warnings};
  }));
  render.close = async () => { await browser?.close(); browser = page = null; };
  return render;
}
