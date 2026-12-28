// Actual local editor/GPU input plus native/API output. Run after npm ci and
// npm run build. Fresh scratch primitives only; no real account or file chooser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
const require=createRequire(import.meta.url),version=require('../node_modules/three/package.json').version;
const html=readFileSync(new URL('../3d.html',import.meta.url),'utf8'),pin='https://cdn.jsdelivr.net/npm/three@'+version+'/';
assert.ok(html.includes(pin));const candidate=html.split(pin).join('/node_modules/three/');
const b=await launch({width:1320,height:900,request(q,r){if(q.url.split('?')[0]!=='/3d.html')return false;r.writeHead(200,{'content-type':'text/html'});r.end(candidate);return true;}});
const wait=async(expr,ms=20000)=>{const end=Date.now()+ms;do{if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(100);}while(Date.now()<end);throw Error(expr+' timed out: '+JSON.stringify(b.errors));};
const click=async s=>{const r=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return {x,y,ok:!!hit&&(hit===e||e.contains(hit))};})()`);assert.ok(r?.ok,s+' covered '+JSON.stringify(r));await b.click(r.x,r.y);};
const native=()=>b.eval(`(async()=>{const f=await window.__studio.projectFiles();return JSON.parse(new TextDecoder().decode(f.files['project.json'])).items.map(({name,vis})=>({name,vis}));})()`);
const exportHash=async()=>{const r=await b.eval('window.__studio.api.run({cmd:"export",format:"glb"})');assert.ok(r.base64,'real API export failed');return createHash('sha256').update(Buffer.from(r.base64,'base64')).digest('hex');};
try{
 await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`try{localStorage.setItem('n0ise.account-prompt.v1','1')}catch{}`});
 assert.equal(await b.open('/3d.html','!!window.__studio'),true);
 assert.equal(await b.eval('!!(window.__renderer.ok&&window.__renderer.webgl===2)'),true,'real WebGL2 required');
 if(await b.eval('!!document.querySelector("#launch:not([hidden])")'))await click('#launchx');
 // Synthetic geometry seed through the actual editor/agent commands.
 assert.equal(await b.eval(`(async()=>{const s=window.__studio;await s.api.run({cmd:'add',type:'cube',name:'Inspection Panel',pos:[0,0,0]});await s.api.run({cmd:'add',type:'sphere',name:'Inspection Wheel',pos:[2,0,0]});return s.S.objs.length;})()`),2);
 await b.sleep(650);
 // Observe real main render inputs; never alter the renderer or scene visibility.
 await b.eval(`(()=>{const s=window.__studio,r=s.renderer,original=r.render;window.fixtureDraw=[];r.render=function(scene,camera){if(scene===s.scene&&this.getRenderTarget()===s.rt)window.fixtureDraw=s.S.objs.filter(o=>o.holder.visible).map(o=>o.name);return original.call(this,scene,camera);};return true;})()`);
 await wait('window.fixtureDraw.length===2');
 const before=await native(),hash=await exportHash();
 assert.deepEqual(before,[{name:'Inspection Panel',vis:true},{name:'Inspection Wheel',vis:true}]);
 // Actual new Shift+F action toggles solo of the selected Wheel.
 await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'F',code:'KeyF',modifiers:8,windowsVirtualKeyCode:70});
 await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'F',code:'KeyF',modifiers:8,windowsVirtualKeyCode:70});
 await wait('window.__studio.inspection.object?.name==="Inspection Wheel"');
 await wait('window.fixtureDraw.length===1&&window.fixtureDraw[0]==="Inspection Wheel"');
 assert.deepEqual(await native(),before,'native project visibility unchanged');
 assert.equal(await exportHash(),hash,'actual full GLB API byte output unchanged');
 await wait('!document.querySelector("#bEndInspection").hidden');await click('#bEndInspection');
 await wait('!window.__studio.inspection.active&&window.fixtureDraw.length===2');
 assert.deepEqual(await native(),before);
 assert.deepEqual(b.errors.filter(x=>!x.includes('Failed to load resource')&&!x.includes('ERR_BLOCKED')),[]);
 console.log('PASS real editor solo renders one object, native project + full GLB remain byte-safe, End inspection restores both');
}finally{b.close();}
