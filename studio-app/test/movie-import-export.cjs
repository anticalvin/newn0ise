// Real file-backed clip: generated color sequence, split at one second via the
// timeline; exact silent export must retain the source offset of both clips.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createServer}=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'../..'),dest=fs.mkdtempSync(path.join(os.tmpdir(),'n0-clip-render-')),source=path.join(dest,'source.webm'),output=path.join(dest,'rendered.webm');
const ffmpeg=process.env.FFMPEG||'ffmpeg',ffprobe=process.env.FFPROBE||'ffprobe';
execFileSync(ffmpeg,['-nostdin','-loglevel','error','-y',...['red','green','blue','yellow'].flatMap(c=>['-f','lavfi','-i','color='+c+':size=128x96:rate=30:duration=0.5']),'-filter_complex','[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0','-c:v','libvpx','-threads','1','-pix_fmt','yuv420p',source]);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/studio-app.html',browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  try {
    const profile=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true});
    const page=await profile.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url);await page.waitForFunction(()=>!!window.n0iseMotion);
    await page.locator('#launchRatio').selectOption('custom');await page.locator('#launchWidth').fill('128');await page.locator('#launchHeight').fill('96');await page.locator('#launchCreate').click();
    await page.locator('#imageFile').setInputFiles(source);await page.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.type==='video'));
    await page.locator('#nst-length').fill('2');await page.locator('#nst-length').press('Tab');
    await page.evaluate(()=>n0iseMotionUI.seek(1));
    await page.getByRole('button',{name:'Split at playhead'}).click();
    const clips=await page.evaluate(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video').sort((a,b)=>a.start-b.start));
    assert.equal(clips.length,2);assert.equal(clips[0].videoId,clips[1].videoId);
    assert.equal(clips[0].dur,1);assert.equal(clips[1].trim,1);
    const native=await page.evaluate(()=>structuredClone(n0iseMotion.doc));
    const download=page.waitForEvent('download',{timeout:45000});await page.getByRole('button',{name:'Render silent',exact:true}).click();
    await page.getByRole('heading',{name:'Rendering exact frames'}).waitFor();
    await (await download).saveAs(output);
    assert.equal(await page.evaluate(()=>n0iseMotion.doc.time),1);
    const probe=JSON.parse(execFileSync(ffprobe,['-v','error','-count_frames','-show_streams','-show_format','-of','json',output]));
    assert.equal(probe.streams[0].nb_read_frames,'60');assert.equal(+probe.format.duration,2);assert.equal(probe.streams.length,1);
    const bytes=execFileSync(ffmpeg,['-nostdin','-loglevel','error','-i',output,'-vf','scale=1:1','-vsync','0','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']);
    assert.equal(bytes.length,180);
    const cols=[5,20,35,50].map(i=>[...bytes.subarray(i*3,i*3+3)]);
    assert.ok(cols[0][0]>170&&cols[0][1]<40&&cols[0][2]<40,'red first segment '+cols);
    assert.ok(cols[1][1]>75&&cols[1][0]<40&&cols[1][2]<40,'green second segment '+cols);
    assert.ok(cols[2][2]>170&&cols[2][0]<40&&cols[2][1]<40,'blue after clip split '+cols);
    assert.ok(cols[3][0]>170&&cols[3][1]>170&&cols[3][2]<40,'yellow final segment '+cols);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({frames:60,duration:2,colors:cols,trim:clips[1].trim,bytes:fs.statSync(output).size}));
    await profile.close();
    // Legacy project with an unavailable source. Export must refuse rather
    // than report success with missing video represented by blank pixels.
    native.layers.filter(l=>l.type==='video').forEach(l=>l.videoId='missing-fixture');
    const missing=path.join(dest,'missing.n0studio.json');fs.writeFileSync(missing,JSON.stringify(native));
    const fresh=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true}),p=await fresh.newPage();await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);
    const chooser=p.waitForEvent('filechooser');await p.locator('#launchUpload').click();await (await chooser).setFiles(missing);
    await p.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.videoId==='missing-fixture'));
    if(!await p.locator('.nst-timeline').isVisible())await p.locator('.nst-toggle').click();
    let downloads=0;p.on('download',()=>downloads++);
    await p.getByRole('button',{name:'Render silent',exact:true}).click();
    await p.waitForFunction(()=>!document.querySelector('[data-nst=silent-export]').disabled);
    await p.getByText(/Frame export failed: Missing video source:.*Reconnect it before exporting/).waitFor();
    assert.equal(downloads,0);
    await p.getByRole('button',{name:'Record live',exact:true}).click();
    await p.waitForFunction(()=>!document.querySelector('[data-nst=live-export]').disabled);
    await p.getByText(/Video export failed: Missing video source:.*Reconnect it before exporting/).waitFor();
    assert.equal(downloads,0);console.log('Both export modes refuse unavailable visible source in a fresh browser.');
    await fresh.close();
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
