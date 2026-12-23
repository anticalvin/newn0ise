// Publish through the visible Projects menu, then WALK the actual downloaded file offline in a fresh profile.
// CHROME=/path/to/chrome node tools/core-lantern-relay-browser.mjs
import assert from 'node:assert/strict';
import {mkdtemp, readFile, readdir, writeFile, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch} from './cdp.mjs';
import {lanternRelay} from '../examples/core/lantern-relay/build.mjs';
import {exportZip} from '../src/core/projectstore.js';

const dir=await mkdtemp(join(tmpdir(),'lantern-relay-'));
const scene=async b=>b.eval('window.n0?.app?.playerScene');
const status='window.n0?.app?.lv?.rt?.rules?.snapshot()?.[0]';
async function until(b,expr,label,ms=90000){
  const t=Date.now();while(Date.now()-t<ms){if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(100);}
  throw Error(label+': '+JSON.stringify(await b.eval('({where:location.href,scene:window.n0?.app?.playerScene,mode:window.n0?.app?.mode,pos:window.n0?.app?.player?.pos?.toArray(),mission:'+status+'})')));
}
const frames=(b,n)=>b.eval('(async()=>{for(let i=0;i<'+n+';i++)await new Promise(requestAnimationFrame);return true})()');
async function click(b,sel){
  const target='document.querySelector('+JSON.stringify(sel)+')';
  // A visible button can still sit behind the scene loader. Wait for an actual pointer hit,
  // not just geometry: a quick first Play click was occasionally delivered to the cover.
  await until(b,'(()=>{const el='+target+';if(!el||el.disabled)return false;const r=el.getBoundingClientRect();return r.width>0 && r.height>0 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()','Control ready for pointer: '+sel);
  const p=await b.eval('(()=>{const r='+target+'.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
  await b.click(...p);
}
const options={width:800,height:600,args:['--disable-dev-shm-usage']};
let editor,player;
try {
  const project=join(dir,'Lantern-Relay.n0project');await writeFile(project,await exportZip(await lanternRelay()));
  editor=await launch(options);await editor.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.showOpenFilePicker=undefined;window.showSaveFilePicker=undefined'});assert(await editor.open('/core.html?start=blank','window.n0?.app?.phys?.ready && !!window.n0.app.files'));
  // Select the real file input path, including on browsers that also offer native File System Access.
  await editor.eval('window.showOpenFilePicker=undefined;void n0.app.files.openFile()');
  const doc=await editor.send('DOM.getDocument');const input=await editor.send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'input[type=file][accept=".n0project,.n0save,.n0scene,.n0world,.json"]'});assert(input.nodeId);
  await editor.send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[project]});
  await until(editor,'n0.app.projects.current?.scene==="quay" && n0.app.entities?.recs?.has("night-watch") && document.getElementById("core-startup")?.hidden','project import');
  assert.equal((await editor.eval(`n0.exec({cmd:'entity.create',id:'fresh-marker',prefab:'build.pillar',position:[-4,0,-12],parameters:{size:[.16,2,.16],color:'#70c8bd'}})`)).ok,true);
  await click(editor,'#mode [data-m="explore"]');await until(editor,status+'?.status==="active"','editor Play');
  await click(editor,'#mode [data-m="edit"]');await until(editor,'n0.app.mode==="edit"','return to editor');
  await editor.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  // Select the visible Projects menu and prepare the explicit single-scene variant first.
  await click(editor,'#ws-project');
  const cat=await editor.eval(`[...document.querySelectorAll('.x-cat')].find(x=>x.textContent.trim()==='Projects')?.dataset.c`);assert(cat!==undefined);
  await click(editor,'.x-cat[data-c="'+cat+'"]');
  await until(editor,'document.querySelector(".x-col.cur")?.getAttribute("aria-label")==="Projects"','Projects selected');
  const row=await editor.eval(`[...document.querySelectorAll('.x-col.cur .x-item')].find(x=>x.querySelector('.x-lb')?.textContent==='Publish game (HTML)')?.dataset.j`);assert(row!==undefined);
  const item='.x-col.cur .x-item[data-j="'+row+'"]';
  let lastURL;
  async function publish(scope) {
    // The XMB shows a window of rows around the selection. Move to the named
    // item using its regular keyboard navigation before attempting a pointer hit.
    for(let i=0;i<20;i++){
      const selected=await editor.eval('document.querySelector(".x-col.cur .x-item.cur")?.dataset.j');
      if(selected===row)break;
      await editor.tap(+selected < +row ? 'ArrowDown' : 'ArrowUp');
    }
    await until(editor,`document.querySelector(${JSON.stringify(item)})?.classList.contains('cur')`,'Publish selected');
    await click(editor,item);
    await until(editor,'document.querySelector(".ws-publish").open','Publish modal');
    console.log('publish modal',scope,await editor.eval(`(()=>{const e=document.querySelector('[data-pub=${scope}]'),r=e.getBoundingClientRect();return {scope:document.querySelector('#ws-pub-scope').textContent,hidden:e.hidden,rect:[r.x,r.y,r.width,r.height],pointer:getComputedStyle(e).pointerEvents}})()`));
    await click(editor,'[data-pub='+scope+']');
    await until(editor,'!document.querySelector("[data-pub=save]").hidden && document.querySelector("[data-pub=save]").href.startsWith("blob:")','prepared HTML');
    const url=await editor.eval('document.querySelector("[data-pub=save]").href');assert.notEqual(url,lastURL,'reused previous Blob URL');lastURL=url;
    await frames(editor,2);await click(editor,'[data-pub=save]');
    await until(editor,'/Download requested|Saved |Could not save|Save canceled/.test(document.querySelector("#ws-pub-status").textContent)','Save HTML finished');
    console.log('save result:',await editor.eval('document.querySelector("#ws-pub-status").textContent'));
    let file;for(let i=0;i<400&&!file;i++){file=(await readdir(dir)).find(p=>p.endsWith('.html'));if(!file)await editor.sleep(100);}
    assert(file,'No completed player download: '+JSON.stringify(await readdir(dir)));await click(editor,'[data-pub=close]');
    await until(editor,'!document.querySelector(".ws-publish").open','return to Projects');
    assert.equal(await editor.eval('document.querySelector("[data-pub=save]").hasAttribute("href") || document.querySelector("[data-pub=save]").hasAttribute("download")'),false,'closed dialog retained a stale download');
    return join(dir,file);
  }
  const one=await publish('scene');
  const single=JSON.parse((await readFile(one,'utf8')).match(/window\.__N0_PLAYER__=(.*?);window\.__N0_FILES__=/s)[1]);
  assert.equal(single.project,null);assert(single.scene.entities.some(o=>o.id==='fresh-marker'));
  await rename(one,join(dir,'single-scene-proof.txt'));console.log('single-scene HTML scope passed');
  const html=await publish('all'),bytes=await readFile(html);console.log('whole-project HTML:',bytes.length);assert.equal(await editor.eval('n0.workspace.dirty'),true);
  const payload=JSON.parse(bytes.toString().match(/window\.__N0_PLAYER__=(.*?);window\.__N0_FILES__=/s)[1]);
  assert.equal(payload.project.startScene,'quay');assert.deepEqual(Object.keys(payload.project.scenes).sort(),['lantern','quay']);assert(payload.project.scenes.quay.entities.some(o=>o.id==='fresh-marker'));
  // No source server, previously loaded editor state, online CDN or previous service worker is available here.
  await editor.stopServing();editor.close();editor=null;
  player=await launch(options);await player.stopServing();await player.send('Network.enable');await player.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await player.send('Page.navigate',{url:pathToFileURL(html).href});await until(player,'window.n0?.app?.playerReady','offline boot');assert.equal(await scene(player),'quay');
  await frames(player,5);
  // Observe real frame intervals. These are diagnostics, not performance gates on a shared CI runner.
  const frameMs=await player.eval(`(async()=>{let last=await new Promise(requestAnimationFrame);const a=[];for(let i=0;i<30;i++){const n=await new Promise(requestAnimationFrame);a.push(n-last);last=n;}a.sort((a,b)=>a-b);return {n:a.length,p50:a[15],p95:a[28],max:a[29]}})()`);
  await player.key('s');try{
    await until(player,status+'?.flags["at-amber"]','amber stripe');
    // Jump after reaching the moving platform, like a player; do not teleport or emit trigger events.
    for(let i=0;i<100;++i){
      if(await player.eval(status+'?.status==="complete"'))break;
      const z=await player.eval('n0.app.player.pos.z');
      if(z < -5.5 && z > -12.3){await player.key(' ');await frames(player,3);await player.key(' ','keyUp');}
      await frames(player,6);
    }
  }finally{await player.key('s','keyUp');}
  assert.equal(await player.eval(status+'?.status'),'complete','quay mission');
  await player.tap('Escape');await until(player,'document.querySelector(".x-col.cur")?.querySelector("button")','pause menu');
  // The actual labelled, keyboard-operable pause picker. Select the target rather than relying on a row index.
  const target=await player.eval(`[...document.querySelectorAll('.x-col.cur .x-item')].find(x=>x.querySelector('.x-lb')?.textContent==='lantern')?.dataset.j`);assert(target!==undefined);
  await click(player,'.x-col.cur .x-item[data-j="'+target+'"]');await frames(player,2);if(await scene(player)!=='lantern')await player.tap('Enter');
  await until(player,'n0.app.playerScene==="lantern" && '+status+'?.mission==="signal"','pause scene handoff');
  await player.key('s');try{await until(player,status+'?.status==="complete"','lantern all-clear');}finally{await player.key('s','keyUp');}
  const finished=await player.eval(status);assert.deepEqual(finished.objectives.map(o=>[o.id,o.done]),[['brass',true],['glass',true],['lamp',true]]);
  console.log(JSON.stringify({game:'Lantern Relay',import:'file input',editorPlay:true,offline:true,bytes:bytes.length,quay:'complete',lantern:finished.status,controls:'keyboard + real pause menu',frameMs}));
} finally {editor?.close();player?.close();await rm(dir,{recursive:true,force:true});}
