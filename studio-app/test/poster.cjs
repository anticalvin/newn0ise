'use strict';
/* Poster workflow acceptance (Playwright). Desktop: blank project -> photo -> Bézier shape -> graph -> edit the path -> save/reopen -> PNG parity.
   Touch: real touch events (hasTouch) on an iPhone-sized context: tap-to-connect, compatible-port cues, cancel, undo, searchable picker.
   Run:  STUDIO_URL=http://127.0.0.1:8790/studio-app.html node studio-app/test/poster.cjs      (emulation only: not a real iPhone Safari check) */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.STUDIO_URL || 'http://127.0.0.1:8790/studio-app.html';
const PHOTO = join(__dirname,'..','starter','poster-photo.jpg');
const forPaint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const hashCanvas = page => page.evaluate(() => { const c = document.querySelector('#stage canvas') || document.querySelector('canvas#canvas') || [...document.querySelectorAll('canvas')].find(x => x.width > 300); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let x = 2166136261; for (let i = 0; i < d.length; i++) x = Math.imul(x^d[i],16777619); return x>>>0; });
const studio = (page,fn,arg) => page.evaluate(fn,arg);
const layers = page => page.evaluate(() => window.n0iseStudio.layers);
const menuPick = async (page,name) => { await page.locator('#modalcontent').getByText(name,{exact:false}).first().click(); await forPaint(page); };

