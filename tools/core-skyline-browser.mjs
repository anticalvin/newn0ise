// Native empty Blank -> authored Skyline -> real physical game completion.
// Fixed simulation ticks keep software-GL throughput from changing physics.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
import {mkdir} from 'node:fs/promises';
const out=process.env.N0_SKYLINE_SHOTS||'/tmp/n0-skyline-proof';
await mkdir(out,{recursive:true});
const b=await launch({width:1000,height:640,args:['--disable-dev-shm-usage']});
const wait=async(expr,ms=120000)=>{const until=Date.now()+ms;while(Date.now()<until){if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(120);}throw Error('Timeout '+expr+' '+JSON.stringify(await b.eval(expr))+' '+JSON.stringify(b.errors.slice(-4)));};
const click=async sel=>{let p;for(let i=0;i<30;i++){p=await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});if(!el)return null;el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y)),top:document.elementFromPoint(x,y)?.outerHTML.slice(0,150)}})()`);if(p?.hit)break;await b.sleep(160);}assert.ok(p?.hit,sel+' '+JSON.stringify(p));await b.click(p.x,p.y);};
const uiGame=async()=>{await click('[data-workspace="Build"]');await click('[data-build-tab="game"]');await wait('!!document.querySelector("[data-movement-panel]")');};
const state=()=>b.eval(`(()=>{const a=n0.app,e=[...a.entities.recs.values()],g=e.find(r=>r.prefab==='gadget.goal');return {count:e.length,coins:e.filter(r=>r.prefab==='gadget.collect'&&r.parameters.kind==='coin').length,goal:g?.parameters,profile:n0.exec({cmd:'movement.get'}).profile,name:a.name,ground:a.levelSurface,time:a.env.p.time,plan:a.lv.plan}})()`);
try{
 await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*','http://*.github.io/*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('n0ise-quality','low');sessionStorage.setItem('n0.core.started','1');localStorage.setItem('n0.core.xmb',JSON.stringify({theme:'auto',wave:false,booted:true,startup:false}));sessionStorage.setItem('n0.core.creatorWorkspace.v1','guest');window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};`});
 assert.equal(await b.open('/core.html','!!window.n0?.xmb?.isOpen'),true);await wait("document.documentElement.dataset.coreBoot==='ready'");await b.tap('Enter');await wait("n0.xmb.state.layer==='dlg'");
 assert.equal(await b.eval(`(()=>{const e=[...document.querySelectorAll('#x-dlg-r button')].find(x=>x.textContent.trim()==='Basic body');if(!e)return false;e.click();return true})()`),true);
 await wait("!n0.xmb.isOpen&&n0.app.creatorBody?.mode==='basic'&&n0.app.phys.ready&&n0.app.mode==='edit'");
 // Preserve a previously authored profile, rather than assume no settings.
 assert.ok((await b.eval("n0.exec({cmd:'movement.set',preset:'responsive'})")).ok);
 await b.sleep(500);await uiGame();const before=await state();assert.equal(before.count,0);
 await click('[data-skyline]');await wait("n0.app.entities.recs.size===98&&n0.app.lv.movement?.run===8.4");
 const authored=await state();console.log('authored Skyline',authored);assert.equal(authored.count,98);assert.equal(authored.coins,21);assert.equal(authored.goal.count,12);assert.equal(authored.goal.limit,75);assert.equal(authored.profile.run,8.4);assert.equal(authored.profile.jump,8.6);
 assert.ok((await b.eval("n0.exec({cmd:'undo'})")).ok);assert.deepEqual(await state(),before);
 assert.ok((await b.eval("n0.exec({cmd:'redo'})")).ok);assert.deepEqual(await state(),authored);console.log('one undo restores all prior settings; one redo restores 98 authored entities');
 await b.shot(out+'/01-skyline-editor.png');
 const saved=await b.eval("n0.app.projects.save('Skyline Run')");assert.ok(saved.ok,JSON.stringify(saved));
 const portable=await b.eval(`(async()=>{const p=await n0.app.projects.pack(${JSON.stringify(saved.id)});const scene=n0.app.projects.store.importZip(p.bytes).scenes.main;return {movement:scene.movement,count:scene.entities?.length??scene.records?.length};})()`);
 assert.deepEqual(portable.movement,authored.profile);assert.equal(portable.count,98);console.log('portable movement preserved',portable);
 assert.ok((await b.eval(`n0.app.projects.open(${JSON.stringify(saved.id)})`)).ok);await wait("n0.app.entities.recs.size===98&&n0.app.lv.movement?.run===8.4");assert.deepEqual(await state(),authored);
 await uiGame();await click('[data-test-game]');await wait("n0.app.mode==='explore'&&n0.app.lv.rt&&n0.app.player.soma&&n0.exec({cmd:'movement.get'}).active");
 // Keep the real rendered scene and control the actual fixed-step actor via
 // its sampled movement intent. No teleport, score/mission mutation or mocked physics.
 await b.eval('n0.app.hold=true;n0.app.rig.setView(0,.22,5.2)');
 const result=await b.eval(`(()=>{
 const a=n0.app,P=a.player,I=a.input,g=a.lv.rt.gadgets,m=g.m;
 const log=[],tick=()=>{a.fixedStep({},false);P.render(1,1/60);},stat=()=>({pos:P.pos.toArray(),ground:P.onGround,speed:P.speed,coins:g.have('coin'),checkpoint:g.cp,time:m.t,status:m.status,state:P.state,vy:P.vel.y});
 const direct=(dx,dz,mag,run=false)=>{I.mv.x=dx*mag;I.mv.y=-dz*mag;I.mv.run=run;I.mv.walk=false;I.mv.analog=true;};
 const stop=()=>{direct(0,0,0);I.jumpHeld=false;for(let i=0;i<12;i++)tick();};
 const move=(x,z,{jump=false,limit=300,tag='move',pace=.75}={})=>{
  let peak=P.pos.y,air=0,launched=false,done=false,best=Infinity;
  for(let i=0;i<limit;i++){
   const dx=x-P.pos.x,dz=z-P.pos.z,d=Math.hypot(dx,dz);best=Math.min(best,d);
   if(d<.25&&P.onGround&&(!jump||launched||i>10)){done=true;break;}
   if(jump&&i===0){I.edge.jump=true;I.jumpHeld=true;launched=true;}
   const magnitude=d>.85?pace:Math.max(0,Math.min(pace,d*.95));
   direct(d>.0001?dx/d:0,d>.0001?dz/d:0,magnitude,pace>.8);
   if(jump&&i>55)I.jumpHeld=false;
   tick();if(!P.onGround)air++;peak=Math.max(peak,P.pos.y);
  }
  stop();const st=stat();log.push({tag,target:[x,z],done,peak,air,best,...st});return done;
 };
 move(0,.1,{tag:'climb first stairs',pace:.72});
 move(0,-2.2,{jump:true,tag:'jump onto first roof',pace:.9});
 const roofs=[[0,-4],[2,-12],[-1,-20],[-2,-34],[1,-42],[3,-50],[0,-58]];
 for(let i=0;i<roofs.length;i++){
  const [x,z]=roofs[i];
  if(i===3){move(-2,-25,{tag:'ground checkpoint',pace:.8});move(-2,-30.2,{tag:'climb recovery stairs',pace:.72});move(x,z+1.8,{jump:true,tag:'jump onto recovered roof',pace:.9});}
  else if(i>0){move(x,z+1.8,{jump:true,tag:'jump roof '+(i+1),pace:.92});}
  move(x,z,{tag:'roof '+(i+1)+' middle coin',pace:.73});move(x,z-1.8,{tag:'roof '+(i+1)+' back coin',pace:.73});
  if(i<roofs.length-1&&i!==2)move(x,z-2.4,{tag:'roof '+(i+1)+' launch edge',pace:.65});
 }
 move(0,-60,{tag:'finish',pace:.72});stop();
 return {log,final:stat(),goalDone:g.goals[0].done,goal:m.obj.get('goal'),count:m.obj.get('count'),total:g.total('coin'),limit:m.limit,soma:!!P.soma};
 })()`);
 console.log('route proof',JSON.stringify(result,null,2));assert.ok(result.soma);assert.equal(result.total,21);assert.equal(result.limit,75);assert.equal(result.final.coins,21,JSON.stringify(result.final));assert.equal(result.final.checkpoint,1);assert.ok(result.final.ground);assert.ok(result.log.every(x=>x.done));assert.equal(result.final.status,'complete');assert.equal(result.goalDone,true);assert.ok(result.final.time<75);assert.equal(result.log.filter(x=>x.tag.startsWith('jump')&&x.air>30&&x.peak>1).length,7);await b.shot(out+'/02-skyline-complete.png');
 await b.eval("n0.app.hold=false;n0.app.lv.stop()");await wait("n0.app.mode==='edit'&&!n0.app.lv.rt");assert.deepEqual(await state(),authored);
 // Start the same course again, do not collect anything, and let its real
 // simulation clock reach the original 75-second deadline. No timer override.
 await uiGame();await click('[data-test-game]');await wait("n0.app.mode==='explore'&&n0.app.lv.rt?.gadgets?.m?.status==='active'");
 await b.eval("(()=>{const a=n0.app,I=a.input;a.hold=true;I.mv.x=I.mv.y=0;I.mv.run=I.mv.walk=I.mv.analog=I.jumpHeld=false;I.clearEdges();return true})()");
 for(let i=0;i<5;i++)await b.eval("(()=>{const a=n0.app;for(let j=0;j<910;j++)a.fixedStep({},false);return true})()");
 const expired=await b.eval("(()=>{const g=n0.app.lv.rt.gadgets;return {status:g.m.status,t:g.m.t,limit:g.m.limit,coins:g.have('coin'),goal:g.goals[0].done||false}})()");
 console.log('actual timed expiry',expired);assert.equal(expired.status,'failed');assert.equal(expired.limit,75);assert.ok(expired.t>=75);assert.equal(expired.coins,0);assert.equal(expired.goal,false);
 await b.eval("n0.app.hold=false;n0.app.lv.stop()");await wait("n0.app.mode==='edit'&&!n0.app.lv.rt");assert.deepEqual(await state(),authored);
 console.log('PASS native Skyline from empty Blank: editable 98 entities, portable profile, undo/redo, real physical movement, timed completion and expiry, Stop restores authoring. Errors:',b.errors.filter(x=>!x.includes('favicon')).slice(-3));
}finally{b.close();}
