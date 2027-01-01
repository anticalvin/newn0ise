// Real route, actual DOM camp chooser / keyboard input, real fixed-step game, save and re-open;
// package via Core's existing HTML exporter then boot that result in an empty origin.
// Use CHROME=/path/to/chrome node tools/mma-training-browser.mjs
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';

const ready='!!(window.n0?.app?.mma?.active && document.querySelector(".m-camp-toggle"))';
const b=await launch({width:1000,height:650});
let html='';
try {
  assert.ok(await b.open('/core.html?start=mma&mmadebug',ready),'MMA development boot');
  const click=async(sel)=>{
    const p=await b.eval('(()=>{const e=document.querySelector('+JSON.stringify(sel)+'),r=e?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]})()');
    assert.ok(p&&p[0]>0&&p[1]>0,sel);await b.click(...p);
  };
  await b.eval('n0.app.mma.game.manual=true');
  await click('.m-camp-toggle');
  assert.ok(await b.eval('document.querySelector(".m-camp.on")!==null'),'visible camp');
  if(process.env.MMA_TRAINING_SHOT)await b.shot(process.env.MMA_TRAINING_SHOT+'-menu.png');
  await click('[data-do=drill-defense]');
  const started=await b.eval('n0.app.mma.game.training.id');
  assert.equal(started,'defense');
  // Use an actual keyboard event, and advance the same game tick used by the renderer.
  // This checks simulation, not hardware/latency on a software-GPU environment.
  await b.key(' ','keyDown','Space');
  const result=await b.eval(`(()=>{const g=n0.app.mma.game,wallet=n0.app.save.get('wallet');let i=0;
    let held=true;
    while(!g.sim.over&&i++<1600){const phase=g.sim.time%1.7,want=phase>=.33&&phase<1.1;
      if(want!==held){window.dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{key:' ',bubbles:true}));held=want;}
      g.tick(1e12);
    }
    g.present(1,1/60);g.finish();const data=n0.exec({cmd:'mma.camp'});
    return {result:g.trainingResult,blocked:g.sim.a.stats.blocked,mode:g.mode,wallet,after:n0.app.save.get('wallet'),camp:data.camp,title:document.querySelector('.m-result h2').textContent,owner:n0.app.session.owner(),timer:g.sim.time};
  })()`);
  await b.key(' ','keyUp','Space');
  assert.equal(result.mode,'over');assert.ok(result.blocked>=6);
  assert.ok(result.result.value<=result.blocked && result.result.value>=6);assert.ok(result.result.score>=75);
  assert.equal(result.camp.completed.defense,1);assert.ok(result.camp.xp>0);
  assert.equal(result.wallet,result.after);assert.equal(result.owner,'mma');
  assert.ok(result.timer>=23.9);assert.match(result.title,/Gold|Silver/);
  console.log('ok real camp chooser, native keyboard, actual defensive circuit, medal/XP and no purse',JSON.stringify(result));
  if(process.env.MMA_TRAINING_SHOT)await b.shot(process.env.MMA_TRAINING_SHOT+'-result.png');
  const before=result.camp.xp;await b.eval('n0.app.mma.game.finish();n0.app.mma.game.finish()');
  assert.equal(await b.eval('n0.exec({cmd:"mma.camp"}).camp.xp'),before);
  await b.open('/core.html?start=mma&mmadebug',ready);
  const re=await b.eval('n0.exec({cmd:"mma.camp"}).camp');assert.equal(re.xp,before);assert.equal(re.completed.defense,1);assert.ok(re.best.defense>=75);
  console.log('ok persisted camp progress after fresh page lifecycle');
  await b.eval('n0.app.mma.game.manual=true');
  await click('.m-camp-toggle');await click('[data-do=drill-conditioning]');
  const moved=await b.eval('n0.app.mma.game.training.view(n0.app.mma.game.sim)');
  assert.ok(moved.target?.length===2);assert.equal(moved.unit,'gates');
  if(process.env.MMA_TRAINING_SHOT)await b.shot(process.env.MMA_TRAINING_SHOT+'-course.png');
  const exportRes=await b.eval(`(async()=>{const x=await n0.exec({cmd:'mma.export',returnHtml:true,download:false});window.__campHtml=x.html;return {ok:x.ok,name:x.name,bytes:x.bytes};})()`,180000);
  assert.ok(exportRes.ok&&exportRes.bytes>1000000,JSON.stringify(exportRes));
  const chunks=[];for(let i=0;i<exportRes.bytes;i+=500000)chunks.push(await b.eval('window.__campHtml.slice('+i+','+(i+500000)+')'));
  html=chunks.join('');assert.equal(html.length,exportRes.bytes);
  assert.match(html,/"route":"mma"/);console.log('ok Core exported self-contained route HTML',exportRes.bytes);
  await b.eval('n0.exec({cmd:"mma.exit"})');assert.notEqual(await b.eval('n0.app.session.owner()'),'mma');assert.equal(await b.eval('!!document.querySelector(".m-root")'),false);
  console.log('ok exit releases session and HUD');
} finally {b.close();}
const player=await launch({width:900,height:550,request(q,r){if(q.url==='/camp.html'){r.writeHead(200,{'content-type':'text/html'});r.end(html);return true;}r.writeHead(404);r.end('fixture serves only exported standalone HTML');return true;}});
try{
  assert.ok(await player.open('/camp.html','!!(window.n0?.app?.playerReady && n0.app.mma.active)'),'standalone runtime boot without source files');
  const state=await player.eval('({route:window.__N0_PLAYER__.route,drill:n0.app.mma.game.training?.id,score:n0.exec({cmd:"mma.camp"}).camp.xp,player:document.body.dataset.player})');
  assert.deepEqual(state,{route:'mma',drill:'precision',score:0,player:'1'});console.log('ok independent exported player starts actual Target circuit with fresh camp',state);
}finally{player.close();}