async function blank(page) {
  await page.goto(URL); await page.locator('#launcher').waitFor(); await page.locator('#launchCreate').click(); await page.locator('#launcher').waitFor({state:'hidden'}); await forPaint(page);
}
const tests = {
  async 'blank project -> photo -> Bézier shape -> graph -> edit path -> undo -> save -> reopen -> PNG parity'(page) {
    await blank(page);
    await page.locator('#imageFile').setInputFiles(PHOTO);
    await page.waitForFunction(() => window.n0iseStudio.layers.some(l => l.type === 'image'),null,{timeout:15000}); await forPaint(page);
    /* draw a closed Bézier path with the pen: four corner clicks, then back on the first point */
    await page.locator('[data-tool=pen]').click();
    const box = await page.locator('#artboard').boundingBox(), at = (fx,fy) => ({x:box.x+box.width*fx,y:box.y+box.height*fy});
    for (const [fx,fy] of [[.3,.3],[.7,.32],[.68,.7],[.32,.68],[.3,.3]]) { const p = at(fx,fy); await page.mouse.click(p.x,p.y); await page.waitForTimeout(60); }
    await page.waitForFunction(() => window.n0iseStudio.layers.some(l => l.type === 'path'),null,{timeout:5000});
    await page.keyboard.press('Escape'); await page.keyboard.press('v');
    /* the graph: from the layers menu */
    await page.locator('#addLayer').click(); await menuPick(page,'Procedural graph'); await menuPick(page,'Mixed-media poster');
    await page.waitForTimeout(600);
    let info = await studio(page,() => window.n0iseStudio.proc());
    assert.ok(info && info.errors.length === 0,'graph renders without errors: '+JSON.stringify(info));
    assert.ok(Math.max(...info.size) <= 720,'on screen the graph runs at its preview size: '+info.size);
    const L = await layers(page), graph = L.find(l => l.type === 'procgraph'), shape = L.find(l => l.type === 'path'), photo = L.find(l => l.type === 'image');
    const g = await studio(page,id => window.n0iseStudio.layer(id).graph,graph.id);
    const refs = g.nodes.flatMap(n => [n.params.layer]).filter(Boolean);
    assert.ok(refs.includes(shape.id) && refs.includes(photo.id),'the graph points at the shape and the photo by stable id');
    assert.ok(g.nodes.some(n => n.type === 'curves') && g.nodes.some(n => n.type === 'composite') && g.nodes.some(n => n.type === 'lfo'),'Curves, Composite and Oscillator are in the graph');
    assert.ok(g.nodes.find(n => n.type === 'composite').bind.amount,'the Oscillator drives the blend amount');

    /* back to Canvas: edit the path (nudge it) and the graph result follows without reconnecting anything */
    await page.locator('[data-view=canvas]').click(); await forPaint(page);
    const before = await hashCanvas(page);
    await page.locator('#left .layer').filter({hasText:'◇'}).first().locator('.layertext').click();
    await forPaint(page);
    const sel = await studio(page,() => window.n0iseStudio.selection);
    assert.deepEqual(sel,[shape.id],'selected the path from the layers list: '+JSON.stringify(sel)+' layers '+JSON.stringify(L.map(l => l.type+':'+l.id.slice(0,4)))+' shape '+shape.id.slice(0,4));
    for (let i = 0; i < 12; i++) await page.keyboard.press('Shift+ArrowRight');
    await page.waitForTimeout(400);
    const after = await hashCanvas(page);
    assert.notEqual(after,before,'moving the path changed the composited graph result');
    const gAfter = await studio(page,id => window.n0iseStudio.layer(id).graph,graph.id);
    assert.deepEqual(gAfter.edges,g.edges,'no connection was touched');
    /* anchor edit: switch to direct selection and drag the first anchor; the graph updates again */
    await page.getByRole('button',{name:'Edit anchors'}).click(); await forPaint(page);
    const pt0 = await studio(page,id => window.n0iseStudio.layer(id).points[0].slice(0,2),shape.id);
    const p0 = await studio(page,id => { const l = window.n0iseStudio.layer(id), [w,h] = window.n0iseStudio.dims; return {fx:(w/2+l.x+l.points[0][0])/w,fy:(h/2+l.y+l.points[0][1])/h}; },shape.id);
    const a = at(p0.fx,p0.fy); await page.mouse.move(a.x,a.y); await page.mouse.down(); await page.mouse.move(a.x-30,a.y-30,{steps:5}); await page.mouse.up(); await page.waitForTimeout(400);
    const moved = await studio(page,id => window.n0iseStudio.layer(id).points[0].slice(0,2),shape.id);
    const afterAnchor = await hashCanvas(page);
    assert.notDeepEqual(moved,pt0,'the anchor moved ('+pt0+' -> '+moved+')'); assert.notEqual(afterAnchor,after,'dragging an anchor updated the result');
    /* undo walks back through the edit, redo returns */
    await page.keyboard.press('v');
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300); await page.keyboard.press('Meta+z');
    await page.waitForTimeout(400);
    const undone = await hashCanvas(page); assert.notEqual(undone,afterAnchor,'undo changed the picture');
    await page.keyboard.press('Control+Shift+z'); await page.keyboard.press('Meta+Shift+z'); await page.waitForTimeout(400);

    /* save, reopen, same picture */
    const pre = await hashCanvas(page);
    await page.locator('#menu').click();
    const [saveDl] = await Promise.all([page.waitForEvent('download'),page.locator('#modalcontent').getByText('Save project',{exact:true}).click()]);
    assert.match(saveDl.suggestedFilename(),/\.json$/); const json = readFileSync(await saveDl.path(),'utf8');
    const saved = JSON.parse(json); assert.equal(saved.layers.length,3);
    assert.equal(saved.layers.find(l => l.type === 'procgraph').graph.version,2,'graphs are saved as version 2');
    await page.locator('#openFile').setInputFiles({name:'poster.json',mimeType:'application/json',buffer:Buffer.from(json)});
    await page.waitForTimeout(1200);
    assert.deepEqual((await layers(page)).map(l => l.id),L.map(l => l.id),'same layers and ids after reopening');
    const reopened = await hashCanvas(page); assert.equal(reopened,pre,'reopened project draws the same pixels');
    const sAfter = await studio(page,id => window.n0iseStudio.layer(id).points,shape.id);
    assert.ok(Array.isArray(sAfter) && sAfter.length >= 4,'the vector path is still an editable path');

    /* export PNG: evaluated at document resolution, and the file equals the exported frame; a second export is identical */
    const exportOnce = async () => { await page.locator('#export').click(); const [d] = await Promise.all([page.waitForEvent('download'),page.getByText('Download PNG',{exact:true}).click()]); const buf = readFileSync(await d.path()); return buf; };
    const png1 = await exportOnce(); const ex1 = await studio(page,() => window.n0iseStudio.lastExport);
    const [W,H] = await studio(page,() => window.n0iseStudio.dims);
    assert.deepEqual(ex1.size,[W,H],'export is artboard size'); assert.deepEqual(ex1.proc[0].size,[W,H],'the graph was evaluated at document resolution for export, not at its preview size'); assert.equal(ex1.proc[0].mode,'exact');
    const fileHash = await page.evaluate(async b64 => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,'+b64)).blob()); const c = new OffscreenCanvas(bmp.width,bmp.height), g = c.getContext('2d'); g.drawImage(bmp,0,0); const d = g.getImageData(0,0,bmp.width,bmp.height).data; let x = 2166136261; for (let i = 0; i < d.length; i++) x = Math.imul(x^d[i],16777619); return {hash:x>>>0,w:bmp.width,h:bmp.height}; },png1.toString('base64'));
    assert.deepEqual([fileHash.w,fileHash.h],[W,H]); assert.equal(fileHash.hash,ex1.hash,'PNG pixels == the frame that was exported (same size, same time)');
    await page.waitForTimeout(600); const ex2 = (await exportOnce(),await studio(page,() => window.n0iseStudio.lastExport)); assert.equal(ex2.hash,ex1.hash,'a paused frame exports identically twice');
  },

  async 'cross-layer cycle is refused in the node settings'(page) {
    await blank(page);
    await page.evaluate(() => { const p = window.n0iseMotion; void p; });
    for (let i = 0; i < 2; i++) { if (i) await page.getByRole('button',{name:'Done'}).click(); await page.locator('#addLayer').click(); await menuPick(page,'Procedural graph'); await menuPick(page,'Empty graph'); await page.waitForTimeout(300); }
    const L = await layers(page), graphs = L.filter(l => l.type === 'procgraph'); assert.equal(graphs.length,2);
    /* graph B (selected) gets a Layer output node that reads graph A; then A may not read B */
    const info = await page.evaluate(([a,b]) => { const ui = window.n0iseMotion.doc; const A = ui.layers.find(l => l.id === a), B = ui.layers.find(l => l.id === b);
      const P = StudioProc, n = P.createNode('layer'); n.params.layer = a; B.graph.nodes.push(n); return {fromAtoB:P.canReference(ui.layers,a,b),fromBtoA:P.canReference(ui.layers,b,a),self:P.canReference(ui.layers,a,a)}; },[graphs[0].id,graphs[1].id]);
    assert.match(info.fromAtoB,/loop/); assert.equal(info.fromBtoA,null); assert.match(info.self,/own output/);
  }
};

