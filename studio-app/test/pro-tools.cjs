/* Pro tools in a real page, on a phone and on a desktop: panels, previews and undo, combining, curved text, tracing, finder and pins, export files.
   Run: npm run test:pro   (PLAYWRIGHT_MODULE and CHROME_CHANNEL pick the browser). Each half stops itself after 60 s. */
const assert = require('node:assert/strict'),{spawn} = require('node:child_process'),{join} = require('node:path'),fs = require('node:fs');
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), PORT = 8797, URL_ = `http://127.0.0.1:${PORT}/studio-app.html`;
const server = spawn(process.execPath,[join(__dirname,'serve.cjs'),String(PORT)],{stdio:'ignore'}); process.on('exit',() => server.kill());
const wait = ms => new Promise(r => setTimeout(r,ms));
async function open(browser,options) {
  const context = await browser.newContext(options), p = await context.newPage(); p.setDefaultTimeout(6000); p.errors = []; p.on('pageerror',e => p.errors.push(String(e)));
  await p.goto(URL_); await p.waitForFunction(() => window.n0iseStudio,null,{timeout:30000});
  await p.evaluate(async () => {
    const L = StudioDocument.layer, c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#f4efe6'; g.fillRect(0,0,200,200); g.fillStyle = '#e8503a'; g.beginPath(); g.arc(80,90,55,0,7); g.fill(); g.fillStyle = '#1d3557'; g.fillRect(100,100,70,70);
    await n0iseStudio.open({...StudioDocument.create('portrait'),layers:[L('text',{id:'words',name:'Text',text:'hello there',font:'sans-serif',fontSize:110,fill:'#ffffff',x:0,y:-420}),L('shape',{id:'star1',shape:'star',width:420,height:420,fill:'#ff5a3c',x:-120,y:80}),
      L('shape',{id:'dot1',shape:'ellipse',width:360,height:360,fill:'#4c7dff',x:120,y:160}),L('image',{id:'pic1',src:c.toDataURL(),width:300,height:300,x:200,y:-700}),L('background',{id:'paper',fill:'#1b1c1e'})]});
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
  });
  p.sel = async (...ids) => { await p.evaluate(i => n0iseStudio.select(i),ids); await wait(150); }; p.layer = id => p.evaluate(i => n0iseStudio.layer(i),id); p.count = () => p.evaluate(() => n0iseStudio.layers.length); p.run = (g,l) => p.evaluate(([g,l]) => { n0iseCommands.run(g,l); },[g,l]);
  p.picked = () => p.evaluate(() => n0iseStudio.layer(n0iseStudio.selection[0])); return p;
}
async function phone(browser) {
  const {defaultBrowserType,...iphone} = devices['iPhone 14'], p = await open(browser,{...iphone,deviceScaleFactor:1}), D = p.locator('#proDrawer'), tab = async t => { await D.getByRole('tab',{name:t,exact:true}).tap(); await wait(120); }, tap = t => D.getByRole('button',{name:t,exact:true}).first().tap(); void defaultBrowserType;
  await p.sel('star1'); await p.locator('.xhud [data-pro=shape]').tap(); await D.waitFor();
  /* the artwork stays visible above the drawer, and every control is big enough to hit */
  const stage = await p.evaluate(() => { const d = document.getElementById('proDrawer').getBoundingClientRect(); return d.top/innerHeight; }); assert(stage > .45,`the drawer covers too much (${stage})`);
  await D.getByRole('slider',{name:'Points'}).fill('8'); await wait(100); assert.equal((await p.layer('star1')).geo.sides,8);
  await tab('Fill'); await tap('Linear'); await wait(150); assert.equal((await p.layer('star1')).paint.kind,'linear');
  const bar = await D.locator('.prostopbar').boundingBox(); await p.mouse.click(bar.x+bar.width/2,bar.y+bar.height/2); await wait(120); assert.equal((await p.layer('star1')).paint.stops.length,3,'tapping the bar adds a stop');
  const small = await D.evaluate(d => [...d.querySelectorAll('button,summary')].filter(b => b.offsetParent && !b.closest('.proseg') && b.getBoundingClientRect().height < 40).map(b => b.textContent)); assert.deepEqual(small,[]);
  /* a preview changes nothing until Apply, and Apply is one undo step */
  const n = await p.count(); await tab('Repeat'); await wait(500); assert(await p.count() > n,'the preview is live'); await tap('Cancel'); await wait(150); assert.equal(await p.count(),n);
  await D.locator('summary').first().tap(); await wait(400); await tap('Apply'); await wait(200); assert(await p.count() > n); await p.run('Edit','Undo'); await wait(150); assert.equal(await p.count(),n,'one undo removes the copies');
  await p.sel('star1'); await tab('Repeat'); await wait(400); await p.sel('dot1'); await wait(200); assert.equal(await p.count(),n,'picking another layer drops the preview');
  /* pathfinder, with text turned into outlines inside the same step */
  await p.sel('star1','dot1'); await tab('Combine'); await tap('Minus front'); await wait(500); const cut = await p.picked(); assert.equal(cut.type,'path'); assert.equal(cut.fill,'#4c7dff'); await p.run('Edit','Undo'); await wait(150); assert.equal(await p.count(),n);
  await p.sel('words','dot1'); await wait(100); await tab('Combine'); await tap('Unite'); await wait(700); assert.equal((await p.picked()).type,'path'); await p.run('Edit','Undo'); await wait(150); assert.equal((await p.layer('words')).text,'hello there','undo brings the text back');
  await p.sel('words'); await tab('Curve'); await tap('Circle'); await wait(300); assert.equal((await p.layer('words')).flow.kind,'circle');
  await p.sel('pic1'); await tab('Trace'); await tap('Trace into shapes'); await wait(1200); const traced = await p.evaluate(() => n0iseStudio.project().layers.filter(l => /^Colour \d/.test(l.name)).map(l => l.fill)); assert.equal(traced.length,3,traced.join());
  await D.getByRole('button',{name:'Close',exact:true}).tap(); assert.equal(await D.count(),0);
  /* finder: search, pin, and the pin shows up in the quick row */
  await p.sel(); await p.locator('.xhud').getByRole('button',{name:'Search every tool'}).tap(); const F = p.locator('.profinder'); await F.getByRole('searchbox').fill('heart'); await F.getByRole('button',{name:'Pin Heart'}).tap(); await F.getByRole('button',{name:'Close'}).tap(); await wait(150);
  assert.equal(await p.locator('.xhud button',{hasText:'Heart'}).count(),1,'the pinned shape is in the quick row');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true); assert.deepEqual(p.errors,[]); await p.context().close(); console.log('phone ok');
}
async function desktop(browser) {
  const p = await open(browser,{viewport:{width:1440,height:900},acceptDownloads:true});
  await p.sel('star1','dot1'); await p.locator('#context [data-pro=arrange] summary').click(); await p.locator('#context [data-pro=arrange]').getByRole('button',{name:'Left',exact:true}).click(); await wait(150);
  const [a,b] = [await p.layer('star1'),await p.layer('dot1')]; assert(Math.abs((a.x-a.width/2)-(b.x-b.width/2)) < 12,'left edges line up');
  /* finder by keyboard draws a live shape */
  await p.sel(); await p.locator('body').press('/'); await p.keyboard.type('gear'); await wait(120); await p.keyboard.press('Enter'); await wait(150); const s = await p.locator('#stage').boundingBox(), x = s.x+s.width/2, y = s.y+s.height/2; await p.mouse.move(x-50,y-50); await p.mouse.down(); await p.mouse.move(x+50,y+50,{steps:4}); await p.mouse.up(); await wait(200); assert.equal((await p.picked()).shape,'gear');
  /* files really are what they say */
  await p.sel('star1'); for (const [label,type,test] of [['PNG','png',f => f.readUInt32BE(16) === 2160],['JPG','jpg',f => f.readUInt16BE(0) === 0xffd8],['WebP','webp',f => f.toString('latin1',8,12) === 'WEBP'],['PDF','pdf',f => f.toString('latin1',0,5) === '%PDF-' && /%%EOF$/.test(f.toString('latin1').trim())]]) {
    await p.run('File','Export a picture'); const M = p.locator('#modal'); await M.getByRole('button',{name:label,exact:true}).click(); await M.getByRole('button',{name:'2×',exact:true}).click(); const [d] = await Promise.all([p.waitForEvent('download'),M.getByRole('button',{name:'Download',exact:true}).click()]); const f = fs.readFileSync(await d.path()); assert(d.suggestedFilename().endsWith('@2x.'+type),d.suggestedFilename()); assert(test(f),label+' file is right');
  }
  const only = await p.evaluate(async () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); const r = await n0iseStudio.picture({type:'png',scale:1,what:'selection'}); return [r.width,r.height]; }); assert(only[0] < 460 && only[1] < 460,`a selection exports at its own size (${only})`);
  assert.deepEqual(p.errors,[]); await p.context().close(); console.log('desktop ok');
}
(async () => {
  for (let i = 0; i < 40; i++) { try { await fetch(URL_); break; } catch { await wait(100); } }
  for (const half of process.argv[2] ? [{phone,desktop}[process.argv[2]]] : [phone,desktop]) { const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || undefined}), stop = setTimeout(() => { console.error('too slow'); browser.close(); process.exitCode = 1; },60000); try { await half(browser); } catch (e) { console.error(half.name,e); process.exitCode = 1; } finally { clearTimeout(stop); await browser.close(); } }
  server.kill(); process.exit();
})();
