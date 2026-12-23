'use strict';
/* The applied Lab picture remains editable, and entering Paint must not change
   the base UV repeat. The synthetic source is local; no downloads from Lab. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791/',OUT=process.env.OUT||require('node:os').tmpdir();
async function open(browser,phone){
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1280,height:900},isMobile:phone,hasTouch:phone,acceptDownloads:true});
  await require('./cdn-cache.cjs').install(ctx);
  if(process.env.N0_LOCAL_THREE){
    const root=path.resolve(process.env.N0_LOCAL_THREE);
    await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{
      const m=/\/three@([^/]+)\/(.+)$/.exec(new URL(r.request().url()).pathname);
      if(!m||require(path.join(root,'package.json')).version!==m[1])return r.abort();
      const f=path.resolve(root,m[2]);if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.abort();
      return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
    });
  }
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(String(e));console.error('pageerror',String(e));});
  await p.goto(BASE+'3d.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__studio?.MS,null,{timeout:60000});
  const hit=async l=>phone?l.tap({timeout:15000}):l.click({timeout:15000});
  if(await p.locator('#launchx').isVisible())await hit(p.locator('#launchx'));
  return {ctx,p,hit,errors};
}
async function basePixels(p){
  return p.evaluate(()=>{
    const st=__studio,o=st.S.objs[0],s=Object.values(o.paint.sets)[0],g=s.base.col.getContext('2d'),px=x=>[...g.getImageData(x,100,1,1).data.slice(0,3)];
    return {rep:o.ltex.base.rep,red:[px(64),px(576)],blue:[px(320),px(832)],layer:o.paint.meta.layers.at(-1).name};
  });
}
const red=[255,0,0],blue=[0,0,255];
(async()=>{
  const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const phone of [false,true]){
      const name=phone?'phone':'desktop',t=await open(br,phone),{p,hit}=t;
      await hit(p.locator('[data-shape="Cylinder"]'));
      await p.waitForFunction(()=>__studio.S.objs.length===1);
      // Fixture: a local two-colour Lab frame, 2 x 2 repeat, and a distinct paint layer.
      await p.evaluate(()=>{
        const st=__studio,o=st.S.objs[0],cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');
        g.fillStyle='#ff0000';g.fillRect(0,0,32,64);g.fillStyle='#0000ff';g.fillRect(32,0,32,64);
        for(const slot of ['base','rou','hgt'])if(!st.MS.applyLab(o,{slot,name:'Synthetic stripes',rep:2},cv))throw Error('fixture could not apply '+slot);
        st.MS.PNT.addLayer(o);st.MS.PNT.B.ch.col='#00ff00';st.MS.PNT.fill(o);
      });
      const pre=await basePixels(p);
      assert.deepEqual(pre.red,[red,red],'paint activation must preserve both red repeats');
      assert.deepEqual(pre.blue,[blue,blue],'paint activation must preserve both blue repeats');
      await hit(p.locator('#quick [data-q="mat"]'));
      await hit(p.getByRole('tab',{name:'Lab picture'}));
      const tiling=p.getByLabel('Base colour texture tiling');
      await tiling.selectOption('4');
      await p.waitForFunction(()=>__studio.S.objs[0].ltex.base.rep===4);
      await p.getByLabel('Roughness texture tiling').selectOption('4');
      await p.waitForFunction(()=>__studio.S.objs[0].ltex.rou.rep===4);
      await p.getByLabel('Relief texture tiling').selectOption('4');
      await p.waitForFunction(()=>__studio.S.objs[0].ltex.hgt.rep===4);
      const data=await p.evaluate(()=>{
        const o=__studio.S.objs[0],s=Object.values(o.paint.sets)[0],g=s.base.col.getContext('2d'),px=(c,x)=>[...c.getImageData(x,100,1,1).data.slice(0,3)];
        const sample=c=>[64,192,320,448,576,704,832,960].map(x=>px(c,x));return {base:sample(g),rough:sample(s.base.rou.getContext('2d')),height:sample(s.base.hgt.getContext('2d')),visible:px(s.cv.col.getContext('2d'),192),layers:o.paint.meta.layers.length};
      });
      assert.deepEqual(data.base,[red,blue,red,blue,red,blue,red,blue]);assert.deepEqual(data.visible,[0,255,0]);assert.equal(data.layers,2);const grey=[[76,76,76],[29,29,29],[76,76,76],[29,29,29],[76,76,76],[29,29,29],[76,76,76],[29,29,29]];assert.deepEqual(data.rough,grey);assert.deepEqual(data.height,grey);
      assert.match(await p.getByText(/Relief changes shading/).textContent(),/not geometry/);
      console.log(name,'PASS base and paint pixels before saving');
      if(phone)await hit(p.locator('#menubtn'));
      const dl=p.waitForEvent('download',{timeout:120000});await hit(p.locator('#bSave'));const file=path.resolve(OUT,'material-tiling-'+name+'.zip');await (await dl).saveAs(file);
      console.log(name,'native download',fs.statSync(file).size,'bytes');await t.ctx.close();
      const fresh=await open(br,phone);
      await fresh.hit(fresh.p.locator('#quick [data-q="objects"]'));const pane=fresh.p.locator('[data-page="objects"]');
      await fresh.hit(pane.getByText('Project & files',{exact:true}));const chooser=fresh.p.waitForEvent('filechooser');await fresh.hit(pane.getByRole('button',{name:'Open project'}));await (await chooser).setFiles(file);
      await fresh.p.waitForFunction(()=>__studio.S.objs[0]?.paint?.sets&&Object.keys(__studio.S.objs[0].paint.sets).length>0,null,{timeout:60000});
      const restored=await fresh.p.evaluate(()=>{
        const o=__studio.S.objs[0],s=Object.values(o.paint.sets)[0],g=s.base.col.getContext('2d'),pixel=(c,x)=>[...c.getImageData(x,100,1,1).data.slice(0,3)];const sample=c=>[64,192,320,448,576,704,832,960].map(x=>pixel(c,x));return {repeat:['base','rou','hgt'].map(k=>o.ltex[k].rep),base:sample(g),rough:sample(s.base.rou.getContext('2d')),height:sample(s.base.hgt.getContext('2d')),visible:pixel(s.cv.col.getContext('2d'),192)};
      });
      assert.deepEqual(restored.repeat,[4,4,4]);assert.deepEqual(restored.base,data.base);assert.deepEqual(restored.rough,data.rough);assert.deepEqual(restored.height,data.height);assert.deepEqual(restored.visible,[0,255,0]);
      assert.deepEqual([...t.errors,...fresh.errors],[]);
      console.log(name,'PASS applied tiling 2→4; paint and native project retain both repeats; ZIP',fs.statSync(file).size,'bytes');
      await fresh.ctx.close();
    }
  }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
