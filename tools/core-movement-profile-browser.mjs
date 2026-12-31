// Native Core launcher + real Game panel + shared player + editable project.
// All simulated input is confined to a throwaway browser with account/network disabled.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
import {mkdir} from 'node:fs/promises';
const out=process.env.N0_MOVEMENT_SHOTS||'/tmp/n0-movement-proof';
await mkdir(out,{recursive:true});
const b=await launch({width:1000,height:640,args:['--disable-dev-shm-usage']});
const wait=async(expr,ms=80000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(150);}throw Error('Timeout: '+expr+' '+JSON.stringify(await b.eval(expr))+' '+JSON.stringify(b.errors.slice(-5)));};
const click=async sel=>{const p=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);assert.ok(p,sel);await b.click(p.x,p.y);};
const choose=async(sel,v)=>{assert.equal(await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`),true,sel);};
const field=async(key,v)=>{const sel='[data-move-field="'+key+'"]';assert.equal(await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`),true,sel);};
const profile=()=>b.eval("n0.exec({cmd:'movement.get'}).profile");
const game=async()=>{await click('[data-workspace="Build"]');await click('[data-build-tab="game"]');await wait('!!document.querySelector("[data-movement-panel]")');if(!(await b.eval('document.querySelector("[data-movement-panel]").open')))await click('[data-movement-panel] > summary');};
try{
 await b.send('Network.enable');await b.send('Network.setBypassServiceWorker',{bypass:true});await b.send('Network.setBlockedURLs',{urls:['https://*','http://*.github.io/*']});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('n0ise-quality','low');localStorage.setItem('n0.figtier','Low');localStorage.setItem('n0.figcam','0');sessionStorage.setItem('n0.core.started','1');localStorage.setItem('n0.core.xmb',JSON.stringify({theme:'auto',wave:false,booted:true,startup:false}));sessionStorage.setItem('n0.core.creatorWorkspace.v1','guest');window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};`});
 assert.equal(await b.open('/core.html','!!window.n0?.xmb?.isOpen'),true);
 await wait("document.documentElement.dataset.coreBoot==='ready'");console.log('launcher ready');
 assert.equal(await b.eval('n0.xmb.currentItem().label'),'Blank level');
 await b.tap('Enter');await wait("n0.xmb.state.layer==='dlg'");
 assert.equal(await b.eval(`(()=>{const e=[...document.querySelectorAll('#x-dlg-r button')].find(x=>x.textContent.trim()==='Basic body');if(!e)return false;e.click();return true;})()`),true);
 await wait("!n0.xmb.isOpen&&n0.app.creatorBody?.mode==='basic'&&n0.app.phys.ready&&n0.app.mode==='edit'");console.log('Blank Basic ready');
 await game();assert.equal(await profile(),null);
 await choose('[data-move-preset]','responsive');await field('jog','4.5');await field('run','7');await field('fov','68');await field('distance','4.3');await field('shake','0');
 await click('[data-move-apply]');await wait("n0.exec({cmd:'movement.get'}).profile?.jog===4.5");const expected=await profile();assert.equal(expected.jog,4.5);assert.equal(expected.run,7);assert.equal(expected.fov,68);assert.equal(expected.distance,4.3);
 assert.equal((await b.eval("n0.exec({cmd:'undo'})")).ok,true);assert.equal(await profile(),null);
 assert.equal((await b.eval("n0.exec({cmd:'redo'})")).ok,true);assert.deepEqual(await profile(),expected);
 console.log('native panel authored/undo/redo',expected);
 await b.eval('document.querySelector("[data-movement-panel]").scrollIntoView({block:"start"})');await b.shot(out+'/01-movement-author.png');
 // Actual player choice and Play button, not a separate demo.
 await choose('[data-game-arms]','none');await click('[data-test-game]');await wait("n0.app.mode==='explore'&&!!n0.app.lv.rt&&!!n0.app.player.soma");
 await wait("n0.exec({cmd:'movement.get'}).active");console.log('Play active',await b.eval('({body:n0.app.creatorBody.mode,dist:n0.app.rig.tDist,profile:n0.app.lv.movement})'));
 assert.ok(Math.abs(await b.eval('n0.app.rig.tDist')-4.3)<.05);
 // Slow headless GL may render around 1 fps, so let real browser key events
 // feed the real input sampler and drive fixed simulation time explicitly.
 await b.eval('document.activeElement?.blur(); n0.app.hold=true');
 await b.key('w','keyDown');
 await wait("n0.app.input.keys.has('w')");
 const keyed=await b.eval(`(()=>{const a=n0.app,P=a.player,I=a.input,p0=P.pos.clone();for(let i=0;i<40;i++){I.poll(1/60);a.fixedStep({},false);}return {distance:Math.hypot(P.pos.x-p0.x,P.pos.z-p0.z),intent:I.mv.y};})()`);
 await b.key('w','keyUp');await wait("!n0.app.input.keys.has('w')");await b.eval('n0.app.hold=false');
 assert.ok(keyed.distance>.4&&keyed.intent===1,'native keyboard and fixed-step displacement '+JSON.stringify(keyed));console.log('native keyboard→input→physics',keyed);
 const actual=await b.eval(`(()=>{const a=n0.app,P=a.player,I=a.input;a.hold=true;try{const step=n=>{for(let i=0;i<n;i++)a.fixedStep({},false);};const reset=()=>{P.respawn(0,0,Math.PI,0);P.onGround=true;P.prev.copy(P.pos);a.phys.teleport(P);I.releaseWalk();a.rig.setView(0,.22,4.3);step(8);};reset();I.mv.y=1;step(70);const jog=P.speed;I.mv.run=true;step(70);const run=P.speed;I.mv.y=0;I.mv.run=false;step(60);const stop=P.speed;reset();I.edge.jump=true;I.jumpHeld=true;let max=0,launch=0,last=0;for(let i=0;i<160;i++){step(1);if(last<=0&&P.vel.y>1)launch++;last=P.vel.y;max=Math.max(max,P.pos.y);}return {jog,run,stop,max,launch,ground:P.onGround,soma:!!P.soma,model:P.modelAsset||null};}finally{I.releaseWalk();a.hold=false;}})()`);
 console.log('native fixed steps (real Actor + Rapier + SOMA)',actual);
 assert.ok(actual.jog>4.2&&actual.jog<4.8);assert.ok(actual.run>6.6&&actual.run<7.4);assert.ok(actual.stop<.12);assert.equal(actual.launch,1);assert.ok(actual.ground&&actual.max>.6);assert.ok(actual.soma);assert.equal(actual.model,null);
 assert.equal((await b.eval("n0.exec({cmd:'movement.set',preset:'legacy'})")).ok,false);
 await b.shot(out+'/02-movement-play.png');
 await b.eval('n0.app.lv.stop()');await wait("n0.app.mode==='edit'&&!n0.app.lv.rt");assert.deepEqual(await profile(),expected);
 const saved=await b.eval("n0.app.projects.save('Native movement proof')");console.log('save',saved);assert.ok(saved.ok,JSON.stringify(saved));
 const archive=await b.eval(`(async()=>{const p=await n0.app.projects.pack(${JSON.stringify(saved.id)});const d=n0.app.projects.store.importZip(p.bytes);return {movement:d.scenes.main.movement,body:d.scenes.main.creatorBody};})()`);
 assert.deepEqual(archive.movement,expected);assert.equal(archive.body.mode,'basic');
 const level=await b.eval("n0.app.lv.exportDoc().movement");assert.deepEqual(level,expected);
 assert.equal((await b.eval("n0.exec({cmd:'movement.set',preset:'legacy'})")).ok,true);assert.equal(await profile(),null);
 const opened=await b.eval(`n0.app.projects.open(${JSON.stringify(saved.id)})`);assert.ok(opened.ok,JSON.stringify(opened));await wait("n0.app.lv.movement?.jog===4.5");assert.deepEqual(await profile(),expected);
 console.log('editable archive and reopen exact');
 // The existing unarmed observer: FOV and physical crouch, then correct exit.
 await game();await choose('[data-game-camera]','fps');await click('[data-test-game]');
 await wait("n0.app.walkView?.active&&n0.app.shooter.active&&!n0.app.shooter.armed");await wait("Math.abs(n0.app.camera.fov-68)<.1");
 await b.eval('n0.app.hold=true');const start=await b.eval('n0.app.player.pos.y');await b.key('Control','keyDown','ControlLeft');await wait("n0.app.input.keys.has('control')");
 // Observe actual support and feet over a sustained key hold, not one
 // lucky crouching frame while the capsule oscillates between stances.
 const tr=await b.eval("(()=>{const a=n0.app,P=a.player,I=a.input,trace=[];for(let i=0;i<90;i++){I.poll(1/60);a.fixedStep({},false);P.render(1,1/60);a.walkView.update(1/60);trace.push([i,P.pos.y,!!P.isLow,P.onGround,a.camera.position.y-P.rpos.y,P.col.handle]);}return trace})()");
 const grounded=tr.filter(x=>x[3]).length,low=tr.filter(x=>x[2]).length,min=Math.min(...tr.map(x=>x[1])),max=Math.max(...tr.map(x=>x[1]));console.log('Native held Ctrl support',{start,grounded,low,min,max,eye:tr.at(-1)[4],handles:[...new Set(tr.map(x=>x[5]))]});
 assert.ok(grounded===90&&low===90&&min>start-.03&&max<start+.03&&new Set(tr.map(x=>x[5])).size===1);
 assert.equal(await b.eval("n0.app.player.isLow&&n0.app.camera.position.y-n0.app.player.rpos.y<1.0"),true);
 await b.key('Control','keyUp','ControlLeft');await wait("!n0.app.input.keys.has('control')");
 await b.eval("(()=>{const a=n0.app;for(let i=0;i<25;i++){a.input.poll(1/60);a.fixedStep({},false);a.player.render(1,1/60);}a.walkView.update(1/60);a.hold=false;return true})()");assert.equal(await b.eval("!n0.app.player.isLow"),true);
 await b.shot(out+'/03-movement-first-person.png');
 await b.eval("(()=>{const I=n0.app.input;I.edge.jump=true;I.jumpEdge=true;I.crouchHeld=true;I.stick[0]=1;I.keys.add('w');window.dispatchEvent(new Event('blur'));return true})()");
 assert.equal(await b.eval("n0.app.input.keys.size===0&&!n0.app.input.edge.jump&&!n0.app.input.crouchHeld&&n0.app.input.stick[0]===0"),true);
 await b.eval('n0.app.lv.stop()');await wait("n0.app.mode==='edit'&&!n0.app.walkView?.active");assert.deepEqual(await profile(),expected);
 console.log('PASS actual Blank UI, Basic profile pace, jump, Play/Stop, project reopen, first-person FOV and crouch, focus release. Errors:',b.errors.filter(x=>!x.includes('favicon')).slice(-3));
}finally{b.close();}
