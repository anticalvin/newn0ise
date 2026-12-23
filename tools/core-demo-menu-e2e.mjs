// Real menu test. Start the site first, set CORE_DEMO_CODE privately, then run this file.
// Optional CORE_LEGACY_BUNDLE points to an earlier local assets/core.js so an actual previous UI can enrol the isolated test profile.
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const code=process.env.CORE_DEMO_CODE,base=process.env.CORE_URL||'http://127.0.0.1:8791/core.html';
if(!code) throw Error('Supply the creator’s public demo code as CORE_DEMO_CODE; it is not checked into this test.');
const personal='test-'+randomUUID(),wrong=code[0]===code[0].toUpperCase()?code[0].toLowerCase()+code.slice(1):code[0].toUpperCase()+code.slice(1);
if(wrong===code) throw Error('Choose a letter-leading code for the case-sensitivity test.');
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
const ctx=await b.newContext({viewport:{width:1440,height:810}}),p=await ctx.newPage(),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
const dlg=p.locator('#x-dlg'),input=dlg.locator('input[type=password]'),dev=p.getByRole('tab',{name:'Development',exact:true});
const pick=title=>p.locator('#x-cols .x-col.cur .x-item').filter({has:p.getByText(title,{exact:true})});
async function enter(){
  await p.goto(base,{waitUntil:'domcontentloaded'});await dev.waitFor();await p.locator('#core-startup').waitFor({state:'hidden'});
  if(await p.locator('#x-boot').isVisible()) {await p.keyboard.press('Space');await p.locator('#x-boot').waitFor({state:'hidden'});}
  await dev.click();await pick('Unlock demos').waitFor();assert.equal(await pick('Lock demos').count(),0);
}
async function activate(title){
  const opt=pick(title);await opt.waitFor(); const selected=await opt.evaluate(e=>e.classList.contains('cur'));await opt.click();if(!selected)await p.keyboard.press('Enter');
}
const answer=async v=>{await input.fill(v);await dlg.getByRole('button',{name:'Continue',exact:true}).click();};
const expectLocked=async()=>{await pick('Unlock demos').waitFor();assert.equal(await pick('Lock demos').count(),0);};
const expectOpen=async()=>{await pick('Lock demos').waitFor();await pick('SOMA / 03').waitFor({state:'attached'});};
async function rejected(v){
  await activate('Unlock demos');await answer(v);
  await p.getByText('Incorrect code or password',{exact:true}).waitFor();
  await expectLocked();
}
try{
  await enter();
  await activate('Unlock demos');await dlg.getByRole('button',{name:'Cancel',exact:true}).click();await expectLocked();
  await rejected(wrong);
  await activate('Unlock demos');await answer(code);await expectOpen();
  assert.equal(await p.evaluate(()=>localStorage.getItem('n0.astra.localDemos')===null),true);
  await activate('Lock demos');await expectLocked();
  await activate('Unlock demos');await answer(code);await expectOpen();await enter();
  console.log('First-time: hidden initially; Cancel and wrong case stay locked; valid shared code works; Lock and reload hide examples. No personal verifier created.');

  const legacy=process.env.CORE_LEGACY_BUNDLE?await readFile(process.env.CORE_LEGACY_BUNDLE):null;
  if(legacy) { await p.route('**/assets/core.js*',r=>r.fulfill({body:legacy,contentType:'text/javascript'})); await enter(); }
  await activate('Unlock demos');
  if(!legacy)await dlg.getByRole('button',{name:'Use a personal password',exact:true}).click();
  await answer(personal);await answer(personal);await expectOpen();
  if(legacy)await p.unroute('**/assets/core.js*');
  await enter();await activate('Unlock demos');
  assert.equal(await dlg.getByRole('button',{name:'Use a personal password'}).count(),0);
  await dlg.getByRole('button',{name:'Cancel',exact:true}).click();
  await rejected(code);await activate('Unlock demos');await answer(personal);await expectOpen();await activate('Lock demos');await expectLocked();
  assert.deepEqual(errors,[]);
  console.log((legacy?'Previously enrolled in the old UI':'Individually enrolled')+': no alternate option; shared code rejected; same personal password works, then relocks. No page errors.');
}finally{await ctx.close();await b.close();}
