'use strict';
/* Click the editor's actual export controls. A project may be supplied for matched
 * production-model crops; the default fixture needs no asset downloads. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=(process.env.BASE||'http://127.0.0.1:8791').replace(/\/$/,'');
const OUT=process.env.OUT||require('node:os').tmpdir();
const THREE=process.env.N0_LOCAL_THREE;
const PROJ=process.env.DETAIL_PROJECT;
const VIEW=process.env.DETAIL_VIEW;
const mode=process.env.DETAIL_DEVICE||'desktop';

async function wire(ctx){
  if(THREE){
    await ctx.route('**/*',r=>r.request().url().startsWith(BASE+'/')?r.continue():r.abort());
    const ver=require(path.join(THREE,'package.json')).version;
    await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{
      const rel=new URL(r.request().url()).pathname.split('/three@'+ver+'/')[1];
      const f=rel&&path.resolve(THREE,rel);
      if(!f||!f.startsWith(THREE+'/')||!fs.existsSync(f))return r.abort();
      return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
    });
  }else await require('./cdn-cache.cjs').install(ctx);
}
async function save(page,node,filename,action){
  const from=Date.now(),promise=page.waitForEvent('download',{timeout:120000});
  await action(node);
  const dl=await promise;
  await dl.saveAs(filename);
  const buf=fs.readFileSync(filename);
  assert.equal(buf.readUInt32BE(0),0x89504e47,'actual PNG signature');
  return {file:path.basename(filename),download:dl.suggestedFilename(),w:buf.readUInt32BE(16),h:buf.readUInt32BE(20),bytes:buf.length,ms:Date.now()-from};
}
async function readState(page){
  return page.evaluate(()=>{
    const s=window.__studio,c=s.camera,cv=document.querySelector('#gl');
    return {pose:[...c.position,...c.quaternion,...s.controls.target,c.fov,c.zoom,c.near,c.far],
      view:c.projectionMatrix.elements.slice(),pixels:[cv.width,cv.height],rt:[s.rt?.width,s.rt?.height],
      glass:s.renderer?.transmissionResolutionScale,q:s.S.q,sel:s.S.sel,fx:s.S.fx,grid:s.S.grid,hold:s.S.hold};
  });
}

