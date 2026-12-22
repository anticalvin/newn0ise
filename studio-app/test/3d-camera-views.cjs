'use strict';
/* Create, recall, edit, undo, save and reopen camera views through the real 3D buttons. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const cdn=require('./cdn-cache.cjs');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
const OUT=process.env.OUT||require('node:os').tmpdir();
const near=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-5);
async function registered(ctx){
  await cdn.install(ctx);
  if(process.env.N0_LOCAL_THREE){
    const root=path.resolve(process.env.N0_LOCAL_THREE);
    await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{
      const match=/\/three@([^/]+)\/(.+)$/.exec(new URL(r.request().url()).pathname);
      if(!match||require(path.join(root,'package.json')).version!==match[1])return r.abort();
      const f=path.resolve(root,match[2]);if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.abort();
      return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
    });
  }
}
async function context(browser,phone,errors){
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1320,height:900},
    isMobile:phone,hasTouch:phone,acceptDownloads:true});
  await registered(ctx);
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(BASE+'3d.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__studio&&window.__n0proj,null,{timeout:30000});
  const a=async node=>phone?node.tap({timeout:6000}):node.click({timeout:6000});
  if(await p.locator('#launchx').isVisible())await a(p.locator('#launchx'));
  const dlg=p.locator('#dialog');
  const showViews=()=>a(p.locator(phone?'#bTools':'#bSavedViews'));
  const close=()=>a(dlg.getByRole('button',{name:'Close dialog',exact:true}));
  return {p,ctx,a,dlg,showViews,close,phone};
}
async function pose({p}){
  return p.evaluate(()=>{const s=window.__studio;return {p:s.camera.position.toArray(),t:s.controls.target.toArray(),fov:s.camera.fov};});
}
async function saveAngle(t,name){
  await t.showViews();
  const shownPose=await pose(t);
  await t.dlg.getByLabel('New view name').fill(name);
  await t.a(t.dlg.getByRole('button',{name:'Save current view'}));
  assert.equal(await t.dlg.getByRole('button',{name:'Recall '+name}).count(),1);
  await t.close();
  return shownPose;
}
async function download(t,output){
  if(t.phone)await t.a(t.p.locator('#menubtn'));
  const down=t.p.waitForEvent('download');
  await t.a(t.p.locator('#bSave'));
  await (await down).saveAs(output);
}
async function open(t,file){
  await t.a(t.p.locator('#quick [data-q="objects"]'));
  const pane=t.p.locator('[data-page="objects"]');
  await t.a(pane.getByText('Project & files',{exact:true}));
  const chooser=t.p.waitForEvent('filechooser');
  await t.a(pane.getByRole('button',{name:'Open project'}));
  await (await chooser).setFiles(file);
  await t.p.waitForFunction(()=>window.__studio.S.objs.some(o=>o.name==='Cylinder'));
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const phone of [false,true]){
      const tail=phone?'phone':'desktop',errors=[],file=path.join(OUT,'camera-views-'+tail+'.zip');
      const t=await context(browser,phone,errors);
      await t.a(t.p.locator('[data-shape="Cylinder"]'));
      await t.p.waitForFunction(()=>!window.__studio.S.needFrame && !!window.__studio.S.sel);
      if(!phone){
        const grid=t.p.locator('#bGrid'),before=await grid.getAttribute('aria-pressed');
        await t.a(grid);
        assert.notEqual(await grid.getAttribute('aria-pressed'),before,'selected toolbar must not intercept Grid');
      }
      const hero=await saveAngle(t,'Hero');
      await t.showViews();
      await t.a(t.dlg.getByRole('button',{name:'Top',exact:true}));
      const top=await saveAngle(t,'Top plate');
      assert.ok(!near(hero.p,top.p),'camera changed');
      await t.showViews();
      await t.a(t.dlg.getByRole('button',{name:'Recall Hero',exact:true}));
      const recall=await pose(t);
      assert.ok(near(recall.p,hero.p)&&near(recall.t,hero.t)&&recall.fov===hero.fov,JSON.stringify({recall,hero}));
      assert.equal(await t.p.evaluate(()=>window.__studio.S.objs.some(o=>o.id===window.__studio.S.sel)),true,'recall keeps object selection');
      await t.showViews();
      await t.a(t.dlg.getByLabel('Edit Top plate',{exact:true}));
      await t.a(t.dlg.getByRole('button',{name:'Rename Top plate',exact:true}));
      await t.dlg.getByLabel('Rename Top plate',{exact:true}).fill('Crown');
      await t.a(t.dlg.getByRole('button',{name:'Rename',exact:true}));
      await t.a(t.dlg.getByLabel('Edit Crown',{exact:true}));
      await t.a(t.dlg.getByRole('button',{name:'Remove Crown',exact:true}));
      assert.equal(await t.dlg.getByRole('button',{name:'Recall Crown',exact:true}).count(),0);
      await t.close();
      if(await t.p.locator('#bUndo').isVisible())await t.a(t.p.locator('#bUndo'));else await t.p.keyboard.press('Control+z');
      await t.showViews();
      assert.equal(await t.dlg.getByRole('button',{name:'Recall Crown',exact:true}).count(),1,'Undo restores the deleted view');
      const target=t.dlg.getByRole('button',{name:'Recall Crown',exact:true});
      assert.ok((await target.boundingBox()).height>=44,'view recall is touch-sized');
      if(process.env.OUT)await t.p.screenshot({path:path.join(OUT,'camera-views-'+tail+'.png')});
      await t.a(target);
      assert.ok(near((await pose(t)).p,top.p),'renamed view still has its own angle');
      await download(t,file);
      await t.ctx.close();
      const reopened=await context(browser,phone,errors);
      await open(reopened,file);
      assert.ok(near((await pose(reopened)).p,top.p),'project restores the current angle');
      if(phone){
        await reopened.p.setViewportSize({width:844,height:390});
        assert.ok(near((await pose(reopened)).p,top.p),'rotation preserves the intended camera pose');
      }
      await reopened.showViews();
      await reopened.a(reopened.dlg.getByRole('button',{name:'Recall Hero',exact:true}));
      assert.ok(near((await pose(reopened)).p,hero.p),'saved second angle reopens in a fresh profile');
      assert.deepEqual(errors,[]);
      console.log('PASS '+tail+': actual View controls, camera poses, rename, delete/Undo, download, reopen');
      await reopened.ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
