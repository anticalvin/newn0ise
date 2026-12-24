/* Colours in the 3D view and in a render: true to what was picked, steady when the picture finishes, and glow that goes when it is turned off.
   Run: node studio-app/test/3d-colours.cjs */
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

  const px = await p.evaluate(async () => {
    const s = __studio, T = s.THREE; s.S.bg = '#808080'; s.S.grid = false; s.S.sel = null; const m = new T.Mesh(new T.SphereGeometry(2, 16, 8), new T.MeshBasicMaterial({color: '#c04020', toneMapped: false})); s.scene.add(m);
    s.camera.position.set(0, 0, 14); s.controls.target.set(0, 0, 0); s.controls.update(); for (let i = 0; i < 8; i++) { s.bump(); await new Promise(r => setTimeout(r, 100)); }
    const g = document.querySelector('#gl'), k = document.createElement('canvas'); k.width = g.width; k.height = g.height; const x = k.getContext('2d'); x.drawImage(g, 0, 0); const v = new T.Vector3(0, 0, 0).project(s.camera), at = (a, b) => [...x.getImageData(a | 0, b | 0, 1, 1).data].slice(0, 3); s.scene.remove(m);
    return [at(3, g.height * .12), at((v.x * .5 + .5) * g.width, (-v.y * .5 + .5) * g.height)];
  });
  const same = (a, b, d) => a.every((v, i) => Math.abs(v - b[i]) <= d); ok(same(px[0], [128, 128, 128], 2), 'the background is the colour that was picked ' + px[0]); ok(same(px[1], [192, 64, 32], 2), 'a flat colour is shown as picked ' + px[1]);
  await p.evaluate(() => { const s = __studio; s.S.bg = '#0b0b0c'; s.addPrimitive('Sphere'); s.S.objs.at(-1).holder.traverse(m => { if (m.isMesh) for (const q of [m.userData._mat, m.material]) if (q?.emissive) { q.emissive.set('#ffb050'); q.emissiveIntensity = 5; } }); });
  const open = () => p.evaluate(() => document.getElementById('render-btn').click()), hit = q => p.evaluate(q => document.querySelector(q).click(), q), stat = re => p.waitForFunction(re => new RegExp(re).test(document.querySelector('.rv-stat').textContent), re, {timeout: 40000, polling: 10});
  const mean = () => p.evaluate(() => { const c = document.querySelector('.rv-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 16) for (let j = 0; j < 3; j++) s[j] += d[i + j]; return s.map(v => v / (d.length / 16)); }), glow = () => p.evaluate(() => document.querySelector('[data-glow]').getAttribute('aria-pressed'));
  await open(); await p.waitForSelector('.rv-canvas'); ok(await glow() === 'false', 'glow starts off for a scene');
  /* keep the last live picture that was shown before the finished one */
  await p.evaluate(() => { const c = document.querySelector('.rv-canvas'), st = document.querySelector('.rv-stat'); document.querySelector('[data-a=go]').click(); window.__watch = setInterval(() => { if (!/%/.test(st.textContent)) return; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 16) for (let j = 0; j < 3; j++) s[j] += d[i + j]; window.__live = s.map(v => v / (d.length / 16)); }, 120); });
  await stat('^Done'); await p.waitForTimeout(200); const live = await p.evaluate(() => { clearInterval(__watch); return __live; }), done = await mean();
  ok(same(live, done, 3), `colours stay when the picture is done (${live.map(v => v.toFixed(1))} then ${done.map(v => v.toFixed(1))})`);
  await hit('[data-glow]'); await p.waitForTimeout(1500); const lit = await mean(); ok(lit[0] > done[0] + .5, `glow brightens around the lamp (${lit[0].toFixed(1)})`);
  await hit('[data-a=go]'); await stat('Cleaning|^Done'); await hit('[data-glow]'); await stat('^Done'); await p.waitForTimeout(1500); ok(same(await mean(), done, .6), 'glow turned off while the picture is being cleaned really goes');
  await hit('[data-a=close]'); await open(); await p.waitForSelector('.rv-canvas'); ok(await glow() === 'false', 'and stays off next time');
  ok(!errors.length, 'no page errors ' + errors.join(' | ').slice(0, 300));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
