const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']});
try{
const p=await browser.newPage({viewport:{width:960,height:760}});
const errors=[];p.on('pageerror',e=>{console.log(e.message.slice(0,140));errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,180));errors.push(m.text())}});
await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**',r=>r.fulfill({path:process.cwd()+'/node_modules/three/'+r.request().url().split('0.187.0/')[1],contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
const base=process.env.BASE||'http://127.0.0.1:8945/';
p.setDefaultTimeout(90000);
await p.goto(base+'human.html');
await p.waitForFunction(()=>window.__hx?.H&&document.querySelector('#load.off'));
await p.evaluate(()=>document.querySelector('#editCharacter').click());
await p.waitForURL('**/character.html*');
await p.waitForFunction(()=>window.__hum);
assert.equal(await p.evaluate(()=>__hum.S.liveHair.cut),'ponytail');
await p.evaluate(()=>document.querySelector('#fpre').click());
await p.waitForFunction(()=>__hum.root.getObjectByName('toigo_fisherman_sweater'));
await p.waitForTimeout(1500);
await p.screenshot({path:'/tmp/creator-sienna.png'});
await p.evaluate(()=>document.querySelector('#f3d').click());
await p.waitForURL('**/studio.html*');
await p.waitForFunction(()=>window.__studio);
await p.waitForFunction(()=>location.hash==='');
await p.getByText('Edit source look',{exact:true}).waitFor();
const look=await p.evaluate(()=>new Promise(resolve=>{const req=indexedDB.open('n0fig',1);req.onsuccess=()=>{const read=req.result.transaction('f').objectStore('f').get('editable');read.onsuccess=()=>resolve(read.result.look);};}));
assert.equal(look.top.style,'toigo_fisherman_sweater');
assert.equal(look.liveHair.cut,'ponytail');
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
