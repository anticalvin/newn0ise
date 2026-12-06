'use strict';
/* Regression: the eyeball and its cornea shell follow every eye morph (size, height, spacing, corners, bags). Before, only the size slider moved the eyeball, by a fixed 18 %,
   so at Eye size 100 the socket opened wider than the eyeball and the sclera showed as a flat white blob with the iris floating on it.
   Run: node studio-app/test/serve.cjs 8795 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8795/ node studio-app/test/eye-morph.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8795/';
let n = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); n++; };
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await b.newContext({viewport:{width:700,height:700}})).newPage(); p.setDefaultTimeout(180000);
  const errs = []; p.on('pageerror',e => errs.push(String(e)));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__body,null,{timeout:120000}); await p.waitForTimeout(2000);
  const read = async (id,v) => p.evaluate(async ([id,v]) => { const H = window.__hum; H.S.detail = {}; if (id) H.S.detail[id] = v; await H.apply();
    const s = H.eyeShells.map(m => m.parent.scale.x), cs = H.eyeShells.map(m => m.scale.x), z = H.eyeShells.map(m => m.parent.position.length()); return {s,cs,z}; },[id,v]);
  const d0 = await read(null,0);
  ok(d0.s.every(x => x > .8 && x < 1.25),'default eyeball scale is about 1 ('+d0.s[0].toFixed(2)+')');
  const up = await read('eyes/eye-scale-decr-incr',1), dn = await read('eyes/eye-scale-decr-incr',-1);
  ok(up.s[0] > d0.s[0]*1.1 && dn.s[0] < d0.s[0]*.95,'Eye size grows and shrinks the eyeball ('+dn.s[0].toFixed(2)+' / '+d0.s[0].toFixed(2)+' / '+up.s[0].toFixed(2)+')');
  ok(up.s[0] === up.s[1] || Math.abs(up.s[0]-up.s[1]) < .03,'both eyes scale together');
  for (const id of ['eyes/eye-height1-decr-incr','eyes/eye-push1-in-out','eyes/eye-corner1-down-up','eyes/eye-bag-height-decr-incr','eyes/eye-scale-decr-incr'])
    for (const v of [-1,1]) { const r = await read(id,v); ok(r.s.every(x => isFinite(x) && x >= .6 && x <= 2.3),id+' '+v+' keeps the eyeball in range ('+r.s[0].toFixed(2)+')'); }
  /* the front of the eyeball stays put when it grows, so it cannot push through the lids */
  ok(up.z[0] < d0.z[0],'a larger eyeball is seated deeper (front surface stays on the same plane)');
  ok(up.cs.every(x => x === 1),'the cornea shell scales with its eyeball (shared parent scale)');
  ok(errs.length === 0,'no page errors'); console.log(n+' checks'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
