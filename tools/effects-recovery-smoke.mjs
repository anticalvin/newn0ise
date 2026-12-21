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
  // Camera should not ask for a sensor, try to allocate GL targets, or advertise a broken sample under this fallback.
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"window.cameraStarts=0;if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.cameraStarts++;throw new DOMException('Test camera not available','NotAllowedError');}});"});
  assert.ok(await b.open('/effects.html?cam=1&keep=test',"!!document.querySelector('#camgate p')"));
  assert.match(await b.eval("document.querySelector('#camgate p').textContent"),/Camera needs a working WebGL 2 preview/);
  assert.equal(await b.eval("window.cameraStarts"),0);
  assert.equal(await b.eval("document.querySelectorAll('#camgate button').length"),1);
  await button('Skip to effects');
  await b.eval("document.querySelector('#srcchip').click();document.querySelector('#srcmenu [data-a=test]').click()");
  assert.equal(await b.eval("location.search"),'?keep=test');
  assert.equal(await b.eval("window.__n0.SRC.name"),'Test');
  assert.ok(!(await b.eval("!!document.querySelector('#shutter')")));
  assert.deepEqual(b.errors.filter(x=>x.includes('TypeError')),[],'no renderer calls may run against a null GL context');
  console.log('PASS: healthy camera fallback; no-GPU capture explains the limitation without starting a sensor; test-card selection keeps working');
}finally{await b.close();}