(async()=>{
  const phone=mode==='phone',nogl=mode==='nogl',basename=process.env.DETAIL_TAG||mode;
  const viewport=phone?{width:390,height:844}:{width:1440,height:960};
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:[
    '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
  ]});
  try{
    const ctx=await browser.newContext({viewport,isMobile:phone,hasTouch:phone,deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
    await wire(ctx);
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='warning'&&process.env.DETAIL_DEBUG)console.log('BROWSER '+m.text());});
    await page.goto(BASE+'/3d.html'+(nogl?'?gl=off':''),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__studio&&window.__n0proj,null,{timeout:40000});
    const action=n=>phone?n.tap({timeout:15000}):n.click({timeout:15000});
    const launcher=page.locator('#launchx');
    if(await launcher.isVisible())await action(launcher);
    if(PROJ&&!nogl){
      await action(page.locator('#quick [data-q="objects"]'));
      const objects=page.locator('[data-page="objects"]');
      await action(objects.getByText('Project & files',{exact:true}));
      const choose=page.waitForEvent('filechooser');
      await action(objects.getByRole('button',{name:'Open project',exact:true}));
      await (await choose).setFiles(PROJ);
      await page.waitForFunction(()=>window.__studio.S.objs.some(o=>o.name.includes('VESPER')));
      if(VIEW){
        await action(page.locator(phone?'#bTools':'#bSavedViews'));
        await action(page.locator('#dialog').getByRole('button',{name:'Recall '+VIEW,exact:true}));
      }
    }else if(!nogl){
      await action(page.locator('[data-shape="Cylinder"]'));
      await page.waitForFunction(()=>!window.__studio.S.needFrame&&!!window.__studio.S.sel);
      await page.evaluate(()=>{
        const s=window.__studio,{THREE:T}=s,o=s.S.objs.find(o=>o.id===s.S.sel);
        // Small raised marks of varying angular extent, on a single static fixture.
        const ivory=new T.MeshStandardMaterial({color:'#f5e5bc',roughness:.74});
        for(let i=0;i<96;i++){
          const dx=((i%24)-11.5)*.014,dy=(Math.floor(i/24)-1.5)*.022;
          const bar=new T.Mesh(new T.BoxGeometry(i%2?.004:.006,.013,.006),ivory);
          bar.position.set(dx,.16+dy,.5);o.holder.add(bar);
        }
        s.bump();
      });
    }
    if(!(await page.locator('#tab_export').isVisible()))await action(page.locator('#menubtn'));
    if(await page.locator('#bExport').isVisible())await action(page.locator('#bExport'));
    else await action(page.locator('#tab_export'));
    const pane=page.locator('#pane_export'),detail=pane.getByRole('button',{name:'Detail PNG',exact:true});
    if(nogl){
      assert.equal(await detail.isDisabled(),true);
      assert.match(await pane.locator('#detail-png-size').textContent(),/needs WebGL 2/);
      assert.deepEqual(errors,[]);
      console.log('PASS explicit no-WebGL detail explanation');return;
    }
    await detail.waitFor();
    await page.waitForFunction(()=>!document.getElementById('detail-png').disabled);
    assert.ok((await detail.boundingBox()).height>=44,'Detail action must be thumb-sized');
    const before=await readState(page);
    const original=await save(page,pane.getByRole('button',{name:'PNG original',exact:true}),path.join(OUT,basename+'-original.png'),action);
    await page.waitForFunction(()=>!window.__studio.S.exporting&&document.getElementById('gl').width===window.__studio.rt.width);
    await page.evaluate(()=>{
      const s=window.__studio,draw=s.renderer.render;
      window.detailDraws=[];
      s.renderer.render=function(scene,cam){
        const target=this.getRenderTarget();
        if(target?.width&&(target.width!==s.rt.width||target.height!==s.rt.height)){
          window.detailDraws.push({w:target.width,h:target.height,samples:target.samples,
            live:[s.rt.width,s.rt.height],glass:this.transmissionResolutionScale,pose:cam.projectionMatrix.elements.slice()});
        }
        return draw.call(this,scene,cam);
      };
    });
    const label=await pane.locator('#detail-png-size').textContent();
    const native=await save(page,detail,path.join(OUT,basename+'-detail.png'),action);
    const after=await readState(page),draws=await page.evaluate(()=>window.detailDraws);
    assert.equal(native.download,'n0ise-detail-'+native.w+'x'+native.h+'.png');
    assert.equal(label,native.w+' × '+native.h+' native pixels');
    assert.ok(native.w*native.h>original.w*original.h*1.5,'larger native pixel count, not only a Sharpen control');
    assert.ok(Math.abs(native.w/native.h-original.w/original.h)<.012,'same logical framing');
    assert.ok(draws.some(d=>d.w===native.w&&d.h===native.h&&String(d.live)===String(before.rt)&&String(d.pose)===String(before.view)),'WebGL actually drew those pixels at the unchanged live camera');
    assert.deepEqual(after,before,'camera and viewport render state fully restored after export');
    assert.equal(await page.evaluate(()=>window.__studio.renderer.getContext().isContextLost()),false);
    assert.deepEqual(errors,[]);
    if(process.env.DETAIL_FAIL==='1'){
      const failed=await readState(page);
      await page.evaluate(({w,h})=>{
        const gl=window.__studio.renderer.getContext(),read=gl.readPixels;
        gl.readPixels=function(x,y,width,height,...rest){
          if(width===w&&height===h){gl.readPixels=read;throw new Error('Readback interrupted for test.');}
          return read.call(this,x,y,width,height,...rest);
        };
      },native);
      await action(detail);
      await pane.getByText('No detail PNG saved. Readback interrupted for test.',{exact:true}).waitFor();
      assert.equal(await detail.isDisabled(),false);
      assert.deepEqual(await readState(page),failed,'state restored after buffer/readback failure');
      assert.deepEqual(errors,[]);
    }
    const receipt={mode,viewport,original,native,pose:after.pose,draws,live:after.pixels,
      renderer:await page.evaluate(()=>{const g=window.__studio.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);})};
    if(process.env.OUT)fs.writeFileSync(path.join(OUT,basename+'-detail-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
    console.log('PASS '+mode,JSON.stringify(receipt));
    await ctx.close();
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
