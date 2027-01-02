// UI smoke on the actual launcher/homepage, with a synthetic client. No network auth or real emails.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
// Stub only the destination pages to prove the launcher's exact navigation/state
// without loading full Core or Character Builder on the compact preview device.
const b=await launch({width:390,height:844,mobile:true,request(q,r){
  const u=new URL(q.url,'http://fixture.invalid');
  const destination=u.pathname==='/core.html'&&u.searchParams.get('mzanzi')==='1'?'core':
    u.pathname==='/character.html'&&u.searchParams.get('from')==='mzanzi'?'builder':null;
  if(!destination)return false;
  r.writeHead(200,{'content-type':'text/html'});
  r.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="fixture-destination" data-kind="'+destination+'"><a href="/mzanzi.html">Back to launcher</a></main>');
  return true;
}});
const wait=async expr=>{for(let i=0;i<100;i++){if(await b.eval(expr)===true)return;await b.sleep(80)}throw Error('Timed out: '+expr)};
const visible=selector=>b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return !!(e&&e.getClientRects().length&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden')})()`);
const selected=name=>b.eval(`document.querySelector('input[name="${name}"]:checked')?.value`);
const formData=()=>b.eval('Object.fromEntries(new FormData(document.querySelector("#launch")))');
const layout=async width=>{
  const m=await b.eval('({w:innerWidth,scroll:document.documentElement.scrollWidth})');
  assert.ok(Math.abs(m.w-width)<=1&&m.scroll<=m.w+1,'Horizontal layout overflow: '+JSON.stringify(m));
};
const select=async(name,value)=>{
  await click(`label:has(input[name=${name}][value=${value}])`);
  await wait(`document.querySelector('input[name="${name}"][value="${value}"]').checked`);
  assert.equal(await selected(name),value);
};
const fieldName=async value=>b.eval(`(()=>{const n=document.querySelector('#name');n.value=${JSON.stringify(value)};n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));return n.value})()`);
const gamepad=async (index,observed)=>{
  await b.eval(`window.fixtureGamepad.buttons[${index}].pressed=true`);
  // Hold a single real input until the requested transition is observed. A
  // fixed 100 ms pulse can fall between software-rendered frames in CI.
  try{if(observed)await wait(observed);else await b.sleep(100);}finally{await b.eval(`window.fixtureGamepad.buttons[${index}].pressed=false`);}
  await b.sleep(100);
};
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
    let session=null,notify=()=>{},member=null,hostCity=null;
    window.fixtureRPC=[];
    window.fixtureGamepad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.fixtureGamepad]});
    window.supabase={createClient:()=>({auth:{
      getSession:async()=>({data:{session}}),
      onAuthStateChange:cb=>{notify=cb;return {data:{subscription:{unsubscribe(){}}}}},
      signInWithPassword:async p=>{session={user:{id,email:p.email},access_token:'fixture'};notify('SIGNED_IN',session);return {data:{session}}},
      signOut:async()=>{session=null;notify('SIGNED_OUT',null);return {}},
      signUp:async()=>({data:{session:null}})
    },rpc:async(method,p)=>{window.fixtureRPC.push(method);
      if(method==='n0ise_profile_get')return {data:{username:'Fixture_Player'}};
      if(method==='mzanzi_host'){hostCity=p.p_city;window.fixtureHost=p;member={user_id:id,display_name:'@Fixture_Player',character:p.p_character};return {data:{id:room,city:p.p_city,host_id:id,invite_code:'a'.repeat(32)}}}
      if(method==='mzanzi_presence')return {data:{server_time:new Date().toISOString(),peers:[]}};
      if(method==='mzanzi_lobby')return {data:{id:room,city:hostCity,host_id:id,invite_code:'a'.repeat(32),members:[member]}};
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
  await wait('document.querySelector(".mz").dataset.city==="joburg"');
  await wait('Array.from(document.querySelectorAll(".mz-brand img,.mz-city-art")).every(i=>i.complete&&i.naturalWidth>0)&&document.querySelectorAll(".mz-city-art").length===3');
  await layout(390);
  mkdirSync("tools/out/mzanzi",{recursive:true});
  await b.shot("tools/out/mzanzi/launcher-portrait.png");
  assert.equal(await b.eval("document.querySelector('#play').getBoundingClientRect().bottom<=innerHeight+1"),true,"Primary action should fit on 390×844 by default");
  assert.deepEqual(await formData(),{mode:'story',kind:'sienna',name:'Sienna',city:'cape-town'});
  assert.equal(await visible('#resume'),false);
  assert.equal(await visible('#starting-city'),false);
  assert.equal(await visible('#builder'),false);
  // All inputs are still native radios, with visible labels and a shared FormData contract.
  for(const name of ['mode','kind','city'])assert.equal(await b.eval(`document.querySelectorAll('input[type="radio"][name="${name}"]').length`),3);
  // Controller D-pad/A can focus and activate real native radio choices.
  await b.eval(`document.querySelector('input[name="mode"][value="story"]').focus()`);
  await gamepad(13);await wait('document.activeElement?.name==="mode"&&document.activeElement.value==="roam"');
  await gamepad(0);await wait('document.querySelector("input[name=mode][value=roam]").checked');
  assert.equal(await b.eval('document.querySelector("#play").textContent'),'Enter Roam');
  assert.equal(await visible('#resume'),false);
  assert.equal(await visible('#starting-city'),true);
  for(const [city,art] of [['joburg','Jozi|Johannesburg'],['durban','Durban'],['cape-town','Cape Town']]){
    await select('city',city);
    await wait(`document.querySelector('.mz').dataset.city===${JSON.stringify(city)}`);
    assert.match(await b.eval('document.querySelector("#city-name").textContent'),new RegExp(art,'i'));
    await wait(`Array.from(document.querySelectorAll(".mz-city-art")).every(i=>Number(getComputedStyle(i).opacity)===(i.dataset.city===${JSON.stringify(city)}?1:0))`);
  }
  // A selected segment must be visually different, not only semantically checked.
  await wait(`(()=>{const active=document.querySelector('label:has(input[name="city"]:checked)');const inactive=document.querySelector('label:has(input[name="city"]:not(:checked))');return getComputedStyle(active).backgroundColor!==getComputedStyle(inactive).backgroundColor})()`);
  // A custom look is optional and is the only mode that exposes Character Builder.
  await select('kind','custom');
  assert.equal(await visible('#builder'),true);
  assert.equal(await b.eval('document.querySelector("#name").required'),true);
  assert.equal(await fieldName(''),'');
  assert.equal(await b.eval('document.querySelector("#launch").checkValidity()'),false);
  await fieldName('Nomsa QA');
  assert.equal(await b.eval('document.querySelector("#launch").checkValidity()'),true);
  await select('kind','male');
  assert.equal(await visible('#builder'),false);
  assert.equal((await formData()).name,'Jules');
  await select('kind','custom');
  assert.equal((await formData()).name,'Nomsa QA','Custom name lost when switching characters');
  assert.equal(await visible('#builder'),true);
  await select('city','durban');
  await click('#play');await wait('document.querySelector("#status").textContent.includes("Character Builder first")');
  assert.equal(await b.eval('location.pathname'),'/mzanzi.html');
  // The existing Character Builder is a real navigation destination. Check the
  // launcher-to-builder draft and return state without pretending to exercise the builder itself.
  await click('#builder');await wait('document.querySelector("#fixture-destination")?.dataset.kind==="builder"');
  assert.deepEqual(await b.eval('JSON.parse(sessionStorage.getItem("n0.mzanzi.draft.v1"))'),{mode:'roam',kind:'custom',name:'Nomsa QA',city:'durban'});
  assert.equal(await b.open('/mzanzi.html','Boolean(document.querySelector("#play"))'),true);
  await wait('document.querySelector(".mz").dataset.city==="durban"');
  assert.deepEqual(await formData(),{mode:'roam',kind:'custom',name:'Nomsa QA',city:'durban'});
  await select('kind','male');
  // Seed only a local fixture save after fresh-start checks. Resume must not
  // silently change the current save's city.
  await b.eval('localStorage.setItem("n0ise.world.save.v1",JSON.stringify({v:1,region:"durban",lat:-29.85,lon:31.02}))');
  await b.eval('document.querySelector("#launch").dispatchEvent(new Event("change",{bubbles:true}))');
  await wait('!document.querySelector("#resume").hidden');
  await click('#resume');await wait('document.querySelector("#fixture-destination")?.dataset.kind==="core"');
  assert.equal(await b.eval('new URLSearchParams(location.search).has("lat")'),false);
  assert.equal(await b.eval('new URLSearchParams(location.search).has("lon")'),false);
  assert.equal(await b.eval('new URLSearchParams(location.search).get("resume")'),'1');
  assert.deepEqual(await b.eval('JSON.parse(sessionStorage.getItem("n0.mzanzi.launch.v1"))'),{mode:'roam',kind:'male',name:'Jules',city:'durban'});
  assert.equal(await b.open('/mzanzi.html','Boolean(document.querySelector("#play"))'),true);
  // Fresh Story fixes its actual route independently of prior Roam selection.
  await b.eval('localStorage.removeItem("n0ise.world.save.v1")');
  await select('city','cape-town');
  await select('mode','story');
  assert.equal(await visible('#starting-city'),false);
  assert.equal(await b.eval('document.querySelector(".mz").dataset.city'),'joburg');
  await click('#play');await wait('document.querySelector("#fixture-destination")?.dataset.kind==="core"');
  assert.equal(await b.eval('new URLSearchParams(location.search).get("lat")'),'-26.2041');
  assert.equal(await b.eval('new URLSearchParams(location.search).get("lon")'),'28.0473');
  assert.equal(await b.open('/mzanzi.html','Boolean(document.querySelector("#play"))'),true);
  // Check the broad landscape layout too, then return to the compact portrait for lobby use.
  await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await layout(1280);
  await b.shot("tools/out/mzanzi/launcher-desktop.png");
  assert.equal(await b.eval("document.querySelector('#play').getBoundingClientRect().bottom<=innerHeight+1"),true,"Primary action should fit on desktop by default");
  assert.equal(await visible('#play'),true);
  await select('mode','roam');
  await select('city','cape-town');
  await wait('document.querySelector(".mz").dataset.city==="cape-town"');
  await b.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await layout(390);
  await select('mode','online');await wait('document.querySelector("#play").textContent==="Open Online lobby"');
  assert.equal(await visible('#resume'),false);
  await click('#play');await wait('Boolean(document.querySelector(".n0-account-dialog[open]"))');
  await checkBrand();
  // B cancels the modal instead of navigating away from the launcher.
  await gamepad(1,'!document.querySelector(".n0-account-dialog[open]")');
  assert.equal(await b.eval('location.pathname'),'/mzanzi.html');
  assert.equal(await selected('mode'),'online');
  await wait('!document.querySelector("#play").disabled');
  await click('#play');await wait('Boolean(document.querySelector(".n0-account-dialog[open]"))');
  await click('[data-guest]');await wait('!document.querySelector(".n0-account-dialog[open]")');
  await wait('!document.querySelector("#play").disabled');
  assert.equal(await b.eval('window.fixtureRPC.length'),0,'Guest unexpectedly opened a lobby');
  await click('#play');await wait('Boolean(document.querySelector(".n0-account-dialog[open]"))');
  await checkBrand();
  await b.eval(`(()=>{const f=document.querySelector('.n0-account-dialog form');f.elements.email.value='fixture@example.invalid';f.elements.password.value='fixturepass';return true})()`);
  await click('.n0-account-dialog [type=submit]');await wait('Boolean(document.querySelector("dialog[aria-label][open]:not(.n0-account-dialog)"))');
  assert.equal(await b.eval(`document.querySelector('dialog[aria-label="Mzanzi Online private lobby"]').textContent.includes('Playing online as @Fixture_Player')`),true);
  await click('dialog[aria-label="Mzanzi Online private lobby"] section button');
  await wait('document.body.textContent.includes("1 joined")');
  assert.deepEqual(await b.eval('window.fixtureHost'),{p_name:'Jules',p_city:'cape-town',p_character:{kind:'male'}});
  assert.equal(await b.eval('window.fixtureRPC.includes("mzanzi_host")&&window.fixtureRPC.includes("mzanzi_heartbeat")'),true);
  await click('dialog[aria-label="Mzanzi Online private lobby"] > button:last-child');
  await wait('window.fixtureRPC.includes("mzanzi_leave")');
  assert.equal(await b.eval('Boolean(document.querySelector("dialog[open]"))'),false);
  // A real launch button transfers the server-selected city plus an opaque
  // per-tab membership ticket, without leaving the private lobby or copying saves.
  await click('#play');await wait('Boolean(document.querySelector("dialog[aria-label][open]:not(.n0-account-dialog)"))');
  await click('dialog[aria-label="Mzanzi Online private lobby"] section button');
  await wait('document.body.textContent.includes("1 joined")');
  await wait('Array.from(document.querySelectorAll("dialog button")).some(b=>b.textContent==="Launch game"&&!b.disabled)');
  await b.eval('Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent==="Launch game").click()');
  await wait('document.querySelector("#fixture-destination")?.dataset.kind==="core"');
  assert.equal(await b.eval('new URLSearchParams(location.search).get("start")'),'mzanzi-online');
  assert.equal(await b.eval('new URLSearchParams(location.search).get("online")'),'1');
  assert.equal(await b.eval('new URLSearchParams(location.search).has("lat")||new URLSearchParams(location.search).has("invite")'),false);
  const online=await b.eval('JSON.parse(sessionStorage.getItem("n0.mzanzi.online.v1"))');
  assert.equal(online.city,'cape-town');assert.match(online.build,/^[a-f0-9]{10}$/);assert.match(online.bundle,/^[a-f0-9]{8}$/);
  assert.equal(await b.eval('JSON.parse(sessionStorage.getItem("n0.mzanzi.launch.v1")).mode'),'online');
  // The intercepted Core destination keeps this browser suite light. Exercise
  // the actual native authorizer/HUD on that launched URL with a synthetic
  // outdoor world and RPC server (the four-client scene test covers markers).
  await b.eval(`(async()=>{
    const ticket=JSON.parse(sessionStorage.getItem('n0.mzanzi.online.v1')), friend='00000000-0000-0000-0000-000000000002';
    const run='00000000-0000-0000-0000-000000000008', members=[{user_id:ticket.user,display_name:'Host'},{user_id:friend,display_name:'Friend with a deliberately lengthy name'}];
    const target={label:'Rally the crew',x:-1197,z:4358,radius:20};
    let mission={run:null}, sequence=1;
    window.fixtureMissionCalls=[];window.fixtureMissionButtonClicks=0;window.fixtureMissionEvents=[];
    const client={rpc:async(method,p)=>{
      if(method==='mzanzi_lobby')return {data:{id:ticket.id,city:ticket.city,host_id:ticket.user,members}};
      if(method==='mzanzi_heartbeat')return {data:null};
      if(method==='mzanzi_presence')return {data:{server_time:new Date().toISOString(),peers:[{...members[1],x:target.x,z:target.z,yaw:0,updated_at:new Date().toISOString(),seq:sequence++}]}};
      if(method==='mzanzi_mission'){
        window.fixtureMissionCalls.push({...p});
        if(p.p_action==='start')mission={run,kind:'market-run',status:'active',revision:1,stage:1,stages:3,host_id:ticket.user,objective:target,roster:members.map(m=>({...m,checked:false}))};
        if(p.p_action==='checkin')mission.roster[0].checked=true;
        return {data:structuredClone(mission)};
      }
      return {data:null};
    }};
    const world={active:true,ready:true,mode:'play',regionKey:'capetown',walker:{...target,y:3,yaw:0},origin:{x:-1000,z:4000},groundAt:()=>3,tilePending:()=>false};
    const {authorizeOnlineWorld}=await import('/ui/mzanzi-world.js');
    const s=await authorizeOnlineWorld({client,auth:{getAccountSession:async()=>({user:{id:ticket.user}})},build:async()=>ticket.build,loadedBundle:()=>ticket.bundle});
    s.attach(world);window.fixtureMissionSession=s;window.fixtureMissionTimer=setInterval(()=>s.update(),40);
    const primary=document.querySelector('#mzanzi-mission button');
    primary.addEventListener('click',()=>window.fixtureMissionButtonClicks++);
    for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{
      const row={type,target:e.target?.tagName||'',onButton:primary.contains(e.target),prevented:e.defaultPrevented,x:e.clientX??e.changedTouches?.[0]?.clientX??null,y:e.clientY??e.changedTouches?.[0]?.clientY??null};
      window.fixtureMissionEvents.push(row);queueMicrotask(()=>{row.prevented=e.defaultPrevented;});
    },{capture:true,passive:true});
    window.fixtureAdvance=()=>{mission.revision=2;mission.stage=2;mission.objective={label:'Collect market supplies',x:-1252,z:4360,radius:20};mission.roster.forEach(m=>m.checked=false);};
    return true;
  })()`);
  await wait('document.querySelector("#mzanzi-mission button")?.textContent==="Start mission"&&!document.querySelector("#mzanzi-mission button").disabled');
  const panelRect=await b.eval('(()=>{const r=document.querySelector("#mzanzi-online-status").getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight}})()');
  assert.ok(panelRect.left>=0&&panelRect.right<=panelRect.w&&panelRect.top>=58&&panelRect.bottom<=panelRect.h,'Compact mission panel overflows or obscures top HUD');
  // Probe actual compact viewport touch input first. Preserve a received
  // native click as the only activation; never replace a click which failed
  // to produce the actual RPC. Some CDP touch sequences on the intercepted,
  // unstyled destination produce no native click (the earlier CI screenshot
  // showed the untouched, enabled button). In that case alone use actual CDP
  // mouse input, with emulation off, and retain the same hit and RPC checks.
  const missionRect=()=>b.eval('(()=>{const e=document.querySelector("#mzanzi-mission button");const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return {x,y,hit:h===e&&!e.disabled,target:h?.outerHTML?.slice(0,180),pointerEvents:getComputedStyle(e).pointerEvents}})()');
  // The intercepted destination can still be in a browser-native navigation
  // transition when its mission panel first becomes enabled. Wait until the
  // real hit test and geometry are stable, then use the same actual touch.
  let touchProbe=await missionRect(),stable=0;
  for(let i=0;i<70&&stable<2;i++){
    await b.sleep(100);
    const next=await missionRect();
    stable=next.hit&&next.pointerEvents!=='none'&&touchProbe.hit&&Math.abs(next.x-touchProbe.x)<1&&Math.abs(next.y-touchProbe.y)<1?stable+1:0;
    touchProbe=next;
  }
  assert.ok(stable>=2&&touchProbe.hit&&touchProbe.pointerEvents!=='none','Mission button is not hittable after stable layout: '+JSON.stringify(touchProbe));
  await click('#mzanzi-mission button');
  for(let i=0;i<12&&await b.eval('window.fixtureMissionButtonClicks===0');i++)await b.sleep(100);
  const touchEvents=await b.eval('({clicks:window.fixtureMissionButtonClicks,events:window.fixtureMissionEvents,startCalls:window.fixtureMissionCalls.filter(p=>p.p_action==="start").length})');
  console.log('Compact mission touch probe:',JSON.stringify({hit:touchProbe,...touchEvents}));
  if(touchEvents.clicks===0){
    assert.equal(touchEvents.startCalls,0,'Touch activated a hidden mission action without click');
    assert.ok(!touchEvents.events.some(e=>e.onButton&&e.prevented),'Actual mission touch was prevented; do not mask event handling');
    await b.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    const missionButton=await missionRect();
    assert.ok(missionButton.hit,'Mission button is not hittable after input switch');
    await b.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:missionButton.x,y:missionButton.y});
    await b.send('Input.dispatchMouseEvent',{type:'mousePressed',x:missionButton.x,y:missionButton.y,button:'left',buttons:1,clickCount:1});
    await b.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:missionButton.x,y:missionButton.y,button:'left',buttons:0,clickCount:1});
  }
  await wait('window.fixtureMissionButtonClicks===1');
  await wait('window.fixtureMissionCalls.filter(p=>p.p_action==="start").length===1');
  await wait('document.querySelector("#mzanzi-mission")?.textContent.includes("MARKET RUN · 1 / 3")');
  await wait('document.querySelector("#mzanzi-mission button")?.textContent==="Check in"&&!document.querySelector("#mzanzi-mission button").disabled');
  // A real keyboard event uses the same explicit mission action, not an underlying punch.
  await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'u',code:'KeyU',windowsVirtualKeyCode:85});
  await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'u',code:'KeyU',windowsVirtualKeyCode:85});
  await wait('window.fixtureMissionCalls.filter(p=>p.p_action==="checkin").length===1');
  await wait('document.querySelector("#mzanzi-mission")?.textContent.includes("1/2 confirmed")');
  await b.shot('tools/out/mzanzi/mission-checked-in.png');
  await b.eval('window.fixtureAdvance()');await wait('document.querySelector("#mzanzi-mission")?.textContent.includes("MARKET RUN · 2 / 3")');
  assert.equal(await b.eval('document.querySelector("#mzanzi-mission button").disabled'),true);
  await b.eval('clearInterval(window.fixtureMissionTimer);window.fixtureMissionSession.destroy()');
  assert.equal(await b.eval('Boolean(document.querySelector("#mzanzi-online-status"))'),false);
  console.log('PASS: touch launcher, compact mouse/keyboard mission HUD and shared stage transitions on the authorized synthetic-world destination; no live account or full streamed GPU scene.');

}catch(e){mkdirSync('tools/out/mzanzi',{recursive:true});await b.shot('tools/out/mzanzi/failure.png');console.error('Visible UI:',await b.eval('document.body.innerText.slice(0,1500)'),b.errors.slice(-6));console.error('Mission action evidence:',await b.eval('({clicks:window.fixtureMissionButtonClicks||0,actions:(window.fixtureMissionCalls||[]).map(p=>p.p_action),events:window.fixtureMissionEvents||[]})'));throw e}finally{b.close()}
