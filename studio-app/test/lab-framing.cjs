'use strict';
// Start: node studio-app/test/serve.cjs 8791. Then: node studio-app/test/lab-framing.cjs.
// CHROME, PLAYWRIGHT_MODULE and BASE follow the other browser tests in this directory.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const base = process.env.BASE || 'http://127.0.0.1:8791/';

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const [name,look,ratio,w,h,viewport,touch] of [
      ['Seven petals','rose','4:5',560,700,{width:1440,height:900},false],
      ['Contour Lens','contour','16:9',700,394,{width:390,height:844},true]
    ]) {
      const opts = {viewport,hasTouch:touch,isMobile:touch,acceptDownloads:true,serviceWorkers:'block'};
      const newContext = async () => {
        const ctx = await browser.newContext(opts);
        await ctx.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
        return ctx;
      };
      const ctx = await newContext(), lab = await ctx.newPage();
      const press = l => touch ? l.tap() : l.click();
      const download = async (page,locator) => {
        const [d] = await Promise.all([page.waitForEvent('download'),press(locator)]);
        assert.equal(await d.failure(),null);
        return {name:d.suggestedFilename(),body:await readFile(await d.path(),'utf8')};
      };
      const fromStudio = async (page,label) => {
        await press(page.locator('#export'));
        return download(page,page.getByText(label,{exact:true}).filter({visible:true}).first());
      };
      await lab.goto(base+'lab.html');
      await press(lab.locator('#modeVector'));
      await press(lab.getByRole('button',{name,exact:true}));
      await press(lab.locator('[data-vector-drawer="params"]'));
      await lab.getByRole('combobox',{name:'Canvas shape'}).selectOption(ratio);
      await press(lab.locator('.vector-ink summary'));
      await press(lab.locator('.ink-toggle'));
      await press(lab.locator('[data-vector-drawer="export"]'));
      const direct = (await download(lab,lab.locator('#vector-svg'))).body;
      const native = JSON.parse((await download(lab,lab.locator('#vector-save'))).body);
      assert.equal(native.definition.style.twoInk,true);
      assert.deepEqual([native.frame.ratio,native.frame.flip],[ratio,false]);
      const [studio] = await Promise.all([ctx.waitForEvent('page'),press(lab.locator('#vector-studio'))]);
      await studio.waitForFunction(() => document.querySelector('#docname')?.value && !document.querySelector('#launcher').open);
      const output = (await fromStudio(studio,'Download SVG')).body;
      const project = await fromStudio(studio,'Save editable project');
      const saved = JSON.parse(project.body);
      assert.deepEqual(saved.size,[w,h],name+' Studio artboard dimensions');
      assert.equal(saved.layers.length,1);
      assert.equal(saved.layers[0].type,'procedure');
      assert.deepEqual(saved.layers[0].definition,native.definition);
      const fresh = await newContext(), reopened = await fresh.newPage();
      await reopened.goto(base+'studio-app.html');
      const [picker] = await Promise.all([reopened.waitForEvent('filechooser'),press(reopened.locator('#launchUpload'))]);
      await picker.setFiles({name:project.name,mimeType:'application/json',buffer:Buffer.from(project.body)});
      await reopened.waitForFunction(() => !document.querySelector('#launcher').open && document.querySelector('#docname').value !== 'Untitled 01');
      const again = (await fromStudio(reopened,'Download SVG')).body;
      assert.equal(again===output,true,'Reopened project must reproduce the exact Studio SVG');
      // Match every path and its effective transform in output pixels. A correct SVG
      // header with either a stretched or merely centred, unscaled drawing must fail.
      const comparison = await reopened.evaluate(({direct,output}) => {
        function read(s) {
          const doc = new DOMParser().parseFromString(s,'image/svg+xml');
          if (doc.querySelector('parsererror')) throw Error('Malformed SVG');
          const el = document.importNode(doc.documentElement,true);
          const host = document.createElement('div');
          host.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none';
          host.append(el); document.body.append(host);
          const count = el.querySelectorAll('image').length, size = ['width','height'].map(k => +el.getAttribute(k));
          const paths = [...el.querySelectorAll('path')].map(p => {
            const m = p.getCTM();
            return [p.getAttribute('d'),p.getAttribute('stroke'),p.getAttribute('stroke-width'),p.getAttribute('stroke-opacity'),p.getAttribute('stroke-dasharray'),[m.a,m.b,m.c,m.d,m.e,m.f]];
          });
          host.remove(); return {size,count,paths};
        }
        const a = read(direct), b = read(output);
        return {size:[a.size,b.size],embedded:[a.count,b.count],counts:[a.paths.length,b.paths.length],
          inks:[...new Set(a.paths.map(p=>p[1]))].sort(),
          match:a.paths.length===b.paths.length && a.paths.every((p,i) => JSON.stringify(p.slice(0,5))===JSON.stringify(b.paths[i].slice(0,5)) && p[5].every((n,j)=>Math.abs(n-b.paths[i][5][j])<.001))};
      },{direct,output});
      assert.deepEqual(comparison.size,[[w,h],[w,h]]);
      assert.deepEqual(comparison.embedded,[0,0]);
      assert.deepEqual(comparison.counts,[native.definition.parameters.count,native.definition.parameters.count]);
      assert.equal(comparison.inks.length,2);
      assert.equal(comparison.match,true,'Path data, inks, stroke width and placement must match Lab at output resolution');
      console.log('PASS',name,w+'×'+h,comparison.counts[0]+' editable paths',comparison.inks.join(' + '),touch?'phone touch':'desktop','→ native Studio save → fresh reopen + matching SVG');
      await fresh.close(); await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
