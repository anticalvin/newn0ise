// Real p5 (the exact pinned CDN asset), native Lab canvas controls and PNG downloads.
// P5_JS=/path/to/p5-1.11.11.min.js CHROME=/path/to/chrome PLAYWRIGHT_MODULE=/path/to/playwright node tools/lab-static-p5-smoke.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.env.LAB_ROOT?resolve(process.env.LAB_ROOT):resolve(dirname(fileURLToPath(import.meta.url)),'..'),dir=await mkdtemp(join(tmpdir(),'lab-static-p5-'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const p5=await readFile(process.env.P5_JS);
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;const f=resolve(root,'.'+pathname);assert.ok(f.startsWith(root+'/'));res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');res.end(await readFile(f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const phone of [false,true]){
  const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1363,height:936},hasTouch:phone,isMobile:phone,acceptDownloads:true});
  await context.route('**/*',async route=>{const target=route.request().url();if(target.startsWith(url+'/'))return route.continue();if(target==='https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.11/p5.min.js')return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:p5});return route.abort();});
  const page=await context.newPage();
  await page.goto(url+'/lab.html');
  await page.locator('[data-drawer=params]').click();const select=page.locator('#canvas-size-host').getByLabel('Canvas shape');await select.selectOption('9:16');
  const editor=page.locator('.cm-content[aria-label="p5 sketch code"], #code:not([hidden])');
  if(!await editor.isVisible()) await page.locator(phone?'#labPlay [data-lm=code]':'#src-toggle').click();
  const run=async(code,w,h,name)=>{
   if(phone && !await editor.isVisible())await page.locator('#labPlay [data-lm=code]').click();
   await editor.fill(code);await page.locator('#run').click();
   const c=page.frameLocator('#preview').locator('canvas');
   await c.waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('LIVE'));
   const d=await c.evaluate(c=>[c.width,c.height]);assert.deepEqual(d,[w,h],name+' canvas dimensions');
   if(phone)await page.locator('#labPlay [data-lm=play]').click();
   if(!await page.locator('#export').isVisible())await page.locator('[data-drawer=export]').click();
   const dl=page.waitForEvent('download');await page.locator('#export').click();const file=join(dir,(phone?'phone-':'desktop-')+name+'.png');await (await dl).saveAs(file);
   // Decode the actual downloaded file, not screenshot or UI claims. Pillow proves all pixels.
   const p=JSON.parse(execFileSync('python',['-c','from PIL import Image; import sys,json; i=Image.open(sys.argv[1]).convert("RGBA"); print(json.dumps({"size":i.size,"pixels":[i.getpixel((0,0)),i.getpixel((i.width//2,i.height//2)),i.getpixel((i.width-1,i.height-1))],"alpha":i.getchannel("A").getextrema()}))',file],{encoding:'utf8'}));
   assert.deepEqual(p.size,[w,h]);console.log((phone?'phone':'desktop'),name,p);return p;
  };
  const red=[190,30,45,255],blue=[12,23,38,255];
  const before=await run('function setup(){createCanvas(600,360);background(190,30,45);noLoop();}',394,700,'static-setup');
  assert.deepEqual(before.pixels,[red,red,red]);assert.deepEqual(before.alpha,[255,255]);
  const responsive=await run('function setup(){createCanvas(600,360);background(12,23,38);noStroke();fill(190,30,45);rect(width/2,height/2,width/2,height/2);noLoop();}',394,700,'responsive-setup');
  assert.deepEqual(responsive.pixels,[blue,red,red]);assert.deepEqual(responsive.alpha,[255,255]);
  const defaultCanvas=await run('function setup(){background(190,30,45);noLoop();}',394,700,'default-canvas');
  assert.deepEqual(defaultCanvas.pixels,[red,red,red]);
  const resized=await run('function setup(){createCanvas(600,360);resizeCanvas(200,100);background(190,30,45);noLoop();}',394,700,'setup-resize');
  assert.deepEqual(resized.pixels,[red,red,red]);
  const webgl=await run('function setup(){createCanvas(600,360,WEBGL);background(190,30,45);noLoop();}',394,700,'webgl');
  assert.deepEqual(webgl.pixels,[red,red,red]);
  const draw=await run('function setup(){createCanvas(600,360);}function draw(){background(190,30,45);noLoop();}',394,700,'one-draw');
  assert.deepEqual(draw.pixels,[red,red,red]);
  if(!await select.isVisible())await page.locator('[data-drawer=params]').click();
  await select.selectOption('code');
  const native=await run('function setup(){createCanvas(600,360);background(190,30,45);noLoop();}',600,360,'sketch-size');
  assert.deepEqual(native.pixels,[red,red,red]);
  await context.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
