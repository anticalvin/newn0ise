// Real launcher + actual Core startup wrapper, intercepted Core bundle only.
// The promise simulates the existing scene gate without loading the whole game.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
import {readFile,mkdir} from 'node:fs/promises';
import {validateReel} from '../ui/mzanzi-presentation.js';
const dest=process.argv[2]||'tools/out/mzanzi/presentation';
await mkdir(dest,{recursive:true});
const manifest=validateReel(JSON.parse(await readFile('assets/mzanzi/launch/reel.json','utf8')));
assert.ok(manifest.length>=3,'Need at least 3 verified original game captures');
for(const s of manifest){assert.ok((await readFile('assets/mzanzi/launch/'+s.file)).length>10000);}
const b=await launch({width:1280,height:800,request(q,r){
 if(q.url.startsWith('/assets/core.js?')){r.writeHead(200,{'content-type':'text/javascript'});r.end('window.n0CoreBoot.ready();');return true;}return false;
}});
const wait=async expr=>{for(let i=0;i<160;i++){if(await b.eval(expr)===true)return;await b.sleep(100)}throw Error('Timed out: '+expr)};
const expectFit=async()=>assert.ok(await b.eval('document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector("#play").getBoundingClientRect().bottom<=innerHeight+1'),JSON.stringify(await b.eval('({viewport:innerWidth,scroll:document.documentElement.scrollWidth,bottom:document.querySelector("#play").getBoundingClientRect().bottom,height:innerHeight})')));
try{
 await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
 assert.ok(await b.open('/mzanzi.html','!!document.querySelector(".mz-reel.has-shot")'));await wait('document.querySelector(".mz-reel-frame.is-shot")?.naturalWidth>0');
 const first=await b.eval('document.querySelector("#mz-shot-caption").textContent');assert.match(first,/./);assert.equal(await b.eval('document.querySelector("#starting-city").hidden'),true);await expectFit();await b.sleep(850);await b.shot(dest+'/desktop.png');
 await wait('document.querySelector("#mz-shot-caption").textContent!=='+JSON.stringify(first));await b.sleep(800);await b.shot(dest+'/desktop-reel-next.png');
 await b.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await expectFit();await b.shot(dest+'/portrait.png');
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await b.open('/mzanzi.html','!!document.querySelector(".mz-reel.has-shot")');
 const still=await b.eval('document.querySelector("#mz-shot-caption").textContent');await b.sleep(7600);assert.equal(await b.eval('document.querySelector("#mz-shot-caption").textContent'),still);assert.equal(await b.eval('getComputedStyle(document.querySelector(".mz-reel-frame.is-shot")).animationName'),'none');
 // Startup loading uses only Mzansi route. Retain the actual asynchronous
 // gate and reveal only after the same promise resolves (not a timed slideshow).
 // Re-enable motion and use a landscape viewport.
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 await b.open('/core.html?start=world&mzanzi=1','document.documentElement.dataset.coreBoot==="ready"');
 await b.eval('window.fixturePending=new Promise(r=>window.finishFixture=r);window.coreLoading(()=>fixturePending);true');
 await wait('!document.querySelector("#core-startup").hidden&&!!document.querySelector("#core-startup .mz-reel.has-shot")');await b.sleep(850);await b.shot(dest+'/loading.png');
 assert.equal(await b.eval('document.querySelector("#core-startup-title").textContent'),'Preparing Mzansi');assert.equal(await b.eval('document.querySelector("#core-startup").hidden'),false);await b.eval('finishFixture({ok:true})');await wait('document.querySelector("#core-startup").hidden');
 await b.eval('window.coreLoading(async()=>({ok:false,msg:"Fixture connection failure"}));true');await wait('!document.querySelector("#core-startup-actions").hidden');assert.equal(await b.eval('document.querySelector("#core-startup-status").textContent'),'Fixture connection failure');assert.equal(await b.eval('document.querySelector("#core-startup").hidden'),false);await b.shot(dest+'/loading-error.png');
 await b.open('/core.html','document.documentElement.dataset.coreBoot==="ready"');assert.equal(await b.eval('!!document.querySelector("#core-startup .mz-reel")'),false);
 console.log('PASS: actual capture reel, mobile/desktop fit, reduced motion, launch-specific loading gate and error UI; Core destination fixture only');
}finally{b.close()}
