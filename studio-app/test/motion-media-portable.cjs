// Run: PW=/path/to/playwright CHROME=/path/to/chrome node studio-app/test/motion-media-portable.cjs
// Requires FFmpeg for a real synthetic source. Saved files are reopened in clean contexts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createServer}=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'../..'),dest=process.env.OUT||fs.mkdtempSync(path.join(os.tmpdir(),'n0-motion-portable-'));
fs.mkdirSync(dest,{recursive:true});
const video=path.join(dest,'two-colors.webm'),wrong=path.join(dest,'wrong.webm'),sameSize=path.join(dest,'same-size.webm');
execFileSync(process.env.FFMPEG||'ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=red:s=160x90:r=12:d=1','-f','lavfi','-i','color=c=blue:s=160x90:r=12:d=1','-f','lavfi','-i','sine=frequency=440:duration=2','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0[v]','-map','[v]','-map','2:a','-c:a','libopus','-c:v','libvpx','-threads','1',video]);fs.writeFileSync(wrong,Buffer.from('not a video'));fs.writeFileSync(sameSize,Buffer.alloc(fs.statSync(video).size));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  const name=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if(!name.startsWith(root+path.sep)||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res)
});
const fields=page=>page.evaluate(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').map(({id,name,videoId,start,dur,trim,videoBytes,videoName})=>({id,name,videoId,start,dur,trim,videoBytes,videoName})));
const editing=layers=>layers.map(({videoId,...l})=>l);
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url=process.env.STUDIO_URL||'http://127.0.0.1:'+server.address().port+'/studio-app.html';
 const launch=()=>chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 let browser=await launch();
 try{
  const errors=[];const open=async phone=>{const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1260,height:820},...(phone?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}),acceptDownloads:true});const p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);return {context,p}};
  async function download(p,name){const event=p.waitForEvent('download');await p.keyboard.press('Control+s');const file=await event;assert.match(file.suggestedFilename(),/\.n0studio\.zip$/);await file.saveAs(name);}
  async function pick(p,file){const event=p.waitForEvent('filechooser');await p.locator('#launchUpload').click();await (await event).setFiles(file);await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').length===2);}
  async function pixels(p){
    // Wait for the real decoded source; then scrub each side of the split.
    await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').every(l=>n0iseMotion.R.media.has(l.videoId)));
    if(!await p.locator('#nst-timeline').isVisible())await p.locator('.nst-toggle').click();
    async function sample(t,channel){
      await p.evaluate(t=>n0iseMotionUI.seek(t),t);
      const ready=await p.waitForFunction(channel=>{const c=n0iseMotion.canvas,p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return p[channel]>180&&p[2-channel]<70&&p[3]===255?[...p]:false},channel);
      return ready.jsonValue();
    }
    return [await sample(.5,0),await sample(1.5,2)];
  }
  let {context,p}=await open(false);
  await p.locator('#launchRatio').selectOption('custom');await p.locator('#launchWidth').fill('384');await p.locator('#launchHeight').fill('240');await p.locator('#launchCreate').click();
  await p.locator('#imageFile').setInputFiles(video);await p.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.type==='video'));await p.locator('.nst-clip.nst-video').click({position:{x:10,y:10}});
  await p.evaluate(()=>n0iseMotionUI.seek(1));await p.locator('[data-nst=split]').click();await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').length===2);
  const initial=await fields(p);assert.equal(new Set(initial.map(l=>l.videoId)).size,1);assert.equal(initial[0].trim,1);assert.equal(initial[1].trim,0);
  const layout=path.join(dest,'legacy.n0studio.json');
  fs.writeFileSync(layout,await p.evaluate(()=>JSON.stringify(n0iseMotion.doc)));
  const archive=path.join(dest,'portable.n0studio.zip');await download(p,archive);
  const {zipRead}=await import('../../src/n0world-file.js'),files=await zipRead(fs.readFileSync(archive));
  const manifest=JSON.parse(Buffer.from(files['manifest.json']).toString());
  assert.equal(manifest.sources.length,1);assert.deepEqual(Buffer.from(files[manifest.sources[0].path]),fs.readFileSync(video));
  await context.close();
  ({context,p}=await open(false));await pick(p,archive);assert.deepEqual(editing(await fields(p)),editing(initial));assert.equal(new Set((await fields(p)).map(l=>l.videoId)).size,1);
  const desktop=await pixels(p);await context.close();
  ({context,p}=await open(true));await pick(p,archive);assert.deepEqual(editing(await fields(p)),editing(initial));const phone=await pixels(p);await context.close();
  ({context,p}=await open(false));await pick(p,layout);await p.locator('.nst-toggle').click();await p.waitForFunction(()=>document.querySelectorAll('.nst-clip.missing').length===2);
  assert.match(await p.locator('#nst-status').innerText(),/1 video source missing/i);
  let unexpectedDownloads=0;p.on('download',()=>unexpectedDownloads++);
  await p.keyboard.press('Control+s');
  await p.waitForFunction(()=>document.body.innerText.includes('Missing video source:'));
  assert.equal(unexpectedDownloads,0);
  await p.locator('#menubar [data-menu="File"]').click();
  await p.getByRole('menuitem',{name:'Save layout copy (no video files)…',exact:true}).click();
  const copyEvent=p.waitForEvent('download');
  await p.getByRole('menuitem',{name:'Download layout without video files',exact:true}).click();
  const copyDownload=await copyEvent;assert.match(copyDownload.suggestedFilename(),/layout\.n0studio\.json$/);
  const copyFile=path.join(dest,'explicit-layout.n0studio.json');await copyDownload.saveAs(copyFile);
  const copied=JSON.parse(fs.readFileSync(copyFile));assert.equal(copied.layers.filter(l=>l.type==='video').length,2);

  await p.getByRole('button',{name:'Reconnect media',exact:true}).click();const button=p.getByRole('button',{name:'Choose original video for two-colors.webm',exact:true});
  let choose=p.waitForEvent('filechooser');await button.click();await (await choose).setFiles(wrong);await p.waitForFunction(()=>document.querySelector('dialog[aria-label="Reconnect media"] [role=status]').textContent.includes('size differs'));
  assert.equal((await fields(p)).length,2);assert.equal(await p.locator('.nst-clip.missing').count(),2);
  choose=p.waitForEvent('filechooser');await button.click();await (await choose).setFiles(sameSize);
  await p.waitForFunction(()=>document.querySelector('dialog[aria-label="Reconnect media"] [role=status]').textContent.includes('not the original video'));
  assert.equal((await fields(p)).length,2);

  choose=p.waitForEvent('filechooser');await button.click();await (await choose).setFiles(video);
  await p.waitForFunction(()=>document.querySelector('dialog[aria-label="Reconnect media"] [role=status]').textContent.includes('Reconnected 2 clips'));
  await p.getByRole('button',{name:'Close reconnect media'}).click();assert.deepEqual(await fields(p),initial);
  const recovered=await pixels(p);const recoveredFile=path.join(dest,'recovered.n0studio.zip');await download(p,recoveredFile);
  await context.close();await browser.close();browser=await launch();
  ({context,p}=await open(false));
  await p.locator('#launchCreate').click();
  let picker=p.waitForEvent('filechooser');await p.locator('#menubar [data-menu="File"]').click();await p.getByRole('menuitem',{name:'Open project…',exact:true}).click();await (await picker).setFiles(archive);
  await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').length===2);assert.deepEqual(editing(await fields(p)),editing(initial));
  const menuOpened=await pixels(p);
  // Malformed archive must never replace the working document.
  const broken=path.join(dest,'broken.n0studio.zip');fs.writeFileSync(broken,fs.readFileSync(archive).subarray(0,40));
  const before=await fields(p);picker=p.waitForEvent('filechooser');await p.locator('#menubar [data-menu="File"]').click();await p.getByRole('menuitem',{name:'Open project…',exact:true}).click();await (await picker).setFiles(broken);
  await p.waitForFunction(()=>document.body.innerText.includes('Choose a Studio package saved by n0ise'));
  assert.deepEqual(await fields(p),before);console.log('File menu reopened package; rejected corrupt one without replacing it.');
  await context.close();
  const dropFile=async(p,selector,file)=>{
    const payload=await p.evaluateHandle(({name,bytes})=>{const transfer=new DataTransfer();transfer.items.add(new File([new Uint8Array(bytes)],name,{type:'application/zip'}));return transfer;},{name:path.basename(file),bytes:[...fs.readFileSync(file)]});
    await p.locator(selector).dispatchEvent('drop',{dataTransfer:payload});
    await payload.dispose();
    await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').length===2);
  };
  ({context,p}=await open(false));await dropFile(p,'#launchDrop',archive);const launcherDrop=await pixels(p);console.log('Launcher drop recovered the project.');await context.close();
  ({context,p}=await open(false));await p.locator('#launchCreate').click();await dropFile(p,'#stagebody',archive);const canvasDrop=await pixels(p);
  assert.deepEqual(editing(await fields(p)),editing(initial));
  const decodedAudio=JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-select_streams','a','-show_entries','stream=codec_name','-of','json',video]));
  assert.equal(decodedAudio.streams[0].codec_name,'opus');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({archiveBytes:fs.statSync(archive).size,sourceBytes:fs.statSync(video).size,uniqueSources:manifest.sources.length,clips:editing(initial),desktop,phone,recovered,menuOpened,launcherDrop,canvasDrop,sourceAudio:decodedAudio.streams[0].codec_name,recoveredBytes:fs.statSync(recoveredFile).size}));
  await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
