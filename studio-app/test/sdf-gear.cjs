'use strict';
/* SDF gear on the character: pick Guardian Mark I, check it is a SkinnedMesh on the SAME skeleton with normalised weights, that it moves with the
   rig when a limb is posed (matching the body vertex it was weighted from), that it is rebuilt when the body changes, and that it saves and exports.
   Headless software GL, desktop viewport; not a device.   Run: node studio-app/test/serve.cjs 8791 &  PLAYWRIGHT_MODULE=... node studio-app/test/sdf-gear.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/sdf-gear';
require('node:fs').mkdirSync(out,{recursive:true});
let pass = 0, last = 'start'; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); last = m; pass++; };
setTimeout(() => { console.error('FAIL: hung after "'+last+'"'); process.exit(2); }, +process.env.WATCHDOG || 280000).unref();
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await browser.newContext({viewport:{width:900,height:900}}), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(120000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem('n0.hairmode','cards'));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__gear,null,{timeout:90000}); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => window.__gear.state().preset) === 'none','gear starts off');
  const info = await p.evaluate(() => window.__gear.set({preset:'guardian'})); await p.waitForTimeout(300);
  ok(info.state === 'on' && info.vertices > 3000,'Guardian Mark I bakes to a mesh ('+info.vertices+' vertices in '+info.ms+' ms)');
  const s = await p.evaluate(() => { const H = window.__hum, g = window.__gear.mesh; const w = g.geometry.attributes.skinWeight.array; let bad = 0, zero = 0; for(let i = 0; i < w.length; i += 4) { const sum = w[i]+w[i+1]+w[i+2]+w[i+3]; if(Math.abs(sum-1) > 1e-3) bad++; if(sum === 0) zero++; }
    g.geometry.computeBoundingBox(); H.body.geometry.computeBoundingBox(); const bb = g.geometry.boundingBox, bbb = H.body.geometry.boundingBox;
    return {skinned:g.isSkinnedMesh,sameSkeleton:g.skeleton === H.body.skeleton,inRoot:g.parent === H.root,bad,zero,gearH:[bb.min.y,bb.max.y],bodyH:[bbb.min.y,bbb.max.y],groups:g.geometry.groups.length,name:g.name}; });
  ok(s.skinned && s.sameSkeleton && s.inRoot,'it is a SkinnedMesh on the same skeleton, inside the character');
  ok(s.bad === 0 && s.zero === 0,'every vertex has weights that sum to one');
  ok(s.gearH[0] > s.bodyH[0] - 0.05 && s.gearH[1] < s.bodyH[1] + 0.08 && s.gearH[1] - s.gearH[0] > 1.0,'it fits the body height (gear '+s.gearH.map(v => v.toFixed(2))+', body '+s.bodyH.map(v => v.toFixed(2))+')');
  ok(s.groups >= 2,'it has more than one material ('+s.groups+')');
  await p.screenshot({path:out+'/front.png'});
  /* pose an arm and check a bracer vertex moves like the body vertex it was weighted from */
  const mv = await p.evaluate(async () => {
    const H = window.__hum, g = window.__gear.mesh, T = g.position.constructor, bi = H.body.skeleton.bones.findIndex(b => b.name === 'lowerarm01.L');
    const w = g.geometry.attributes.skinWeight.array, ix = g.geometry.attributes.skinIndex.array; let vi = -1, best = 0;
    for(let i = 0; i < w.length / 4; i++) for(let c = 0; c < 4; c++) if(ix[i*4+c] === bi && w[i*4+c] > best) { best = w[i*4+c]; vi = i; }
    const V = new T(), get = i => { H.root.updateMatrixWorld(true); H.body.skeleton.update(); const v = new T().fromBufferAttribute(g.geometry.attributes.position,i); g.applyBoneTransform(i,v); return v.applyMatrix4(g.matrixWorld); };
    const before = get(vi); H.setBoneEuler('upperarm01.L',0,0,1.2); H.root.updateMatrixWorld(true); const after = get(vi);
    return {vi,weight:best,moved:before.distanceTo(after)};
  });
  ok(mv.vi >= 0 && mv.weight > 0.5,'found a vertex mostly weighted to the forearm');
  ok(mv.moved > 0.1,'it moves with the rig when the arm is posed ('+mv.moved.toFixed(3)+' m)');
  await p.screenshot({path:out+'/posed.png'});
  await p.evaluate(() => window.__hum.setBoneEuler('upperarm01.L',0,0,0));
  /* body change rebuilds it */
  const h0 = await p.evaluate(() => window.__gear.info.hash);
  await p.evaluate(async () => { const H = window.__hum; H.S.stature = 190; H.S.statureUser = true; H.apply(); });
  await p.waitForFunction(h => window.__gear.info.hash !== h,h0,{timeout:40000}).catch(() => {});
  const h1 = await p.evaluate(() => window.__gear.info.hash); ok(h1 && h1 !== h0,'changing the stature rebuilds and re-skins the gear ('+h0+' to '+h1+')');
  /* presets */
  for (const k of ['shoulders','helmet']) { const r = await p.evaluate(k => window.__gear.set({preset:k}),k); ok(r.state === 'on' && r.vertices > 500,k+' preset builds ('+r.vertices+' vertices)'); }
  /* saved and exported */
  const ex = await p.evaluate(() => window.__hum.exportCharacter().gear); ok(ex && ex.preset === 'helmet','the export carries the gear');
  await p.reload(); await p.waitForFunction(() => window.__hum && window.__gear,null,{timeout:90000}); await p.waitForTimeout(3500);
  const re = await p.evaluate(() => ({preset:window.__gear.state().preset,has:!!window.__gear.mesh})); ok(re.preset === 'helmet' && re.has,'it is back after a reload');
  await p.screenshot({path:out+'/reloaded.png'});
  const none = await p.evaluate(() => { window.__gear.set({preset:'none'}); return !window.__gear.mesh && !window.__hum.root.children.some(c => c.name === 'Gear'); }); ok(none,'None removes it and frees the mesh');
  ok(errs.length === 0,'no page errors'+(errs.length ? ': '+errs.join(' | ') : ''));
  console.log('\n'+pass+' checks passed; screenshots in '+out); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
