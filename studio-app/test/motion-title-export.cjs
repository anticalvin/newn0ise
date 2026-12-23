// Browser acceptance. Serve the repo root and set STUDIO_URL, or use the built-in server.
// PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/motion-title-export.cjs
// Needs a real Chromium video encoder and ffmpeg. No mocked media, blobs or clock.
const assert = require('node:assert/strict'),fs = require('node:fs'),path = require('node:path'),os = require('node:os');
const {execFileSync} = require('node:child_process'),{createServer} = require('node:http');
const {chromium} = require(process.env.PW || 'playwright');
const width=Number(process.env.WIDTH||384),height=Number(process.env.HEIGHT||240);
const root=path.resolve(__dirname,'../..'), dest=process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(),'n0-motion-title-'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  const name=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if(!name.startsWith(root+path.sep) || !fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res)
});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok)); const url=process.env.STUDIO_URL || 'http://127.0.0.1:'+server.address().port+'/studio-app.html';
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  try {
    const profile=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true});
    const page=await profile.newPage(), errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url);await page.waitForFunction(()=>!!window.n0iseMotion);
    await page.locator('#launchRatio').selectOption('custom');await page.locator('#launchWidth').fill(String(width));await page.locator('#launchHeight').fill(String(height));await page.locator('#launchCreate').click();
    await page.locator('.nst-toggle').click();await page.locator('#nst-length').fill('2');await page.locator('#nst-length').press('Tab');await page.waitForFunction(()=>n0iseMotion.doc.duration===2);
    await page.locator('[data-nst=animate]').click();await page.locator('[data-act=starter]').click();
    const layer=await page.locator('[data-field=layer]').inputValue(); assert.ok(layer);
    await page.locator('[data-field=keys]').selectOption('1');await page.locator('[data-field=value]').fill('0');await page.locator('[data-act=write]').click();
    await page.locator('[data-act=done]').click();
    assert.equal(await page.locator('.nst-key-dot').count(),3);
    const saved=page.waitForEvent('download');await page.keyboard.press('Control+s');const file=await saved;
    assert.match(file.suggestedFilename(),/\.n0studio\.json$/);const project=path.join(dest,'Signal-study.n0studio.json');await file.saveAs(project);
    const native=JSON.parse(fs.readFileSync(project)), ttl=native.layers.find(l=>l.id===layer);
    assert.equal(ttl.text,'SIGNAL / 01');assert.deepEqual(ttl.opacityKeys,[{t:0,v:100},{t:1,v:0},{t:2,v:100}]);assert.ok(native.layers.some(l=>l.type==='procgraph'&&l.graph.nodes.length>=4));
    await profile.close();
    const fresh=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true});const p=await fresh.newPage();
    p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);
    const choose=p.waitForEvent('filechooser');await p.locator('#launchUpload').click();await (await choose).setFiles(project);
    await p.waitForFunction(id=>n0iseMotion.doc.layers.some(l=>l.id===id && l.opacityKeys?.length===3),layer);
    const reopened=await p.evaluate(id=>n0iseMotion.doc.layers.find(l=>l.id===id),layer);assert.deepEqual(reopened.opacityKeys,ttl.opacityKeys);assert.equal(reopened.type,'text');
    await p.locator('.nst-toggle').click();await p.locator('[data-nst=back]').click();
    // Start at the one-second key, then cancel a real recording before trying again.
    await p.locator('[data-nst=animate]').click();await p.locator('[data-field=keys]').selectOption('1');await p.locator('[data-act=done]').click();
    let canceledDownloads=0;const note=()=>{canceledDownloads++};p.on('download',note);
    await p.getByRole('button',{name:'Export video',exact:true}).click();
    await p.getByRole('heading',{name:'Rendering exact frames'}).waitFor();
    await p.waitForFunction(()=>{const v=document.querySelector('dialog[open] progress')?.value;return v>3&&v<30});
    assert.equal(await p.evaluate(()=>n0iseMotion.doc.time),1);
    await p.getByRole('button',{name:'Cancel export',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('[data-nst=export]').disabled);
    assert.equal(await p.evaluate(()=>n0iseMotion.doc.time),1);assert.equal(canceledDownloads,0);p.off('download',note);
    const video=p.waitForEvent('download',{timeout:180000});await p.getByRole('button',{name:'Export video',exact:true}).click();const movie=await video;
    const output=path.join(dest,'Signal-study'+path.extname(movie.suggestedFilename())); await movie.saveAs(output);
    // Decode the downloaded container, not the preview canvas. Measure title and background independently.
    const w=192,h=120, stride=w*h*3;
    const raw=execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-loglevel','error','-threads','1','-i',output,'-map','0:v:0','-vf','fps=6,scale=192:120','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:16e6});
    const count=raw.length/stride;assert.equal(count,12);
    const probe = JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',output]));
    const stream = probe.streams.find(s=>s.codec_type==='video');
    assert.equal(stream.nb_read_frames,'60');assert.equal(stream.width,width);assert.equal(stream.height,height);
    assert.equal(stream.avg_frame_rate,'30/1');assert.equal(+probe.format.duration,2);assert.equal(probe.streams.length,1);
    const decoded=execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-loglevel','error','-threads','1','-i',output,'-map','0:v:0','-vsync','0','-vf','scale=192:120','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:16e6});
    assert.equal(decoded.length/stride,60,'decode every frame without temporal resampling');
    const bright=[],bg=[];for(let f=0;f<count;f++){let ink=0,diff=0; for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const n=(y*w+x)*3, at=f*stride+n;
      if(y>h*.34 && y<h*.66 && raw[at]>158 && raw[at+1]>148 && raw[at+2]>115)ink++;
      if(y<h*.22)diff+=Math.abs(raw[at+1]-raw[n+1])
    } bright.push(ink); bg.push(diff/(w*Math.ceil(h*.22)))}
    assert.ok(Math.max(...bright)>80&&Math.min(...bright)<Math.max(...bright)*.3,'decoded title does not pulse: '+bright);
    assert.ok(Math.max(...bg)>5,'decoded procedural background did not move: '+bg);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({project:path.basename(project),movie:path.basename(output),bytes:fs.statSync(output).size,decodedFrames:decoded.length/stride, sampledFrames:count,brightRange:[Math.min(...bright),Math.max(...bright)],backgroundDifference:Math.max(...bg),reopenedEditableKeys:ttl.opacityKeys.length}));
    // Video/audio sources deliberately take the labelled wall-clock fallback;
    // selecting it must not be mistaken for deterministic frame export.
    await p.locator('#imageFile').setInputFiles(output);
    await p.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.type==='video'));
    if (!(await p.locator('.nst-timeline').isVisible())) await p.locator('.nst-toggle').click();
    await p.getByRole('button',{name:'Export video',exact:true}).click();
    await p.getByRole('heading',{name:'Recording live (real time)'}).waitFor();
    assert.match(await p.locator('.nst-record-description').textContent(),/File video may carry sound.*skip frames/);
    await p.getByRole('button',{name:'Cancel export',exact:true}).click();
    await p.waitForFunction(()=>!document.querySelector('[data-nst=export]').disabled);
    await fresh.close();
    if (width!==384 || height!==240) return;
    const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await phone.addInitScript(()=>{Object.defineProperty(window,'VideoEncoder',{value:undefined,configurable:true});});
    const touch=await phone.newPage();await touch.goto(url);await touch.waitForFunction(()=>!!window.n0iseMotion);
    const picker=touch.waitForEvent('filechooser');await touch.locator('#launchUpload').tap();await (await picker).setFiles(project);
    await touch.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.name==='Signal title'));
    await touch.locator('.nst-toggle').tap();await touch.locator('[data-nst=animate]').tap();
    await touch.locator('[data-field=keys]').selectOption('1');await touch.locator('[data-field=value]').fill('24');await touch.locator('[data-act=write]').tap();
    assert.equal(await touch.locator('[data-field=value]').inputValue(),'24');await touch.locator('[data-act=done]').tap();
    assert.equal(await touch.locator('.nst-key-dot').count(),3);
    const touchDownload=touch.waitForEvent('download',{timeout:180000});
    await touch.getByRole('button',{name:'Export video',exact:true}).tap();
    const touchPath=path.join(dest,'Touch-signal.webm');await (await touchDownload).saveAs(touchPath);
    const touchProbe=JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',touchPath]));
    assert.equal(touchProbe.streams[0].nb_read_frames,'60');assert.equal(+touchProbe.format.duration,2);
    assert.equal(touchProbe.streams[0].codec_name,'vp8');
    await phone.close();console.log('Touch: opened, edited 1s opacity key, exported 60 native WebP-derived VP8 frames without VideoEncoder.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
