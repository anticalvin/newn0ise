// Focused Workshop test against actual browser IndexedDB and source bundle, without warming all Core locations.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const entry=`
import * as W from './projects/templates/neural-net/workshop.js';
import {workshopUI} from './projects/templates/neural-net/workshop-ui.js';
window.W=W;const g=window.g={workshop:new W.WorkshopStore(),async prepareWorkshop(r){return {r:W.checkedRecord(r),id:W.recordAddress(r)}},discardPrepared(){},visitWorkshop(){},returnFromWorkshop(){return true}};
workshopUI(g,document.getElementById('app'));
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const s=createServer((q,r)=>{const js=q.url==='/app.js';r.setHeader('Content-Type',js?'text/javascript':'text/html');r.end(js?outputFiles[0].contents:'<main id="app"></main><script type="module" src="./app.js"></script>');});await new Promise(r=>s.listen(0,'127.0.0.1',r));
const b=await browser({software:true,w:390,h:844}),url='http://127.0.0.1:'+s.address().port;
try{
 const p=await b.page(url,'window.g&&document.querySelector(".nn-workshop")');
 const click=t=>p.eval(`const b=[...document.querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(t)}&&!b.disabled);if(!b)throw Error('Missing button');b.click()`);
 await click('New world');await click('Add torus');await p.eval(`const i=[...document.querySelectorAll('.nn-workshop input')].find(i=>i.parentNode.textContent==='World name');i.value='Private orbit';i.dispatchEvent(new Event('change'))`);await click('Save notebook');await p.until(`document.querySelector('.ws-status')?.textContent.includes('Saved on')`);
 const previous=await p.eval('return await g.workshop.list()');assert.equal(previous.length,1);assert.equal(previous[0].name,'Private orbit');
 const rejected=await p.eval(`const r=await g.workshop.read((await g.workshop.list())[0].id);r.scene.scene.things.push({shape:'box',repeat:90000});try{await g.workshop.save(r);return false}catch{return true}`);assert.ok(rejected);assert.deepEqual(await p.eval('return await g.workshop.list()'),previous);
 const quota=await p.eval(`const r=await g.workshop.read((await g.workshop.list())[0].id);const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('quota','QuotaExceededError')};try{r.name='wrong';await g.workshop.save(r);return false}catch(e){return e.name==='QuotaExceededError'}finally{IDBObjectStore.prototype.put=put}`);assert.ok(quota);assert.deepEqual(await p.eval('return await g.workshop.list()'),previous);
 await p.goto(url);await p.until(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Private orbit')`);await click('Private orbit');await p.until(`g.workshopUIState?.draft?.name==='Private orbit'`);
 const portable=await p.eval(`const r=g.workshopUIState.draft,q=W.decodeNotebook(W.encodeNotebook(r));return [q.id!==r.id,q.scene.scene.things[0].shape]`);assert.deepEqual(portable,[true,'torus']);
 console.log('PASS: browser UI, IndexedDB persistence/reload, failed write rollback, malformed record rejection, portable notebook');
}finally{await b.close();s.close();}
