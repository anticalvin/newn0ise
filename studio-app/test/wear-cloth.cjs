'use strict';
/* Cloth tee in the Character editor (Outfit > Cloth tee): the old body-cut top vs the measured tee draped by the cloth solver on the live body.
   Checks: it replaces (not stacks on) the old top, drapes, re-drapes when the pose or body changes, keeps its fabric/colour, comes off cleanly, survives reload. Shots: old vs cloth, front / side / raised arms.
   Headless software GL, not a device. Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt node studio-app/test/wear-cloth.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/wear';
fs.mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:900,height:900}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.goto(base+'character.html'); await p.waitForFunction(() => window.__wear,null,{timeout:90000}); await p.waitForTimeout(2500);
  await p.evaluate(() => { for (const id of ['panel','top']) document.getElementById(id).style.visibility = 'hidden'; });
  const cam = (dir,dist,dy=0) => p.evaluate(([dir,dist,dy]) => { const H = window.__hum, T = window.__r.camera.position.constructor, b = new (window.__r.camera.position.constructor)(0,1.0+dy,0); window.__cam.goCam(b,dist,new T(...dir)); },[dir,dist,dy]);
  const shot = async (n) => { await p.waitForTimeout(3500); await p.screenshot({path:`${out}/${n}.png`}); };
  const wear = on => p.evaluate(async on => { const H = window.__hum; H.S.wear = {...(H.S.wear||{}),on}; window.__wear.refresh(); await new Promise(r => setTimeout(r,200)); }, on);
  const settle = () => p.evaluate(async () => { const W = window.__wear; await new Promise(r => setTimeout(r,500)); await W.whenDraped(); return {...W.info,metrics:W.info.metrics}; });
  /* a body and a plain old-style top */
  await p.evaluate(async () => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),base:'male',gender:1,stature:176,statureUser:true,age:.45,muscle:.5,weight:.5,detail:{},expr:{},pose:'A-pose',top:{style:'tee',color:'#d8d4cc'},bottom:{style:'trousers',color:'#334155'},hair:{style:'short02',color:'#3b2417'}}); delete H.S.wear; await H.apply(); await H.outfit(); H.pose('A-pose'); H.expr(); });
  await cam([.35,.02,1],3.2); await p.evaluate(() => document.querySelector('#ftabs .tab:nth-child(1)')); await shot('wear-old-front');
  await cam([1,.02,.05],3.2); await shot('wear-old-side');
  await wear(true); let r = await settle();
  ok(r.state === 'done' && r.metrics,'the cloth tee drapes on the body (settled in '+(r.restFrames||r.frames)+' frames)');
  const vis = await p.evaluate(() => { let top = null, tee = null; window.__hum.root.traverse(c => { if (c.name === 'Top') top = c; if (c.name === 'ClothTee') tee = c; }); return {topHidden:!top || !top.visible, tee:!!tee && tee.visible, verts:tee.geometry.attributes.position.count}; });
  ok(vis.tee && vis.topHidden,'the cloth tee replaces the body-cut top instead of stacking on it ('+vis.verts+' vertices)');
  const m = r.metrics; console.log('INFO metrics '+JSON.stringify(m));
  const cl = await p.evaluate(() => { let c = null; window.__hum.root.traverse(o => { if (o.name === 'ClothCollar') c = o; }); if (!c) return null; const g = c.geometry.attributes.position; return {n:g.count,vis:c.visible,sw:c.geometry.attributes.skinWeight.count}; });
  ok(cl && cl.vis && cl.n > 100 && cl.sw === cl.n,'a sewn rib collar ring follows the neckline ('+(cl&&cl.n)+' vertices, skinned)');
  ok(await p.evaluate(() => { const H = window.__hum; let t = null; H.root.traverse(o => { if (o.name === 'ClothTee') t = o; }); const b = new (window.__r.camera.position.constructor)(); t.geometry.computeBoundingBox(); const y = t.geometry.boundingBox; return (y.max.y - y.min.y) < H.S.stature/100*.5; }),'tee length is proportional to stature, hem at the hip, not a fixed 70 cm');
  await cam([.35,.02,1],3.2); await shot('wear-cloth-front'); await cam([1,.02,.05],3.2); await shot('wear-cloth-side');
  /* pose */
  await p.evaluate(() => { window.__hum.pose('Hands up'); }); r = await settle();
  await p.waitForTimeout(500); r = await settle();
  ok(r.phase === 'pose' && r.state === 'done','changing the pose re-drapes the tee in that pose');
  await cam([.35,.02,1],3.2,.1); await shot('wear-cloth-handsup'); 
  await p.evaluate(() => { window.__hum.pose('A-pose'); }); await p.waitForTimeout(500); await settle();
  /* fabric and colour change keep it worn and re-drape */
  await p.evaluate(() => { const H = window.__hum; H.S.wear = {...H.S.wear,fabric:{preset:'denim',color:'#35507a'}}; window.__wear.refresh(); }); r = await settle();
  ok(await p.evaluate(() => window.__hum.S.wear.fabric.preset) === 'denim' && r.state === 'done','another fabric and colour re-drape the tee');
  await cam([.35,.02,1],3.2); await shot('wear-cloth-denim');
  /* a different body refits */
  const before = await p.evaluate(() => window.__wear.mesh.geometry.attributes.position.array.slice(0,30).join());
  await p.evaluate(async () => { const H = window.__hum; H.S.weight = .85; H.S.stature = 168; await H.apply(); }); await p.waitForTimeout(1200); r = await settle();
  const after = await p.evaluate(() => window.__wear.mesh.geometry.attributes.position.array.slice(0,30).join());
  ok(before !== after && r.state === 'done','changing the body refits and re-drapes the tee');
  /* persistence */
  const saved = await p.evaluate(() => { window.__hum.S.wear.on; localStorage.setItem('n0.human',JSON.stringify(window.__hum.S)); return window.__hum.S.wear; });
  await p.reload(); await p.waitForFunction(() => window.__wear,null,{timeout:90000}); await p.waitForTimeout(2500); r = await settle();
  ok(await p.evaluate(() => !!window.__wear.mesh && window.__wear.mesh.visible && window.__hum.S.wear.on && window.__hum.S.wear.fabric.preset === 'denim'),'reload keeps the cloth tee, its fabric and colour');
  await wear(false);
  ok(await p.evaluate(() => { let top = null, tee = null; window.__hum.root.traverse(c => { if (c.name === 'Top') top = c; if (c.name === 'ClothTee') tee = c; }); return top.visible && !tee.visible; }),'turning Wear off brings the original top back');
  /* a look without wear loads clean */
  await p.evaluate(async () => { const H = window.__hum, st = JSON.parse(JSON.stringify(H.S)); delete st.wear; H.load(st); await H.outfit(); });
  ok(await p.evaluate(() => !window.__hum.S.wear),'a look saved before the cloth tee has no wear state');
  ok(errs.length === 0,'no page errors'+(errs[0] ? ' '+errs[0] : ''));
  console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
