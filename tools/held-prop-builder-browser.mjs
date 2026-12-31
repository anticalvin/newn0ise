// Real Character Builder: ordinary static props, hand and stance, editable save
// and restore. No game action machinery is exercised.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import { readFile } from 'node:fs/promises';
// Use the same checked-in pinned Three version from node_modules in CI.
const b=await launch({width:700,height:650,async request(q,r){
  const path=new URL(q.url,'http://fixture.local').pathname;
  if(path!=='/character.html')return false;
  const html=(await readFile('character.html','utf8')).replaceAll('https://cdn.jsdelivr.net/npm/three@0.187.0/','/node_modules/three/');
  r.writeHead(200,{'content-type':'text/html'});r.end(html);return true;
}});
const wait=async(expr,ms=80000)=>{const start=Date.now();while(Date.now()-start<ms){if(await b.eval(expr)===true)return;await b.sleep(150)}throw Error('Timed out '+expr+'; '+JSON.stringify(b.errors.slice(-6)))};
const click=async expr=>assert.equal(await b.eval(`(()=>{const el=${expr};if(!el)return false;el.click();return true})()`),true);
const byText=(sel,t)=>`[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(t)})`;
try {
  await b.send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await b.send('Network.setBypassServiceWorker',{bypass:true});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('n0.figtier','Low');localStorage.setItem('n0.figlight','Showroom');localStorage.setItem('n0.figtab','0');"});
  assert.equal(await b.open('/character.html','!!window.__hum&&!!window.__held&&!!window.__cam'),true);
  console.log('Actual Character Builder ready');
  await b.eval('window.__hum.S.living=false; if(window.__hum.S.hairLive)window.__hum.S.hairLive.on=false; true');
  await click(byText('#ftabs .tab','Pose'));
  await wait('!!document.querySelector("#fp [data-asset=phone]")');
  assert.equal(await b.eval('[...document.querySelectorAll("#fp [data-asset]")].filter(x=>x.querySelector("img")?.src.includes("/human/h/")).length'),6);
  await click('document.querySelector("#fp [data-asset=phone]")');
  await wait('window.__hum.S.held?.id==="phone"&&window.__held.active?.p.id==="phone"');
  assert.equal(await b.eval('window.__held.active.p.group.parent.name'),'wrist.R');
  await click(byText('#fp button.chip','Left'));
  await wait('window.__held.active?.sd==="L"&&window.__held.active.p.group.parent.name==="wrist.L"');
  console.log('Phone pose, right/left wrist placement passed');
  await click('document.querySelector("#fp [data-asset=laptop]")');
  await wait('window.__held.active?.p.id==="laptop"');
  await click(byText('#fp button.chip','Open'));
  await wait('window.__held.active?.p.id==="laptop"&&window.__held.active.st==="open"');
  const doc=await b.eval('window.__hum.exportCharacter()');
  assert.equal(doc.look.held.id,'laptop');assert.equal(doc.look.held.hand,'L');assert.equal(doc.look.held.stance,'open');
  assert.equal(await b.eval('window.__hum.validate().ok'),true);
  await click(byText('#fp button.chip','Put it down'));
  await wait('!window.__held.active&&!window.__hum.S.held');
  await b.eval(`window.__setState(${JSON.stringify(doc.look)}).then(()=>true)`,120000);
  await wait('window.__held.active?.p.id==="laptop"&&window.__held.active.sd==="L"&&window.__held.active.st==="open"');
  console.log('Open laptop and editable character restore passed');
  assert.equal(await b.eval('window.__hum.validate().ok'),true);
  assert.deepEqual(b.errors,[]);
} catch(e){console.error('Browser errors',b.errors.slice(-12),'logs',b.logs.slice(-12));throw e} finally {b.close()}