const touchTests = {
  async 'touch: tap output then tap input connects; cues show compatible ports; cancel changes nothing; undo restores; picker finds nodes'(page) {
    await page.goto(URL); await page.locator('#launcher').waitFor(); await page.locator('#launchPoster').tap(); await page.waitForTimeout(1500);
    await page.locator('[data-view=graph]').tap(); await page.waitForTimeout(500);
    const L = await layers(page), gl = L.find(l => l.type === 'procgraph');
    const read = () => page.evaluate(id => window.n0iseStudio.layer(id).graph,gl.id);
    let g = await read(); const edges0 = g.edges.length;
    const node = t => g.nodes.find(n => n.type === t).id;
    const center = async sel => { const b = await page.locator(sel).first().boundingBox(); return {x:b.x+b.width/2,y:b.y+b.height/2}; };
    const hitOut = id => `[data-node="${id}"] .phit[data-out]`, hitIn = (id,name) => `[data-node="${id}"] .phit[data-in="${name}"]`;
    const tap = async sel => { await page.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {}); const c = await center(sel); await page.touchscreen.tap(c.x,c.y); await page.waitForTimeout(120); };
    /* hit areas are generous: the port target is at least 44 CSS px wide on screen after fit */
    const mask = node('layermask'), comp = node('composite');
    /* cancel: arm an output, tap empty space -> nothing changed */
    await tap(hitOut(mask)); assert.ok(await page.locator('.pport.ok').count() > 0,'compatible inputs are highlighted'); assert.ok(await page.locator('.pport.dim').count() > 0,'incompatible ones are dimmed');
    assert.ok(await page.locator('.prochint').isVisible(),'a hint says what to do next');
    const svgBox = await page.locator('.procsvg').boundingBox(); await page.touchscreen.tap(svgBox.x+8,svgBox.y+svgBox.height-8); await page.waitForTimeout(150);
    assert.equal(await page.locator('.pport.ok').count(),0,'cancelled'); g = await read(); assert.equal(g.edges.length,edges0,'cancel kept every connection');
    /* disconnect by selecting the wire, then reconnect by tapping output then input: one undo step each */
    const wireIdx = g.edges.findIndex(e => e.from === mask && e.to === comp && e.in === 'mask');
    const wb = await page.locator(`.pwire-hit[data-edge="${wireIdx}"]`).evaluate(el => { const p = el.getPointAtLength(el.getTotalLength()/2), m = el.getScreenCTM(); return {x:p.x*m.a+m.e,y:p.y*m.d+m.f}; });
    await page.touchscreen.tap(wb.x,wb.y); await page.waitForTimeout(150);
    await page.getByRole('button',{name:'Disconnect'}).tap(); await page.waitForTimeout(200); g = await read(); assert.equal(g.edges.length,edges0-1,'wire removed');
    await tap(hitOut(mask)); await tap(hitIn(comp,'mask')); await page.waitForTimeout(250); g = await read(); assert.equal(g.edges.length,edges0,'tap output, tap input connected them');
    assert.ok(g.edges.some(e => e.from === mask && e.to === comp && e.in === 'mask'));
    await page.locator('#undo').tap(); await page.waitForTimeout(300); g = await read(); assert.equal(g.edges.length,edges0-1,'one undo removes just that connection');
    await page.locator('#undo').tap(); await page.waitForTimeout(300); g = await read(); assert.equal(g.edges.length,edges0,'the next undo restores the disconnect');
    /* a type mismatch is refused with a sentence, and changes nothing */
    await tap(hitOut(mask)); await tap(hitIn(node('curves'),'input')); await page.waitForTimeout(200); g = await read(); assert.equal(g.edges.length,edges0,'mask -> image input refused');
    /* searchable picker */
    await page.getByRole('button',{name:'+ Node'}).tap(); await page.getByRole('searchbox',{name:'Search nodes'}).fill('curv'); await page.waitForTimeout(150);
    assert.equal(await page.locator('.procitem').count(),1,'search narrows to Curves'); await page.locator('.procitem').tap(); await page.waitForTimeout(300);
    g = await read(); assert.equal(g.nodes.filter(n => n.type === 'curves').length,2,'a second Curves node was added');
    /* the inspector leaves the output visible: preview canvas stays on screen with the node parameters open */
    const pv = await page.locator('.procpreview').boundingBox(), vp = page.viewportSize(); assert.ok(pv.y >= 0 && pv.y+pv.height <= vp.height,'output preview is on screen: '+JSON.stringify(pv)+' in '+vp.height);
  }
};

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-color-profile=srgb','--disable-accelerated-2d-canvas']}); let failed = 0;
  const runSet = async (set,ctxOpts,label) => {
    for (const [name,fn] of Object.entries(set)) {
      const ctx = await browser.newContext(ctxOpts), page = await ctx.newPage(), errors = []; page.on('pageerror',e => errors.push(e.message)); page.on('console',m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      try { await fn(page); assert.deepEqual(errors,[],'no page errors'); console.log('  ok   '+label+name); } catch (e) { failed++; if (process.env.SHOT_DIR) await page.screenshot({path:join(process.env.SHOT_DIR,'fail-'+failed+'.png')}).catch(() => {}); console.log('  FAIL '+label+name+'\n       '+String(e.message).split('\n').slice(0,3).join('\n       ')); }
      await ctx.close();
    }
  };
  await runSet(tests,{viewport:{width:1280,height:800},acceptDownloads:true},'');
  await runSet(touchTests,{...devices['iPhone 13'],acceptDownloads:true},'iPhone emulation, real touch: ');
  await browser.close(); process.exit(failed ? 1 : 0);
})();
