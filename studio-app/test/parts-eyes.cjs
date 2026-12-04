'use strict';
/* Part looks (src/parts.js) and the eye upgrade (src/portrait.js paintEye, human.js makeEyes). Checks: every target a look names exists, looks of one part really differ in shape
   (vertex distance between looks is measurable and not just a scale), strength scales, reset clears, body looks write sided limbs, eye looks / heterochromia / per-eye textures work, persistence.
   Headless software GL, not a device. Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ node studio-app/test/parts-eyes.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8831/';
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:900,height:700}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem('n0.hairmode','cards'));
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__parts,null,{timeout:90000}); await p.waitForTimeout(4000);
  const info = await p.evaluate(() => { const {PARTS,missing} = window.__parts, H = window.__hum, miss = missing(H); let n = 0, looks = 0;
    for (const P of Object.values(PARTS)) for (const l of Object.values(P.looks)) { looks++; n += Object.keys(l).length; }
    return {miss,n,looks,parts:Object.keys(PARTS).length}; });
  ok(info.miss.length === 0,`all ${info.n} targets used by ${info.looks} looks in ${info.parts} parts exist`+(info.miss.length?': '+info.miss[0]:''));
  ok(info.looks >= 120,info.looks+' distinct looks (about '+(info.looks/info.parts).toFixed(1)+' per part)');
  /* looks of one part differ in shape: compare vertex displacement fields; a scaled copy would have a displacement ratio ~constant, different shapes do not correlate */
  const shapes = await p.evaluate(async () => { const H = window.__hum, {applyPart,clearPart} = window.__parts, res = {};
    const snap = () => Float32Array.from(H.body.geometry.attributes.position.array);
    clearPart(H,'Nose'); await H.apply(); const base0 = snap(); const fields = {};
    for (const n of ['Button','Roman','Wide','Hooked','Upturned']) { applyPart(H,'Nose',n,1); await H.apply(); const s = snap(), d = new Float32Array(s.length); for (let i = 0; i < s.length; i++) d[i] = s[i]-base0[i]; fields[n] = d; }
    const cos = (a,b) => { let x = 0, y = 0, z = 0; for (let i = 0; i < a.length; i++) { x += a[i]*b[i]; y += a[i]*a[i]; z += b[i]*b[i]; } return x/Math.sqrt(y*z+1e-18); };
    const norm = d => { let s = 0; for (let i = 0; i < d.length; i++) s += d[i]*d[i]; return Math.sqrt(s); };
    const names = Object.keys(fields), c = {}; for (let i = 0; i < names.length; i++) for (let j = i+1; j < names.length; j++) c[names[i]+'/'+names[j]] = cos(fields[names[i]],fields[names[j]]);
    const mag = Object.fromEntries(names.map(n => [n,norm(fields[n])]));
    /* strength: Roman at 1.5 vs 1 */
    applyPart(H,'Nose','Roman',1.5); await H.apply(); const s15 = snap(), d15 = new Float32Array(s15.length); for (let i = 0; i < s15.length; i++) d15[i] = s15[i]-base0[i];
    clearPart(H,'Nose'); await H.apply(); const back = snap(); let maxd = 0; for (let i = 0; i < back.length; i++) maxd = Math.max(maxd,Math.abs(back[i]-base0[i]));
    return {c,mag,ratio:norm(d15)/mag.Roman,maxd,det:Object.keys(H.S.detail).filter(k => k.startsWith('nose/')).length}; });
  /* shapers: every look that uses an sh/ tail moves the body, stays finite, sided shapers are independent, reset is exact */
  const sh = await p.evaluate(async () => { const H = window.__hum, {PARTS,applyPart,clearPart} = window.__parts, out = {bad:[],still:[],n:0};
    const snap = () => Float32Array.from(H.body.geometry.attributes.position.array);
    for (const g of ['male','female']) { H.S.gender = g; }
    const parts = Object.entries(PARTS).filter(([,P]) => P.where === 'body');
    for (const [pn,P] of parts) { clearPart(H,pn); await H.apply(); const b0 = snap();
      for (const [ln,l] of Object.entries(P.looks)) { if (!Object.keys(l).some(k => k.startsWith('sh/'))) continue; out.n++;
        applyPart(H,pn,ln,1); await H.apply(); const s = snap(); let mx = 0, fin = true; for (let i = 0; i < s.length; i++) { if (!isFinite(s[i])) fin = false; mx = Math.max(mx,Math.abs(s[i]-b0[i])); }
        if (!fin) out.bad.push(pn+'/'+ln); if (mx < 1e-4) out.still.push(pn+'/'+ln); }
      clearPart(H,pn); await H.apply(); const back = snap(); let md = 0; for (let i = 0; i < back.length; i++) md = Math.max(md,Math.abs(back[i]-b0[i])); if (md > 1e-5) out.bad.push(pn+' reset '+md); }
    /* independence: only the left biceps */
    delete H.S.detail['sh/biceps@R']; H.S.detail['sh/biceps@L'] = 1; await H.apply(); const L = snap(); H.S.detail['sh/biceps@L'] = 0; H.S.detail['sh/biceps@R'] = 1; await H.apply(); const R = snap();
    let diff = 0; for (let i = 0; i < L.length; i++) diff = Math.max(diff,Math.abs(L[i]-R[i])); out.sidedDiff = diff;
    H.S.detail = Object.fromEntries(Object.entries(H.S.detail).filter(([k]) => !k.startsWith('sh/'))); await H.apply(); return out; });
  ok(sh.n >= 25 && sh.bad.length === 0,sh.n+' shaper looks stay finite and reset exactly'+(sh.bad.length?': '+sh.bad.join(', '):''));
  ok(sh.still.length === 0,'every shaper look moves the body'+(sh.still.length?': '+sh.still.join(', '):''));
  ok(sh.sidedDiff > 1e-3,'left and right biceps shapers are independent (diff '+sh.sidedDiff.toFixed(4)+')');
  const minC = Math.min(...Object.values(shapes.c)), maxC = Math.max(...Object.values(shapes.c));
  ok(Object.values(shapes.mag).every(m => m > 1e-4),'every nose look moves the mesh (smallest displacement '+Math.min(...Object.values(shapes.mag)).toFixed(4)+')');
  ok(maxC < .95,`nose looks are different shapes, not scaled copies (most similar pair cosine ${maxC.toFixed(2)}, least ${minC.toFixed(2)})`);
  ok(shapes.ratio > 1.3 && shapes.ratio < 1.8,'strength 150 percent scales a look ('+shapes.ratio.toFixed(2)+'x)');
  ok(shapes.maxd < 1e-5 && shapes.det === 0,'Reset part returns the exact base shape and clears its values');
  /* body looks write both sides */
  const body = await p.evaluate(async () => { const H = window.__hum; window.__parts.applyPart(H,'Arms','Muscular',1); await H.apply(); const d = H.S.detail; return {l:d['armslegs/upperarm-muscle-decr-incr@L'],r:d['armslegs/upperarm-muscle-decr-incr@R'],part:H.S.parts.Arms}; });
  ok(body.l > .8 && body.l === body.r && body.part.v === 'Muscular','body looks write both sides of a limb and are remembered');
  /* eyes */
  const eyes = await p.evaluate(async () => { const H = window.__hum, L = window.__eyeLooks; const names = Object.keys(L); const out = {n:names.length};
    const px = side => { const m = H.root.getObjectByName('Eye.'+side).material.map.image, g = m.getContext('2d'); const W = m.width, Hh = m.height; const d = g.getImageData(W*.25-4,Hh*.5-4,8,8).data; return [d[0],d[1],d[2]]; };
    const edge = side => { const m = H.root.getObjectByName('Eye.'+side).material.map.image, g = m.getContext('2d'); const W = m.width, Hh = m.height, R = 24*(W/256); const d = g.getImageData(W*.25+R*.7,Hh*.5,2,2).data; return [d[0],d[1],d[2]]; };
    H.S.eye = L.Blue.col; H.S.eyeX = {look:'Blue',rim:L.Blue.col2,pat:L.Blue.pat}; H.setEye(H.S.eye); out.blue = edge('L');
    H.S.eye = L.Brown.col; H.S.eyeX = {look:'Brown',rim:L.Brown.col2,pat:L.Brown.pat}; H.setEye(H.S.eye); out.brown = edge('L');
    H.S.eyeX = {...H.S.eyeX,eye2:'#3d6fa8'}; H.setEye(H.S.eye); out.hetL = edge('L'); out.hetR = edge('R');
    const tl = H.root.getObjectByName('Eye.L').material.map, tr = H.root.getObjectByName('Eye.R').material.map; out.separate = tl !== tr;
    out.size = tl.image.width; return out; });
  ok(eyes.n >= 10,eyes.n+' eye looks');
  ok(eyes.blue[2] > eyes.blue[0] + 20 && eyes.brown[0] > eyes.brown[2] + 20,'blue and brown eyes paint different iris colours');
  ok(eyes.separate && eyes.hetR[2] > eyes.hetR[0] + 20 && eyes.hetL[0] > eyes.hetL[2] + 20,'each eye has its own texture: heterochromia gives a brown left and blue right eye');
  ok(eyes.size === 512 || eyes.size === 1024,'eye texture is '+eyes.size+' px wide ('+(eyes.size===1024?'Cinematic':'High')+')');
  /* persistence */
  await p.evaluate(async () => { const H = window.__hum; window.__parts.applyPart(H,'Lips','Pillowy',1); H.S.eyeX = {...H.S.eyeX,limbal:.9}; await H.apply(); window.__hum.set&&0; });
  await p.evaluate(() => new Promise(r => window.__body.commit(r))); await p.waitForTimeout(500);
  await p.reload(); await p.waitForFunction(() => window.__parts,null,{timeout:90000}); await p.waitForTimeout(3500);
  const kept = await p.evaluate(() => ({lips:window.__hum.S.parts.Lips,eye2:window.__hum.S.eyeX.eye2,limbal:window.__hum.S.eyeX.limbal}));
  ok(kept.lips && kept.lips.v === 'Pillowy' && kept.eye2 === '#3d6fa8' && kept.limbal === .9,'part looks and eye options survive a reload');
  ok(errs.length === 0,'no page errors'+(errs.length?': '+errs[0]:''));
  console.log(pass+' checks passed'); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
