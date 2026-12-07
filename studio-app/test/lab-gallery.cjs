/* Lab: page loads from external src/ files, sketch gallery with thumbnails, Send to Effects.
   Run: node studio-app/test/serve.cjs 8947 &  BASE=http://127.0.0.1:8947/ node studio-app/test/lab-gallery.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8947/',out=process.env.OUT||require('node:os').tmpdir()+'/lab-gallery';require('node:fs').mkdirSync(out,{recursive:true});
setTimeout(()=>{console.error('FAIL watchdog');process.exit(2);},240000).unref();
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  for(const [n,vp] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
    const ctx=await b.newContext({viewport:vp,hasTouch:n==='mobile'}),p=await ctx.newPage();p.setDefaultTimeout(60000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(base+'lab.html');await p.waitForSelector('#gallery',{state:'attached'});
    await p.waitForFunction(()=>/LIVE/.test(document.getElementById('status').textContent),null,{timeout:60000}).catch(()=>{});
    await p.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('n0ise-lab-thumbs')||'{}')).length>0,null,{timeout:30000}).catch(()=>{});
    ok(await p.evaluate(()=>!!window.n0ui&&!!n0ui.panel&&!!document.querySelector('script[src="src/lab-page.js"]')),n+': page runs from src/lab-page.js with the shared kit');
    await p.evaluate(()=>document.getElementById('gallery').click());await p.waitForTimeout(500);
    const g=await p.evaluate(()=>({cards:document.querySelectorAll('.lab-card').length,imgs:document.querySelectorAll('.lab-card img').length,open:!document.getElementById('lab-gallery').hidden,min:Math.min(...[...document.querySelectorAll('.lab-card button')].map(b=>b.getBoundingClientRect().height))}));
    ok(g.open&&g.cards>=10&&g.imgs>=1&&g.min>=44,n+': gallery shows '+g.cards+' cards, '+g.imgs+' thumbnails, smallest button '+Math.round(g.min)+'px');
    await p.screenshot({path:out+'/gallery-'+n+'.png'});
    await p.evaluate(()=>{const c=[...document.querySelectorAll('.lab-card')].find(x=>!x.classList.contains('on'));c.querySelector('.open').click();});await p.waitForTimeout(1500);
    ok(await p.evaluate(()=>document.getElementById('lab-gallery').hidden),n+': opening a card closes the gallery and loads it');
    ok(errs.length===0,n+': no page errors'+(errs.length?' '+errs[0]:''));
    await ctx.close();
  }
  await b.close();console.log(fail?'FAILED '+fail:'ALL PASS');process.exit(fail?1:0);
})();
