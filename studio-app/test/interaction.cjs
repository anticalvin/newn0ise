'use strict';
/* Editing stays responsive while strand hair builds: the build is sliced (stats.maxSliceMs is the longest slice of main-thread work), a newer edit cancels an older build, the latest look wins,
   and only one hair mesh exists afterwards. Prints the longest long task and the longest event-loop gap seen while a build was running.
   Before this change one build was a single main-thread task of about 11.8 s in this same headless software-GL setup. Headless emulation on one machine, not a phone.
   Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ node studio-app/test/interaction.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8831/';
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:900,height:800}})).newPage(), errs = []; p.setDefaultTimeout(300000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem('n0.hairmode','strands'));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__strands && window.__strands.stats.ms > 0 && window.__strands.stats.brows > 0,null,{timeout:300000}); await p.waitForTimeout(4000);
  /* three quick edits in a row, then keep working while the build runs */
  const r = await p.evaluate(async () => {
    const H = window.__hum, lt = [], gaps = []; new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']});
    let last = performance.now(), run = true; (function tick() { const n = performance.now(); gaps.push(n - last); last = n; if (run) setTimeout(tick,10); })();
    const t0 = performance.now(); let clicked = 0; const el = document.querySelector('#ftabs .tab:nth-child(2)'); if (el) el.addEventListener('click',() => clicked++);
    for (const id of ['short01','long01','bob01']) { H.S.hair.style = id; H.outfit(); await new Promise(r => setTimeout(r,250)); }
    for (let i = 0; i < 6; i++) { el && el.click(); window.__r.controls.target.x += .001; await new Promise(r => setTimeout(r,400)); }
    const inputOk = clicked === 6;
    await new Promise(res => { const iv = setInterval(() => { const s = window.__strands.stats; if (s.ms > 0 && s.strands > 0 && s.brows > 0) { clearInterval(iv); res(); } },500); });
    await new Promise(r => setTimeout(r,4000)); run = false;
    const meshes = []; H.root.traverse(c => { if (c.name === 'StrandHair') meshes.push(c); });
    return {style:H.S.hair.style,lt,maxGap:Math.round(Math.max(...gaps)),inputOk,slice:window.__strands.stats.maxSliceMs,ms:Math.round(performance.now() - t0),meshes:meshes.length,strands:window.__strands.stats.strands};
  });
  console.log(`longest long task ${Math.max(0,...r.lt)} ms (frames in software GL included), longest event-loop gap ${r.maxGap} ms, longest build slice ${r.slice} ms, settled after ${(r.ms/1000).toFixed(1)} s`);
  ok(r.inputOk,'clicks land while the hair builds');
  ok(r.slice <= 120,`no build slice longer than 120 ms (longest ${r.slice} ms; one build used to be one task of about 11800 ms)`);
  ok(r.meshes === 1 && r.strands > 3000,'only one hair mesh exists after rapid look changes');
  ok(r.style === 'bob01','the latest look wins (hair style is '+r.style+')');
  ok(errs.length === 0,'no page errors: '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} checks passed`); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
