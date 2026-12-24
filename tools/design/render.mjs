/* The preview is drawn by Studio itself: a headless Chromium opens the real studio-app.html, imports the compiled project through the same
   normalize/prepare/useDocument path as File > Open, and exports a PNG with Studio's own exporter. One page, one job at a time.
   Playwright is a tool, not a dependency of the site: point PLAYWRIGHT_MODULE at an installed copy (default: `playwright` resolved from node_modules). */
import {existsSync} from 'node:fs';
async function loadPlaywright(env) {
  const here = new URL('../../',import.meta.url);
  const tries = [env.PLAYWRIGHT_MODULE,'playwright',new URL('../node_modules/playwright/index.mjs',here).href].filter(Boolean);
  let err; for (const t of tries) { try { const m = await import(t); return m.chromium ? m : m.default; } catch (e) { err = e; } }
  throw Error('Playwright was not found. Run "npm i playwright" somewhere, or set PLAYWRIGHT_MODULE to its index.mjs. ('+err.message.slice(0,80)+')');
}
/* Without Playwright and its own browser, any installed Chrome does the same drawing through make.mjs. */
export async function hasPlaywright(env = process.env) { try { const m = await loadPlaywright(env); return !!(env.N0_CHROME_CHANNEL || env.N0_CHROME_PATH) || existsSync(m.chromium.executablePath()); } catch { return false; } }
export function chromeRenderer(maker) {
  const render = (project,opts = {}) => maker.studio(project,opts);
  render.sketch = async ({code,width,height,frames = 1}) => { const {images} = await maker.draw({steps:[{id:'art',kind:'sketch',code,params:{},frames}],width,height,seed:7,seconds:0,fps:24}); return images.art; };
  render.close = async () => maker.close(); return render;
}
export function createRenderer({studioUrl,env = process.env}) {
  /* the bundled Chromium by default; N0_CHROME_CHANNEL=chrome (or N0_CHROME_PATH) uses an installed browser; the container image sets N0_NO_SANDBOX=1 */
  const launch = mod => mod.chromium.launch({...(env.N0_CHROME_CHANNEL ? {channel:env.N0_CHROME_CHANNEL} : {}),...(env.N0_CHROME_PATH ? {executablePath:env.N0_CHROME_PATH} : {}),...(env.N0_NO_SANDBOX ? {args:['--no-sandbox']} : {})});
  let browser, page, queue = Promise.resolve();
  async function boot() {
    if (page && !page.isClosed()) return page;
    const mod = await loadPlaywright(env);
    browser ||= await launch(mod);
    const ctx = await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,serviceWorkers:'block'});
    page = await ctx.newPage(); await page.goto(studioUrl+'/studio-app.html',{waitUntil:'load'}); await page.waitForFunction(() => window.n0iseStudio?.open,null,{timeout:30000});
    return page;
  }
  /* opts.max: longest side of the returned PNG (the preview is scaled down inside the page; the project itself is never changed) */
  const render = (project,opts = {}) => (queue = queue.catch(() => {}).then(async () => {
    const p = await boot();
    const {url,warnings} = await p.evaluate(async ([project,max]) => {
      await window.n0iseStudio.open(project); let url = await window.n0iseStudio.png();
      if (max) { const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1,max/Math.max(img.width,img.height)); if (k < 1) { const c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img,0,0,c.width,c.height); url = c.toDataURL('image/png'); } }
      return {url,warnings:await window.n0iseStudio.audit()}; },[project,opts.max || 0]);
    return {png:Buffer.from(url.split(',')[1],'base64'),warnings};
  }));
  /* Lab sketch -> PNG. The sketch runs where Lab runs it: <iframe sandbox="allow-scripts" srcdoc>, p5 from cdnjs, no allow-same-origin, so it cannot read the page,
     storage or cookies. We only screenshot the frame. */
  render.sketch = ({code,width,height,frames = 1}) => (queue = queue.catch(() => {}).then(async () => {
    const mod = await loadPlaywright(env); browser ||= await launch(mod);
    const ctx = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block',javaScriptEnabled:true}); const pg = await ctx.newPage(); if (env.N0_DEBUG) { pg.on('console',m => console.error('console:',m.text().slice(0,200))); pg.on('pageerror',e => console.error('pageerror:',e.message.slice(0,200))); }
    try {
      const doc = `<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data: blob:; font-src data:"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style><script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.11/p5.min.js"><\/script><script>window.addEventListener('error',e=>{if(!/serviceWorker/.test(e.message))parent.postMessage({n0err:String(e.message).slice(0,300)},'*')});var __f=0,__n=${Math.max(1,Math.min(600,frames|0))};<\/script><script>${code.replace(/<\/script/gi,'<\\/script')}\n;(function(){['preload','setup','draw'].forEach(function(n){var f=window[n];if(typeof f==='function'&&n!=='draw')window[n]=function(){try{return f.apply(this,arguments)}catch(e){parent.postMessage({n0err:String(e&&e.message||e).slice(0,300)},'*');throw e}}});var d=window.draw;if(typeof d==='function'){window.draw=function(){try{d.apply(this,arguments)}catch(e){parent.postMessage({n0err:String(e&&e.message||e).slice(0,300)},'*');throw e}if(++__f>=__n){noLoop();parent.postMessage({n0done:1},'*');}}}else addEventListener('load',function(){setTimeout(function(){parent.postMessage({n0done:1},'*')},400)})})();<\/script>`;
      const host = `<!doctype html><body style="margin:0;background:#000"><iframe id=f sandbox="allow-scripts" style="border:0;width:${width}px;height:${height}px;display:block"></iframe><script>window.__res=null;addEventListener('message',e=>{if(e.data&&(e.data.n0done||e.data.n0err))window.__res=e.data});document.getElementById('f').srcdoc=${JSON.stringify(doc).replace(/</g,'\\u003c')}<\/script>`;
      await pg.route('https://sketch.n0ise.invalid/',r => r.fulfill({contentType:'text/html',body:host}));   /* a real origin for the host page; the frame itself stays origin-less */
      await pg.goto('https://sketch.n0ise.invalid/');
      await pg.waitForFunction(() => window.__res,null,{timeout:20000}); const res = await pg.evaluate(() => window.__res);
      if (res.n0err) throw Object.assign(Error('The sketch threw: '+res.n0err),{design:true});
      await pg.waitForTimeout(150);
      return await pg.screenshot({type:'png',clip:{x:0,y:0,width,height}});
    } catch (e) { if (e.design) throw e; if (env.N0_DEBUG) console.error(e.message.slice(0,300)); throw Object.assign(Error('The sketch did not finish in 20 seconds (or p5 could not load). Simplify it, or check for an endless loop.'),{design:true}); }
    finally { await ctx.close(); }
  }));
  render.close = async () => { await browser?.close(); browser = page = null; };
  return render;
}
