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
const results=await p.evaluate(async()=>{
  const H=__hum,results=[];
  const assets=[...H.lib.clothes,...H.lib.hair].filter(x=>x.pack);
  const off={style:'none',color:'#fff'};
  for(const base of ['male','female']){
    H.setBase(base);H.S.weight=base==='male'?.65:.37;await H.apply();
    for(const entry of assets){
      for(const slot of ['suit','top','bottom','hair','shoes','glasses','head'])H.S[slot]={...off};
      H.S[entry.slot].style=entry.id;
      await H.outfit();H.pose(base==='male'?'Candid':'At ease');H.root.updateMatrixWorld(true);
      const mesh=H.root.getObjectByName(entry.id),v=H.validate();
      const b=mesh?.geometry.boundingSphere;
      if(!b||!Number.isFinite(b.radius)||b.radius>1.7||!v.ok)results.push([base,entry.id,b?.radius,v.errs]);
    }
  }
  return results;
});
console.log(JSON.stringify(results).slice(0,600));assert.deepEqual(results,[]);assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
