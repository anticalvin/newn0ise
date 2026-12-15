const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']});
try{
const p=await browser.newPage({viewport:{width:960,height:760}});
const errors=[];p.on('pageerror',e=>{console.log(e.message.slice(0,140));errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**',r=>r.fulfill({path:process.cwd()+'/node_modules/three/'+r.request().url().split('0.187.0/')[1],contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await p.goto((process.env.BASE||'http://127.0.0.1:8945/')+'character.html');
await p.waitForFunction(()=>window.__hum,null,{timeout:90000});
await p.evaluate(async()=>{
  const h=__hum;
  await __setState({...h.S,base:'female',gender:0,ident:'Defined',identK:.58,asym:.22,seed:4,race:{african:.23,asian:.30,caucasian:.47},tone:.56,iris:1.11,pose:'Portrait',hair:{style:'elvs_wavy_bob',color:'#543123'},suit:{style:'none'},top:{style:'toigo_fisherman_sweater',color:'#fff'},bottom:{style:'toigo_wool_pants',color:'#fff'}});
  document.querySelectorAll('#ftabs button')[2].click();
});
const shot=async n=>{await p.waitForTimeout(1000);await p.screenshot({path:'/tmp/creator-'+n+'.png',timeout:90000});};
await shot('mesh');
const press=async t=>p.evaluate(t=>{const b=[...document.querySelectorAll('#fp button')].find(b=>b.textContent===t);if(!b)throw Error(t);b.click()},t);
await press('Ponytail');await p.waitForFunction(()=>__hum.S.liveHair);
await p.waitForTimeout(900);
for(const a of ['Front','¾','Right','Back','Front','Full']){await press(a);await p.waitForFunction(()=>window.__hum.S.liveHair);await shot(a)}
await p.evaluate(()=>document.querySelectorAll('#ftabs button')[4].click());
await press('Living');await shot('idle');
const check=await p.evaluate(async()=>{
  const h=__hum,c=h.exportCharacter();await h.importCharacter(c);
  return [h.validate(),c.groom,h.S.top.style,h.S.bottom.style];
});
assert(check[0].ok&&check[1].cut==='ponytail'&&check[2]==='toigo_fisherman_sweater'&&check[3]==='toigo_wool_pants');
await p.setViewportSize({width:390,height:844});
await p.evaluate(()=>document.querySelectorAll('#ftabs button')[2].click());await press('Front');await shot('phone');
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
