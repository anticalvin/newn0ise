/* Actual desktop Room entry, physical interaction, mini-hoop and poster wall.
 * Run on built assets with CHROME=/path/to/chrome PLAYWRIGHT_MODULE=/path/to/playwright.
 */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.glb':'model/gltf-binary','.jpg':'image/jpeg'};
(async()=>{const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://local.test'),rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));const f=path.resolve(root,rel);if(!f.startsWith(root+path.sep))throw Error('path');res.setHeader('Content-Type',MIME[path.extname(rel)]||'application/octet-stream');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end('missing')}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--mute-audio']});try{
 const ctx=await browser.newContext({viewport:{width:900,height:630},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',x=>errors.push(x.message));
 const wait=(fn,timeout=120000)=>page.waitForFunction(fn,undefined,{timeout,polling:500});
 await page.goto(url+'/?hour=22&desktop=1',{waitUntil:'domcontentloaded'});await page.locator('#sEnter').click();await wait(()=>window.N0ISE_ROOM?.state()==='room'&&!document.querySelector('#splash'));console.log('Room entered');
 await wait(()=>N0ISE_ROOM.props.loaded>=N0ISE_ROOM.props.total);console.log('Props settled');
 await wait(()=>Math.abs(N0ISE_ROOM.camera.position.z-.91)<.15);
 const point=await page.evaluate(()=>{for(let y=innerHeight*.25;y<innerHeight*.82;y+=8)for(let x=innerWidth*.12;x<innerWidth*.9;x+=8){if(document.elementFromPoint(x,y)?.id==='gl'&&N0ISE_ROOM.pickCheck(x,y)[0]==='item')return [x,y]}return null});
 assert.ok(point,'visible item');await page.mouse.click(...point);await wait(()=>N0ISE_ROOM.state()==='inspect');
 const blank=await page.evaluate(()=>{for(let y=innerHeight*.24;y<innerHeight*.65;y+=12)for(let x=innerWidth*.24;x<innerWidth*.65;x+=12){if(document.elementFromPoint(x,y)?.id==='gl'&&document.elementFromPoint(x+40,y)?.id==='gl')return [x,y]}return null});assert.ok(blank);
 await page.mouse.move(...blank);await page.mouse.down();await page.mouse.move(blank[0]+40,blank[1]);await page.mouse.move(...blank);await page.mouse.up();assert.equal(await page.evaluate(()=>!!N0ISE_ROOM.ex.held),true);
 await page.mouse.click(...blank);await wait(()=>N0ISE_ROOM.state()==='room'&&!N0ISE_ROOM.ex.busy);console.log('Actual pickup, drag, and click-to-drop passed');
 await page.locator('#bHoop').click();await wait(()=>N0ISE_ROOM.state()==='hoop'&&N0ISE_ROOM.camera.position.distanceTo(N0ISE_ROOM.basketball.viewPose().pos)<.01&&!document.getElementById('hoopShoot').disabled);console.log('Hoop camera settled');
 const center=await page.evaluate(()=>{const r=N0ISE_ROOM.basketball.viewPose().look.project(N0ISE_ROOM.camera);return [(r.x+1)*innerWidth/2,(1-r.y)*innerHeight/2]});assert.ok(center.every(Number.isFinite));await page.mouse.click(...center);await wait(()=>N0ISE_ROOM.basketball.attempts===1);console.log('Actual canvas throw launched');await wait(()=>N0ISE_ROOM.basketball.score===1);
 assert.match((await page.locator('#hoopScore').innerText()).trim(),/^1 baskets? \/ 1 shots?$/);console.log('Actual aimed mouse throw scored');
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,timeout:120000});
 await page.locator('#hoopReset').click();assert.equal(await page.evaluate(()=>N0ISE_ROOM.basketball.score),0);await page.locator('#hoopExit').click();await wait(()=>N0ISE_ROOM.state()==='room');
 await page.locator('#roomDesktop').click();await wait(()=>N0ISE_ROOM.state()==='site'&&N0ISE_ROOM.screenUI.ready);
 const frame=page.frameLocator('#site');await frame.locator('#dock [data-app=settings]').click();await frame.getByRole('button',{name:'Bruised plum'}).click();await wait(()=>N0ISE_ROOM.desktopPreview.wallpaper===1);await page.locator('#btnRoom').click();await wait(()=>N0ISE_ROOM.state()==='room');
 assert.equal(await page.evaluate(()=>N0ISE_ROOM.desktopPreview.wallpaper),1);console.log('Actual Orchard wallpaper updates distant screen after return');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({errors,props:await page.evaluate(()=>({loaded:N0ISE_ROOM.props.loaded,total:N0ISE_ROOM.props.total,failed:N0ISE_ROOM.props.failed}))}));await ctx.close();
 }finally{await browser.close();await new Promise(r=>{server.close(r);server.closeAllConnections()})}})().catch(e=>{console.error(e);process.exitCode=1});
