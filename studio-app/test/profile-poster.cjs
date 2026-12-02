'use strict';
/* Profile the 1080 x 1920 poster: preview and export frame times, heap, and what a heavier graph costs.
   node studio-app/test/profile-poster.cjs [--out file.json]      Desktop Chromium, plus the same page with the CPU throttled 4x and 6x
   (a stand-in for a phone: it is NOT a measurement on a phone). */
const {chromium} = require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const URL = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const stats = a => { const s = [...a].sort((x,y) => x-y); return {n:s.length,mean:+(s.reduce((x,y) => x+y,0)/s.length).toFixed(1),p50:+s[Math.floor(s.length/2)].toFixed(1),p95:+s[Math.floor(s.length*.95)].toFixed(1),max:+s[s.length-1].toFixed(1)}; };

async function measure(throttle) {
  const browser = await chromium.launch({args:['--enable-precise-memory-info']});
  const ctx = await browser.newContext({viewport:{width:1280,height:800}}), page = await ctx.newPage();
  await page.goto(URL); await page.locator('#launcher').waitFor(); await page.locator('#launchPoster').click(); await page.waitForTimeout(2500);
  if (throttle > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle}); }
  const out = await page.evaluate(async () => {
    const {R,canvas,doc} = window.n0iseMotion, g = doc.layers.find(l => l.type === 'procgraph'), P = StudioProc;
    const wait = () => new Promise(r => requestAnimationFrame(() => r()));
    const bench = async (n,exact) => { const ts = []; R.setExact(exact); for (let i = 0; i < n; i++) { doc.time = (i%30)/30*2; const t0 = performance.now(); R.draw(canvas,doc,null,1); ts.push(performance.now()-t0); if (i%5 === 4) await wait(); } R.setExact(false); return ts; };
    const mem = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null;
    const res = {canvas:[canvas.width,canvas.height],heapStartMB:mem()};
    const levels = [];
    /* the oscillator moves the blend each frame; heavier graphs add Blur nodes after the Composite (cost grows with preview resolution) */
    for (const [label,blurs,r] of [['poster as shipped',0,480],['+2 blur nodes',2,480],['+4 blur nodes',4,480],['+8 blur nodes',8,480],['as shipped at 720 px',0,720],['+4 blur nodes at 720 px',4,720]]) {
      const base = JSON.parse(JSON.stringify(g.graph)); const gr = g.graph; gr.res = r;
      const out = gr.nodes.find(n => n.id === 'output'), feed = gr.edges.find(e => e.to === 'output'); let prev = feed.from;
      for (let i = 0; i < blurs; i++) { const b = P.createNode('blur',out.x-40*(blurs-i),300); b.params.radius = 6; gr.nodes.push(b); gr.edges = gr.edges.filter(e => !(e.to === 'output' && e.in === 'input')); P.connect(gr,prev,b.id,'input'); prev = b.id; }
      if (blurs) P.connect(gr,prev,'output','input');
      await bench(4,false);                                    /* warm up caches and JIT */
      const ts = await bench(40,false), st = window.n0iseStudio.proc(g.id);
      levels.push({label,previewSize:st.size,frames:ts,exactSize:null});
      g.graph = P.normalize(JSON.parse(JSON.stringify(base))); g.graph.res = 480;
    }
    const exact = await bench(6,true), st = window.n0iseStudio.proc(g.id);
    res.levels = levels; res.exact = {frames:exact,size:st.size,mode:st.mode}; res.heapEndMB = mem(); res.heapNote = performance.memory ? 'performance.memory.usedJSHeapSize (Chromium only)' : 'not available';
    return res;
  });
  await browser.close();
  const rows = out.levels.map(l => ({case:l.label,preview:l.previewSize.join('x'),...stats(l.frames)}));
  return {throttle,canvas:out.canvas,rows,exact:{size:out.exact.size,...stats(out.exact.frames.slice(1))},heapStartMB:out.heapStartMB,heapEndMB:out.heapEndMB,heapNote:out.heapNote};
}
(async () => {
  const all = []; for (const t of [1,4,6]) all.push(await measure(t));
  for (const r of all) {
    console.log(`\nCPU throttle ${r.throttle}x   canvas ${r.canvas.join('x')}   heap ${r.heapStartMB} -> ${r.heapEndMB} MB (${r.heapNote})`);
    console.log('  frame ms (R.draw of the whole 1080x1920 composition, graph re-evaluated every frame because the Oscillator moves)');
    for (const x of r.rows) console.log(`  ${x.case.padEnd(26)} eval ${x.preview.padEnd(8)} mean ${String(x.mean).padStart(7)}  p50 ${String(x.p50).padStart(7)}  p95 ${String(x.p95).padStart(7)}  max ${String(x.max).padStart(7)}`);
    console.log(`  still export (document size ${r.exact.size.join('x')})  mean ${r.exact.mean}  p95 ${r.exact.p95}  max ${r.exact.max}`);
  }
  const i = process.argv.indexOf('--out'); if (i > 0) require('node:fs').writeFileSync(process.argv[i+1],JSON.stringify(all,null,1));
})().catch(e => { console.error(e.message); process.exit(1); });
