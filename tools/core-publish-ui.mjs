// Real UI: build and save editable project, then publish and play it on a fresh offline profile.
// CHROME=/path/to/chrome node tools/core-publish-ui.mjs
import assert from 'node:assert/strict';
import {mkdtemp, readFile, readdir, rm, stat} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {launch} from './cdp.mjs';

const dir = await mkdtemp(join(tmpdir(), 'core-publish-ui-'));
const opts = {width:1280,height:720,args:['--disable-dev-shm-usage']};
async function until(b,expr,label,ms=90000) {
  const start=Date.now(); while(Date.now()-start<ms) {
    if(await b.eval('Boolean('+expr+')') === true) return;
    await b.sleep(100);
  }
  throw Error(label + ': ' + JSON.stringify(await b.eval('({mode:n0?.app?.mode, scope:document.querySelector("#ws-pub-scope")?.textContent, status:document.querySelector("#ws-pub-status")?.textContent, cat:document.querySelector(".x-col.cur")?.getAttribute("aria-label"), row:document.querySelector(".x-col.cur .x-item.cur")?.textContent})')));
}
const hit = sel => `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(x,y))?[x,y]:null})()`;
async function click(b,sel) {
  await until(b,hit(sel),'Pointer ready: '+sel);
  // a menu may still be sliding in: aim only once the target has stopped moving, or a neighbour is under the pointer by the time it lands
  for(let was='',i=0;i<50;i++) { const now=JSON.stringify(await b.eval(hit(sel))); if(now!=='null'&&now===was) break; was=now; await b.sleep(100); }
  await b.click(...await b.eval(hit(sel)));
}
const ready = 'window.n0?.app?.phys?.ready && n0.app.level && n0.app.mode==="edit" && n0.workspace.workspace==="Build" && n0.app.files && document.getElementById("core-startup").hidden';
async function openEditor(b) {
  // Native picker isn't available to headless Chrome; test its real browser fallback.
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.showOpenFilePicker=undefined;window.showSaveFilePicker=undefined'});
  assert(await b.open('/core.html?start=blank',ready));
  await b.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
}
// Chrome reserves the final name with an empty file before it moves the download in: wait for one that has something in it and has stopped growing.
async function awaitFile(ext) {
  for(let i=0,was=0;i<900;i++) {const f=(await readdir(dir)).find(p=>p.endsWith(ext));if(f){const n=(await stat(join(dir,f))).size;if(n&&n===was)return join(dir,f);was=n;}await new Promise(r=>setTimeout(r,100));}
  throw Error('No completed '+ext+' download after 90 s: '+JSON.stringify(await readdir(dir)));
}
async function xmbItem(b,label) {
  const q=await b.eval(`[...document.querySelectorAll('.x-col.cur .x-item')].find(x=>x.querySelector('.x-lb')?.textContent===${JSON.stringify(label)})?.dataset.j`);
  assert(q!==undefined,'No '+label);
  const sel='.x-col.cur .x-item[data-j="'+q+'"]';
  // Use the real keyboard-operated list: animation may move a pointer onto a
  // different row, and clicking an already-selected row can activate it twice.
  for(let i=0;i<100;i++){
    const selected=await b.eval('document.querySelector(".x-col.cur .x-item.cur")?.dataset.j');
    assert(selected!==undefined,'No selected row for '+label);
    if(+selected===+q)break;
    await b.tap(+selected<+q?'ArrowDown':'ArrowUp');
    await until(b,`+document.querySelector(".x-col.cur .x-item.cur")?.dataset.j!==${+selected}`,'Move toward '+label);
  }
  await until(b,`document.querySelector(${JSON.stringify(sel)})?.classList.contains('cur') && n0.xmb.state.layer==='list'`,'select '+label);
  await b.tap('Enter');
}
let editor,reopened,player,phone;
try {
  editor=await launch(opts);await openEditor(editor);
  // #344 opens the Games and sets palette by default. Explicitly choose Pieces
  // and gadgets via its actual select rather than dragging the first (game) tile.
  await until(editor,`!!document.querySelector('.ws-details select[aria-label="Object library"]')`,'object library');
  await editor.eval(`(()=>{const s=document.querySelector('.ws-details select[aria-label="Object library"]');s.value='level';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  const tile='.ws-details .tiles .tile[title="Block"]';await editor.eval(`document.querySelector('${tile}').scrollIntoView({block:'center',behavior:'instant'})`);
  await until(editor,hit(tile),'real Build tile');
  const [x,y]=await editor.eval(hit(tile));assert.equal(await editor.eval('document.elementFromPoint(620,315)?.id'),'c');
  await editor.mouse('mouseMoved',x,y);await editor.mouse('mousePressed',x,y);await editor.mouse('mouseMoved',620,315);await editor.mouse('mouseReleased',620,315);
  await until(editor,'n0.app.entities.recs.size===1','authored object');
  const rec=await editor.eval('n0.app.entities.serialize()[0]');assert.ok(rec.id);
  await click(editor,'#ws-more');await click(editor,'[data-file=publish]');await until(editor,'document.querySelector(".ws-publish").open','publish visible');
  assert.equal(await editor.eval('document.querySelector("[data-pub=scene]").hidden'),true);
  assert.match(await editor.eval('document.querySelector("#ws-pub-scope").textContent'),/do not need to save/);
  await editor.tap('Escape');await until(editor,'!document.querySelector(".ws-publish").open && !n0.xmb.isOpen','cancel does not open pause');
  assert.equal(await editor.eval('n0.workspace.dirty'),true);
  await click(editor,'#ws-more');await click(editor,'[data-file=export]');const sceneFile=await awaitFile('.n0scene');
  const doc=JSON.parse(await readFile(sceneFile,'utf8'));assert.deepEqual(doc.entities[0],rec);
  await click(editor,'#ws-more');await click(editor,'[data-file=project]');
  await until(editor,'n0.xmb.isOpen && n0.xmb.state.layer==="list" && document.getElementById("xmb").classList.contains("on")','My Developments launcher settled');
  const cat=await editor.eval('[...document.querySelectorAll(".x-cat")].find(x=>x.textContent.trim()==="My Developments")?.dataset.c');assert(cat!==undefined);
  // Same real keyboard route as core-lantern-relay-browser: the animated XMB
  // rail can change pointer hit positions between slow software-rendered frames.
  const frames=(b,n)=>b.eval('(async()=>{for(let i=0;i<'+n+';i++)await new Promise(requestAnimationFrame);return true})()');
  for(let i=0;i<20;i++){
    const selected=await editor.eval('n0.xmb.state.cat');
    if(+selected===+cat)break;
    const modifiers=+selected>+cat?8:0;
    await editor.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',modifiers,windowsVirtualKeyCode:9});
    try{await frames(editor,2);}
    finally{await editor.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',modifiers,windowsVirtualKeyCode:9});}
    await until(editor,`+n0.xmb.state.cat!==${+selected}`,'My Developments rail moved');
    await frames(editor,2);
  }
  await until(editor,'document.querySelector(".x-col.cur")?.getAttribute("aria-label")==="My Developments"','My Developments selected');
  await xmbItem(editor,'Save as / Download');
  const archive=await awaitFile('.n0project');console.log('saved:',archive);
  editor.close();editor=null;

  reopened=await launch(opts);await openEditor(reopened);
  await click(reopened,'#ws-more');await click(reopened,'[data-file=import]');
  const root=await reopened.send('DOM.getDocument');const node=await reopened.send('DOM.querySelector',{nodeId:root.root.nodeId,selector:'input[type=file][accept=".n0scene,.n0world,.n0project,.json"]'});
  assert(node.nodeId);await reopened.send('DOM.setFileInputFiles',{nodeId:node.nodeId,files:[archive]});
  await until(reopened,'n0.app.projects.current?.id && n0.app.entities.recs.has('+JSON.stringify(rec.id)+') && document.getElementById("core-startup").hidden','reopen downloaded project');
  assert.deepEqual(await reopened.eval('n0.app.entities.serialize()[0]'),rec);console.log('reopened editable project');
  // Whole-project is the default after reopening, and publish is not a save.
  await click(reopened,'#ws-more');await click(reopened,'[data-file=publish]');
  assert.match(await reopened.eval('document.querySelector("#ws-pub-scope").textContent'),/all scenes/);
  assert.equal(await reopened.eval('document.querySelector("[data-pub=scene]").hidden'),false);
  await click(reopened,'[data-pub=all]');await until(reopened,'!document.querySelector("[data-pub=save]").hidden && !document.querySelector("[data-pub=save]").disabled','prepared player');
  await click(reopened,'[data-pub=save]');const html=await awaitFile('.html'),bytes=await readFile(html);
  const payload=JSON.parse(bytes.toString().match(/window\.__N0_PLAYER__=(.*?);window\.__N0_FILES__=/s)[1]);
  assert.equal(payload.project.startScene,'main');assert.deepEqual(payload.project.scenes.main.entities[0],rec);
  await click(reopened,'[data-pub=close]');await until(reopened,'!document.querySelector(".ws-publish").open','close publish');
  await reopened.stopServing();reopened.close();reopened=null;

  player=await launch(opts);await player.stopServing();await player.send('Network.enable');await player.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await player.send('Page.navigate',{url:pathToFileURL(html).href});
  await until(player,'window.n0?.app?.playerReady && n0.app.entities.recs.has('+JSON.stringify(rec.id)+')','offline boot');
  assert.equal(await player.eval('n0.app.playerScene'),'main');console.log('offline boot:',bytes.length);
  await until(player,'n0.app.mode==="explore" && document.getElementById("core-startup").hidden','player controls ready');
  const pos=await player.eval('n0.app.player.pos.toArray()');
  // Software GL may take many wall-clock milliseconds to deliver one frame;
  // wait for actual rendered frames, not an arbitrary 1.2s timer.
  await player.key('d');try{await player.eval('(async()=>{for(let i=0;i<30;i++)await new Promise(requestAnimationFrame);return true})()');}finally{await player.key('d','keyUp');}
  const later=await player.eval('n0.app.player.pos.toArray()');
  assert.ok(Math.hypot(pos[0]-later[0],pos[2]-later[2])>.1,'Player did not respond to keyboard movement: '+JSON.stringify({pos,later}));
  player.close();player=null;
  // A 320px phone-sized viewport reaches Publish directly, with no editor sidebar scroll.
  phone=await launch({...opts,width:320,height:568,mobile:true});
  await phone.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await openEditor(phone);
  const tap=async sel=>{await until(phone,hit(sel),'Touch target '+sel);const [x,y]=await phone.eval(hit(sel));await Promise.all([phone.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:2}]}),phone.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})]);};
  await tap('.ws-mobile-publish');await until(phone,'document.querySelector(".ws-publish").open','phone publish');
  const touchBox=await phone.eval(`(()=>{const b=document.querySelector('.ws-publish').getBoundingClientRect(),r=document.querySelector('[data-pub=all]').getBoundingClientRect();return [b.left,b.right,b.top,b.bottom,r.height]})()`);
  assert.ok(touchBox[0]>=0&&touchBox[1]<=320&&touchBox[2]>=0&&touchBox[3]<=568&&touchBox[4]>=44,'Phone modal bounds: '+touchBox);
  await tap('[data-pub=close]');await until(phone,'!document.querySelector(".ws-publish").open','phone cancel');
  console.log('phone Publish button and dialog bounds:',touchBox);
  console.log(JSON.stringify({block:rec.prefab,id:rec.id,editableScene:true,editableProjectReopen:true,cancel:true,htmlBytes:bytes.length,offline:true,moved:Math.hypot(pos[0]-later[0],pos[2]-later[2])}));
} finally {editor?.close();reopened?.close();player?.close();phone?.close();await rm(dir,{recursive:true,force:true});}
