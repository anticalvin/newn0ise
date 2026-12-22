'use strict';
/* Run studio-app/test/serve.cjs first. Set SIGIL_URL=/3d.html on that origin,
   CHROME and PLAYWRIGHT_MODULE as needed. npm ci provides the pinned Three modules;
   SIGIL_THREE_ROOT can point at the same installed version. This is Chromium, not iOS Safari. */
const {chromium,devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {readFile,mkdir} = require('node:fs/promises');
const {join,resolve,sep} = require('node:path');
const {existsSync} = require('node:fs');
const assert = require('node:assert/strict');
const url = process.env.SIGIL_URL || 'http://127.0.0.1:8791/3d.html';
const out = process.env.SIGIL_ARTIFACTS;
const three = resolve(process.env.SIGIL_THREE_ROOT || join(__dirname,'..','node_modules','three'));
const cdnPrefix = '/npm/three@0.187.0/';

async function scenario(browser,name,width,height,touch){
  const context = await browser.newContext({...touch ? devices['iPhone 13'] : {},viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'});
  try {
    if(existsSync(three))await context.route('https://cdn.jsdelivr.net'+cdnPrefix+'**',route=>{
      const part = new URL(route.request().url()).pathname.slice(cdnPrefix.length);
      const file = resolve(three,part);
      return file.startsWith(three+sep)&&existsSync(file) ? route.fulfill({path:file,contentType:'text/javascript'}) : route.continue();
    });
    /* a Mac Chrome offers the system share sheet for files; the download is the path this can check */
    await context.addInitScript(()=>{try{Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});}catch(e){}});
    const page = await context.newPage(); page.setDefaultTimeout(20000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const sigil = page.locator('#sgs'), panel = sigil.locator('.sg-panel'), scene = page.locator('#gl');
    const named=(name,scope=sigil)=>scope.getByRole('button',{name,exact:true});
    const press=button=>touch?button.tap():button.click();
    const waitFrame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const ship=async label=>{if(out)await page.screenshot({path:join(out,name+'-'+label+'.png')});};
    const stroke=()=>page.evaluate(()=>window.__sig.target().meta.sigil.strokes.map(s=>({colour:s.c,material:s.m})));
    const close=named('Close panel');
    async function hittable(control){
      await control.waitFor();
      assert.ok(await control.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),`${name}: ${await control.getAttribute('aria-label') || await control.textContent()} is hittable without scrolling`);
    }
    async function noPanelOverlap(){
      await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      const [stage,top,tray,dock]=await Promise.all([sigil,sigil.locator('.sg-top'),panel,sigil.locator('.sg-dock')].map(x=>x.boundingBox()));
      assert.ok(tray.y>=top.y+top.height-1 && tray.y+tray.height<=dock.y+1,`${name}: sheet fits between Sigil header and dock`);
      assert.ok(tray.x>=stage.x && tray.x+tray.width<=stage.x+stage.width+1,`${name}: sheet fits horizontally`);
      await hittable(close); await hittable(named('Leave the Sigil studio and go back to the scene editor'));
      const x=stage.x+stage.width*.39,y=stage.y+stage.height*.44;
      assert.ok(await scene.evaluate((el,[x,y])=>document.elementFromPoint(x,y)===el,[x,y]),`${name}: the canvas still takes input with the sheet open`);
    }
    await page.goto(url,{waitUntil:'domcontentloaded'});
    try { await page.locator('button[data-go=sigil]').waitFor(); }
    catch(error){ throw Error(`${name}: Sigil launcher unavailable (${await page.locator('#err').textContent() || 'no renderer status'}): ${error.message}`); }
    await press(page.locator('button[data-go=sigil]')); await sigil.waitFor();await waitFrame();
    assert.ok(await page.locator('#launch').evaluate(e=>e.hidden||e.inert),'the fading launcher can no longer intercept the first tap');
    assert.equal(await page.locator('.studiopage>.header').isVisible(),false,'3D header is replaced, not stacked');
    const r=await scene.boundingBox();
    assert.ok(Math.abs(r.width-width)<2&&Math.abs(r.height-height)<2,`${name}: Sigil owns the whole viewport`);
    for(const item of ['Draw','Erase','View','Material','Brush','Layers','More'])await hittable(named(item));
    await press(named('View'));assert.equal(await named('View').getAttribute('aria-pressed'),'true');
    await press(named('Draw'));assert.equal(await named('Draw').getAttribute('aria-pressed'),'true');
    const line=Array.from({length:11},(_,i)=>[Math.round(r.x+r.width*(.22+i*.045)),Math.round(r.y+r.height*.38+Math.sin(i*.65)*23)]);
    if(touch){
      const cdp=await context.newCDPSession(page);
      const send=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{x:pt[0],y:pt[1],id:1}]:[]});
      await send('touchStart',line[0]);for(const pt of line.slice(1))await send('touchMove',pt);await send('touchEnd');await cdp.detach();
    }else{
      await page.mouse.move(...line[0]);await page.mouse.down();for(const pt of line.slice(1))await page.mouse.move(...pt);await page.mouse.up();
    }
    await page.waitForFunction(()=>window.__sig.target().meta.sigil.strokes.length===1);
    const original=await stroke();assert.equal(original.length,1);assert.ok(await named('Undo',sigil.locator('.sg-top')).isEnabled());
    await press(named('Brush'));await noPanelOverlap();await ship('brush');
    await press(named('Ribbon',panel));
    await press(close);assert.equal(await panel.isVisible(),false);
    assert.equal(await sigil.getByRole('slider',{name:'Brush size'}).getAttribute('aria-valuenow'),'34');
    await press(named('Material'));await noPanelOverlap();
    await press(named('Colour #3fa7ff',panel));await press(named('Recolour last stroke',panel));
    const recoloured=await stroke();assert.equal(recoloured[0].colour,'#3fa7ff');assert.notEqual(original[0].colour,recoloured[0].colour);
    await hittable(close);await press(close);
    const undo=named('Undo',sigil.locator('.sg-top')), redo=named('Redo',sigil.locator('.sg-top'));
    await press(undo);assert.deepEqual(await stroke(),original);await press(redo);assert.deepEqual(await stroke(),recoloured);
    await ship('edited');
    await press(named('More'));await noPanelOverlap();
    const receiving=page.waitForEvent('download',{timeout:25000});
    await press(named('Save picture',panel));
    const download=await receiving, png=await readFile(await download.path());
    assert.match(download.suggestedFilename(),/\.png$/);assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.ok(png.readUInt32BE(16)>=160&&png.readUInt32BE(20)>=160&&png.length>500);
    assert.equal(await panel.isVisible(),false);
    await press(named('Leave the Sigil studio and go back to the scene editor'));
    assert.equal(await sigil.isVisible(),false);assert.equal(await page.locator('.studiopage>.header').isVisible(),true);
    assert.deepEqual(await stroke(),recoloured,'same editable stroke remains in the 3D scene');
    assert.deepEqual(errors,[]);
    console.log(`PASS ${name} ${width}×${height}: full-size Sigil, real stroke, brush and material edits, undo/redo, actual PNG, clean Scene handoff`);
  } finally { await context.close(); }
}
(async()=>{
  if(out)await mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{for(const data of [['portrait',390,844,true],['landscape',844,390,true],['desktop',1280,800,false]].filter(d=>!process.env.SIGIL_ONLY||d[0]===process.env.SIGIL_ONLY))await scenario(browser,...data);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
