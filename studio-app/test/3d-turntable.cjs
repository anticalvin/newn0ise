'use strict';
/* No media fixtures in the repo. Optional SPIN_PROJECT / SPIN_VIEW exercise the
 * exact same controls on a user-supplied project; no edits or project upload. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791',OUT=process.env.OUT||require('node:os').tmpdir(),phone=process.env.SPIN_PHONE==='1',project=process.env.SPIN_PROJECT;
const seconds=+(process.env.SPIN_SECONDS||2),fps=+(process.env.SPIN_FPS||12);
const run=async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1536,height:999},isMobile:phone,hasTouch:phone,deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'}),errors=[];
  if(process.env.N0_LOCAL_THREE){
   const base=process.env.N0_LOCAL_THREE;await ctx.route('**/*',r=>r.request().url().startsWith(BASE+'/')?r.continue():r.abort());
   await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{const url=new URL(r.request().url()),file=path.resolve(base,url.pathname.replace(/^\/npm\/three@[^/]+\//,''));return file.startsWith(base+'/')&&fs.existsSync(file)?r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file)}):r.abort();});
  }else await require('./cdn-cache.cjs').install(ctx);
  if(process.env.SPIN_WEBP==='1')await ctx.addInitScript(()=>{Object.defineProperty(window,'VideoEncoder',{value:undefined});});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(/WebGL: INVALID|shader error|context lost/i.test(m.text()))errors.push(m.text());});
  await p.goto(BASE+'/3d.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__studio&&window.__renderer?.ok,null,{timeout:50000});
  const action=n=>phone?n.tap({timeout:30000}):n.click({timeout:30000});const launcher=p.locator('#launchx');if(await launcher.isVisible())await action(launcher);
  let parts=0;
  if(project){await action(p.locator('#quick [data-q="objects"]'));const panel=p.locator('[data-page="objects"]');await action(panel.getByText('Project & files',{exact:true}));
    const choose=p.waitForEvent('filechooser');await action(panel.getByRole('button',{name:'Open project',exact:true}));await(await choose).setFiles(project);
    await p.waitForFunction(()=>window.__studio.S.objs.some(o=>o.name.includes('VESPER')),null,{timeout:120000});
    if(process.env.SPIN_VIEW){await action(p.locator(phone?'#bTools':'#bSavedViews'));await action(p.locator('#dialog').getByRole('button',{name:'Recall '+process.env.SPIN_VIEW,exact:true}));}
    parts=await p.evaluate(()=>{let n=0;window.__studio.S.objs.forEach(o=>o.root.traverse(v=>{if(v.isMesh)n++;}));return n;});
  }else{await action(p.locator('[data-shape="Cube"]'));await p.waitForFunction(()=>window.__studio.S.sel!=null&&!window.__studio.S.needFrame);}
  if(!(await p.locator('#tab_export').isVisible()))await action(p.locator('#menubtn'));
  if(await p.locator('#bExport').isVisible())await action(p.locator('#bExport'));else await action(p.locator('#tab_export'));
  const pane=p.locator('#pane_export'),state=()=>p.evaluate(()=>{const s=window.__studio;return {camera:[...s.camera.position,...s.camera.quaternion,...s.controls.target,s.camera.zoom,s.camera.fov],size:[s.rt.width,s.rt.height],objects:s.S.objs.map(o=>[o.id,...o.holder.position,...o.holder.quaternion]),sel:s.S.sel,spin:s.S.spin,grid:s.S.grid};});
  if(process.env.SPIN_FORMAT)await pane.getByLabel('Framing',{exact:true}).selectOption(process.env.SPIN_FORMAT);
  await pane.getByLabel('Length',{exact:true}).selectOption(String(seconds));await pane.getByLabel('Long edge').selectOption(process.env.SPIN_EDGE||'640');await pane.getByLabel('Frame rate').selectOption(String(fps));
  await p.waitForTimeout(350);const before=await state(),start=pane.getByRole('button',{name:'Export spin',exact:true});
  let downloads=0;p.on('download',()=>downloads++);
  if(!process.env.SPIN_SKIP_CANCEL){
    await action(start);const cancel=p.getByRole('button',{name:'Cancel spin'});await action(cancel);await p.waitForFunction(()=>/canceled/i.test(document.getElementById('turntable-result')?.textContent),null,{timeout:30000});
    assert.equal(downloads,0);assert.deepEqual(await state(),before);
  }
  const event=p.waitForEvent('download',{timeout:300000});await action(start);
  if(phone){await pane.getByRole('link',{name:'Save spin video'}).waitFor({timeout:300000});await action(pane.getByRole('link',{name:'Save spin video'}));}
  const dl=await event;const file=path.join(OUT,process.env.SPIN_OUT||'turntable-'+(phone?'phone':'desktop')+'.webm');await dl.saveAs(file);const movie=fs.readFileSync(file);
  assert.equal(movie.readUInt32BE(0),0x1a45dfa3);assert.equal(downloads,1);
  // Verify the actual downloaded bytes in a fresh document, with no editor or server dependency.
  assert.deepEqual(await state(),before);assert.deepEqual(errors,[]);await p.close();
  const player=await ctx.newPage();
  const preview=await player.evaluate(async({b64,seconds})=>{
    const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';document.body.append(video);
    const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}));
    const wait=(name)=>new Promise((r,j)=>{video.addEventListener(name,r,{once:true});video.addEventListener('error',()=>j(Error('Cannot decode spin')),{once:true});});
    const ready=wait('loadeddata');video.src=url;await ready;
    const c=document.createElement('canvas');c.width=48;c.height=32;const g=c.getContext('2d',{willReadFrequently:true});
    const sample=()=>{g.drawImage(video,0,0,c.width,c.height);return Array.from(g.getImageData(0,0,c.width,c.height).data);};
    const pics=[],times=[];
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('No decoded playback frames')),20000);
      const tick=(_now,meta)=>{if(meta.mediaTime>=pics.length*seconds/4-.025){pics.push(sample());times.push(meta.mediaTime);}if(pics.length>=3){clearTimeout(timer);video.pause();resolve();}else video.requestVideoFrameCallback(tick);};
      video.requestVideoFrameCallback(tick);video.play().catch(reject);});
    const seek=wait('seeked');video.currentTime=seconds*.75;await seek;
    const [a,b,d]=pics,diff=(x,y)=>x.reduce((n,v,i)=>n+Math.abs(v-y[i]),0)/(x.length*.75);
    const report={width:video.videoWidth,height:video.videoHeight,duration:video.duration,quarterDiff:diff(a,b),halfDiff:diff(a,d),times,seeked:video.currentTime,firstFrameRange:Math.max(...a.filter((_,i)=>i%4<3))-Math.min(...a.filter((_,i)=>i%4<3))};
    video.remove();URL.revokeObjectURL(url);return report;
  },{b64:movie.toString('base64'),seconds});await player.close();
  console.log('Decoded',JSON.stringify(preview));assert.equal(preview.duration,seconds);if(process.env.SPIN_FORMAT==='portrait')assert.equal(preview.width*16,preview.height*9);assert.equal(preview.seeked,seconds*.75);assert.equal(Math.max(preview.width,preview.height),+(process.env.SPIN_EDGE||640));assert.ok(preview.quarterDiff>.1,'quarter turn is not a repeated still');assert.ok(preview.firstFrameRange>20);
  console.log('PASS '+JSON.stringify({file,name:dl.suggestedFilename(),bytes:movie.length,parts,phone,preview}));
 }finally{await browser.close();}
};run().catch(e=>{console.error(e);process.exitCode=1;});
