// Real Core UI regression: Direct sticky close, focus after changes, input isolation and narrow viewport.
// Run after npm run build: node tools/core-direct-panel-browser.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launch } from './cdp.mjs';

const bundle = process.env.CORE_DIRECT_TEST_BUNDLE ? await readFile(process.env.CORE_DIRECT_TEST_BUNDLE) : null;
const request = bundle && ((q,r) => { if (!q.url?.startsWith('/assets/core.js')) return false; r.writeHead(200, {'Content-Type':'application/javascript'});r.end(bundle);return true; });
const until = async (b, expr, name, ms = 25000) => {
  const start = Date.now();
  while (Date.now()-start<ms) { if (await b.eval('Boolean('+expr+')') === true) return; await b.sleep(100); }
  throw Error(name + ': ' + JSON.stringify(await b.eval('({mode:n0?.app?.mode,direct:n0?.direct?.isOpen,owner:n0?.app?.session?.owner(),shots:document.querySelectorAll(".dr-card").length,focus:document.activeElement?.outerHTML?.slice(0,130),status:document.getElementById("dr-status")?.textContent})')));
};
const click = async (b, sel) => {
  await b.eval(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({block:'center',inline:'nearest'})`);
  const hit = `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return false;const r=e.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?[x,y]:false})()`;
  await until(b,hit,'control hit '+sel);
  await b.click(...await b.eval(hit));
};
async function scenario(width,height,mobile) {
  const b = await launch({width,height,mobile,...(request?{request}:{}),args:['--disable-dev-shm-usage']});
  try {
    assert(await b.open('/core.html?start=blank','window.n0?.app?.phys?.ready && n0.app.terrain.preset==="blank" && !n0.app.ui.startOpen && !n0.app.ui.xmbOpen'),'Blank boot');
    assert.equal(await b.eval('n0.app.mode'),'edit'); console.log('Blank ready',width,height);
    await b.tap('F9');
    await until(b,'n0.direct.isOpen && document.querySelector("#dr-add-here")','Direct opened');
    assert.equal(await b.eval('document.querySelector("#dr-play").disabled'),true,'No shots should disable playback');
    await click(b,'#dr-add-here');
    await until(b,'document.querySelectorAll(".dr-card").length===1','first shot');
    assert.equal(await b.eval('document.querySelector("#dr-play").disabled'),false);
    console.log('shot added',width,height);
    const card = await b.eval('document.querySelector(".dr-card").getAttribute("aria-pressed")');
    assert.equal(card,'true','added shot selected');
    await b.eval('document.querySelector("#dr").scrollTop=document.querySelector("#dr").scrollHeight');
    await b.sleep(120);
    const bounds = await b.eval(`(()=>{const p=document.querySelector('#dr').getBoundingClientRect(),e=document.querySelector('[data-do="close"]'),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {left:p.left,right:p.right,top:p.top,bottom:p.bottom,hit:e.contains(document.elementFromPoint(x,y)),h:r.height,scroll:document.querySelector('#dr').scrollTop,client:document.querySelector('#dr').clientWidth,content:document.querySelector('#dr').scrollWidth};})()`);
    assert.ok(bounds.top>=0&&bounds.bottom<=height&&bounds.left>=0&&bounds.right<=width,'panel fits '+JSON.stringify(bounds));
    assert.ok(bounds.hit && bounds.h>=44 && bounds.scroll>0,'sticky Close remains visible after scroll '+JSON.stringify(bounds));
    assert.ok(bounds.content<=bounds.client+1,'panel has no horizontal overflow '+JSON.stringify(bounds));
    console.log('sticky measured',bounds);
    const field='[data-g="dur"] [data-k="dur"]';
    await click(b,field);
    // Native input replacement (no synthetic change event); Tab commits.
    await b.eval('document.activeElement.select()');
    await b.send('Input.insertText',{text:'4'});
    assert.equal(await b.eval('document.activeElement.value'),'4','native edit');
    await b.tap('Tab');
    console.log('duration value after Tab:',await b.eval('n0.exec({cmd:"direction.state"}).shots[0].dur'));
    await until(b,'n0.exec({cmd:"direction.state"}).shots[0].dur===4','duration committed');
    assert.equal(await b.eval('document.activeElement?.closest("#dr")!==null'),true,'focus remains within Direct after change');
    console.log('duration and focus passed');
    const before=await b.eval('n0.app.mode');await b.tap('e');
    assert.equal(await b.eval('n0.app.mode'),before,'typing and focused controls do not toggle Edit/Play');
    if (mobile) {
      await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
      const r=await b.eval('(()=>{const r=document.querySelector("[data-do=close]").getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');
      await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...r,id:1}]});
      await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else { await click(b,'[data-do=close]'); }
    await until(b,'!n0.direct.isOpen','closed by actual pointer/touch');
    // Native Escape must close only Direct instead of the editor/XMB.
    await b.tap('F9');
    await until(b,'n0.direct.isOpen && !!document.activeElement?.closest("#dr")','reopened focused');
    await b.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
    await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
    await until(b,'!n0.direct.isOpen','native focused Escape closes Direct');
    assert.equal(await b.eval('n0.xmb.isOpen'),false,'closing Direct does not open XMB');
    assert.notEqual(await b.eval('n0.app.session.owner()'),'direct','Direct input ownership released');
    assert.deepEqual(b.errors,[],'no page errors');
    console.log(JSON.stringify({width,height,mobile,shots:1,duration:4,stickyClose:true,bounds,focus:true,keyboardIsolation:true,closed:true}));
  } finally { b.close(); }
}
if (!process.env.CORE_DIRECT_ONLY || process.env.CORE_DIRECT_ONLY==='desktop') await scenario(1000,700,false);
if (!process.env.CORE_DIRECT_ONLY || process.env.CORE_DIRECT_ONLY==='phone') await scenario(360,640,true);
if (!process.env.CORE_DIRECT_ONLY || process.env.CORE_DIRECT_ONLY==='firstlight') {
const first = await launch({ width:640, height:420, ...(request ? { request } : {}), args:['--disable-dev-shm-usage'] });
try {
  assert(await first.open('/core.html?start=first-light&fldebug','!!document.querySelector("[data-act=begin]")'),'First Light boot');
  await click(first,'[data-act=begin]');
  await until(first,'window.__fl && !window.__fl.modal','First Light resumed');
  await first.tap('F9');
  await until(first,'n0.direct.isOpen && document.activeElement?.closest("#dr")','Direct owns focused UI');
  await first.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
  await first.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
  await until(first,'!n0.direct.isOpen && !window.__fl.modal && !n0.xmb.isOpen','Escape event closes only Direct');
  await click(first,'[data-act=pause]');
  await until(first,'window.__fl.modal==="pause"','First Light Pause still works');
  await click(first,'[data-act=resume]');
  await until(first,'!window.__fl.modal','First Light resume still works');
  assert.deepEqual(first.errors,[],'First Light page errors');
  console.log(JSON.stringify({firstLight:true,escapeClosesOnlyDirect:true,pause:true,resume:true}));
} finally { first.close(); }

}
