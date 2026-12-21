// A broken / unavailable optional layout preference must not hide the user's cross-tool artwork.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:390,height:844,mobile:true,args:['--disable-webgl']});
const wait=async expr=>{for(let i=0;i<40;i++){if(await b.eval(expr)===true)return true;await b.sleep(50)}return false};
try {
  await b.open('/nodes.html','!!window.__nodes');
  await b.eval(`(async()=>{
    const {record}=await import('/src/hub.js');
    await record({tool:'lab',name:'Neon flyer',layers:[{name:'Ink',kind:'shape'}]});
    localStorage.setItem('n0ise.nodes.pos','{not valid');
  })()`);
  await b.send('Page.reload',{ignoreCache:true}); await b.sleep(350);
  const works=await wait("window.__nodes?.graph.nodes.some(n=>n.id==='tool:lab')===true");
  console.log(JSON.stringify({layout:'invalid JSON',rendersSavedArtwork:works}));
  assert.ok(works, 'invalid saved layout prevented Nodes opening the project');
  await b.eval("document.querySelector('#list button.lr').click()");
  assert.equal(await b.eval("document.querySelector('#panel').hidden"),false);
  // Keep a valid position from the same record; ignore non-coordinates and stale positional metadata.
  await b.eval(`localStorage.setItem('n0ise.nodes.pos',JSON.stringify({'vtool:lab':{x:48,y:72,w:'bad'},'vtool:lab:0':{x:'invalid',y:99}}))`);
  await b.send('Page.reload',{ignoreCache:true}); await b.sleep(350); await wait('!!window.__nodes');
  const pos=await b.eval("window.__nodes.graph.nodes.filter(n=>n.id.startsWith('tool:lab')).map(n=>[n.id,n.x,n.y,n.w])");
  assert.deepEqual(pos.find(p=>p[0]==='tool:lab'),['tool:lab',48,72,210]);
  assert.ok(pos.every(p=>p.slice(1).every(Number.isFinite)), 'invalid layout entry falls back independently');
  // Isolate preference reads/writes only. The artwork database remains the same and the device is not modified.
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`for(const key of ['getItem','setItem','removeItem']){const orig=Storage.prototype[key];Storage.prototype[key]=function(name,...rest){if(name==='n0ise.nodes.pos')throw new DOMException('blocked','SecurityError');return orig.call(this,name,...rest)}}`});
  await b.send('Page.reload',{ignoreCache:true}); await b.sleep(350);
  assert.ok(await wait("window.__nodes?.graph.nodes.some(n=>n.id==='tool:lab')===true"), 'denying the optional preference must not blank the editor');
  await b.eval("document.querySelector('#viewtog').click()");
  assert.equal(await b.eval("document.body.dataset.mode"),'graph');
  console.log('PASS: current artwork opens with a corrupt or blocked layout, valid coordinates are kept, and graph controls remain usable.');
} finally {await b.close()}
