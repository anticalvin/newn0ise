// Native DOM navigation of the real launcher, with only the heavy Core
// destination intercepted. No external media or remote account requests.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:390,height:844,mobile:true,request(q,r){
 if(new URL(q.url,'http://fixture.invalid').pathname!=='/core.html')return false;
 r.writeHead(200,{'content-type':'text/html'});r.end('<!doctype html><main id="dest">Core handoff</main>');return true;
}});
const wait=async expr=>{for(let i=0;i<100;i++){if(await b.eval(expr)===true)return;await b.sleep(100)}throw Error('Timed out: '+expr)};
const visible=async selector=>b.eval(`!!(document.querySelector(${JSON.stringify(selector)}).getClientRects().length&&!document.querySelector(${JSON.stringify(selector)}).closest('[hidden]'))`);
const click=async selector=>{const q=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await b.click(q.x,q.y)};
try{
 await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['https://*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.pad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad],configurable:true});`});
 assert.ok(await b.open('/mzanzi.html','!!document.querySelector("#play")'));await wait('document.querySelector(".mz").dataset.city==="joburg"');
 assert.equal(await visible('#starting-city'),false);assert.equal(await visible('#resume'),false);
 // Actual synthetic gamepad D-pad and confirm move to Roam native radio.
 await b.eval('document.querySelector("input[value=story]").focus();pad.buttons[13].pressed=true;');await wait('document.activeElement?.value==="roam"');await b.eval('pad.buttons[13].pressed=false');await b.sleep(80);await b.eval('pad.buttons[0].pressed=true');await wait('document.querySelector("input[value=roam]").checked');await b.eval('pad.buttons[0].pressed=false');await b.sleep(80);
 assert.equal(await visible('#starting-city'),true);await click('label:has(input[value=durban])');await wait('document.querySelector(".mz").dataset.city==="durban"');
 await click('label:has(input[value=story])');await wait('document.querySelector(".mz").dataset.city==="joburg"');assert.equal(await visible('#starting-city'),false);await click('#play');await wait('!!document.querySelector("#dest")');assert.equal(await b.eval('new URLSearchParams(location.search).get("lat")'),'-26.2041');assert.equal(await b.eval('JSON.parse(sessionStorage.getItem("n0.mzanzi.launch.v1")).city'),'joburg');
 await b.eval('localStorage.setItem("n0ise.world.save.v1",JSON.stringify({v:1,region:"durban",lat:-29.85,lon:31.02}))');assert.ok(await b.open('/mzanzi.html','!!document.querySelector("#play")'));await wait('document.querySelector("#play").textContent==="Continue Story"');assert.equal(await visible('#starting-city'),false);await click('#play');await wait('!!document.querySelector("#dest")');assert.equal(await b.eval('new URLSearchParams(location.search).has("lat")'),false);assert.equal(await b.eval('JSON.parse(localStorage.getItem("n0ise.world.save.v1")).region'),'durban');
 assert.ok(await b.open('/mzanzi.html','!!document.querySelector("#play")'));await click('label:has(input[value=roam])');await wait('document.querySelector(".mz").dataset.city==="durban"');assert.equal(await visible('#starting-city'),true);assert.equal(await visible('#resume'),true);await click('#play');await wait('!!document.querySelector("#dest")');assert.equal(await b.eval('new URLSearchParams(location.search).get("lat")'),'-29.8587');
 assert.deepEqual(b.errors,[]);console.log('PASS: native launcher D-pad, fixed fresh Story, preserved saved region, retained Roam city selection');
}finally{b.close();}
