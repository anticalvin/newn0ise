// Real browser acceptance of the Timeline -> Record source -> Stop & add clip flow.
// PW=/path/to/playwright CHROME=/usr/bin/chromium node studio-app/test/timeline-record-source.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {createServer}=require('node:http'), {chromium}=require(process.env.PW || 'playwright');
const root=path.resolve(__dirname,'../..'), out=fs.mkdtempSync(path.join(os.tmpdir(),'studio-record-source-'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=createServer((req,res)=>{
  const name=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if(!name.startsWith(root+path.sep)||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url=process.env.STUDIO_URL||'http://127.0.0.1:'+server.address().port+'/studio-app.html';
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  const errors=[];
  async function open(phone) {
    const c=await b.newContext({viewport:phone?{width:390,height:844}:{width:1260,height:820},...(phone?{hasTouch:true,isMobile:true,deviceScaleFactor:1}:{}),acceptDownloads:true});
    const p=await c.newPage(); p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(String(e)));
    // Real synthetic video track. No real camera data or browser permissions.
    await p.addInitScript(()=>{
      navigator.mediaDevices.getUserMedia=async()=>{
        const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;const ctx=canvas.getContext('2d');
        const paint=()=>{ctx.fillStyle='#da3333';ctx.fillRect(0,0,160,90);};paint();setInterval(paint,33);
        return window.fixtureFeed=canvas.captureStream(30);
      };
    });
    await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);return {c,p};
  }
  const state=p=>p.evaluate(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video'&&!n0iseMotion.R.media.live(l.videoId)).map(l=>({id:l.id,videoId:l.videoId,start:l.start,dur:l.dur,srcDur:l.srcDur,videoBytes:l.videoBytes,videoName:l.videoName,videoHash:l.videoHash})));
  async function record(p,which,cancel=false){
    await p.locator('[data-nst=record-source]').click();
    const dialog=p.getByRole('dialog',{name:'Record to new source'});
    await dialog.locator('[data-source]').selectOption(which);
    await dialog.locator('[data-start]').click();
    await dialog.getByText(/● Recording /).waitFor();
    await p.waitForTimeout(1150);
    await dialog.locator(cancel?'[data-cancel]':'[data-stop]').click();
    await dialog.waitFor({state:'hidden'});
  }
  try {
    let {c,p}=await open(false);
    await p.locator('#launchRatio').selectOption('custom');await p.locator('#launchWidth').fill('384');await p.locator('#launchHeight').fill('240');
    await p.locator('#launchCreate').click();
    await p.evaluate(()=>n0iseMotion.add([StudioDocument.layer('background',{name:'Test background',fill:'#234dbb'})]));
    await p.locator('.nst-toggle').click();
    await p.evaluate(()=>n0iseMotionUI.seek(2));
    await record(p,'program',true);assert.equal((await state(p)).length,0);
    await record(p,'program');const program=(await state(p))[0];assert.equal(program.start,2);
    assert(program.dur>=.85&&program.dur<=6,JSON.stringify(program));assert(program.videoBytes>500);assert(program.videoHash);
    const storage=await p.evaluate(async id=>{
      const blob=await n0iseMotionUI.getBlob(id),db=await new Promise((resolve,reject)=>{const req=indexedDB.open('n0ise-media',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
      const cached=await new Promise((resolve,reject)=>{const req=db.transaction('b').objectStore('b').get(id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();
      return {online:blob.size,cached:cached.size,sha:[...new Uint8Array(await crypto.subtle.digest('SHA-256',await cached.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('')};
    },program.videoId);
    assert.deepEqual(storage,{online:program.videoBytes,cached:program.videoBytes,sha:program.videoHash});
    await p.waitForFunction(id=>n0iseMotion.R.media.video(n0iseMotion.doc.layers.find(l=>l.videoId===id))?.readyState>=2,program.videoId);
    await p.locator('#undo').click();assert.equal((await state(p)).length,0);
    await p.locator('#redo').click();assert.deepEqual(await state(p),[program]);

    // Raw camera recording uses the real Live mixer connection, records a
    // new source, and leaves the original camera track alive.
    await p.locator('#liveDesk').click();await p.locator('#broadcast [data-camera]').click();
    await p.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.videoId?.startsWith('live:')));
    await p.locator('#broadcast [data-close]').click();
    const feedId=await p.evaluate(()=>n0iseMotion.doc.layers.find(l=>l.videoId?.startsWith('live:')).id);
    await p.evaluate(()=>n0iseMotionUI.seek(3.5));
    await record(p,feedId);assert.equal(await p.evaluate(()=>fixtureFeed.getVideoTracks()[0].readyState),'live');
    const clips=await state(p);assert.equal(clips.length,2);assert.equal(clips[0].start,3.5);assert.notEqual(clips[0].videoId,clips[1].videoId);
    assert(clips[0].videoBytes>500);assert(clips[0].videoHash);
    const sample=await p.waitForFunction(id=>{const l=n0iseMotion.doc.layers.find(l=>l.videoId===id),v=n0iseMotion.R.media.video(l);if(!v||v.readyState<2)return false;const cv=document.createElement('canvas');cv.width=cv.height=1;const ctx=cv.getContext('2d');ctx.drawImage(v,0,0,1,1);return [...ctx.getImageData(0,0,1,1).data]},clips[0].videoId);
    const rgba=await sample.jsonValue();assert(rgba[0]>170&&rgba[2]<100,JSON.stringify(rgba));
    // A real camera disconnect during a raw take is canceled instead of
    // retaining the cloned track indefinitely or adding a partial clip.
    await p.locator('[data-nst=record-source]').click();
    const disconnectDialog=p.getByRole('dialog',{name:'Record to new source'});
    await disconnectDialog.locator('[data-source]').selectOption(feedId);await disconnectDialog.locator('[data-start]').click();
    await disconnectDialog.getByText(/● Recording /).waitFor();
    await p.evaluate(()=>fixtureFeed.getVideoTracks()[0].stop());
    await disconnectDialog.waitFor({state:'hidden'});assert.deepEqual(await state(p),clips);
    await p.evaluate(()=>n0iseMotionUI.seek(3.5));
    const download=p.waitForEvent('download');await p.keyboard.press('Control+s');const saved=await download;
    assert.match(saved.suggestedFilename(),/\.n0studio\.zip$/);const archive=path.join(out,'takes.n0studio.zip');await saved.saveAs(archive);
    await c.close();

    // A clean phone-size context opens the actual portable recording file.
    ({c,p}=await open(true));
    const picker=p.waitForEvent('filechooser');await p.locator('#launchUpload').click();await (await picker).setFiles(archive);
    await p.waitForFunction(()=>n0iseMotion.doc.layers.filter(l=>l.type==='video'&&!n0iseMotion.R.media.live(l.videoId)).length===2);
    const restored=await state(p);
    const edit=ls=>ls.map(({videoId,...l})=>l);
    assert.deepEqual(edit(restored),edit(clips));
    const restoredPixel=await p.waitForFunction(id=>{const l=n0iseMotion.doc.layers.find(l=>l.videoId===id),v=n0iseMotion.R.media.video(l);if(!v||v.readyState<2)return false;return {w:v.videoWidth,h:v.videoHeight}},restored[0].videoId);
    assert.deepEqual(await restoredPixel.jsonValue(),{w:160,h:90});
    if(!await p.locator('#nst-timeline').isVisible())await p.locator('.mobilebar [data-motion]').tap();
    await p.locator('[data-nst=record-source]').tap();
    const phoneDialog=p.getByRole('dialog',{name:'Record to new source'});
    await phoneDialog.waitFor();assert.equal(await phoneDialog.locator('[data-source] option').count(),1,'offline camera cannot be recorded on reopen');
    await phoneDialog.locator('[data-cancel]').tap();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({addedTwoIndependentSources:true,cancelSafe:true,undoRedo:true,cameraStillLive:true,disconnectCanceled:true,localCacheHashMatched:true,rawSample:rgba,portableBytes:fs.statSync(archive).size,phoneReopened:true,projectClipsPreserved:true,clips:clips.map(x=>({seconds:x.dur,bytes:x.videoBytes,start:x.start}))}));
    await c.close();
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
