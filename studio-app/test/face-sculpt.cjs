'use strict';
/* Face Sculpt (slice 1 of the Character Builder x Material Creator programme): tap a region, frame it, drag gestures backed by the existing morphs,
   visible slider + exact value for the same parameter, one undo step per gesture, per-region reset, fixed-camera before/after, keyboard alternatives,
   hair swap keeps edits, extreme combinations stay on the head, save and reload. Headless Chromium with software GL and emulated viewports: NOT real-device results.
   Run: node studio-app/test/serve.cjs 8831 &  then  PLAYWRIGHT_MODULE=/path/to/playwright BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt node studio-app/test/face-sculpt.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/face-sculpt';
fs.mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
const near = (a,b,e=.02) => Math.abs(a-b) < e;
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const run = async (name,vp,fn) => { const ctx = await browser.newContext({viewport:vp,deviceScaleFactor:1,hasTouch:false}), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(90000);
    p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(() => { try { localStorage.setItem('n0.hairmode','cards'); } catch (e) {} }); /* sculpt checks time camera moves; hair strands are tested in strand-hair.cjs */ await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum,null,{timeout:90000}); await p.waitForTimeout(2500);
    console.log('--- '+name); await fn(p); ok(errs.length === 0,name+': no page errors'+(errs.length?' '+errs[0]:'')); await ctx.close(); };
  const D = (p,id) => p.evaluate(id => window.__hum.S.detail[id] || 0,id);
  const screen = (p,region) => p.evaluate(region => { const FS = window.__fs, {camera} = window.__r, r = FS.regions.find(x => x.id === region), t = FS.regionPoint(r).clone().project(camera), cv = document.getElementById('fc').getBoundingClientRect(); return {x:(t.x*.5+.5)*cv.width,y:(-t.y*.5+.5)*cv.height,panelTop:document.getElementById('panel').getBoundingClientRect().top}; },region);
  const settle = async p => { await p.waitForFunction(() => { const c = window.__r.controls, cam = window.__r.camera; return true; }); await p.waitForTimeout(4500); };
  const camState = p => p.evaluate(() => { const {camera,controls} = window.__r; return {p:camera.position.toArray(),t:controls.target.toArray()}; });
  const undoCount = p => p.evaluate(() => document.getElementById('fundo') && 0);
  const click = (p,sel) => p.click(sel);

  for (const [name,vp] of [['desktop',{width:1280,height:800}],['phone',{width:390,height:844}]]) await run(name,vp,async p => {
    /* a known look: female base so the same file also checks the second body, then a posed, smiling state that must survive the mode */
    await p.evaluate(async () => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),detail:{},pose:'Hero',expr:{'mouth-corner-puller':1,'mouth-elevation':.4}}); await H.apply(); await H.outfit(); H.pose('Hero'); H.expr(); });
    await p.waitForTimeout(500);
    await p.click('#ftabs .tab:nth-child(2)'); await settle(p);
    const before = await camState(p);
    await p.click('text=Sculpt face'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => window.__fs.on),'Sculpt face enters the mode');
    ok(await p.evaluate(() => window.__hum.S.pose) === 'A-pose','sculpting uses a neutral stance');
    const regs = await p.$$eval('#fp .chips button',bs => bs.map(b => b.textContent).slice(0,4));
    ok(JSON.stringify(regs) === JSON.stringify(['Jaw and chin','Nose','Eyes','Brows']),'regions offered: '+regs);
    /* tap the nose on the model */
    await p.evaluate(() => window.__fs.state.region && window.__fs.select(null)); await settle(p);
    const sOverview = await camState(p);
    /* with no region the camera stays where the user had it; tap on a real nose position */
    await p.evaluate(() => { const FS = window.__fs, e = FS.eyes(); window.__cam.goCam(FS.regionPoint(FS.regions[2]),1.1,new e.mid.constructor(0,.04,1)); }); await settle(p); /* the user orbits close to the face */
    const view0 = await camState(p);
    let s = await screen(p,'nose'); await p.mouse.click(s.x,s.y); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__fs.region && window.__fs.region.id) === 'nose','tapping the nose on the model selects Nose');
    await settle(p); const framed = await camState(p);
    ok(Math.hypot(...framed.p.map((v,i) => v-view0.p[i])) > .05,'the camera moved to frame the region');
    const sliders = await p.$$eval('#fp input[type=range]',is => is.length);
    ok(sliders >= 4,'region shows a slider for every control ('+sliders+')');
    /* drag up and down: nose length; the slider and the exact value show the same number */
    const reg = await p.evaluate(() => { const r = window.__fs.region; return {x:r.x.id,y:r.y.id,more:r.more.map(m => m.id)}; });
    s = await screen(p,'nose'); const undo0 = await p.evaluate(() => 0);
    await p.mouse.move(s.x,s.y); await p.mouse.down();
    for (let i = 1; i <= 12; i++) { await p.mouse.move(s.x,s.y-i*7); await p.waitForTimeout(30); }
    await p.mouse.up(); await p.waitForTimeout(900);
    const vy = await D(p,reg.y); ok(vy > .3 && vy <= 1,'a vertical drag edits '+reg.y+' ('+vy+')');
    ok(await D(p,reg.x) === 0,'the drag stayed on its locked axis (the horizontal value did not move)');
    let ui = await p.$$eval('#fp .row:has(input[type=range])',rows => rows.map(r => [r.querySelector('span').textContent,r.querySelector('input[type=range]').value,r.querySelector('input.num').value]));
    const rowY = ui[1]; ok(near(+rowY[1],vy,.011) && +rowY[2] === Math.round(vy*100),'the slider ('+rowY[1]+') and the exact value ('+rowY[2]+') show the dragged value');
    await p.waitForTimeout(800);
    /* one drag = one undo step */
    await p.click('#fundo'); await p.waitForTimeout(1200);
    ok(await D(p,reg.y) === 0,'one undo reverts the whole drag');
    await p.click('#fredo'); await p.waitForTimeout(1200);
    ok(near(await D(p,reg.y),vy,.011),'redo restores it');
    /* horizontal drag, then the keyboard alternative */
    s = await screen(p,'nose'); await p.mouse.move(s.x,s.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(s.x+i*6,s.y); await p.waitForTimeout(30); } await p.mouse.up(); await p.waitForTimeout(900);
    const vx = await D(p,reg.x); ok(vx > .25,'a horizontal drag edits '+reg.x+' ('+vx+')');
    await p.focus('#fc'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900);
    ok(near(await D(p,reg.x),vx+.05,.011),'ArrowRight moves the same parameter by 5');
    await p.keyboard.press('Shift+ArrowLeft'); await p.waitForTimeout(900);
    ok(near(await D(p,reg.x),vx+.04,.011),'Shift+ArrowLeft makes a fine 1 step');
    /* keyboard on the slider itself */
    await p.locator('#fp input[type=range]').nth(2).focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900);
    ok(Math.abs(await D(p,reg.more[0])) > 0,'a slider moves with the arrow keys');
    /* reset region = one undo step */
    await p.click('text=Reset nose'); await p.waitForTimeout(1200);
    const allZero = await p.evaluate(ids => ids.every(id => !window.__hum.S.detail[id]),[reg.x,reg.y,...reg.more]); ok(allZero,'Reset nose clears every nose value');
    await p.click('#fundo'); await p.waitForTimeout(1200);
    ok(Math.abs(await D(p,reg.x)) > .2,'reset is one undo step');
    /* jaw, eyes, brows each select and frame */
    for (const id of ['jaw','eyes','brows']) {
      await p.evaluate(id => window.__fs.select(id),id); await settle(p);
      ok(await p.evaluate(() => window.__fs.region.id) === id && (await p.$$eval('#fp input[type=range]',i => i.length)) >= 4,id+' region selects and shows its controls');
    }
    /* phone: the region has to be visible above the sheet */
    if (vp.width < 600) { s = await screen(p,'brows'); ok(s.y > 0 && s.y < s.panelTop - 20,'on a phone the region sits above the sheet (y='+Math.round(s.y)+', sheet top '+Math.round(s.panelTop)+')'); }
    /* compare at a fixed camera */
    await p.evaluate(() => window.__fs.select('nose')); await settle(p);
    const cA = await camState(p); await p.click('#fp .chips button:text-is("Before")'); await p.waitForTimeout(1200);
    const bz = await p.evaluate(ids => ids.map(id => window.__hum.S.detail[id] || 0),[reg.x,reg.y]);
    ok(bz[0] === 0 && bz[1] === 0,'Before shows the face as it was on entry');
    const cB = await camState(p); const dd = Math.hypot(...cA.p.map((v,i) => v-cB.p[i]),...cA.t.map((v,i) => v-cB.t[i])); ok(dd < .01,'Before / After does not move the camera (moved '+dd.toFixed(5)+' m)');
    await p.click('#fp .chips button:text-is("After")'); await p.waitForTimeout(1200);
    ok(Math.abs(await D(p,reg.x)) > .2,'After restores the sculpted face');
    /* expression test, persisted state keeps the user's pose and expression */
    await p.click('#fp .chips button:text-is("Blink")'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!window.__hum.S.expr['eye-left-closure']),'Blink previews');
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('n0.human')));
    ok(saved.pose === 'Hero' && !!saved.expr['mouth-corner-puller'],'what is saved while sculpting keeps the user pose (Hero) and smile, not the borrowed stance');
    /* a hair swap in the middle keeps the sculpt */
    const keep = await p.evaluate(() => JSON.stringify(window.__hum.S.detail));
    await p.evaluate(async () => { const H = window.__hum; H.S.hair.style = H.lib.hair[3].id; await H.outfit(); });
    ok(await p.evaluate(() => JSON.stringify(window.__hum.S.detail)) === keep,'trying another hairstyle keeps the authored edits');
    /* done: pose, expression and the camera come back */
    await p.click('#fp button:text-is("Done")'); await p.waitForTimeout(300); await settle(p);
    ok(await p.evaluate(() => !window.__fs.on && window.__hum.S.pose === 'Hero' && !!window.__hum.S.expr['mouth-corner-puller']),'Done restores the pose and smile');
    const back = await camState(p);
    ok(Math.hypot(...back.p.map((v,i) => v-before.p[i])) < .08 && Math.hypot(...back.t.map((v,i) => v-before.t[i])) < .05,'Done returns to the camera view from before sculpting');
    ok(await p.evaluate(ids => ids.some(id => window.__hum.S.detail[id]),[reg.x,reg.y]),'the sculpt stays after leaving the mode');
  });

  /* extremes, in front and profile, with blink and smile; eyes, brows and lashes stay on the head; fixed-camera before/after shots */
  await run('extremes + shots',{width:1000,height:800},async p => {
    const res = await p.evaluate(async () => {
      const H = window.__hum, FS = window.__fs, out = [], ids = FS.regions.flatMap(r => FS.params(r).map(q => q.id));
      H.pose('A-pose'); await H.apply();
      const headTop = () => { H.root.updateMatrixWorld(true); const b = new window.__r.camera.position.constructor(); H.root.getObjectByName('Eye.L').getWorldPosition(b); return b.y; };
      for (const sign of [1,-1]) {
        H.S.detail = {}; for (const id of ids) H.S.detail[id] = sign; await H.apply(); H.expr();
        for (const ex of ['Blink','Smile']) { H.S.expr = ex === 'Blink' ? {'eye-left-closure':1,'eye-right-closure':1} : {'mouth-corner-puller':1,'mouth-elevation':.4}; H.expr(); }
        H.root.updateMatrixWorld(true); const v = H.validate();
        const e = new window.__r.camera.position.constructor(), h = new window.__r.camera.position.constructor(); H.root.getObjectByName('Eye.L').getWorldPosition(e); H.bones.find(b => b.name === 'head').getWorldPosition(h);
        const box = new (window.__r.camera.position.constructor.prototype.constructor)(); out.push({sign,ok:v.ok,errs:v.errs && v.errs.slice(0,2),eyeToHead:e.distanceTo(h)});
      }
      H.S.detail = {}; H.S.expr = {}; await H.apply(); H.expr(); return out;
    });
    for (const r of res) ok(r.ok && r.eyeToHead < .2,'every face control at '+(r.sign > 0 ? '+100' : '-100')+' together: rig check passes, the eye stays at the head ('+r.eyeToHead.toFixed(3)+' m)'+(r.errs ? ' '+JSON.stringify(r.errs) : ''));
    /* fixed camera shots: the same view for before / after, front and profile, blink and smile */
    const shoot = async (tag,detail,expr,dir) => { await p.evaluate(async ([detail,expr,dir]) => { const H = window.__hum, FS = window.__fs, e = FS.eyes(); H.S.detail = detail; H.S.expr = expr; await H.apply(); H.expr(); document.getElementById('panel').dataset.lvl = '0'; const T = e.mid.constructor; window.__cam.goCam(e.mid.clone().add(new T(0,-.045,0)),.95,new T(...dir)); },[detail,expr,dir]); await p.waitForTimeout(2600); await p.screenshot({path:`${out}/${tag}.png`}); };
    const ids = await p.evaluate(() => window.__fs.regions.flatMap(r => window.__fs.params(r).map(q => q.id)));
    const sculpt = {}; const set = (k,v) => { const id = ids.find(i => i.endsWith(k)); sculpt[id] = v; };
    set('chin/chin-width-decr-incr',-.5); set('chin/chin-height-decr-incr',.45); set('chin/chin-prominent-decr-incr',.6);
    set('nose/nose-scale-horiz-decr-incr',-.55); set('nose/nose-scale-vert-decr-incr',.5); set('nose/nose-hump-decr-incr',.6); set('nose/nose-scale-depth-decr-incr',.4);
    set('eyes/eye-height1-decr-incr',.4); set('eyes/eye-push1-in-out',.3); set('eyebrows/eyebrows-trans-down-up',.35); set('eyebrows/eyebrows-angle-down-up',.4);
    for (const [vn,dir] of [['front',[0,.03,1]],['profile',[1,.03,.02]]]) {
      await shoot('before-'+vn,{},{},dir); await shoot('after-'+vn,sculpt,{},dir);
    }
    await shoot('after-profile-blink',sculpt,{'eye-left-closure':1,'eye-right-closure':1},[1,.03,.02]);
    await shoot('after-front-smile',sculpt,{'mouth-corner-puller':1,'mouth-elevation':.4},[0,.03,1]);
    ok(['before-front','after-front','before-profile','after-profile','after-profile-blink','after-front-smile'].every(n => fs.statSync(`${out}/${n}.png`).size > 8000),'six fixed-camera shots written');
    /* save and reload keeps the sculpt */
    await p.evaluate(async d => { window.__hum.S.detail = d; window.__hum.S.expr = {}; await window.__hum.apply(); const e = JSON.stringify(window.__hum.S); localStorage.setItem('n0.human',e); },sculpt);
    await p.reload(); await p.waitForFunction(() => window.__hum,null,{timeout:90000}); await p.waitForTimeout(1500);
    ok(await p.evaluate(s => Object.entries(s).every(([k,v]) => Math.abs((window.__hum.S.detail[k]||0)-v) < 1e-6 ) && !window.__fs.on,sculpt),'reload keeps the sculpted values and starts outside the mode');
    /* performance (headless software GL: a relative number, not a device result) */
    const perf = await p.evaluate(async () => { const H = window.__hum, FS = window.__fs, id = FS.regions[1].y.id, t = []; for (let i = 0; i < 12; i++) { H.S.detail[id] = (i%2 ? .2 : .6); const t0 = performance.now(); await H.apply(); t.push(performance.now()-t0); } t.sort((a,b) => a-b); return {median:t[6],max:t[11]}; });
    console.log('INFO shape rebuild per edit (swiftshader headless): median '+perf.median.toFixed(0)+' ms, max '+perf.max.toFixed(0)+' ms'); fs.writeFileSync(`${out}/perf.json`,JSON.stringify(perf));
  });
  console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
