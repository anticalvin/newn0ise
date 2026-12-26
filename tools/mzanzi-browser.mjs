// UI smoke on the actual launcher/homepage, with a synthetic client. No network auth or real emails.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
const b=await launch({width:390,height:844,mobile:true});
const wait=async expr=>{for(let i=0;i<100;i++){if(await b.eval(expr)===true)return;await b.sleep(80)}throw Error('Timed out: '+expr)};
const click=async selector=>{
  const expr = `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const hit=document.elementFromPoint(x,y);return {x,y,hit:hit?.outerHTML?.slice(0,180),ok:!!hit&&(e===hit||e.contains(hit))}})()`;
  let rect;for(let i=0;i<20;i++){rect=await b.eval(expr);if(rect?.ok)break;await b.sleep(100)}
  assert.ok(rect?.ok,selector+' not hittable: '+JSON.stringify(rect));
  // Emulated compact touchscreen; CDP mouse dispatch does not reliably generate a click here.
  await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(rect.x),y:Math.round(rect.y)}]});
  await b.sleep(70);
  await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
};
try{
  await b.send('Network.enable');
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await b.send('Network.setBypassServiceWorker',{bypass:true});
  await b.send('Network.setBlockedURLs',{urls:['https://*']});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
    const id='00000000-0000-0000-0000-000000000001',room='00000000-0000-0000-0000-000000000099';
    let session=null,notify=()=>{},member=null;
    window.fixtureRPC=[];
    window.supabase={createClient:()=>({auth:{
      getSession:async()=>({data:{session}}),
      onAuthStateChange:cb=>{notify=cb;return {data:{subscription:{unsubscribe(){}}}}},
      signInWithPassword:async p=>{session={user:{id,email:p.email},access_token:'fixture'};notify('SIGNED_IN',session);return {data:{session}}},
      signOut:async()=>{session=null;notify('SIGNED_OUT',null);return {}},
      signUp:async()=>({data:{session:null}})
    },rpc:async(method,p)=>{window.fixtureRPC.push(method);
      if(method==='mzanzi_host'){member={user_id:id,display_name:p.p_name,character:p.p_character};return {data:{id:room,city:p.p_city,host_id:id,invite_code:'a'.repeat(32)}}}
      if(method==='mzanzi_lobby')return {data:{id:room,city:'cape-town',host_id:id,invite_code:'a'.repeat(32),members:[member]}};
      return {data:null}
    }})};
  })();`});
  assert.equal(await b.open('/index.html','Boolean(document.querySelector(".n0-account-dialog[open]"))'),true);
  // Wait for the dynamically loaded dialog stylesheet before computing target coordinates.
  await wait("getComputedStyle(document.querySelector('.n0-account-dialog')).backgroundColor==='rgb(21, 21, 25)'");
  // Account identity is platform-wide even when opened from the game.
  const checkBrand=async()=>assert.equal(await b.eval(`(()=>{const d=document.querySelector('.n0-account-dialog');return /n0ise account/i.test(d.innerText)&&!/mzanzi|mzani/i.test(d.innerText)})()`),true);
  await checkBrand();
  await click('[data-mode="signin"]');await wait("document.querySelector('#n0-account-title').textContent==='Welcome back.'");
  await checkBrand();
  await click('[data-mode="signup"]');await wait("document.querySelector('#n0-account-title').textContent==='Create your n0ise account.'");
  // Modal fit and native guest dismissal on compact portrait.
  assert.equal(await b.eval(`(()=>{const r=document.querySelector('.n0-account-dialog').getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()`),true);
  await click('[data-guest]');await wait('!document.querySelector(".n0-account-dialog[open]")');
  assert.equal(await b.eval('localStorage.getItem("n0ise.account-prompt.v1")'),'1');
  assert.equal(await b.open('/hub.html','Boolean(document.querySelector("[data-n0-account]"))'),true);
  await b.sleep(300);assert.equal(await b.eval('Boolean(document.querySelector(".n0-account-dialog[open]"))'),false);
  assert.equal(await b.open('/mzanzi.html','Boolean(document.querySelector("#play"))'),true);
  await click('label:has(input[name=mode][value=online])');await wait('document.querySelector("#play").textContent==="Open Online lobby"');
  await click('#play');await wait('Boolean(document.querySelector(".n0-account-dialog[open]"))');
  await checkBrand();
  await b.eval(`(()=>{const f=document.querySelector('.n0-account-dialog form');f.elements.email.value='fixture@example.invalid';f.elements.password.value='fixturepass';return true})()`);
  await click('.n0-account-dialog [type=submit]');await wait('Boolean(document.querySelector("dialog[aria-label][open]:not(.n0-account-dialog)"))');
  await click('dialog[aria-label="Mzanzi Online private lobby"] section button');
  await wait('document.body.textContent.includes("1 joined")');
  assert.equal(await b.eval('window.fixtureRPC.includes("mzanzi_host")&&window.fixtureRPC.includes("mzanzi_heartbeat")'),true);
  await click('dialog[aria-label="Mzanzi Online private lobby"] > button:last-child');
  await wait('window.fixtureRPC.includes("mzanzi_leave")');
  assert.equal(await b.eval('Boolean(document.querySelector("dialog[open]"))'),false);
  console.log('PASS: compact launcher, guest dismissal, sign-in gate, private host roster and leave (mock transport).');
}catch(e){mkdirSync('tools/out/mzanzi',{recursive:true});await b.shot('tools/out/mzanzi/failure.png');console.error('Visible UI:',await b.eval('document.body.innerText.slice(0,1500)'),b.errors.slice(-6));throw e}finally{b.close()}
