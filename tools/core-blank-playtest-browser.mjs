// Actual Blank route + generated editor UI. Requires built assets/core.js.
// No external account, no real player progression; fresh temporary browser.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import {mkdir} from 'node:fs/promises';
const b=await launch({width:1120,height:750,args:['--disable-dev-shm-usage']});
const out=process.env.PLAYTEST_PROOF||'/tmp/n0-blank-playtest-proof';
await mkdir(out,{recursive:true});
async function until(expr,name,max=45000){const t=Date.now();while(Date.now()-t<max){if(await b.eval('Boolean('+expr+')')===true)return;await b.sleep(100);}throw Error(name+' '+JSON.stringify(await b.eval('window.n0&&n0.exec({cmd:"play.inspect"})')));}
async function click(sel){await b.eval(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({block:'nearest'});true`);const hit=`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return false;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?[x,y]:false})()`;await until(hit,'hit '+sel);await b.click(...await b.eval(hit));}
const state=()=>b.eval('n0.exec({cmd:"play.inspect"})');
try {
 const opened=await b.open('/core.html?start=blank','!!(window.n0?.app?.phys?.ready && n0.app.mode==="edit" && n0.app.terrain.preset==="blank"&&!n0.app.ui.modalOpen())');assert.equal(opened,true);
 console.log('Blank booted');await b.eval('n0.app.setQuality("low");n0.app.fine=false;true');
 // Known real authoring record; native app emits actual mission rules.
 const authored=await b.eval(`(()=>{const C=n0.exec;const a=n0.app;
  const block=C({cmd:'entity.create',id:'pt-block',prefab:'build.block',position:[4,0,-4],parameters:{size:[2,1,2]}});
  const mission=C({cmd:'entity.create',id:'pt-mission',prefab:'logic.mission',position:[0,0,0],parameters:{title:'Playtest QA',limit:120,rules:JSON.stringify([{id:'brief',when:{event:'mission.started'},once:true,then:[{objective:'check',text:'Inspect this mission'}]}])}});
  if(!block.ok||!mission.ok) throw Error(JSON.stringify([block,mission]));
  a.editor.select([block.id||block.entity||'pt-block']);
  return {ents:a.entities.serialize(),history:a.core.hist.length,ptr:a.core.ptr,pose:[a.player.pos.x,a.player.pos.z,a.player.yaw],env:a.env.p.time,economy:a.economy.wallet.balance};})()`);
 assert.ok(Array.isArray(authored.ents),JSON.stringify(authored));assert.equal(authored.ents.length,2);
 await click('#ws-playtest');
 await until('document.querySelector("[data-playtest]") && !document.querySelector("[data-ptcmd=start]").disabled','Playtest inspector');
 await b.shot(out+'/01-editor.png');
 await click('[data-ptcmd=start]');
 await until('n0.exec({cmd:"play.inspect"}).ready && n0.app.lv.rt.rules.missions.length===1','runtime ready');
 console.log('Native mission',await b.eval('n0.app.lv.rt.rules.snapshot()'));
 await click('[data-ptcmd=pause]');
 await until('n0.app.play.paused && n0.app.session.owner()==="playtest"','pause active');
 console.log('Camera at pause',await b.eval('({pos:n0.app.camera.position.toArray(),rot:n0.app.camera.quaternion.toArray(),target:n0.app.cam.target.toArray()})'));const first=await state();const runtimeTime=await b.eval('n0.app.lv.rt.t');
 await b.sleep(1000);const frozen=await state();assert.equal(frozen.ticks,first.ticks);assert.deepEqual(frozen.player.position,first.player.position);assert.equal(await b.eval('n0.app.lv.rt.t'),runtimeTime);
 // actual keyboard input while paused cannot leak to this or the next tick
 await b.tap('w');await b.tap(' ');await b.tap('b');assert.equal(await b.eval('n0.app.input.keys.size'),0);assert.equal(await b.eval('document.querySelector(".n0-dock")?.hidden ?? true'),true,'legacy global Spawn dock stays closed');
 await click('[data-ptcmd=step]');await until('!n0.app.play.pendingStep&&n0.app.play.ticks==='+ (first.ticks+1),'one step');
 const after=await state();console.log('Camera after step',await b.eval('({pos:n0.app.camera.position.toArray(),rot:n0.app.camera.quaternion.toArray()})'));assert.equal(after.ticks,first.ticks+1);assert.ok(Math.abs(await b.eval('n0.app.lv.rt.t')-runtimeTime-1/60)<1e-7);
 await b.sleep(600);assert.equal((await state()).ticks,after.ticks);
 await b.eval('document.querySelector("#ws-details").scrollTop=0');await b.shot(out+'/02-paused.png');
 // The editor serializer stays on the authored baseline, whereas GameSave
 // checkpoint takes real runtime values via the explicit runtime path.
 const save=await b.eval(`(async()=>{const a=n0.app;a.player.pos.x+=8;a.economy.wallet.credit(77,'fixture');a.env.set({time:17});
 const written=await a.projects.save('Playtest QA fixture',undefined,{quiet:true});if(!written.ok)throw Error(written.msg);
 const project=await a.projects.store.loadProject(written.id),stored=project.scenes[written.scene],edit=await a.core.serialize();const game=await a.save.snapshot();
 return {storedPlayer:stored.player,storedWallet:stored.economy.wallet.balance,storedEnv:stored.env.time,editPlayer:edit.player,livePlayer:game.scene.player,slotPlayer:game.player,editEnv:edit.env.time,liveEnv:game.scene.env.time,editWallet:edit.economy.wallet.balance,liveWallet:game.scene.economy.wallet.balance,editEnts:edit.entities,mission:game.missions[0]?.title};})()`);
 assert.ok(Math.abs(save.editPlayer[0]-Math.round(authored.pose[0]*100)/100)<1e-7,JSON.stringify(save));assert.equal(save.storedWallet,authored.economy);assert.equal(save.storedEnv,authored.env);assert.deepEqual(save.storedPlayer,save.editPlayer);assert.equal(save.editWallet,authored.economy);assert.equal(save.liveWallet,authored.economy+77);assert.equal(save.liveEnv,17);assert.equal(save.editEnv,authored.env);assert.deepEqual(save.editEnts,authored.ents);assert.equal(save.mission,'Playtest QA');assert.equal(save.livePlayer[0],Math.round(save.slotPlayer.x*100)/100);
 await click('[data-ptcmd=resume]');await until('!n0.app.play.paused&&n0.app.play.ticks>'+after.ticks,'resume advances');
 assert.equal(await b.eval('n0.app.session.owner()'),'play');
 await click('[data-ptcmd=pause]');await until('n0.app.play.paused','pause again');
 await click('[data-ptcmd=stop]');await until('n0.app.mode==="edit"&&!n0.app.play.playing&&!n0.app.play.paused','stop restores');
 const restored=await b.eval('({ents:n0.app.entities.serialize(),history:n0.app.core.hist.length,ptr:n0.app.core.ptr,pose:[n0.app.player.pos.x,n0.app.player.pos.z,n0.app.player.yaw],env:n0.app.env.p.time,wallet:n0.app.economy.wallet.balance,owner:n0.app.session.owner(),state:n0.app.session.state,rt:!!n0.app.lv.rt})');
 assert.deepEqual(restored.ents,authored.ents);assert.deepEqual([restored.history,restored.ptr],[authored.history,authored.ptr]);assert.ok(restored.pose.every((v,i)=>Math.abs(v-authored.pose[i])<1e-3),JSON.stringify(restored.pose));assert.equal(restored.env,authored.env);assert.equal(restored.wallet,authored.economy);assert.equal(restored.owner,'editor');assert.equal(restored.state,'edit');assert.equal(restored.rt,false);
 await b.shot(out+'/03-restored.png');
 // A second native preview has a fresh clock and objective state.
 await click('[data-ptcmd=start]');await until('n0.app.lv.rt?.rules?.missions?.length===1','second play');
 assert.equal(await b.eval('n0.app.lv.rt.rules.missions[0].status'),'active');
 await click('[data-ptcmd=stop]');await until('n0.app.mode==="edit"&&!n0.app.play.playing','second stop');
 assert.equal(b.errors.length,0,b.errors.join('\n'));console.log('PASS real Blank native Play/Pause/one 60Hz tick/Resume/Stop, runtime vs editor save boundary, mission/actor diagnostics, keyboard isolation and repeated lifecycle', {first:first.ticks,next:after.ticks,restored:restored.owner});
}finally{b.close();}
