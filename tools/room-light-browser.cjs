'use strict';
// Real SwiftShader-rendered Room; optional exact-before entry/bundle via ROOM_BASELINE_DIR.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const proof=process.env.ROOM_PROOF_DIR||path.resolve('room-light-proof');
const baseline=process.env.ROOM_BASELINE_DIR;
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.gltf':'model/gltf+json','.webmanifest':'application/manifest+json'};
async function serve(prior){
  const server=http.createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,'http://local.test');
      const rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));
      const target=path.resolve(root,rel);
      if(!target.startsWith(root+path.sep))throw Error('outside fixture');
      res.setHeader('content-type',type[path.extname(rel)]||'application/octet-stream');
      let data;
      if(prior && ['index.html','assets/room.js','ui/room.css'].includes(rel))data=await fs.readFile(path.join(prior,rel));
      else data=await fs.readFile(target);
      res.end(data);
    }catch{res.statusCode=404;res.end('missing');}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  return {url:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();})};
}

async function inspect(page){
  return await page.evaluate(()=>{
    const W=window.N0ISE_ROOM;
    const sw=W.scene.children.find(o=>o.isGroup&&o.userData.action==='switch');
    const led=W.scene.children.find(o=>o.name==='room-ceiling-light'||(o.isPointLight&&o.position.y===2.52&&o.position.z===-1.1));
    W.scene.updateMatrixWorld(true);W.camera.updateMatrixWorld(true);
    const screen=sw.localToWorld(sw.position.clone().set(0,0,.017)).project(W.camera);
    const x=(screen.x+1)*innerWidth/2,y=(1-screen.y)*innerHeight/2;
    const state={x,y,view:W.state(),pointer:W.pickCheck(x,y),light:led.intensity,oldPropsMissing:W.props.failed};
    // The optional before/after evidence compares the first *visible* solid;
    // the normal interaction regression has no extra script or geometry dependency.
    if(!window.__roomTest)return state;
    const {Vector2,Raycaster}=window.__roomTest;
    const r=new Raycaster();r.setFromCamera(new Vector2(screen.x,screen.y),W.camera);
    const hits=r.intersectObjects(W.scene.children,true).filter(h=>{
      const o=h.object;
      if(!o.isMesh||!o.material?.visible||(o.material.transparent&&o.material.opacity<.8))return false;
      for(let q=o;q;q=q.parent)if(!q.visible)return false;
      return true;
    });
    const first=hits[0],switchHit=hits.find(h=>h.object.userData.action==='switch');
    const label=h=>h&&{action:h.object.userData.action||null,distance:Number(h.distance.toFixed(4)),z:Number(h.point.z.toFixed(4)),shape:h.object.geometry.type};
    return {...state,first:label(first),switchHit:label(switchHit),visible:first?.object.userData.action==='switch'};
  });
}

