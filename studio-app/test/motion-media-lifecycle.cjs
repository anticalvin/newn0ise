// One Chromium context; real media + files and native menu, no camera permission.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createServer}=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'../..'),dest=process.env.OUT||fs.mkdtempSync(path.join(os.tmpdir(),'n0-media-lifecycle-'));
fs.mkdirSync(dest,{recursive:true});
const video=path.join(dest,'source.webm');execFileSync(process.env.FFMPEG||'ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=red:s=160x90:r=12:d=6','-f','lavfi','-i','sine=frequency=440:duration=6','-c:v','libvpx','-c:a','libopus','-threads','1',video]);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=createServer((req,res)=>{
 const name=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
 if(!name.startsWith(root+path.sep)||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url=process.env.STUDIO_URL||'http://127.0.0.1:'+server.address().port+'/studio-app.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const context=await browser.newContext({viewport:{width:1260,height:820},acceptDownloads:true});const p=await context.newPage();p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>{errors.push(String(e));console.error('PAGE',String(e))});p.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())});
  await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);
  await p.locator('#launchRatio').selectOption('custom');await p.locator('#launchWidth').fill('384');await p.locator('#launchHeight').fill('240');await p.locator('#launchCreate').click();
  await p.locator('#imageFile').setInputFiles(video);await p.waitForFunction(()=>n0iseMotion.doc.layers.some(l=>l.type==='video'));console.log('Imported original source.');
  const evt=p.waitForEvent('download');await p.locator('#menubar [data-menu="File"]').click();await p.getByRole('menuitem',{name:'Save project (editable)',exact:true}).click();const download=await evt,archive=path.join(dest,'source.n0studio.zip');await download.saveAs(archive);console.log('Portable archive saved.');
  const {zipRead,zipWrite}=await import('../../src/n0world-file.js');
  const entries=await zipRead(fs.readFileSync(archive)),manifest=JSON.parse(Buffer.from(entries['manifest.json']).toString()),project=JSON.parse(Buffer.from(entries['project.n0studio.json']).toString());
  for(const l of project.layers){if(l.type==='video'){delete l.videoHash;delete l.videoBytes;}}
  entries['project.n0studio.json']=new TextEncoder().encode(JSON.stringify(project));entries[manifest.sources[0].path]=new Uint8Array(512);
  const invalid=path.join(dest,'invalid-decoder.n0studio.zip');fs.writeFileSync(invalid,await zipWrite(Object.entries(entries).map(([name,data])=>({name,data})),{compress:false}));
  async function choose(file){const picker=p.waitForEvent('filechooser');await p.locator('#menubar [data-menu="File"]').click();await p.getByRole('menuitem',{name:'Open project…',exact:true}).click();await (await picker).setFiles(file);}
  await p.locator('[data-nst=back]').click();await p.locator('[data-nst=play]').click();
  await p.waitForFunction(()=>{const v=n0iseMotion.R.media.video(n0iseMotion.doc.layers.find(l=>l.type==='video'));return v.readyState>=2&&!v.paused});
  const old=await p.evaluate(()=>{const m=n0iseMotion,l=m.doc.layers.find(l=>l.type==='video');window.oldMedia=m.R.media.video(l);window.oldURL=oldMedia.src;const c=document.createElement('canvas');window.oldTrack=c.captureStream(1).getVideoTracks()[0];m.R.media.registerStream('live:unused-fixture',new MediaStream([oldTrack]));return {docId:l.id,sourceId:l.videoId};});
  console.log('Playing original video.');await choose(invalid);
  await p.waitForFunction(()=>document.body.innerText.includes('could not decode source.webm'));
  assert.deepEqual(await p.evaluate(()=>{const m=n0iseMotion,l=m.doc.layers.find(l=>l.type==='video');return {docId:l.id,sourceId:l.videoId};}),old);
  assert.equal(await p.evaluate(id=>n0iseMotion.R.media.has(id),old.sourceId),true);assert.equal(await p.evaluate(()=>oldTrack.readyState),'live');
  console.log('Invalid decoder file preserved old project.');await choose(archive);await p.waitForFunction(id=>n0iseMotion.doc.layers.find(l=>l.type==='video')?.videoId!==id,old.sourceId);
  const cleanup=await p.evaluate(async id=>{let revoked=false;try{await fetch(oldURL)}catch{revoked=true}return {oldSource:n0iseMotion.R.media.has(id),paused:oldMedia.paused,detached:oldMedia.getAttribute('src')===null&&oldMedia.srcObject===null,revoked,trackEnded:oldTrack.readyState==='ended',newSource:n0iseMotion.R.media.has(n0iseMotion.doc.layers.find(l=>l.type==='video').videoId)}},old.sourceId);
  assert.deepEqual(cleanup,{oldSource:false,paused:true,detached:true,revoked:true,trackEnded:true,newSource:true});
  // Retain a source that's no longer on the active artboard but still belongs
  // to the next project. The archive-origin bytes are not in IndexedDB.
  const next=await p.evaluate(()=>JSON.parse(JSON.stringify(n0iseMotion.doc))),retainedId=next.layers.find(l=>l.type==='video').videoId;
  next.artboards=[{id:'empty',name:'Empty'},{id:'media',name:'Media',ratio:next.ratio,size:next.size,layers:next.layers,graph:next.graph}];
  next.activeArtboard='empty';next.layers=[];next.time=0;
  const boards=path.join(dest,'inactive-source.n0studio.json');fs.writeFileSync(boards,JSON.stringify(next));
  await choose(boards);await p.waitForFunction(()=>n0iseMotion.doc.activeArtboard==='empty');
  assert.equal(await p.evaluate(id=>n0iseMotion.R.media.has(id),retainedId),true);
  await p.locator('#abNext').click();await p.waitForFunction(()=>n0iseMotion.doc.activeArtboard==='media');
  const color=await p.waitForFunction(()=>{const c=n0iseMotion.canvas,p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return p[0]>180&&p[2]<70&&p[3]===255?[...p]:false});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({invalidDecoderRejected:true,cleanup,inactiveArtboardDecoded:await color.jsonValue(),archiveBytes:fs.statSync(archive).size}));
  await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
