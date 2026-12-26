'use strict';
/* Phone fixes that must stay fixed, at 360 and 412 wide. Serve the site first (node studio-app/test/serve.cjs 8791). */
const assert = require('node:assert/strict'), {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.N0_BASE || 'http://127.0.0.1:8791/', shots = process.env.OUT;
(async () => {
  const b = await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']});
  try { for (const width of [360,412]) {
    const c = await b.newContext({viewport:{width,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:1}), errors = []; await c.addInitScript(() => { try { sessionStorage.setItem('n0-device','mobile'); } catch { /* the sandboxed sketch frame has no storage */ } });
    const open = async page => { const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror',e => errors.push(e.message)); await p.goto(base+page); await p.waitForTimeout(2000); return p; };
    const tap = (p,t) => p.getByText(t,{exact:true}).filter({visible:true}).last().tap(), shot = (p,n) => shots && p.screenshot({path:`${shots}/fix-${n}-${width}.png`});
    const height = (p,sel) => p.evaluate(s => Math.min(...[...document.querySelectorAll(s)].filter(e => e.offsetParent).map(e => Math.round(Math.min(e.offsetHeight,e.offsetWidth)))),sel);

    let p = await open('effects.html');
    /* the very first touch in the panel must work: it used to rebuild the panel under the finger */
    await tap(p,'Edit'); await p.waitForTimeout(500); const r0 = p.locator('.ir input[type=range]:visible').first(), was = await r0.inputValue(); await r0.evaluate(e => { window.first = e; e.scrollIntoView({block:'center'}); }); await p.waitForTimeout(200);
    { const q = await r0.boundingBox(); await p.touchscreen.tap(q.x+q.width*.85,q.y+q.height/2); await p.waitForTimeout(500); assert(await p.evaluate(() => window.first.isConnected),'the slider survives the first touch'); assert.notEqual(await r0.inputValue(),was,'and moves'); }
    await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(2000); if (await p.evaluate(() => document.body.dataset.dt !== 'layers')) await tap(p,'Edit'); await p.waitForTimeout(500);
    { const f = p.locator('.ir .v:visible').first(); await f.evaluate(e => e.scrollIntoView({block:'center'})); await p.waitForTimeout(200); await f.tap(); await p.waitForTimeout(400); await p.keyboard.type('21'); await p.keyboard.press('Enter'); assert.equal(parseFloat(await f.inputValue()),21,'the first number typed is kept'); }
    for (const t of ['Edit','Hardware','Colour','Fuse']) { await tap(p,t); await p.waitForTimeout(600); assert.equal(await p.evaluate(() => document.querySelector('#dock').scrollTop),0,t+' opens at the top'); if (t === 'Hardware') { assert(await height(p,'.fx-groups .chip') >= 44); await shot(p,'hardware'); } }
    await tap(p,'Edit'); await p.waitForTimeout(500); await shot(p,'edit');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#dock input,#dock select,.fxi-b')].filter(e => e.offsetParent && !e.getAttribute('aria-label') && !e.labels?.length && !e.placeholder).map(e => e.outerHTML.slice(0,90))),[],'every control has a name');
    assert(await p.evaluate(() => [...document.querySelectorAll('.ir .v')].filter(e => e.offsetParent).every(e => parseFloat(getComputedStyle(e).fontSize) >= 16 && e.scrollWidth <= e.clientWidth+1)),'values are 16px and fit');
    const strip = await p.evaluate(() => { const s = document.querySelector('#strip'), d = document.querySelector('#dock').getBoundingClientRect(), add = s.querySelector('[aria-label="Add effect"]').getBoundingClientRect(); return {n:s.querySelectorAll('.ly').length,h:s.offsetHeight,dock:d.height,add:add.right}; });
    assert(strip.n >= 3 && strip.h < 100 && strip.h < strip.dock*.35 && strip.add <= width,'the effect strip is one row with + in reach '+JSON.stringify(strip));
    /* hold, then drag the last effect to the front */
    const names = () => p.evaluate(() => [...document.querySelectorAll('#strip .ly span')].map(e => e.textContent)), before = await names(), cdp = await c.newCDPSession(p);
    await p.evaluate(() => { document.querySelector('#strip').scrollLeft = 0; }); await p.waitForTimeout(100); const box = async i => (await p.locator('#strip .ly').nth(i).boundingBox()), a1 = await box(1), a0 = await box(0), y = a1.y+a1.height/2, touch = (type,x) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type === 'touchEnd' ? [] : [{x,y}]});
    await touch('touchStart',a1.x+40); await p.waitForTimeout(450); for (let i = 1; i <= 8; i++) { await touch('touchMove',a1.x+40+(a0.x-20-a1.x)*i/8); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(500);
    assert.deepEqual(await names(),[before[1],before[0],...before.slice(2)],'hold and drag reorders');
    const v = p.locator('.ir .v:visible').first(); await v.evaluate(e => e.scrollIntoView({block:'center'})); await p.waitForTimeout(200); await v.tap(); await p.waitForTimeout(700); assert.equal(await v.evaluate(e => { const r = e.getBoundingClientRect(); const d = document.querySelector('#dock').getBoundingClientRect(), s = document.querySelector('#strip').getBoundingClientRect(); return document.activeElement !== e ? 'lost focus to '+document.activeElement?.className : r.top >= s.bottom-1 && r.bottom <= d.bottom ? 'ok' : JSON.stringify([r.top,r.bottom,s.bottom,d.bottom,innerHeight]); }),'ok','a field being typed in stays in view'); await p.close();

    p = await open('library.html'); assert(await height(p,'.nlib-tabs button,.nlib-bar input') >= 44); await shot(p,'library'); await p.close();

    p = await open('studio-app.html'); await tap(p,'Create'); await p.waitForTimeout(600); const g = await p.evaluate(() => { const e = document.querySelector('.top a.brand'), r = e.getBoundingClientRect(), hits = [...document.querySelectorAll('.top button')].filter(x => x.offsetParent).some(x => { const q = x.getBoundingClientRect(); return q.width && q.left < r.right-1 && q.right > r.left+1 && q.top < r.bottom && q.bottom > r.top; }); return {w:r.width,h:r.height,left:r.left,bg:getComputedStyle(e).backgroundColor,hits}; });
    assert(g.w >= 44 && g.h >= 44 && g.left >= 0 && !g.hits && g.bg !== 'rgba(0, 0, 0, 0)',JSON.stringify(g)); await shot(p,'studio');
    await tap(p,'Adjust'); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#adjTray button')].map(b => b.textContent)),['Add layer','Done'],'with no layers, Adjust offers the way on'); await tap(p,'Done');
    await p.evaluate(async () => { const L = StudioDocument.layer; await n0iseStudio.open({...StudioDocument.create('portrait'),layers:[L('text',{id:'words',name:'Text',text:'hello'}),L('shape',{id:'dot',shape:'ellipse',width:300,height:300,fill:'#4c7dff'}),L('background',{id:'paper',fill:'#1b1c1e'})]}); document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
    for (const pick of [[],['words']]) { await p.evaluate(i => n0iseStudio.select(i),pick); await tap(p,'Layers'); await p.waitForTimeout(500); const q = await p.evaluate(() => ({bin:document.querySelector('#layerBin').offsetHeight,list:document.querySelector('#layerlist').offsetHeight,add:document.querySelector('#addLayer').offsetHeight})); assert(q.bin <= 60 && q.list > q.bin && q.add >= 44,'the list gets the room, not the bin '+JSON.stringify(q)); await p.locator('#closeLayers').tap(); await p.waitForTimeout(300); }
    await tap(p,'Timeline'); await p.waitForTimeout(500); assert(await height(p,'.nst-actions button') >= 44);
    { const q = await p.evaluate(() => { const r = [...document.querySelectorAll('.nst-actions button')].filter(b => b.offsetParent).map(b => { const x = b.getBoundingClientRect(); return Math.round(x.top+x.height/2); }), c = document.querySelector('[data-nst=close]').getBoundingClientRect(); return {spread:Math.max(...r)-Math.min(...r),right:c.right}; }); assert(q.spread <= 2 && q.right <= width,'timeline buttons line up and Close is in view '+JSON.stringify(q)); } await shot(p,'timeline');
    await p.locator('[data-nst=close]').tap(); await p.waitForTimeout(400); assert(await p.evaluate(() => document.getElementById('nst-timeline').hidden),'the timeline closes');
    await tap(p,'Export'); await p.waitForTimeout(400); assert.equal(await p.locator('.exportmenu>button').first().textContent(),'Download PNG'); assert(await height(p,'.exportmenu button') >= 44); await p.close();

    p = await open('lab.html'); for (const mode of ['Sketch','Vector']) { await tap(p,mode); await p.waitForTimeout(900); const q = await p.evaluate(() => { const r = [...document.querySelectorAll('#lab .widebar button')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()); return {rows:new Set(r.map(x => Math.round((x.top+x.height/2)/12))).size,right:Math.max(...r.map(x => x.right)),n:r.length,over:r.some((x,i) => r.some((y,j) => j > i && x.left < y.right-1 && y.left < x.right-1))}; }); assert(q.rows === 1 && q.right <= width && !q.over && q.n >= 5,mode+' '+JSON.stringify(q)); await shot(p,'lab-'+mode); } await p.close();
    assert.deepEqual(errors,[]); await c.close(); console.log(width+' ok');
  } } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
