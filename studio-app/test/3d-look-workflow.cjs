'use strict';
// Start node studio-app/test/serve.cjs, then CHROME=/path/to/chrome
// PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/3d-look-workflow.cjs.
// Optional CDN_MODULES points at node_modules with the exact 3D import-map dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8791';
const modules=process.env.CDN_MODULES;
const out=process.env.MATERIAL_PROOF_DIR;
const input=()=>({tr:1,rou:0,ior:1.5,th:1.2,opa:1});

(async()=>{
  if(out)await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errors=[],packageVersions=new Map();
  const read=async(session,sel)=>session.page.evaluate(sel=>window.__studio.S.objs.find(o=>o.name===sel)?.pbr||null,sel);
  const props=p=>p&&Object.fromEntries(['tr','rou','ior','th','opa'].map(k=>[k,p[k]]));
  async function open(viewport,touch=false,blockSample=false){
    const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:touch,hasTouch:touch,acceptDownloads:true,serviceWorkers:'block'});
    if(modules)await ctx.route(/^https:\/\//,async r=>{
      const u=new URL(r.request().url()),m=u.hostname==='cdn.jsdelivr.net'&&u.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^/@]+)@([^/]+)\/(.+)$/);
      if(!m)return r.abort();
      try{
        const [,pkg,ver,rel]=m,dir=path.resolve(modules,pkg),f=path.resolve(dir,decodeURIComponent(rel));
        if(!f.startsWith(dir+path.sep))return r.abort();
        if(!packageVersions.has(pkg))packageVersions.set(pkg,JSON.parse(await fs.readFile(path.join(dir,'package.json'),'utf8')).version);
        assert.equal(packageVersions.get(pkg),ver,'Serve the same dependency version as the production import map');
        await r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':f.endsWith('.wasm')?'application/wasm':'text/javascript'},body:await fs.readFile(f)});
      }catch(e){errors.push(String(e));await r.abort();}
    });
    if(blockSample)await ctx.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...opts){
        return this.classList.contains('msprev')&&type.startsWith('webgl')?null:get.call(this,type,...opts);
      };
    });
    const page=await ctx.newPage();page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text());});
    await page.goto(base+'/3d.html?'+(touch?'mobile=1':'desktop=1'),{waitUntil:'commit',timeout:30000});
    await page.waitForFunction(()=>window.__studio?.renderer?.getContext()?.getParameter(window.__studio.renderer.getContext().VERSION)?.includes('WebGL 2'),null,{timeout:30000}).catch(e=>{throw Error(e+' '+JSON.stringify(errors));});
    const click=l=>touch?l.tap():l.click();
    const close=page.locator('#launchx');if(await close.isVisible()){await click(close);await close.waitFor({state:'hidden'});}
    return {ctx,page,click};
  }
  async function capture(page,file){if(out)await page.screenshot({path:path.join(out,file),animations:'disabled'});}
  async function add(s,name){
    const {page,click}=s;
    const quickAdd=page.locator('#quick [data-q=add]');
    if(await quickAdd.isVisible())await click(quickAdd);
    else{
      await click(page.locator('#quick [data-q=scene]'));
      await click(page.getByRole('button',{name:'Add object',exact:true}));
    }
    await click(page.locator('[data-shape="'+name+'"]'));
    await page.waitForFunction(name=>window.__studio?.objById(window.__studio.S.sel)?.name===name,name);
  }
  async function material(s){await s.click(s.page.locator('#quick [data-q=mat]'));return s.page.locator('#pane_mat');}
  const picked=(mat,name)=>mat.getByRole('button',{name:new RegExp('^'+name+'\\b','i')});
  try{
    // A real mobile creator starts from Blank, applies presets and changes the scope deliberately.
    const phone=await open({width:390,height:844},true),{page,click}=phone;
    await add(phone,'Cube');await add(phone,'Sphere');
    const mat=await material(phone);
    await click(picked(mat,'Clear glass'));
    assert.deepEqual(props(await read(phone,'Sphere')),input());
    assert.equal(await picked(mat,'Clear glass').getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>Object.hasOwn(__studio.objById(__studio.S.sel).root.material.defines||{},'PHYSICAL')),true,
      'The real viewport object keeps the physical shader variant, not only its saved properties');
    assert.equal(await read(phone,'Cube'),null,'Applying glass does not touch another object');
    await click(picked(mat,'Frosted glass'));
    assert.deepEqual(props(await read(phone,'Sphere')),{...input(),rou:.42,th:1});
    assert.equal(await picked(mat,'Clear glass').getAttribute('aria-pressed'),'false');
    assert.equal(await mat.getByRole('status').innerText(),'Current: Frosted glass');
    await capture(page,'01-phone-preset.png');
    await click(mat.getByRole('button',{name:'Fine-tune material',exact:true}));
    assert.ok(await mat.getByRole('slider',{name:'Transmission',exact:true}).isVisible());
    await click(mat.getByRole('button',{name:/^Roughness: .*Edit exact value/}));
    const value=mat.getByRole('textbox',{name:'Roughness value'});
    await value.fill('0.63');await value.press('Enter');
    assert.deepEqual(props(await read(phone,'Sphere')),{...input(),rou:.63,th:1});
    assert.equal(await mat.getByRole('status').innerText(),'Current: Custom material');
    await capture(page,'02-phone-fine-tune.png');
    const sw=page.locator('.lksw');
    const surface=()=>sw.getByRole('button',{name:'Surface FX',exact:true});
    const screen=()=>sw.getByRole('button',{name:'Screen FX',exact:true});
    const active=await page.evaluate(()=>({sel:__studio.S.sel,fxTarget:__studio.S.fxTarget}));
    await click(surface());
    assert.equal(await page.evaluate(()=>__studio.objById(__studio.S.sel).surf?.m||''),'','Opening Surface FX cannot apply a shader');
    const shader=page.locator('#pane_surf');
    await click(shader.getByRole('button',{name:'Dither',exact:true}));
    assert.equal(await page.evaluate(()=>__studio.objById(__studio.S.sel).surf.m),'dither');
    assert.equal((await read(phone,'Sphere')).rou,.63);
    await click(screen());
    const screenPane=page.locator('#pane_lookfx');
    await click(screenPane.getByRole('button',{name:'Entire picture',exact:true}));
    assert.equal(await screenPane.getByRole('status').first().innerText(),'Screen target: Entire picture');
    assert.equal(await page.evaluate(()=>__studio.objById(__studio.S.sel).surf.m),'dither');
    assert.equal((await read(phone,'Sphere')).rou,.63);
    // Touch a point on empty canvas to clear selection, as opposed to clearing the retained Screen FX target.
    await click(sw.getByRole('button',{name:'Material',exact:true}));
    const canvas=page.locator('#gl'),box=await canvas.boundingBox();
    assert.ok(box);await page.touchscreen.tap(box.x+box.width-18,box.y+box.height*.58);
    await page.waitForFunction(()=>__studio.S.sel===null);
    assert.equal(await page.evaluate(()=>__studio.S.fxTarget),active.fxTarget);
    assert.equal(await picked(mat,'Frosted glass').count(),0);
    assert.match(await mat.getByText('No object selected', {exact:true}).innerText(),/No object selected/);
    assert.equal((await read(phone,'Sphere')).rou,.63);
    await click(mat.getByRole('button',{name:'Choose an object',exact:true}));
    await click(page.locator('#pane_scene .orow .nm').getByText('Sphere',{exact:true}));
    await material(phone);
    // Rotate the same project: controls stay touchable and the active selection does not move or disappear.
    for(const size of [{width:320,height:568},{width:844,height:390}]){
      await page.setViewportSize(size);
      const btn=page.locator('.lksw [data-sub=mat]');
      await btn.scrollIntoViewIfNeeded();
      const control=await btn.boundingBox(),stage=await page.locator('#stage').boundingBox();
      assert.ok(control&&control.height>=44&&control.x>=0&&control.x+control.width<=size.width);
      assert.ok(stage&&stage.height>=140);
      assert.equal(await page.evaluate(()=>__studio.S.sel),active.sel);
      await click(btn);
    }
    await capture(page,'03-phone-landscape.png');
    await phone.ctx.close();
    console.log('PASS: portrait/landscape touches, explicit selection and distinct Material / Surface FX / Screen FX scopes');

    // In desktop WebGL, shine clear, frosted and ice through the same preview target.
    const desk=await open({width:1280,height:850});
    await add(desk,'Sphere');const dmat=await material(desk);
    async function preview(name,file){
      await desk.click(picked(dmat,name));
      const canvas=dmat.locator('canvas.msprev');
      if(await dmat.getByRole('button',{name:'Preview material sample'}).getAttribute('aria-pressed')!=='true'){
        await desk.click(dmat.getByRole('button',{name:'Preview material sample'}));
      }
      await canvas.waitFor();await desk.page.waitForTimeout(350);
      const [picture,tools]=await Promise.all([canvas.boundingBox(),dmat.locator('.ms-preview-tools').boundingBox()]);
      assert.ok(picture&&tools&&picture.y+picture.height<=tools.y+1,'Sample controls do not cover the render');
      const png=await canvas.screenshot();if(out)await fs.writeFile(path.join(out,file),png);
      return png;
    }
    const clear=await preview('Clear glass','04-sample-clear.png'),frost=await preview('Frosted glass','05-sample-frost.png');
    const ice=await preview('Blue ice','06-sample-ice.png');
    assert.notDeepEqual(clear,frost);assert.notDeepEqual(frost,ice);
    assert.deepEqual(props(await read(desk,'Sphere')),{...input(),rou:.22,ior:1.31,th:2});
    assert.equal((await read(desk,'Sphere')).col,'#d6f1ff');
    await desk.click(desk.page.locator('#bUndo'));
    await desk.page.waitForFunction(()=>__studio.objById(__studio.S.sel)?.pbr?.rou===.42);
    assert.equal(await picked(dmat,'Frosted glass').getAttribute('aria-pressed'),'true');
    await desk.click(desk.page.locator('#bRedo'));
    await desk.page.waitForFunction(()=>__studio.objById(__studio.S.sel)?.pbr?.rou===.22);
    await capture(desk.page,'07-desktop-ice.png');
    const [download]=await Promise.all([desk.page.waitForEvent('download'),desk.click(desk.page.locator('#bSave'))]);
    const saved=await fs.readFile(await download.path());
    assert.equal(saved.subarray(0,2).toString(),'PK','Actual download is a native ZIP project');
    await desk.ctx.close();
    const fresh=await open({width:1280,height:850});
    const [chooser]=await Promise.all([fresh.page.waitForEvent('filechooser'),fresh.click(fresh.page.getByRole('button',{name:'Import files',exact:true}))]);
    await chooser.setFiles({name:'glass.n0ise-3d-project.zip',mimeType:'application/zip',buffer:saved});
    await fresh.page.waitForFunction(()=>__studio.S.objs.some(o=>o.name==='Sphere'&&o.pbr?.rou===.22));
    assert.deepEqual(props(await read(fresh,'Sphere')),{...input(),rou:.22,ior:1.31,th:2});
    assert.equal((await read(fresh,'Sphere')).col,'#d6f1ff');
    await fresh.ctx.close();
    console.log('PASS: desktop real rendered sample comparison, undo/redo, exact downloaded native project reopened in a fresh browser');

    // Disallow only the secondary sample context; the main WebGL 2 viewport must still work.
    const unavailable=await open({width:390,height:844},true,true);
    await add(unavailable,'Sphere');const um=await material(unavailable);
    assert.match(await um.getByText(/Material sample unavailable/).innerText(),/You can still edit/);
    assert.equal(await um.getByRole('button',{name:'Preview material sample'}).isEnabled(),false);
    await unavailable.click(picked(um,'Frosted glass'));
    assert.deepEqual(props(await read(unavailable,'Sphere')),{...input(),rou:.42,th:1});
    await unavailable.ctx.close();
    console.log('PASS: missing secondary WebGL preview is explained and physical material remains editable');
    assert.deepEqual(errors,[],'No browser or GLSL compilation errors');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
