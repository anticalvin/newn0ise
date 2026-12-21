// Camera is Effects' ?cam=1 route. Use the built-in denial fixture; never request a real camera.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:390,height:844,mobile:true});
try{
  const gate="/effects.html?cam=1&fakecam=deny&keep=test";
  assert.ok(await b.open(gate,"!!document.querySelector('#camgate button')"));
  const button=(s)=>b.eval(`[...document.querySelectorAll('#camgate button')].find(b=>b.textContent.includes(${JSON.stringify(s)})).click()`);
  await button('Skip to effects');
  assert.equal(await b.eval("location.search"),'?fakecam=deny&keep=test');
  assert.ok(await b.open('/effects.html?fakecam=deny&keep=test',"!!document.querySelector('#save')"));
  assert.equal(await b.eval("!!document.querySelector('#camgate')"),false);
  assert.ok(await b.open(gate,"!!document.querySelector('#camgate button')"));
  await button('demo picture');await b.sleep(400);
  assert.equal(await b.eval("document.querySelector('#camsrc')?.textContent"),'Sample picture · no camera');
  // Exercise the real boot fallback on a browser without WebGL; don't disable it globally.
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return /^webgl|^experimental-webgl/.test(type)?null:orig.call(this,type,...rest)}"});
  assert.ok(await b.open('/effects.html',"!!document.querySelector('#err') && !document.querySelector('#err').hidden"));
  await b.eval("document.querySelector('#save').click()");await b.sleep(150);
  assert.match(await b.eval("document.body.innerText"),/Export needs a working WebGL 2 preview/);
  console.log('PASS: denied camera -> browse sample; skip -> Effects route survives reload; disabled renderer explains export');
}finally{await b.close();}
