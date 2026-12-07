/* The in-game phone camera: take it out in play, Photo / Render (path traced) / Video, Pro settings, Classic tools.
   Desktop, software GL.  Run: node studio-app/test/serve.cjs 8796 &  BASE=http://127.0.0.1:8796/ node studio-app/test/phone-cam.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8796/',out=process.env.OUT||require('node:os').tmpdir()+'/phone-cam';require('node:fs').mkdirSync(out,{recursive:true});
setTimeout(()=>{console.error('FAIL watchdog');process.exit(2);},+process.env.WATCHDOG||420000).unref();
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const vp=process.env.MOBILE?{width:390,height:844}:{width:1100,height:760};
  const ctx=await b.newContext({viewport:vp,acceptDownloads:true,hasTouch:!!process.env.MOBILE}),p=await ctx.newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio&&window.__play&&window.__phone,null,{timeout:120000});await p.waitForTimeout(1500);
  {const sk=p.getByText('Skip, go to the editor');if(await sk.count())await sk.first().click().catch(()=>{});await p.waitForTimeout(500);}
  await p.evaluate(async()=>{const r=window.n0.run;await r({cmd:'add',type:'floor',pos:[0,0,0],dims:[30,.2,30],color:'#9a8f80'});await r({cmd:'add',type:'ball',pos:[0,0,-4],size:1.4,color:'#c04030'});await r({cmd:'add',type:'crate',pos:[2.5,0,-6],size:1.6,color:'#3060a0'});await r({cmd:'light',op:'add',type:'dir',pos:[5,9,4],intensity:3});await window.__play.goToCharacter();await window.n0.playWorld();});await p.waitForTimeout(900);
  await p.keyboard.press('KeyV');await p.waitForTimeout(300);
  /* P takes the phone out; it is not a shutter the first time */
  const n0=await p.evaluate(()=>window.__photo.roll.length);
  await p.keyboard.press('KeyP');await p.waitForTimeout(700);
  const up=await p.evaluate(()=>({on:window.__photo.on,up:document.querySelector('.n0p').hasAttribute('data-up'),rolls:window.__photo.roll.length,oldBar:getComputedStyle(window.__photo.tools.bar).display,mode:window.__phone.state.mode}));
  ok(up.on&&up.up&&up.rolls===n0&&up.oldBar==='none'&&up.mode==='photo','P takes the phone out (no picture yet), classic bar hidden: '+JSON.stringify(up));
  await p.screenshot({path:out+'/phone-photo.png'});
  /* photo mode: shutter */
  await p.evaluate(()=>window.__phone.sh.click());await p.waitForFunction(n=>window.__photo.roll.length>n,n0,{timeout:20000}).catch(()=>{});
  ok(await p.evaluate(()=>window.__photo.roll.length)===n0+1,'Photo mode shutter adds a picture');
  /* pro sheet */
  await p.evaluate(()=>window.__phone.pro.click());await p.waitForTimeout(300);
  const sh=await p.evaluate(()=>{const s=window.__phone.sheet;return {open:s.hasAttribute('data-open'),h:s.getBoundingClientRect().height,labels:[...s.querySelectorAll('h4')].map(h=>h.textContent)};});
  ok(sh.open&&sh.h>100&&sh.labels.includes('Aperture (Render)')&&sh.labels.includes('Focus (Render)')&&sh.labels.includes('Exposure')&&sh.labels.includes('Render quality'),'Pro sheet has lens, aperture, focus, exposure, quality, size: '+sh.labels.join(' / '));
  await p.screenshot({path:out+'/phone-pro.png'});
  await p.evaluate(()=>window.__phone.pro.click());
  /* render mode */
  await p.evaluate(()=>{const s=window.__phone.state;window.__phone.setMode('render');s.q=60;s.w=640;s.fstop=2;});
  await p.evaluate(()=>window.__phone.press());await p.waitForTimeout(1500);
  await p.screenshot({path:out+'/phone-developing.png'});
  const dev=await p.evaluate(()=>({open:document.querySelector('.n0p .dev').hasAttribute('data-open'),busy:window.__phone.state.busy,t:document.querySelector('.n0p .dev div').textContent}));
  ok(dev.open&&dev.busy,'Render shows the developing veil: '+dev.t);
  const t0=Date.now();await p.waitForFunction(()=>!window.__phone.state.busy,null,{timeout:300000});
  const r=await p.evaluate(async()=>{const x=window.__photo.roll[window.__photo.roll.length-1];const bm=await createImageBitmap(x.blob);return {kind:x.kind,w:bm.width,h:bm.height,size:x.blob.size};});
  ok(r.kind==='render'&&r.w>100&&r.size>2000,'Render lands in the roll ('+JSON.stringify(r)+', '+Math.round((Date.now()-t0)/1000)+' s)');
  await p.evaluate(()=>{const x=window.__photo.roll[window.__photo.roll.length-1];window.__renderUrl=x.url;});
  await p.screenshot({path:out+'/phone-render-done.png'});
  /* video mode */
  await p.evaluate(()=>window.__phone.setMode('video'));await p.evaluate(()=>window.__phone.press());await p.waitForTimeout(1800);
  ok(await p.evaluate(()=>window.__ingame.recording&&document.querySelector('.n0p').hasAttribute('data-rec')),'Video mode shutter records');
  await p.screenshot({path:out+'/phone-rec.png'});
  const dl=p.waitForEvent('download',{timeout:60000}).catch(()=>null);
  await p.evaluate(()=>window.__phone.press());const d=await dl;
  ok(!!d&&/video/.test(d.suggestedFilename()),'stopping delivers a video file: '+(d&&d.suggestedFilename()));
  /* classic tools */
  await p.evaluate(()=>{window.__phone.pro.click();});
  await p.evaluate(()=>[...window.__phone.sheet.querySelectorAll('button')].find(b=>b.textContent==='Classic tools').click());await p.waitForTimeout(200);
  ok(await p.evaluate(()=>getComputedStyle(window.__photo.tools.bar).display)!=='none','Classic tools brings the old lens/frame bar back');
  ok(await p.evaluate(()=>{window.__photo.set(false);return !document.querySelector('.n0p').hasAttribute('data-up');}),'closing the camera puts the phone away');
  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close();console.log(fail?'FAILED '+fail:'ALL PASS');process.exit(fail?1:0);
})();
