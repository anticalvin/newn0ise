import {browser,sleep} from './neural-net-play.mjs';
import {serve} from './neural-net/server.mjs';
import assert from 'node:assert/strict';
const G='n0.app.neural.game', srv=await serve({port:0,quiet:true}), b=await browser({software:true,w:390,h:844});
const url='http://127.0.0.1:'+srv.port+'/neural-net.html?alone';
let p;
try{
 p=await b.page(url);await p.eval(`const g=${G};g.opt.calm=true;g.me.avatar='human';g.hud.goBtn.click()`);
 await p.until(`${G}.phase==='in'&&! ${G}.busy()`,60000);
 const click=t=>p.eval(`const b=[...document.querySelectorAll('.nn-dial button')].find(b=>b.textContent===${JSON.stringify(t)}&&!b.disabled);if(!b)throw Error('Missing button '+${JSON.stringify(t)});b.click()`);
 await p.eval(`${G}.hud.dial(true,'workshop')`);await click('New world');await click('Add torus');
 await p.eval(`const i=[...document.querySelectorAll('.nn-workshop input')].find(i=>i.parentNode.textContent==='World name');i.value='Private orbit';i.dispatchEvent(new Event('change'))`);
 await click('Save notebook');await p.until(`/Saved on/.test(document.querySelector('.nn-dial .ws-status')?.textContent||'') && !document.querySelector('.nn-workshop button')?.disabled`,45000); assert.match(await p.eval(`return document.querySelector('.nn-dial .ws-status')?.textContent`),/Saved on/);
 console.log('saved private authored geometry');
 const before=await p.eval(`return JSON.stringify(JSON.parse(localStorage.getItem('n0.neural-net.v1')||'{}'))`);
 await click('Preview privately');await p.until(`${G}.sector.startsWith('private:')&&! ${G}.busy()`,90000);
 assert.equal(await p.eval(`return ${G}.together()`),false);
 assert.match(await p.eval(`return document.querySelector('.nn-where').textContent`),/private · offline/);
 await sleep(1500);assert.equal(await p.eval(`return JSON.stringify(JSON.parse(localStorage.getItem('n0.neural-net.v1')||'{}'))`),before);
 await p.shot('/tmp/workshop-preview.jpg');
 await p.eval(`${G}.hud.dial(true)`);await click('Return to network');await p.until(`['terminal','city','street'].includes(${G}.sector)&&! ${G}.busy()`,60000);
 await p.goto(url);await p.eval(`const g=${G};g.opt.calm=true;g.hud.goBtn.click()`);await p.until(`${G}.phase==='in'&&! ${G}.busy()`,60000);
 await p.eval(`${G}.hud.dial(true,'workshop')`);await p.until(`[...document.querySelectorAll('.nn-workshop button')].some(b=>b.textContent==='Private orbit')`);await click('Private orbit');await p.until(`${G}.workshopUIState?.draft?.name==='Private orbit'`);
 console.log('private room isolated and notebook reopening verified in narrow browser',p.errors.filter(s=>!/404/.test(s)));
} finally {await b.close();await srv.close();}
