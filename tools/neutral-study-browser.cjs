'use strict';
// Actual bundled optional study page browser regression; no CDN, account,
// live app, existing project storage or external network use.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});
const close=()=>new Promise(r=>server.close(r));
const state=p=>p.evaluate(()=>window.__neutralStudy.status());
async function ready(p){await p.waitForFunction(()=>window.__neutralStudy?.status().renderedFrames>0&&window.__neutralStudy.status().triangles>0,null,{timeout:30000});}
async function frozenFrames(p){const old=(await state(p)).renderedFrames;await p.waitForFunction(n=>window.__neutralStudy.status().renderedFrames>n,old,{timeout:30000});}
async function screenshot(p,filename){const out=process.env.N0_STUDY_EVIDENCE;if(out)await p.screenshot({path:path.join(out,filename),fullPage:true});}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const downloads=fs.mkdtempSync(path.join(os.tmpdir(),'neutral-study-browser-'));
  try{
    if(process.env.N0_STUDY_EVIDENCE)fs.mkdirSync(process.env.N0_STUDY_EVIDENCE,{recursive:true});
    for(const mobile of [false,true]){
      const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1320,height:900},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
      const errors=[],network=[];await ctx.route('https://**/*',r=>{network.push(r.request().url());return r.abort();});
      await ctx.addInitScript(()=>{localStorage.setItem('story-fixture','keep');sessionStorage.setItem('character-fixture','keep');});
      const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
      await p.goto(base+'/neutral-study.html',{waitUntil:'domcontentloaded'});await ready(p);
      const click=async s=>mobile?p.locator(s).tap():p.locator(s).click();
      const seek=async t=>{const frame=(await state(p)).renderedFrames;await p.locator('#time').fill(String(t));await p.waitForFunction(({t,frame})=>window.__neutralStudy.status().time_ms===t&&window.__neutralStudy.status().renderedFrames>frame,{t,frame});};
      const initial=await state(p);assert.equal(initial.kind,'phone');assert.equal(initial.keyCount,27);assert.equal(initial.time_ms,0);assert.ok(initial.renderer&&initial.sourceUnchanged&&initial.triangles>0);assert.ok(initial.peak[0].error_m<.005);
      const size=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,play:document.querySelector('#play').getBoundingClientRect().bottom,h:innerHeight}));assert.ok(size.sw<=size.w+1);if(mobile)assert.ok(size.play<=size.h,'mobile play control below fold '+JSON.stringify(size));
      const canvas=p.locator('#viewport canvas'),low=await canvas.screenshot();await seek(650);const raised=await canvas.screenshot(),raisedState=await state(p);assert.notDeepEqual(low,raised);assert.notDeepEqual(initial.prop,raisedState.prop);
      await click('[data-view="right"]');await p.waitForFunction(()=>window.__neutralStudy.status().view==='right');await screenshot(p,mobile?'mobile-phone-side.png':'desktop-phone-side.png');
      await click('[data-view="hero"]');await seek(0);assert.deepEqual((await state(p)).prop,initial.prop);assert.deepEqual(await canvas.screenshot(),low);
      await seek(650);await click('#grip-focus');assert.match(await p.locator('#view-name').textContent(),/GRIP MACRO/);await screenshot(p,mobile?'mobile-grip.png':'desktop-grip.png');
      await click('#frame-all');await click('#play');await p.waitForFunction(()=>window.__neutralStudy.status().time_ms>670);await click('#play');const paused=(await state(p)).time_ms;await p.waitForTimeout(130);assert.equal((await state(p)).time_ms,paused);
      await p.locator('#rate').selectOption('.5');await click('#loop');await seek(1760);await click('#play');await p.waitForFunction(()=>window.__neutralStudy.status().time_ms<500&&window.__neutralStudy.status().playing);await click('#play');await click('#loop');await p.locator('#rate').selectOption('1');
      await seek(650);const before=(await state(p)).prop.position_m[0];await p.locator('#px').fill(String(before*1000+22));await click('#write-key');const bad=await state(p);assert.equal(bad.keyCount,27);assert.ok(bad.contacts[0].error_m>.02&&!bad.contacts[0].withinTolerance);assert.ok(bad.sourceUnchanged);assert.match(await p.locator('#notice').textContent(),/Key written/);
      await click('#undo');assert.ok((await state(p)).contacts[0].withinTolerance);assert.equal((await state(p)).prop.position_m[0],before);
      await click('#redo');assert.ok(!(await state(p)).contacts[0].withinTolerance);await click('#undo');
      await p.locator('#bone').selectOption('upperarm01.R');const beforeBone=(await state(p)).pose['upperarm01.R'];
      await p.locator('#bx').fill(String(Number(await p.locator('#bx').inputValue())+9));await click('#write-key');assert.notDeepEqual((await state(p)).pose['upperarm01.R'],beforeBone);assert.ok(!(await state(p)).contacts[0].withinTolerance);await click('#undo');assert.deepEqual((await state(p)).pose['upperarm01.R'],beforeBone);
      await click('#markers');assert.equal(await p.locator('#markers').getAttribute('aria-pressed'),'false');await click('#markers');
      await seek(651);await click('#write-key');assert.equal((await state(p)).keyCount,28);await click('#delete-key');assert.equal((await state(p)).keyCount,27);
      await seek(650);await click('#next-key');assert.ok((await state(p)).time_ms>650);await click('#previous-key');assert.equal((await state(p)).time_ms,650);
      const downloadEvent=p.waitForEvent('download');await click('#export');const dl=await downloadEvent,f=path.join(downloads,(mobile?'mobile':'desktop')+'.json');await dl.saveAs(f);const exported=JSON.parse(fs.readFileSync(f));assert.equal(exported.schema,'n0ise.neutral-prop-study.v1');assert.equal(exported.prop.kind,'phone');assert.equal(exported.keys.length,27);
      await p.locator('#file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"schema":"bad"}')});await p.waitForFunction(()=>document.querySelector('#notice').textContent.startsWith('Import rejected'));assert.equal((await state(p)).kind,'phone');assert.equal((await state(p)).time_ms,650);
      const wrong={...exported,prop:{...exported.prop,id:'wrong-asset-v1'}};await p.locator('#file').setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wrong))});await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('identity does not match'));assert.deepEqual((await state(p)).prop,raisedState.prop);
      await click('[data-kind="camera"]');await seek(650);const camera=await state(p);assert.equal(camera.kind,'camera');assert.ok(camera.triangles>0&&camera.sourceUnchanged&&camera.peak[0].withinTolerance);assert.notDeepEqual(await canvas.screenshot(),raised);await screenshot(p,mobile?'mobile-camera.png':'desktop-camera.png');
      await click('[data-kind="parcel"]');await seek(650);const parcel=await state(p);assert.equal(parcel.kind,'parcel');assert.ok(parcel.triangles>0&&parcel.peak[0].withinTolerance&&parcel.sourceUnchanged);await screenshot(p,mobile?'mobile-parcel.png':'desktop-parcel.png');
      await p.locator('#file').setInputFiles(f);await p.waitForFunction(()=>window.__neutralStudy.status().kind==='phone'&&document.querySelector('#notice').textContent.startsWith('Imported editable'));await seek(650);assert.deepEqual((await state(p)).prop,raisedState.prop);assert.ok((await state(p)).sourceUnchanged);
      assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('story-fixture'),sessionStorage.getItem('character-fixture'),localStorage.length,sessionStorage.length]),['keep','keep',1,1]);
      assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.ok(await p.evaluate(()=>performance.getEntriesByType('resource').every(r=>r.name.startsWith(location.origin)||r.name.startsWith('blob:'))));console.log(`${mobile?'mobile touch':'desktop'}: real renderer, absolute reverse frame equality, 3 neutral props, key/pose edit/undo/redo/remove, speed/loop, export/import and source/storage isolation passed`);
      await ctx.close();
    }
  }finally{await browser.close();fs.rmSync(downloads,{recursive:true,force:true});await close();}
})().catch(async e=>{console.error(e);await close();process.exitCode=1;});
