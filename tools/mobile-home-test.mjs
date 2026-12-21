// Mobile shell smoke. Run: CHROME=/path/to/chrome node tools/mobile-home-test.mjs
// This is Chromium touch emulation. It checks routes, not the nine editors' rendering or iOS PWA behavior.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';

const routes = {
  '3d': '/3d.html', board: '/board.html', camera: '/effects.html?cam=1',
  character: '/character.html', effects: '/effects.html', lab: '/lab.html',
  library: '/library.html', nodes: '/nodes.html', studio: '/studio-app.html',
};
const hub = "location.pathname === '/hub.html' && document.querySelectorAll('#tools a').length === 9";
const b = await launch({
  width: 390, height: 844, mobile: true,
  // Only local application navigation is under test, not online fonts, models or camera permissions.
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'],
});

async function until(label, expression, timeout = 12000) {
  const end = Date.now() + timeout;
  let actual;
  while (Date.now() < end) {
    actual = await b.eval(expression);
    if (actual === true) return;
    await b.sleep(100);
  }
  const state = await b.eval('({path:location.pathname, search:location.search, title:document.title, state:document.readyState})');
  assert.fail(`${label}: condition did not settle (last result ${JSON.stringify(actual)}; page ${JSON.stringify(state)})`);
}
async function open(path, label, expression) {
  await b.send('Page.navigate', { url: b.base + path });
  await until(label, expression);
}
async function touch(selector) {
  const point = await b.eval(`(() => {
    const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;
    e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    const r=e.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
    return e.contains(document.elementFromPoint(x,y)) ? [x,y] : null;
  })()`);
  assert.ok(point?.length === 2, `Touch target is hidden or covered: ${selector}`);
  const [x, y] = point;
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function viewport(width, height) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, mobile: true, deviceScaleFactor: 1 });
  await until(`Viewport ${width}x${height}`, `innerWidth===${width} && innerHeight===${height}`);
}

try {
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await open('/index.html?mobile=1&room', 'Mobile room link opens tool launcher', hub);
  assert.deepEqual(await b.eval("Array.from(document.querySelectorAll('#tools a'), a => a.dataset.tool).sort()"), Object.keys(routes));
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    await viewport(width, height);
    for (const mode of ['grid', 'app']) {
      await touch(`[data-view="${mode}"]`);
      await until(`Show ${mode} layout`, `document.querySelector('[data-view="${mode}"]')?.getAttribute('aria-pressed') === 'true'`);
      const rects = await b.eval(`Array.from(document.querySelectorAll('#library a')).filter(a=>a.offsetWidth)
        .map(a=>{const r=a.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.height]})`);
      assert.equal(rects.length, 9);
      for (const [l, t, r, d, h] of rects) {
        assert.ok(l >= 0 && t >= 0 && r <= width && d <= height && h >= 44, JSON.stringify({ mode, width, l, t, r, d, h }));
      }
      assert.equal(await b.eval("document.querySelector('main').offsetHeight===0"), mode === 'grid');
    }
  }
  assert.equal(await b.eval("Array.from(document.querySelectorAll('#n-switch a')).some(a=>/core|room|physics|after-hours/.test(a.href))"), false);
  console.log('PASS: nine reachable touch targets in both layouts at 320×568, 390×844 and 844×390; desktop games excluded');

  await viewport(390, 844);
  for (const [id, destination] of Object.entries(routes)) {
    await open('/hub.html?mobile=1', 'Tools shell', hub);
    await touch('[data-view="grid"]');
    await touch(`#tools [data-tool="${id}"]`);
    await until(`Tap ${id} opens ${destination}`,
      `location.pathname+location.search===${JSON.stringify(destination)} && !!document.title && !!document.body && document.readyState!=='loading'`);
  }
  console.log('PASS: actual taps open 3D, Board, Camera, Character, Effects, Lab, Library, Nodes and Studio');

  const desktopFallback = "location.pathname==='/desktop.html' && document.querySelectorAll('#phTools a').length===9 && !!document.querySelector('#notice.show')";
  await open('/core.html?mobile=1', 'Core deep link offers mobile launcher', desktopFallback);
  assert.match(await b.eval("document.querySelector('#notice').textContent"), /desktop only/i);
  await touch('#phWin');
  await until('Windowed desktop option dismisses mobile launch sheet', "!document.getElementById('phoneHome') && sessionStorage.getItem('n0-desktop-windowed')==='1'");
  await open('/desktop.html?mobile=1', 'Windowed desktop choice survives navigation in this tab', "document.querySelectorAll('#dock button').length > 1 && !document.getElementById('phoneHome')");
  console.log('PASS: Core gives a desktop-only message; optional windowed workspace opens and preserves its tab preference');

  await open('/hub.html?mobile=1', 'Warm launcher cache', hub);
  await until('Service worker owns the launcher', '!!navigator.serviceWorker.controller');
  const cachedHub = await b.eval(`(async()=>{
    const pools=await caches.keys();
    for(const name of pools) if(await (await caches.open(name)).match('/hub.html')) return true;
    return false;
  })()`);
  assert.equal(cachedHub, true, 'Install must pre-cache the unqueried launcher');
  // Page-only Network.emulateNetworkConditions does not necessarily affect service worker requests.
  await b.stopServing();
  const offline = expr => `${expr} && !!navigator.serviceWorker.controller && location.search.includes('offline-check')`;
  await open('/hub.html?mobile=1&offline-check', 'Legacy launcher path reopens without the origin', offline(hub));
  await open('/hub?mobile=1&offline-check', 'Canonical launcher path uses the cached shell without the origin',
    offline("location.pathname==='/hub' && document.querySelectorAll('#tools a').length===9"));
  console.log('PASS: both /hub.html and /hub reopen with fresh query strings after the local origin is stopped');
} finally {
  b.close();
}
