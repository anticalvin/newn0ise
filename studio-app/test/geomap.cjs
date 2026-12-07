/* Map feature, browser test (software GL). Needs: node studio-app/test/serve.cjs 8793 (cwd = repo root), Playwright.
   Phone 390 and desktop 1440: open the Map sheet from the Scene tab, search (mocked), place the pin, build from the bundled synthetic sample and from mocked
   Overpass, cancel, network failure with Try again, the five layers as selectable scene objects, then Open in Core: a blank Core scene with the same layers as entities.
   Screenshots go to $OUT (default a temp folder). */
const {chromium}=require(process.env.PW||'/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const fs=require('fs'),os=require('os'),path=require('path');
const BASE=process.env.BASE||'http://127.0.0.1:8793/',OUT=process.env.OUT||fs.mkdtempSync(path.join(os.tmpdir(),'geomap-'));
const SAMPLE=JSON.parse(fs.readFileSync(path.join(__dirname,'../../data/geomap-sample.json'),'utf8'));
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mO88f/PfwAIqwNsm0K3QQAAAABJRU5ErkJggg==','base64');
(async()=>{
  const exe=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));   // Playwright's own browser if installed, else a local Chrome
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'],...(fs.existsSync(chromium.executablePath())?{}:{executablePath:exe})});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  async function session(name,vp,mobile){
    const ctx=await b.newContext({viewport:vp,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1}),p=await ctx.newPage();p.errs=[];
    p.on('pageerror',e=>{p.errs.push(e.message.slice(0,200));console.log('PE',e.message.slice(0,200));});
    let overpass='ok';p.setOverpass=m=>{overpass=m;};
    await p.route('https://tile.openstreetmap.org/**',r=>r.fulfill({body:PNG,contentType:'image/png'}));
    await p.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({json:[{display_name:'Sampletown, Testland',lat:'52.0',lon:'5.0'}],headers:{'access-control-allow-origin':'*'}}));
    await p.route('https://overpass-api.de/**',async r=>{try{if(overpass==='slow')await new Promise(x=>setTimeout(x,15000));overpass==='down'?await r.abort():await r.fulfill({json:SAMPLE.osm,headers:{'access-control-allow-origin':'*'}});}catch(e){}});
    await p.route('https://overpass.kumi.systems/**',r=>overpass==='ok'?r.fulfill({json:SAMPLE.osm,headers:{'access-control-allow-origin':'*'}}):r.abort());
    await p.route('https://s3.amazonaws.com/**',r=>r.abort());
    await p.goto(BASE+'studio.html');await p.waitForFunction(()=>window.__studio&&window.__map);await p.evaluate(()=>{const l=document.getElementById('launch');if(l)l.hidden=true;});await p.waitForTimeout(500);
    return {ctx,p,shot:async n=>p.screenshot({path:path.join(OUT,name+'-'+n+'.png')})};
  }
  for(const [name,vp,mobile] of [['phone',{width:390,height:844},true],['desktop',{width:1440,height:900},false]]){
    const {ctx,p,shot}=await session(name,vp,mobile);
    // open from the Scene tab button
    await p.evaluate(()=>{const t=[...document.querySelectorAll('[data-tab],button')].find(x=>/^scene$/i.test((x.textContent||'').trim()));if(t)t.click();});
    const open=p.getByRole('button',{name:'Open map'});await open.first().evaluate(e=>e.click());
    await p.waitForSelector('#n0-map:not([hidden])');await p.waitForTimeout(300);await shot('sheet');
    const sm=await p.evaluate(()=>{const r=[];document.querySelectorAll('#n0-map button,#n0-map input').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.height<(innerWidth<900?43.5:31.5)||b.width<(innerWidth<900?43.5:31.5)))r.push((e.textContent||e.placeholder||e.getAttribute('aria-label')||'').slice(0,12)+' '+Math.round(b.width)+'x'+Math.round(b.height));});return r;});
    ok(sm.length===0,name+': every control in the sheet is at least 44px (32px on desktop) '+sm.join(', '));
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': no horizontal scroll');
    // build with nothing chosen: asks to pick first
    await p.click('#n0-map .gm-pri');ok(await p.isVisible('#n0-map .gm-warn'),name+': Build without a place asks to pick one');
    // search + pick
    await p.fill('#n0-map .gm-in','Sampletown');await p.click('#n0-map .gm-btn:has-text("Search")');await p.waitForSelector('#n0-map .gm-res');
    await p.click('#n0-map .gm-res');await p.waitForTimeout(200);
    ok(/52\.0000 N, 5\.0000 E/.test(await p.textContent('#n0-map .gm-coords')),name+': search result places the pin');
    // network failure then retry
    p.setOverpass('down');await p.click('#n0-map .gm-seg button:nth-child(1)');await p.click('#n0-map .gm-pri');await p.waitForSelector('#n0-map .gm-err:not([hidden])',{timeout:20000});
    ok(/map servers/.test(await p.textContent('#n0-map .gm-err')),name+': failed download says why and offers Try again');
    p.setOverpass('ok');await p.click('#n0-map .gm-err button');await p.waitForFunction(()=>window.__map.built,null,{timeout:30000});
    let info=await p.evaluate(()=>({objs:window.__map.objects(),notes:document.querySelector('#n0-map .gm-done .gm-note:nth-of-type(2)').textContent,stats:window.__map.built.stats.shown}));
    ok(info.objs.length===5&&info.stats.buildings>40,name+': retry builds five layer objects ('+info.stats.buildings+' buildings)');
    ok(/flat/i.test(info.notes),name+': missing terrain data is reported and the ground is flat');
    await shot('built-flat');
    // the sample (with terrain) replaces the layers, no duplicates
    await p.click('#n0-map .gm-btn:has-text("Try the sample")');await p.waitForFunction(()=>window.__map.built&&window.__map.built.stats.relief>10,null,{timeout:30000});
    ok(await p.evaluate(()=>window.__map.objects().length===5),name+': building again replaces the layers instead of stacking them');
    // cancel a slow download: progress shows with Cancel, then everything is back and the earlier map is kept
    p.setOverpass('slow');await p.click('#n0-map .gm-pri');await p.waitForSelector('#n0-map .gm-prog:not([hidden])');
    ok(await p.isVisible('#n0-map .gm-prog .gm-btn'),name+': progress shows a Cancel button');
    await p.click('#n0-map .gm-prog .gm-btn');await p.waitForSelector('#n0-map .gm-prog',{state:'hidden'});
    ok(!(await p.isVisible('#n0-map .gm-err'))&&await p.evaluate(()=>window.__map.objects().length===5)&&await p.isEnabled('#n0-map .gm-pri'),name+': cancel leaves no error, keeps the earlier map and re-enables Build');
    p.setOverpass('ok');
    await p.evaluate(()=>{document.querySelector('#n0-map [aria-label=Close]')&&document.querySelector('#n0-map header button').click();});await p.waitForTimeout(400);await shot('result');
    ok(await p.evaluate(()=>{const n=document.querySelector('#n0-map');return n.hidden;}),name+': sheet closes');
    if(name==='phone'){const rt=await p.evaluate(async()=>{await window.__studio.roundTrip();return [window.__map.objects().length,window.__map.named()];}).catch(e=>String(e).slice(0,120));ok(Array.isArray(rt)&&rt[1]===5,'phone: save and reopen brings the five map layers back ('+JSON.stringify(rt)+')');}
    ok(p.errs.length===0,name+': no page errors');
    await ctx.close();
  }
  // Studio -> Core
  {
    const {ctx,p,shot}=await session('core',{width:390,height:844},true);
    await p.evaluate(()=>window.__map.open());await p.waitForSelector('#n0-map:not([hidden])');
    await p.click('#n0-map .gm-btn:has-text("Try the sample")');await p.waitForFunction(()=>window.__map.built&&window.__map.built.stats.relief>10,null,{timeout:30000});
    await Promise.all([p.waitForURL(/core\.html/,{timeout:30000}),p.click('#n0-map .gm-done .gm-pri')]);
    await p.waitForFunction(()=>window.__mapImport,null,{timeout:60000});await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>({imp:window.__mapImport,ents:window.n0.exec({cmd:'entity.list'})}));
    const ids=JSON.stringify(r.ents);
    ok(r.imp.ok&&r.imp.placed.length===5,'core: five map layers imported ('+(r.imp.msg||'')+')');
    ok(['terrain','buildings','roads','water','green'].every(k=>ids.includes('map_'+k)),'core: each layer is an editable entity');
    const sel=await p.evaluate(()=>{const e=window.n0.exec({cmd:'entity.set',id:'map_buildings',transform:{position:[0,0,0]}});const g=window.n0.exec({cmd:'entity.inspect',id:'map_buildings'});return {set:e.ok,inspect:g.ok};});
    ok(sel.set&&sel.inspect,'core: a map entity can be inspected and edited');
    await shot('core');
    const add=await p.evaluate(()=>window.n0.exec({cmd:'entity.create',prefab:'prim.box',position:[5,3,5]}));
    ok(add.ok,'core: the user can keep building on top of the map');
    ok(p.errs.length===0,'core: no page errors');
    await ctx.close();
  }
  console.log('screenshots:',OUT);await b.close();process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
