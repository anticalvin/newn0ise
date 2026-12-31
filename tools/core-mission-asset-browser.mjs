// Native browser proof: source and target use independent browser profiles.
// UI handles a real downloaded file; scene fixtures use the public Core API.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {launch} from './cdp.mjs';
const dir=await mkdtemp(join(tmpdir(),'n0-mission-file-'));
const shots=process.env.N0_MISSION_SHOTS;if(shots)await mkdir(shots,{recursive:true});
const opts={width:1120,height:720,args:['--disable-dev-shm-usage']};
let b;
const wait=async(e,label,ms=65000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await b.eval('Boolean('+e+')')===true)return;await b.sleep(100);}throw Error(label+' '+JSON.stringify(await b.eval('({mode:n0?.app?.mode,ready:n0?.app?.phys?.ready,error:document.querySelector("[data-mission-asset-status]")?.textContent})'))+' '+JSON.stringify(b.errors.slice(-3)));};
async function click(sel){
  const q='document.querySelector('+JSON.stringify(sel)+')';
  await b.eval(q+'?.scrollIntoView({block:"center",inline:"nearest"})');
  await wait('(()=>{const x='+q+';if(!x||x.disabled)return false;const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&x.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()','clickable '+sel);
  const p=await b.eval('(()=>{const r='+q+'.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');await b.click(...p);
}
const ex=async c=>{const r=await b.eval('n0.exec('+JSON.stringify(c)+')');assert.equal(r.ok,true,JSON.stringify(r));return r;};
const state=()=>b.eval('JSON.stringify([...n0.app.entities.recs.values()])');
const records=()=>b.eval('[...n0.app.entities.recs.values()]');
async function open(){
  b=await launch(opts);
  await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['https://*']});await b.send('Network.setBypassServiceWorker',{bypass:true});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"window.showOpenFilePicker=undefined;window.showSaveFilePicker=undefined;localStorage.setItem('n0ise-quality','low');sessionStorage.setItem('n0.core.started','1')"});
  assert.equal(await b.open('/core.html?start=blank','!!window.n0?.app?.phys?.ready && !!window.n0?.app?.files'),true);
  await wait('n0.app.mode==="edit" && document.getElementById("core-startup")?.hidden','Blank ready');
  await b.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
}
async function game(){
  await click('[data-workspace=Build]');await click('[data-build-tab=game]');
  await wait('!!document.querySelector("[data-mission-asset-panel]")','Game panel');
}
async function panel(){
  if(!(await b.eval('document.querySelector("[data-mission-asset-panel]").open')))await click('[data-mission-asset-panel] summary');
}
async function file(path,selector='[data-mission-asset-file]'){
  const d=await b.send('DOM.getDocument');const x=await b.send('DOM.querySelector',{nodeId:d.root.nodeId,selector});assert(x.nodeId,selector);await b.send('DOM.setFileInputFiles',{nodeId:x.nodeId,files:[path]});
}
async function zone(id,name,z){await ex({cmd:'entity.create',id,prefab:'logic.zone',position:[0,0,z],parameters:{zone:name,size:[4,3,3]}});}
async function select(i,id){
  const sel='[data-mission-asset-binding="'+i+'"]';
  const value=await b.eval('(()=>{const s=document.querySelector('+JSON.stringify(sel)+');s.value='+JSON.stringify(id)+';s.dispatchEvent(new Event("change",{bubbles:true}));return s.value})()');assert.equal(value,id);
}
async function frames(n){await b.eval('(async()=>{for(let i=0;i<'+n+';i++)await new Promise(requestAnimationFrame);return true})()');}
async function walk(z,condition){
  const held=new Set(),moves=[['w',0,1],['s',0,-1],['a',-1,0],['d',1,0],['wa',-1,1],['wd',1,1],['sa',-1,-1],['sd',1,-1]];
  async function steer(keys){for(const k of [...held])if(!keys.includes(k)){await b.key(k,'keyUp');held.delete(k);}for(const k of keys)if(!held.has(k)){await b.key(k);held.add(k);}}
  try{for(let i=0;i<100;i++){const s=await b.eval('({p:n0.app.player.pos.toArray(),yaw:n0.app.cam.yaw,done:Boolean('+condition+')})');if(s.done)return;const [x,,wz]=s.p;assert(Math.abs(x)<4,JSON.stringify(s));const dx=-x,dz=Math.max(-3,Math.min(3,z-wz)),d=Math.hypot(dx,dz)||1,c=Math.cos(s.yaw),q=Math.sin(s.yaw);let best=0,keys=[];for(const [k,mx,mz]of moves){const n=Math.hypot(mx,mz),j=((c*mx-q*mz)*dx+(-q*mx-c*mz)*dz)/(n*d);if(j>best){best=j;keys=[...k];}}assert(keys.length,'no walk direction '+JSON.stringify(s));await steer(keys);await frames(8);}assert.fail('walking timeout '+JSON.stringify(await b.eval('({p:n0.app.player.pos.toArray(),missions:n0.app.lv.rt.rules.snapshot()})')));}finally{await steer([]);}
}
try{
  await open();await zone('source-one','First door',-4);await zone('source-two','Second door',-9);
  await game();await click('[data-course-panel] summary');await click('[data-course]');await wait('[...n0.app.entities.recs.values()].some(r=>r.prefab==="logic.mission")','authored course');await panel();
  const source=await state();const ptr=await b.eval('n0.app.core.ptr');await click('[data-mission-asset-download]');
  let path;for(let i=0;i<200&&!path;i++){const f=(await readdir(dir)).find(n=>n.endsWith('.n0mission'));if(f)path=join(dir,f);else await b.sleep(100);}
  assert(path,'download did not arrive');const raw=await readFile(path,'utf8'),asset=JSON.parse(raw);assert.equal(asset.format,'n0ise.core.mission');assert.equal(raw.includes('source-one'),false);assert.equal(await state(),source);assert.equal(await b.eval('n0.app.core.ptr'),ptr);
  console.log('Source UI course authored and actual mission file downloaded:',asset.title,asset.checkpoints.length);
  b.close();b=null;await open();
  await zone('target-a','First door',-4);await zone('target-b','Different label',-9);await zone('ambiguous-a','First door',16);
  await ex({cmd:'entity.create',id:'entry',prefab:'spawn.player',position:[0,0,0]});
  await game();await panel();const before=await state();const prior=await b.eval('n0.app.core.ptr');await file(path);
  await wait('document.querySelector("[data-mission-asset-status]")?.textContent.includes("Multiple zones")','ambiguity');
  const message=await b.eval('document.querySelector("[data-mission-asset-status]").textContent');assert.match(message,/Missing zone/);assert.equal(await b.eval('document.querySelector("[data-mission-asset-import]").disabled'),true);assert.equal(await state(),before);assert.equal(await b.eval('n0.app.core.ptr'),prior);
  if(shots){await b.eval('document.querySelector("[data-mission-asset-status]").scrollIntoView({block:"center"})');await b.shot(join(shots,'mission-incompatible.png'));}
  await select(0,'target-a');await select(1,'target-b');await wait('!document.querySelector("[data-mission-asset-import]").disabled','mapped asset');if(shots){await b.eval('document.querySelector("[data-mission-asset-status]").scrollIntoView({block:"center"})');await b.shot(join(shots,'mission-mapped.png'));}
  await click('[data-mission-asset-import]');await wait('[...n0.app.entities.recs.values()].filter(r=>r.prefab==="logic.mission").length===1','import');
  const mission=(await records()).find(r=>r.prefab==='logic.mission');assert.equal(await b.eval('n0.app.core.ptr'),prior+1);assert.deepEqual(JSON.parse(mission.parameters.rules).slice(1).map(r=>r.when.zoneId),['target-a','target-b']);
  // Reopen the same file, remap it and import; exact same bound mission reused.
  await file(path);await wait('document.querySelector("[data-mission-asset-status]").textContent.includes("Multiple zones")','recheck repeated');
  await select(0,'target-a');await select(1,'target-b');await click('[data-mission-asset-import]');await wait('document.querySelector("[data-mission-asset-status]").textContent.includes("already exists")','deduplicated');assert.equal(await b.eval('n0.app.core.ptr'),prior+1);assert.equal((await records()).filter(r=>r.prefab==='logic.mission').length,1);
  await ex({cmd:'undo'});assert.equal((await records()).filter(r=>r.prefab==='logic.mission').length,0);await ex({cmd:'redo'});assert.deepEqual((await records()).find(r=>r.id===mission.id),mission);
  await game();await panel();await click('[data-mission-asset-play]');const status='n0.app.lv.rt?.rules?.snapshot()?.find(m=>m.mission==='+JSON.stringify(mission.id)+')';
  await wait(status+'?.status==="active"','mission active');
  await walk(-4,status+'?.objectives?.[0]?.done');await walk(-9,status+'?.status==="complete"');assert.equal(await b.eval(status+'?.objectives.every(o=>o.done)'),true);if(shots)await b.shot(join(shots,'mission-complete.png'));
  console.log('Actual imported mission completed with keyboard walking; source and authoring records independent.');
  await click('#mode [data-m="edit"]');await wait('n0.app.mode==="edit" && !n0.app.lv.rt','Stop');assert.deepEqual((await records()).find(r=>r.id===mission.id),mission);
  const save=await b.eval('n0.app.projects.save("Mapped course")');assert.equal(save.ok,true,JSON.stringify(save));
  const bytes=await b.eval('n0.app.projects.pack('+JSON.stringify(save.id)+').then(p=>Array.from(p.bytes))');assert(Array.isArray(bytes),'project packed');const project=join(dir,'mapped.n0project');await writeFile(project,Buffer.from(bytes));
  b.close();b=null;await open();await b.eval('void n0.app.files.openFile()');await file(project,'input[type=file][accept=".n0project,.n0save,.n0scene,.n0world,.json"]');
  await wait('n0.app.projects.current?.id && n0.app.entities.recs.has('+JSON.stringify(mission.id)+')','fresh project reopen');assert.deepEqual((await records()).find(r=>r.id===mission.id),mission);
  const again=await ex({cmd:'mission.asset.export',id:mission.id});assert.equal(again.asset.title,asset.title);assert.deepEqual(again.asset.checkpoints.map(s=>s.text),asset.checkpoints.map(s=>s.text));
  // A published player's serialized scene receives the exact native logic record.
  const p=await b.eval('n0.exec({cmd:"project.exportPlayer",scope:"scene",download:false,returnHtml:true}).then(r=>({ok:r.ok,msg:r.msg,contains:r.html?.includes("mission_course"),payload:r.html?.match(/window\\.__N0_PLAYER__=(.*?);window\\.__N0_FILES__=/s)?.[1]}))');assert.equal(p.ok,true,JSON.stringify(p).slice(0,400));assert(p.payload,'player payload');
  const player=JSON.parse(p.payload);assert.deepEqual(player.scene.entities.find(r=>r.id===mission.id),mission);
  console.log('PASS actual native file input/export, compatibility checks, explicit mapping, idempotence, undo/redo, real keyboard Play/Stop, fresh project reopen, offline player payload.');
}finally{b?.close();await rm(dir,{recursive:true,force:true});}
