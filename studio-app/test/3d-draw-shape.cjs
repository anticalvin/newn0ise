/* Drawing an outline and turning it into a solid, by touch on a phone-sized screen. Run: node studio-app/test/3d-draw-shape.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const root = path.resolve(__dirname, '../..'), type = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': type[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
const ok = (v, m) => { assert(v, m); console.log('PASS', m); }, near = (a, b, m) => ok(Math.abs(a - b) < 1e-3, `${m} (${(+a).toFixed(3)})`);
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist']}).catch(() => chromium.launch());
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}); await require('./cdn-cache.cjs').install(ctx);
  const p = await ctx.newPage(), errors = []; p.on('console', m => /covered/.test(m.text()) && console.log(m.text())); p.on('pageerror', e => errors.push(String(e.stack || e)));
  await p.goto(`http://127.0.0.1:${server.address().port}/3d.html`); await p.waitForFunction(() => window.__studio && window.__edit, null, {timeout: 40000}); await p.waitForTimeout(800); await p.click('#launch [data-go=scene]'); await p.waitForTimeout(900);
  await p.evaluate(() => { const st = window.__studio; for (const o of [...st.S.objs]) st.removeObj(o.id); st.openDraw(); }); await p.waitForSelector('.draw-sheet[open]');
  const text = t => p.locator('.draw-sheet button', {hasText: new RegExp('^' + t + '$')}), pts = () => p.locator('.draw-pad').getAttribute('aria-label').then(s => +s.match(/\d+/)[0]);
  ok(await p.evaluate(() => { const d = document.querySelector('.draw-sheet'), r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && [...d.querySelectorAll('button')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 43.5); }), 'the sheet fits a phone and its buttons are 44 px');
  if (process.env.SHOT) { await p.waitForTimeout(900); await p.screenshot({path: process.env.SHOT + '-sheet.png'}); }
  await text('Push it out').tap(); await text('Clear').tap(); ok(await pts() === 0, 'clear empties the drawing');
  const r = await p.locator('.draw-pad').boundingBox(), at = (x, y) => p.touchscreen.tap(r.x + r.width * x, r.y + r.height * y);
  await at(.3, .8); await at(.7, .8); await at(.7, .4); await at(.3, .4); ok(await pts() === 4, 'four taps make four points'); await at(.5, .8); ok(await pts() === 5, 'a tap on a line adds a point there'); await at(.5, .8); ok(await pts() === 4, 'a tap on a point removes it'); await text('Undo').tap(); ok(await pts() === 5, 'undo brings it back');
  await text('Add to scene').tap(); await p.waitForFunction(() => !document.querySelector('.draw-sheet') && window.__studio.S.objs.length === 1, null, {timeout: 20000}); ok(true, 'the shape joins the scene');
  await p.evaluate(() => { const st = window.__studio; st.selectObj(st.S.objs[0].id); st.openDraw(); }); await p.waitForSelector('.draw-sheet[open]'); ok(await pts() === 5 && await text('Update shape').count() === 1, 'the drawing opens again');
  await text('Star').tap(); await text('Update shape').tap(); await p.waitForFunction(() => !document.querySelector('.draw-sheet'), null, {timeout: 20000}); ok(await p.evaluate(() => window.__studio.S.objs.length) === 1, 'and changes the same object');
  const all = await p.evaluate(async () => { const {READY} = await import('/src/drawshape.js'), st = window.__studio; let x = 0; const bad = []; for (const o of [...st.S.objs]) st.removeObj(o.id); for (const [k, set] of Object.entries(READY)) for (const [n, q] of Object.entries(set)) { const o = await st.drawShape(k, q, {name: n, closed: n === 'Wheel' || n === 'Lampshade'}); if (!o) { bad.push(n); continue; } o.holder.position.set((x % 4) * 2.4, 0, -Math.floor(x / 4) * 2.6); x++; } st.frameAll?.(); return [x, bad]; });
  ok(all[0] === 11 && !all[1].length, 'all ready-made outlines build in the page ' + all[1]); await p.waitForTimeout(1500); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT + '-scene.png'});
  ok(!errors.length, 'no page errors ' + errors.join(' | ').slice(0, 500)); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