(async()=>{
  await fs.mkdir(proof,{recursive:true});
  const current=await serve(),before=baseline&&await serve(baseline);
  const geometrySource=baseline&&require('esbuild').buildSync({
    stdin:{contents:"export {Vector3,Vector2,Raycaster} from 'three';",resolveDir:root},
    write:false,bundle:true,format:'iife',globalName:'__roomTest',minify:true
  }).outputFiles[0].text;
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--mute-audio']});
  const report={};
  async function enter(site,w,h,mobile=false){
    const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
    await ctx.route('**/*',route=>route.request().url().startsWith(site.url+'/')||route.request().url().startsWith('data:')?route.continue():route.abort());
    await ctx.addInitScript(()=>{try{localStorage.setItem('n0ise-quality','low');localStorage.setItem('n0ise-desk','{"unrelated":"keep"}');}catch{}});
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(site.url+'/?skip=1&hour=22&desktop=1',{waitUntil:'domcontentloaded',timeout:30000});
    try{
      await page.waitForFunction(()=>window.N0ISE_ROOM?.state()==='room',undefined,{timeout:110000,polling:500});
      await page.waitForFunction(()=>!document.querySelector('#splash')&&window.N0ISE_ROOM.camera.fov>55,undefined,{timeout:60000,polling:500});
    }catch(err){
      console.error('Room boot:',await page.evaluate(()=>({state:window.N0ISE_ROOM?.state(),fov:window.N0ISE_ROOM?.camera.fov,
        entrance:document.querySelector('#load')?.textContent,canvas:document.querySelector('#gl')?.width})),errors);
      throw err;
    }
    if(geometrySource)await page.addScriptTag({content:geometrySource+';window.__roomTest=__roomTest;'});
    console.log('Rendered Room ready:',w+'×'+h);
    return {page,ctx,errors};
  }
  async function pic(page,name){return page.screenshot({path:path.join(proof,name),timeout:30000});}
  try{
    if(before){
      const {page,ctx,errors}=await enter(before,858,560);
      report.baseline=await inspect(page);
      assert.equal(report.baseline.visible,false,'old wall surface was physically in front of the switch');
      assert.equal(report.baseline.pointer[0],'switch','old hit target existed despite its visible plate being buried');
      assert.equal(await page.getByRole('button',{name:'Ceiling light',exact:true}).count(),0,'no accessible fallback in the old view');
      await pic(page,'01-baseline-hidden-switch.png');
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    const {page,ctx,errors}=await enter(current,858,560);
    const button=page.getByRole('button',{name:'Ceiling light',exact:true});
    assert.equal(await button.getAttribute('aria-pressed'),'false');
    report.desktopOff=await inspect(page);
    if(baseline)assert.equal(report.desktopOff.visible,true,'the first rendered solid at the switch is now its own geometry');
    assert.deepEqual(report.desktopOff.pointer,['switch','switch']);
    assert.equal(report.desktopOff.light,0);
    await page.mouse.move(report.desktopOff.x,report.desktopOff.y);
    const next=await inspect(page);
    await page.mouse.move(next.x,next.y);
    await page.locator('#tip').getByText('ceiling light on',{exact:true}).waitFor();
    await pic(page,'02-switch-off.png');
    // Capturing a GL frame takes long enough for parallax to move the plate; query
    // its fresh position at the actual click instead of trusting pre-shot coordinates.
    report.clicks=[];
    for(let attempt=0;attempt<3&&(await button.getAttribute('aria-pressed'))==='false';attempt++){
      const target=await inspect(page);
      const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[target.x,target.y]);
      report.clicks.push({x:target.x,y:target.y,hit,pointer:target.pointer});
      assert.equal(hit,'gl');assert.deepEqual(target.pointer,['switch','switch']);
      await page.mouse.click(target.x,target.y);
    }
    assert.equal(await button.getAttribute('aria-pressed'),'true','real mouse click toggles the visible switch');
    report.desktopOn=await inspect(page);
    assert.equal(report.desktopOn.light,5.5);
    assert.equal(await page.locator('#toast').textContent(),'Ceiling light on');
    await pic(page,'03-physical-click-light-on.png');console.log('Physical wall switch turned on the real PointLight.');
    await button.focus();await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.querySelector('#bCeiling').getAttribute('aria-pressed')==='false');
    assert.equal((await inspect(page)).light,0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('n0ise-desk')),'{"unrelated":"keep"}');
    assert.equal(await page.evaluate(()=>localStorage.getItem('n0ise-quality')),'low');
    assert.deepEqual(errors,[]);
    // Desk perspective acceptance isolates physical visibility from public mouse input tested above.
    await page.evaluate(()=>window.N0ISE_ROOM.goView('seat',.2));
    await page.waitForFunction(()=>window.N0ISE_ROOM?.state()==='seat'&&Math.abs(window.N0ISE_ROOM.camera.position.z+1.02)<.06,undefined,{timeout:30000});
    report.desk=await inspect(page);
    if(baseline)assert.equal(report.desk.visible,true,'the physical switch is visible from the desktop desk view');
    assert.deepEqual(report.desk.pointer,['switch','switch']);
    assert.ok(report.desk.x>=2&&report.desk.x<=856&&report.desk.y>0&&report.desk.y<560,'desk switch is in frame');
    await pic(page,'04-desk-switch-visible.png');
    // Exercise a real touch event at phone dimensions without starting a second
    // SwiftShader session. This is not a physical phone or a cold mobile boot.
    const cdp=await ctx.newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await page.setViewportSize({width:390,height:844});
    await page.locator('#dock button[data-v=room]').click();
    await page.waitForFunction(()=>window.N0ISE_ROOM?.state()==='room');
    const size=await button.boundingBox();
    assert.ok(size&&size.width>=44&&size.height>=44&&size.x>=0&&size.x+size.width<=390);
    assert.ok(await button.evaluate(e=>{const r=e.getBoundingClientRect();return e===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);}));
    const touchPoints=[{x:size.x+size.width/2,y:size.y+size.height/2}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(()=>document.querySelector('#bCeiling').getAttribute('aria-pressed')==='true');
    report.phone={emulated:true,size,light:await page.evaluate(()=>window.N0ISE_ROOM.scene.getObjectByName('room-ceiling-light').intensity)};
    assert.equal(report.phone.light,5.5);
    await pic(page,'05-phone-toggle-on.png');
    assert.deepEqual(errors,[]);
    await ctx.close();
    await fs.writeFile(path.join(proof,'browser-result.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report,null,2));
  }catch(error){console.error(error,JSON.stringify(report,null,2));throw error;}
  finally{await browser.close();await current.close();if(before)await before.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
