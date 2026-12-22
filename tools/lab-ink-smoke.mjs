// Run with CHROME=/path/to/chromium node tools/lab-ink-smoke.mjs.
import assert from 'node:assert/strict';
import {copyFile,mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {launch} from './cdp.mjs';

const example = fileURLToPath(new URL('../examples/lab/tideline.n0vector.json',import.meta.url));
const dir = await mkdtemp(join(tmpdir(),'lab-print-'));
const file = join(dir,'tideline.n0vector.json');
await copyFile(example,file);
const q = JSON.stringify;
const paths = svg => (svg.match(/<path /g)||[]).length;
const stem = svg => svg.match(/^<svg[^>]+>/)[0];
let composite;
try {
  for (const [width,height,mobile] of [[1440,920,false],[390,844,true],[844,390,true]]) {
    const b = await launch({width,height,mobile});
    try {
      const state = () => b.eval("n0vector.run({cmd:'getVectorDocument'})");
      async function press(selector) {
        const rect = await b.eval(`(async()=>{const el=document.querySelector(${q(selector)});el.scrollIntoView({block:'center',inline:'nearest'});
          await new Promise(requestAnimationFrame);const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
          return {x,y,hit:el.contains(document.elementFromPoint(x,y))}})()`);
        assert.ok(rect.hit,'Touchable: '+selector);
        if (!mobile) { await b.click(rect.x,rect.y); return; }
        await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x,y:rect.y}]});
        await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      async function download(selector,name) {
        const dest = join(dir,name);
        await rm(dest,{force:true});
        await press(selector);
        for(let i=0;i<40;i++){
          if((await readdir(dir)).includes(name)) return readFile(dest,'utf8');
          await b.sleep(100);
        }
        assert.fail('Download did not arrive: '+name);
      }
      await b.send('Network.enable');
      await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*','*fonts.googleapis.com*','*fonts.gstatic.com*']});
      if(mobile) await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
      await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
      assert.ok(await b.open('/lab.html',"!!window.n0vector"));
      await press('#modeVector');
      const before = await state();
      await press('[data-vector-drawer=export]');
      await press('#vector-open');
      const {root} = await b.send('DOM.getDocument'), {nodeId} = await b.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#vector-file'});
      await b.send('DOM.setFileInputFiles',{files:[file],nodeId});
      for(let i=0;i<40 && (await state()).generator !== 'contour';i++)await b.sleep(100);
      assert.equal((await state()).parameters.count,61);
      const current = await download('#vector-svg','contour.svg');
      assert.equal(paths(current),61);
      assert.match(stem(current),/width="960" height="1200"/);
      const primary = await download('#vector-svg-primary','contour-primary-ink.svg');
      const accent = await download('#vector-svg-accent','contour-accent-ink.svg');
      assert.equal(paths(primary),53); assert.equal(paths(accent),8);
      assert.equal(stem(primary),stem(current)); assert.equal(stem(accent),stem(current));
      assert.doesNotMatch(primary,/#ff7650|<image/);
      assert.doesNotMatch(accent,/#f2ead4|<image/);
      assert.ok((await b.eval("document.documentElement.scrollWidth <= innerWidth")));
      if(mobile) assert.ok(await b.eval("[...document.querySelectorAll('.vector-plates button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)"));
      if(composite) assert.equal(current,composite);
      else composite = current;
      await press('[data-vector-drawer=params]');
      assert.equal(await b.eval("document.querySelector('#vector-size-host select').value"),'custom');
      await press('#vector-undo');
      assert.deepEqual(await state(),before);
      assert.equal(await b.eval("document.querySelector('#vector-size-host select').value"),'code');
      await press('#vector-redo');
      assert.equal((await state()).generator,'contour');
      assert.equal(await b.eval("document.querySelector('#vector-size-host select').value"),'custom');
      console.log(`PASS ${width}×${height}: editable reopen, actual three SVG downloads, matching frame, undo and redo.`);
    } finally { await b.close(); }
  }
} finally { await rm(dir,{recursive:true,force:true}); }
