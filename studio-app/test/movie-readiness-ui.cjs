// Real Chromium UI with controlled stalls at the storage/preparation boundary.
// The retry actually renders/downloads native video; no encoder/clock mocks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createServer}=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const root=process.env.N0ISE_ROOT||path.resolve(__dirname,'../..'),dest=fs.mkdtempSync(path.join(os.tmpdir(),'n0-movie-readiness-'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/studio-app.html',browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  try {
    const profile=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true}),p=await profile.newPage();
    const errors=[];p.on('pageerror',e=>{errors.push(String(e));console.log('PAGE ERROR:',String(e))});p.on('console',e=>{if(e.type()==='error')console.log('CONSOLE:',e.text())});p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});let downloads=0;p.on('download',()=>downloads++);
    await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);
    await p.locator('#launchRatio').selectOption('custom');await p.locator('#launchWidth').fill('96');await p.locator('#launchHeight').fill('64');await p.locator('#launchCreate').click();
    await p.locator('.nst-toggle').click();await p.locator('#nst-length').fill('1');await p.locator('#nst-length').press('Tab');
    await p.locator('[data-nst=animate]').click();await p.locator('[data-act=starter]').click();await p.locator('[data-act=done]').click();
    await p.evaluate(()=>{n0iseMotionUI.seek(.5);window.originalPrepare=n0iseMotion.R.prepare;window.readyCalls=0;n0iseMotion.R.prepare=()=>{window.readyCalls++;return new Promise(()=>{});}});
    const restored=()=>p.waitForFunction(()=>!document.querySelector('dialog[aria-labelledby=nst-recording-title]').open&&!document.querySelector('[data-nst=export]').disabled&&!document.querySelector('[data-nst=live-export]').disabled,null,{timeout:2000});
    for (const mode of ['cancel','close']) {
      await p.getByRole('button',{name:'Export video',exact:true}).click();
      await p.getByRole('heading',{name:'Rendering exact frames'}).waitFor();await p.waitForFunction(n=>window.readyCalls===n,mode==='cancel'?1:2);
      assert.equal(await p.locator('dialog[open] progress').getAttribute('value'),'0');
      assert.equal(await p.evaluate(()=>n0iseMotion.doc.time),.5);
      if(mode==='cancel')await p.getByRole('button',{name:'Cancel export',exact:true}).click();else await p.keyboard.press('Shift+T');
      await restored();assert.equal(downloads,0);assert.equal(await p.evaluate(()=>n0iseMotion.doc.time),.5);console.log(mode+' pending exact preparation restored with no download');
      if(mode==='close'){assert.equal(await p.locator('.nst-timeline').isVisible(),false);assert.equal(await p.evaluate(()=>document.activeElement.classList.contains('nst-toggle')),true);await p.locator('.nst-toggle').click();}
    }
    await p.evaluate(()=>{n0iseMotion.R.prepare=window.originalPrepare;delete window.originalPrepare;});
    const saved=p.waitForEvent('download',{timeout:30000});await p.getByRole('button',{name:'Export video',exact:true}).click();const output=path.join(dest,'retry.webm');await (await saved).saveAs(output);await restored();
    const proof=JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',output]));
    assert.equal(proof.streams[0].nb_read_frames,'30');assert.equal(+proof.format.duration,1);assert.equal(downloads,1);assert.equal(await p.evaluate(()=>n0iseMotion.doc.time),.5);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({cancelStalledPreparation:true,closeStalledPreparation:true,controlsRestored:true,noPartialDownloads:true,retryFrames:30,retrySeconds:1,retryBytes:fs.statSync(output).size,playhead:.5}));
    await profile.close();
    // Isolate the file-source readiness branch. A legacy layout missing its
    // source enters the actual Record live modal; hold its async lookup active.
    const context=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true}),q=await context.newPage();
    await q.goto(url);await q.waitForFunction(()=>!!window.n0iseMotion);
    await q.locator('#launchRatio').selectOption('custom');await q.locator('#launchWidth').fill('96');await q.locator('#launchHeight').fill('64');await q.locator('#launchCreate').click();
    await q.evaluate(()=>{n0iseMotion.add([StudioDocument.layer('video',{videoId:'missing-test',width:96,height:64,start:0,dur:1,srcDur:1,trim:0})]);window.n0iseMotionUI.getBlob=()=>{window.liveReadyStarted=true;return new Promise(()=>{});}});
    if(!await q.locator('.nst-timeline').isVisible())await q.locator('.nst-toggle').click();
    let liveDownloads=0;q.on('download',()=>liveDownloads++);
    await q.getByRole('button',{name:'Record live',exact:true}).click();await q.getByRole('heading',{name:'Recording live (real time)'}).waitFor();await q.waitForFunction(()=>window.liveReadyStarted);
    await q.getByRole('button',{name:'Cancel export',exact:true}).click();await q.waitForFunction(()=>!document.querySelector('dialog[aria-labelledby=nst-recording-title]').open&&!document.querySelector('[data-nst=live-export]').disabled,null,{timeout:2000});
    assert.equal(liveDownloads,0);assert.equal(await q.evaluate(()=>document.activeElement.dataset.nst),'live-export');
    console.log('Live readiness cancellation while source lookup never settles: modal closed, controls restored, no file.');
    await context.close();
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
