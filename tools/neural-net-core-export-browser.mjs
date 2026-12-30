// Actual built Core/3D editor entities, native XMB menu and real IndexedDB. Popup is captured,
// so the independent creator-publish browser fixture can test consumption without opening another process.
import assert from 'node:assert/strict';import {launch} from './cdp.mjs';
const b=await launch({width:1280,height:800});
try{
 await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['https://*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"try{sessionStorage.setItem('n0.core.started','1');localStorage.setItem('n0.core.xmb',JSON.stringify({wave:false,booted:true,startup:false}));localStorage.setItem('n0ise-quality','low')}catch{}"});
 assert.ok(await b.open('/core.html?start=blank','!!(window.n0?.app?.level&&window.n0?.app?.phys&&(n0.app.phys.ready||n0.app.phys.failed))'));
 await b.eval("n0.xmb.close(true);n0.app.setMode('edit')");
 const created=await b.eval("n0.exec({cmd:'entity.create',prefab:'prim.box',id:'neural-draft-witness',position:[2,0,-3],parameters:{size:[2,3,4],color:'#8a6a47'}})");
 assert.equal(created.ok,true,JSON.stringify(created));
 await b.eval("(window.beforeNeural=JSON.stringify(n0.app.entities.serialize()),window.open=()=>({opener:null,document:{body:{}},location:{replace(url){window.neuralDraftURL=url}},close(){}}),n0.xmb.open('menu'))");
 await b.sleep(450);
 // Native keyboard/controller-equivalent navigator, not a fabricated menu action.
 for(let i=0;i<12&&await b.eval("n0.xmb.categories()[n0.xmb.state.cat]")!=='create';i++){await b.tap('PageDown');await b.sleep(100)}
 assert.equal(await b.eval("n0.xmb.categories()[n0.xmb.state.cat]"),'create');
 for(let i=0;i<80&&await b.eval("n0.xmb.currentItem()?.id")!=='neural-draft';i++){await b.tap('ArrowDown');await b.sleep(45)}
 assert.equal(await b.eval("n0.xmb.currentItem()?.id"),'neural-draft');
 await b.tap('Enter');
 for(let i=0;i<80&&!await b.eval('!!window.neuralDraftURL');i++)await b.sleep(100);
 const url=await b.eval('window.neuralDraftURL||null');assert.match(String(url),/neural-net\.html#creator=[a-f0-9-]{36}$/);
 const data=await b.eval(`new Promise((resolve,reject)=>{const id=window.neuralDraftURL.split('#creator=')[1];const q=indexedDB.open('n0ise-handoff',1);q.onsuccess=()=>{const t=q.result.transaction('h','readonly'),g=t.objectStore('h').get('neural-core-draft:'+id);g.onsuccess=async()=>{const r=g.result;resolve({doc:JSON.parse(await r.blob.text()),meta:r.meta,unchanged:window.beforeNeural===JSON.stringify(n0.app.entities.serialize())})};g.onerror=()=>reject(g.error)};q.onerror=()=>reject(q.error)})`);
 assert.equal(data.doc.scene.things.length,1);assert.deepEqual(data.doc.scene.things[0].size,[2,3,4]);assert.deepEqual(data.doc.scene.things[0].at,[2,0,-3]);assert.ok(data.unchanged);assert.equal(data.meta.kind,'neural-draft');
 console.log('PASS: actual Core blank-level entity, native XMB Send to Neural-Net, real bounded IndexedDB transfer and intact editor.');
}finally{b.close()}
