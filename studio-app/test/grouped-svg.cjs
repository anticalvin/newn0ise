'use strict';
/* Start node studio-app/test/serve.cjs first. Set STUDIO_URL, CHROME and
   PLAYWRIGHT_MODULE as in integration.cjs. Exercises actual downloaded files. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {readFile} = require('node:fs/promises');
const assert = require('node:assert/strict');

const url = process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const diamond = (id,fill,x) => ({id,type:'path',name:id,fill,x,closed:true,
  points:[[0,-28,0,0],[36,0,0,0],[0,28,0,0],[-36,0,0,0]]});
const fixture = {format:'n0ise-studio',version:2,name:'Two inks',ratio:'custom',size:[160,96],
  layers:[diamond('front','#e91d37',12),diamond('back','#175687',-12)]};
const input = file => ({name:'two-inks.n0studio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
async function download(page,format) {
  await page.locator('#export').click();
  const wait = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button',{name:'Download '+format,exact:true}).click();
  if (format==='SVG') { const confirm=page.getByRole('button',{name:'Download flattened SVG',exact:true}); if (await confirm.isVisible()) await confirm.click(); }
  return readFile(await (await wait).path());
}
async function inspect(page,svg,png) {
  return page.evaluate(async ([xml,raster]) => {
    const parsed = new DOMParser().parseFromString(xml,'image/svg+xml');
    const sample = async src => {
      const im = new Image(); im.src=src; await im.decode();
      const cv=document.createElement('canvas'); cv.width=im.width; cv.height=im.height;
      const g=cv.getContext('2d'); g.drawImage(im,0,0);
      return [[80,48],[50,48],[110,48],[8,8]].map(([x,y]) => [...g.getImageData(x,y,1,1).data]);
    };
    return {paths:parsed.querySelectorAll('path').length,images:parsed.querySelectorAll('image').length,
      svg:await sample('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)),
      png:await sample('data:image/png;base64,'+raster)};
  },[svg.toString('utf8'),png.toString('base64')]);
}

(async () => {
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true});
    await page.goto(url); await page.waitForFunction(() => !!window.n0iseStudio);
    await page.locator('#launchFile').setInputFiles(input(fixture));
    await page.locator('[data-action="front:select"]').click();
    await page.locator('[data-action="back:select"]').click({modifiers:['Shift']});
    await page.getByRole('button',{name:'Group selected layers',exact:true}).click();
    // Range keyboard events exercise the inspector, rather than touching document state.
    await page.locator('#opacity').focus(); await page.keyboard.press('Home');
    for(let i=0;i<5;i++) await page.keyboard.press('PageUp');
    let doc=await page.evaluate(() => window.n0iseStudio.project());
    const group=doc.layers.find(l=>l.type==='group'); assert.ok(group.opacity>0 && group.opacity<100,'partial group opacity');
    const check=async () => inspect(page,await download(page,'SVG'),await download(page,'PNG'));
    const normal=await check();
    assert.deepEqual([normal.paths,normal.images],[2,0],'grouping two editable paths must not flatten the SVG');
    assert.deepEqual(normal.svg,normal.png,'back/front order, overlap opacity, transparency match the PNG');
    assert.deepEqual(normal.svg[0],normal.svg[2],'the front ink wins at the overlap');
    assert.ok(normal.svg[0][0]>normal.svg[0][2] && normal.svg[1][0]<normal.svg[1][2]);
    const reopen=async d=>{
      await page.locator('#openFile').setInputFiles(input(d));
      await page.waitForFunction(n=>window.n0iseStudio.project().name===n,d.name);
    };
    const inactive=diamond('later','#ff0000',0); Object.assign(inactive,{start:2,dur:1,blend:'destination-out'});
    await reopen({...doc,name:'Hidden backing',layers:[{...group,id:'hidden',visible:false}, {...inactive,id:'hidden-erase',group:'hidden',start:0},inactive,...doc.layers]});
    const hidden=await check();
    assert.deepEqual([hidden.paths,hidden.images],[2,0],'hidden/inactive erasers cannot flatten visible vectors');
    assert.deepEqual(hidden.svg,normal.svg);
    await reopen({...doc,name:'Visible eraser',layers:[{...inactive,start:0},...doc.layers]});
    const erase=await check(); assert.deepEqual([erase.paths,erase.images],[0,1],'backdrop erasing explicitly flattens');
    assert.deepEqual(erase.svg,erase.png);
    console.log('PASS: visible Group and Download actions; 2 paths/0 images; order, group alpha and hidden/time filtering match PNG; true erase uses 1 image.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
