// Exercise real Board, hub and room entry points without device hardware or a network dependency.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:390,height:844,mobile:true,args:['--disable-webgl']});
const wait=async expr=>{for(let i=0;i<60;i++){if(await b.eval(expr)===true)return;await b.sleep(100);}throw Error(expr)};
try {
  await b.open('/board.html?mobile=1','!!window.n0board');
  await b.eval("document.querySelector('#newBoard').click()");
  await wait('!!window.n0board.cur');
  await b.eval("window.n0board.cur.view.addAt('sticky',0,0);document.querySelector('#doneEdit:not([hidden])')?.click();document.querySelector('#styleBtn').click()");
  assert.equal(await b.eval("document.querySelector('#style [data-k=fill]').getAttribute('aria-label')"),'Fill colour');
  await b.eval("document.querySelector('#style [data-k=fill] [aria-checked=false]:not(.none)').click()");
  assert.equal(await b.eval("document.activeElement.closest('#style')?.id"),'style');
  await b.tap('Delete');
  assert.equal(await b.eval('window.n0board.cur.view.selLeaves().length'),1);
  await b.tap('Escape');assert.equal(await b.eval("document.activeElement.id"),'styleBtn');
  await b.eval("document.querySelector('#styleBtn').click();document.querySelector('#styleDone').click()");
  assert.equal(await b.eval("document.querySelector('#style').hidden"),true);
  await b.open('/index.html?desktop=1',"!!document.querySelector('#sApps')?.onclick");
  await b.eval("document.querySelector('#sApps').click()");
  await wait("location.pathname==='/hub.html' && !!document.querySelector('#tools a')");
  await b.eval("document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))");
  assert.equal(await b.eval("document.activeElement.matches('.door,#tools a,#recent a')"),true);
  await b.open('/index.html?room&desktop=1',"!!document.querySelector('#load a[href*=hub]')");
  assert.equal(await b.eval("document.querySelector('#sEnter').textContent"),'Reload room');
  console.log('PASS: mobile Board colour, keyboard isolation, Done and Escape; home→hub, directional navigation, no-WebGL room recovery.');
}finally{await b.close()}
