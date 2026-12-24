/* The World editor in the 3D page: build, change, movie, GLB, add to the scene. Uses the graphics card when there is one. Run: node studio-app/test/3d-world.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const root = path.resolve(__dirname, '../..'), type = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': type[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
const ok = (v, m) => { assert(v, m); console.log('PASS', m); };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist']}).catch(() => chromium.launch());
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, acceptDownloads: true}); await require('./cdn-cache.cjs').install(ctx);
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e.stack || e)));
  await p.goto(base + '3d.html'); await p.waitForFunction(() => window.__studio && window.__openWorlds, null, {timeout: 40000});
  const before = await p.evaluate(() => window.__studio.S.objs.length), idle = () => p.waitForFunction(() => window.__worlds?.live && !window.__worlds.busy, null, {timeout: 40000});
  const press = t => p.evaluate(t => { const b = [...document.querySelectorAll('.worlds button')].find(x => x.offsetParent && x.textContent.trim() === t); if (!b) throw Error('no button ' + t); b.click(); }, t);
  await p.evaluate(() => window.__openWorlds({name: 'Test', size: [320, 180], fps: 12, ground: 'grass', things: [{kit: 'crate', at: [0, 0]}, {kit: 'barrel', at: [1.5, 0]}], shots: [{on: 'crate', move: 'orbit', seconds: 1}]})); await idle();
  ok(await p.evaluate(() => window.__worlds.film.counts.triangles > 100), 'a world opens from a spec');
  const small = await p.evaluate(async () => { const bad = []; for (const t of ['World', 'Things', 'Shots', 'File']) { document.querySelector(`.worlds [data-tab=${t}]`).click(); await new Promise(r => setTimeout(r, 120)); bad.push(...[...document.querySelectorAll('.worlds button,.worlds input')].filter(x => x.offsetParent && x.type !== 'file' && x.getBoundingClientRect().height < 43.5).map(x => t + ': ' + x.outerHTML.slice(0, 80))); } return bad; });
  ok(!small.length, 'every control is at least 44 px high ' + small.join(' | '));
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out of the screen');
  let d = p.waitForEvent('download', {timeout: 60000}); await press('Save movie'); let f = await (await d).path(); let bytes = fs.readFileSync(f);
  ok(bytes.length > 2000 && bytes.subarray(4, 8).toString() === 'ftyp', `the movie is a real MP4 (${bytes.length} bytes)`);
  await idle(); await p.click('.worlds [data-tab=File]'); d = p.waitForEvent('download', {timeout: 40000}); await press('Save GLB'); bytes = fs.readFileSync(await (await d).path());
  ok(bytes.subarray(0, 4).toString() === 'glTF', `the GLB is real (${bytes.length} bytes)`);
  await idle(); await press('Add to 3D scene'); await p.waitForFunction(n => window.__studio.S.objs.length > n, before, {timeout: 40000}); ok(!await p.evaluate(() => document.querySelector('.worlds')?.offsetParent), 'the world lands in the 3D scene and the editor closes');
  /* one piece on its own */
  const had = await p.evaluate(() => window.__studio.S.objs.length); await p.evaluate(() => window.__openWorlds({name: 'One', size: [320, 180], ground: 'grass', things: [{kit: 'crate', at: [0, 0]}]})); await idle(); await p.click('.worlds [data-tab=Things]');
  await p.evaluate(() => { const b = [...document.querySelectorAll('.worlds button')].find(x => x.offsetParent && /^crate/i.test(x.textContent.trim())); if (!b) throw Error('the crate is not listed'); b.click(); }); await p.waitForTimeout(400); await press('Edit in 3D');
  await p.waitForFunction(n => window.__studio.S.objs.length === n + 1, had, {timeout: 40000}); ok(true, 'Edit in 3D sends one piece to the scene');
  ok(!errors.length, 'no page errors ' + errors.join(' | ').slice(0, 400));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
