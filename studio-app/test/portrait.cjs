// Run with studio-app/test/serve.cjs on port 8935. Use OUT for the PNG path.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:860,height:800}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**',r=>{
      const file=r.request().url().split('0.187.0/')[1];
      return r.fulfill({path:require('node:path').resolve(__dirname,'../../node_modules/three',file),
        contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
    });
    // Keep the simulation time fixed even under slow software rasterization.
    await p.route('**/lab.js*',async r=>{
      const res=await r.fetch();
      const body=(await res.text()).replace('dt=Math.min(.05,(now-last)/1000)','dt=1/30')
        .replace('requestAnimationFrame(loop);','if(window.__frame===10)return;window.__frame=(window.__frame||0)+1;requestAnimationFrame(loop);')
        .replace('setupHair();ui();','window.subject=H;setupHair();ui();');
      await r.fulfill({response:res,body});
    });
    await p.goto((process.env.BASE||'http://127.0.0.1:8935/')+'human.html');
    await p.waitForFunction(()=>window.__frame===10,null,{timeout:100000});
    assert(await p.evaluate(()=>subject.root.getObjectByName(subject.S.suit.style)?.visible&&!subject.S.wear?.on));
    assert.deepEqual(errors,[]);
    await p.addStyleTag({content:'body > *:not(canvas){visibility:hidden!important}'});
    await p.screenshot({path:process.env.OUT||'/tmp/n0-portrait.png'});
  }finally{await browser.close()}
})();
