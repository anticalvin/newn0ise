'use strict';
/* Outfit slots: every new top, bottom and outerwear cut builds a garment; outerwear layers outside the top; presets, shuffle and share codes round-trip; share link loads a look.
   Run: node studio-app/test/serve.cjs 8795 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8795/ OUT=/tmp node studio-app/test/outfit-slots.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE || 'http://127.0.0.1:8795/', OUT = process.env.OUT || '/tmp';
let fail = 0; const ok = (c,m) => { console.log((c?'PASS ':'FAIL ')+m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await b.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}), p = await ctx.newPage(); p.setDefaultTimeout(180000);
  const errs = []; p.on('pageerror',e => errs.push(e.message));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__body,null,{timeout:120000}); await p.waitForTimeout(2000);
  const info = (name) => p.evaluate(n => { const H = window.__hum, m = H.root.getObjectByName(n); if (!m) return null; const g = m.geometry, a = g.attributes.position.array; return {v:a.length/3, tris:g.index.count/3}; },name);
  const set = async (slot,style) => p.evaluate(async ([slot,style]) => { const H = window.__hum; H.S.suit = {style:'none',color:'#fff'}; H.S[slot] = {style,color:'#c2410c'}; await H.outfit(); },[slot,style]);
  for (const t of ['tank','tube','croptank','tee','crop','polo','3/4','long','sweater']) { await set('top',t); const i = await info('Top'); ok(i && i.tris > 300,'top '+t+' builds ('+(i?i.tris:0)+' tris)'); }
  for (const t of ['hotpants','bike','shorts','bermuda','capri','ankle','trousers','highwaist']) { await set('bottom',t); const i = await info('Bottom'); ok(i && i.tris > 150,'bottom '+t+' builds ('+(i?i.tris:0)+' tris)'); }
  for (const t of ['vest','cropjacket','bomber','jacket','hoodie']) { await set('outer',t); const i = await info('Outer'); ok(i && i.tris > 300,'outerwear '+t+' builds ('+(i?i.tris:0)+' tris)'); }
  /* layering: outerwear is further from the body than the top */
  const lay = await p.evaluate(async () => { const H = window.__hum; H.S.top = {style:'tee',color:'#fff'}; H.S.outer = {style:'jacket',color:'#334'}; H.S.suit = {style:'none',color:'#fff'}; await H.outfit(); H.root.updateMatrixWorld(true);
    const rad = n => { const m = H.root.getObjectByName(n), a = m.geometry.attributes.position.array; let s = 0, c = 0; for (let i = 0; i < a.length; i += 3) { if (Math.abs(a[i]) < .15 && a[i+1] > 1.2 && a[i+1] < 1.3) { s += a[i+2]; c++; } } return c ? s/c : null; };
    return {top:rad('Top'), outer:rad('Outer')}; });
  ok(lay.top != null && lay.outer != null && lay.outer > lay.top + .004,'outerwear sits in front of the top at chest height ('+(lay.outer*100).toFixed(1)+' vs '+(lay.top*100).toFixed(1)+' cm)');
  /* per-piece colour and fabric on outerwear */
  const mat = await p.evaluate(async () => { const H = window.__hum; H.S.outer.color = '#16a34a'; H.S.mat.outer = {fabric:Object.keys(H.FABRICS)[1]}; await H.outfit(); const m = H.root.getObjectByName('Outer'); return {c:m.material.color.getHexString(), n:!!m.material.normalMap}; });
  ok(mat.c === '16a34a' && mat.n,'outerwear takes its own colour and fabric');
  /* presets (UI), phone */
  await p.getByText(/^outfit$/i).first().tap(); await p.waitForTimeout(800);
  ok(await p.getByRole('button',{name:'Festival'}).count() > 0,'Outfit tab lists presets');
  await p.getByRole('button',{name:'Festival'}).first().tap(); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => { const S = window.__hum.S; return [S.top.style,S.bottom.style,S.outer.style,S.shoes.style,S.glasses.style].join(); });
  ok(st === 'tube,hotpants,cropjacket,shoes04,round','Festival preset sets every piece ('+st+')');
  ok(!!(await info('Outer')) && !!(await info('Top')) && !!(await info('Bottom')),'preset renders top, bottom and outerwear');
  await p.screenshot({path:OUT+'/outfit-festival.png'});
  /* shuffle changes something and keeps a valid look */
  const before = await p.evaluate(() => JSON.stringify(['top','bottom','outer','shoes','suit'].map(k => window.__hum.S[k].style)));
  let changed = false; for (let k = 0; k < 4 && !changed; k++) { await p.getByRole('button',{name:'Shuffle outfit'}).first().tap(); await p.waitForTimeout(2200); changed = before !== await p.evaluate(() => JSON.stringify(['top','bottom','outer','shoes','suit'].map(k => window.__hum.S[k].style))); }
  ok(changed,'Shuffle outfit picks a different outfit');
  /* share code round trip */
  const code = await p.evaluate(() => { let c = null; const w = navigator.clipboard; return new Promise(async res => { navigator.clipboard.writeText = async t => { c = t; }; document.querySelectorAll('button').forEach(b => { if (b.textContent === 'Share outfit') b.click(); }); setTimeout(() => res(c),400); }); });
  ok(/^n0fit1\./.test(code||''),'Share outfit makes a code');
  const want = await p.evaluate(() => JSON.stringify(['top','bottom','outer','shoes','suit','glasses','head'].map(k => window.__hum.S[k])));
  await p.evaluate(async () => { const H = window.__hum; H.S.top = {style:'tee',color:'#000'}; H.S.outer = {style:'none',color:'#000'}; await H.outfit(); });
  await p.fill('input[aria-label="Outfit code"]',code); await p.getByRole('button',{name:'Apply'}).first().tap(); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => JSON.stringify(['top','bottom','outer','shoes','suit','glasses','head'].map(k => window.__hum.S[k]))) === want,'pasting the code restores the same outfit');
  await p.fill('input[aria-label="Outfit code"]','garbage'); await p.getByRole('button',{name:'Apply'}).first().tap(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => /not an outfit code/.test(document.body.innerText)),'a bad code says what is wrong');
  /* share link */
  const link = await p.evaluate(() => { const H = window.__hum, o = structuredClone(H.S); delete o.decal; const j = btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); return location.href.split('#')[0]+'#look='+j; });
  const p2 = await (await b.newContext({viewport:{width:430,height:900}})).newPage(); p2.setDefaultTimeout(180000); await p2.goto(link); await p2.waitForFunction(() => window.__hum && window.__body,null,{timeout:120000}); await p2.waitForTimeout(3500);
  ok(await p2.evaluate(w => JSON.stringify(['top','bottom','outer','shoes','suit','glasses','head'].map(k => window.__hum.S[k])) === w,want),'opening a share link loads that look');
  ok(errs.length === 0,'no page errors '+errs.join('|').slice(0,150));
  await b.close(); process.exit(fail?1:0);
})();
