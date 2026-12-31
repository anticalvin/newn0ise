// Run after npm run build: CHROME=/path/to/chrome node tools/core-xmb-navigation-browser.mjs [--shots=dir]
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const shots=process.argv.find(a=>a.startsWith('--shots='))?.slice(8);
if(shots)await mkdir(shots,{recursive:true});
const b=await launch({width:390,height:844,mobile:true});
const shot=async name=>{if(shots)await b.shot(join(shots,name+'.png'));};
let screen={w:390,h:844};
const wait=async(e,ms=35000)=>{let t=Date.now();do {if(await b.eval('Boolean('+e+')'))return; await b.sleep(100)}while(Date.now()-t<ms);throw Error('Timed out '+e+' '+JSON.stringify(await b.eval(e)))};
const coord=async sel=>JSON.parse(await b.eval(`JSON.stringify((()=>{let e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error('missing');let r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,hit:!!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(${JSON.stringify(sel)})}})())`));
const touch=async sel=>{const r=await coord(sel); assert(r.hit,sel+' is occluded: '+JSON.stringify(r)); await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await b.sleep(120);};
const label=()=>b.eval('n0.xmb.currentItem()?.label');
const category=()=>b.eval('n0.xmb.categories()[n0.xmb.state.cat]');
const setSize=async(w,h,mobile=true)=>{screen={w,h};await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});await b.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});await b.sleep(250)};
const metrics=async()=>JSON.parse(await b.eval(`JSON.stringify([...document.querySelectorAll('#x-hints button')].map(e=>{let r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label'),w:r.width,h:r.height,x:r.x,y:r.y,r:r.right,b:r.bottom,disabled:e.disabled,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e}}))`));
const checkFit=async()=>{const rows=await metrics();assert.equal(rows.length,7);for(const r of rows){assert(r.w>=44&&r.h>=44,JSON.stringify(r));assert(r.x>=0&&r.y>=0&&r.r<=screen.w+0.2&&r.b<=screen.h+0.2,JSON.stringify(r));if(!r.disabled)assert(r.hit,JSON.stringify(r));}return rows;};
try{
 await b.send('Network.enable'); await b.send('Network.setBypassServiceWorker',{bypass:true}); await b.send('Network.setCacheDisabled',{cacheDisabled:true});await b.send('Network.setBlockedURLs',{urls:['https://*','http://*.github.io/*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`try{sessionStorage.setItem('n0.core.started','1');localStorage.setItem('n0.core.xmb',JSON.stringify({theme:'auto',wave:false,booted:true,startup:false}));localStorage.setItem('n0ise-quality','low'); document.documentElement.dataset.motion='reduce'}catch{}`});
 await setSize(390,844);
 await b.open('/core.html','!!window.n0?.xmb?.isOpen');await wait("document.documentElement.dataset.coreBoot==='ready'");await b.sleep(650);
 assert.equal(await category(),'create');
 assert.equal(await label(),'Blank level');
 await checkFit();
 await shot('02-after-portrait');
 await touch('#x-hints [data-action=next]');assert.equal(await category(),'home');assert.equal(await label(),'New level');await touch('#x-hints [data-action=prev]');assert.equal(await category(),'create');
 await touch('#x-hints [data-action=down]');assert.equal(await label(),'Import a world');
 await touch('#x-hints [data-action=up]');assert.equal(await label(),'Blank level');
 await touch('#x-hints [data-action=options]');await wait("n0.xmb.state.layer==='ctx'");assert.equal(await b.eval('document.activeElement.getAttribute("role")'),'menuitem');
 await shot('03-options-portrait');
 await b.tap('Escape');await wait("n0.xmb.state.layer==='list'");assert.equal(await b.eval("document.activeElement.classList.contains('x-item')"),true);
 await touch('#x-find');await wait("n0.xmb.state.layer==='search'");
 // Set query using actual typing through the focused field.
 await b.send('Input.insertText',{text:'blank level'});await wait("document.querySelector('#x-results').textContent.includes('Blank level')");
 await touch('#x-search-close');await wait("n0.xmb.state.layer==='list'");assert.equal(await label(),'Blank level');
 await checkFit();
 await setSize(844,390);await checkFit();await shot('04-after-landscape');
 await setSize(320,568);await checkFit();await shot('05-after-compact');
 await setSize(1280,800,false);await checkFit();await shot('06-after-desktop');
 // Because the shared switcher is only shown at the fresh Create menu, back first.
 await b.tap('Escape');assert.equal(await category(),'create');
 const tools=await coord('#x-hints [data-action=back]');await b.click(tools.x,tools.y);
 await wait("!!document.querySelector('#n-switch:not([hidden])')");
 await b.tap('Escape');await wait("!!document.querySelector('#n-switch[hidden]')");
 assert.equal(await category(),'create');
 await b.tap('PageDown');assert.equal(await category(),'home');await b.tap('PageUp');assert.equal(await category(),'create');await b.tap('ArrowDown');assert.equal(await label(),'Import a world');await b.tap('ArrowUp');assert.equal(await label(),'Blank level');
 await setSize(390,844);await checkFit();await touch('#x-hints [data-action=ok]');
 await wait("n0.xmb.state.layer==='dlg'");await shot('07-blank-body-chooser');await touch('#x-dlg-r [data-k="1"]');
 await wait("!n0.xmb.isOpen && !n0.app.ui.startOpen",45000);
 assert.match(await b.eval('n0.app.name||""'),/blank/i);
 console.log('PASS: real UI navigation on 390×844, 844×390, 320×568, 1280×800; native touch categories, rows, Options, Search and Blank open; keyboard PageDown/arrow/Escape, shared Tools and close. Boot/menu preserved.');
 assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
}finally{b.close()}
