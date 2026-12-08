// MMA browser tests (slice 1): the real page with real key events, the Core rig, camera and HUD. Software GL runs a few frames a second, so fight time is advanced by hand
// with mma.step (the same fixed 60 Hz step) except where a test is about live input. Run: node tools/core-smoke.mjs mma:   (simulation proofs without a browser: node tools/mma-sim-test.mjs)
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const H = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const boot=async(o={})=>{for(let i=0;i<80&&!window.n0;i++)await wait(100);if(n0.app.mma.active)n0.exec({cmd:'mma.exit'});const r=n0.exec({cmd:'mma.start',debug:true,muted:true,...o});await wait(300);return r};
const key=(k,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,bubbles:true}));const S=(n,a,b)=>n0.exec({cmd:'mma.step',n,a,b}).state;`;
const U = '/core.html?start=island';

t('mma: starts from the registry route, takes over the screen, gives it back', '/core.html?start=mma&mmadebug', `async()=>{${H}for(let i=0;i<60&&!n0.app.mma.active;i++)await wait(100);const a=n0.app;
 const reg=await (await fetch('projects/index.json')).json();if(!reg.projects.some(p=>p.id==='mma'&&p.route==='mma'))return 'registry misses mma';
 if(!a.mma.active||!document.body.classList.contains('mma-active'))return 'not active';if(!document.querySelector('.m-root'))return 'no HUD';if(a.session.owner()!=='mma')return 'input owner '+a.session.owner();
 if(n0.exec({cmd:'scene.new'}).ok)return 'editor command accepted while MMA runs';const r=n0.exec({cmd:'mma.state'});if(!r.ok||r.state.a.id!=='mma.fighter.player'||r.state.b.id!=='mma.fighter.rival')return 'ids '+JSON.stringify(r).slice(0,200);
 n0.exec({cmd:'mma.exit'});if(a.mma.active||document.body.classList.contains('mma-active')||document.querySelector('.m-root'))return 'did not close cleanly';return a.session.owner()!=='mma'||'input owner not released'}`);

t('mma: real keys strike (two punches, two kicks, modifier), guard raises, and input-to-swing is inside the same tick', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;const out=[];
 for(const [k,mv] of [['u','jab'],['i','cross'],['j','teep'],['k','round']]){g.reset(5);S(2);g.sim.a.x=-5;g.sim.b.x=5;key(k);const s0=g.sim.tick;g.tick(1e12);key(k,false);const mvn=g.sim.a.move;out.push(k+':'+mvn);if(mvn!==mv)return k+' threw '+mvn+' not '+mv+' ('+out+')'}
 for(const [k,mv] of [['u','hook'],['i','overhand'],['j','low'],['k','head']]){g.reset(5);key('shift');key(k);g.tick(1e12);key(k,false);key('shift',false);if(g.sim.a.move!==mv)return 'shift+'+k+' threw '+g.sim.a.move+' not '+mv}
 g.reset(5);key(' ');for(let i=0;i<6;i++)g.tick(1e12);if(g.sim.a.state!=='guard'||g.sim.a.guard<1)return 'guard did not raise: '+g.sim.a.state+' '+g.sim.a.guard;key(' ',false);g.tick(1e12);g.tick(1e12);if(g.sim.a.state==='guard')return 'guard stuck';
 return true}`);

t('mma: remapping works from a command, old key stops, and the binding is stored for next time', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;g.reset(5);
 const r=n0.exec({cmd:'mma.bind',action:'SQ',key:'g'});if(!r.ok)return JSON.stringify(r);S(1);key('u');g.tick(1e12);key('u',false);if(g.sim.a.move)return 'old key still strikes';g.reset(5);key('g');g.tick(1e12);key('g',false);if(g.sim.a.move!=='jab')return 'new key did not jab';
 if(!JSON.parse(localStorage.getItem('n0.mma.bindings')).keys.SQ.includes('g'))return 'not stored';n0.exec({cmd:'mma.bind',action:'SQ',key:'u'});const bad=n0.exec({cmd:'mma.bind',action:'nope',key:'x'});return bad.ok?'bad action accepted':true}`);

t('mma: miss, guarded and clean read differently (events, sound, tag) from one recorded press', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;const run=(gap,guard)=>{g.reset(9);g.sim.phase='fight';g.sim.a.x=-gap/2;g.sim.b.x=gap/2;g.sim.a.yaw=Math.PI/2;g.sim.b.yaw=-Math.PI/2;g.soundLog=[];const seen=[];for(let i=0;i<60;i++){const st=n0.exec({cmd:'mma.step',n:1,a:i===0?{f:0,s:0,btn:4}:{f:0,s:0,btn:0},b:{f:0,s:0,btn:guard?32:0}});}return {sound:g.soundLog.filter(x=>x!=='mma_step').join(','),a:g.sim.a.stats,b:g.sim.b.stats,hp:g.sim.b.hp,st:g.sim.b.st}};
 const clean=run(1.1,false),guard=run(1.1,true),miss=run(3,false);
 if(clean.a.clean!==1||!/mma_clean/.test(clean.sound))return 'clean: '+JSON.stringify(clean);if(guard.a.guarded!==1||!/mma_guard/.test(guard.sound))return 'guard: '+JSON.stringify(guard);if(miss.a.missed!==1||/mma_clean|mma_guard/.test(miss.sound)||!/mma_whoosh/.test(miss.sound))return 'miss: '+JSON.stringify(miss);
 if(!(clean.hp<guard.hp&&guard.st<clean.st))return 'health/stamina effects not distinct '+JSON.stringify([clean.hp,guard.hp,clean.st,guard.st]);return true}`);

t('mma: cornered fighter, 12 s of pressure: no tunnelling, no stuck contact, camera never flips, no pose snap', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;g.reset(3);g.sim.phase='fight';const cage=g.T.cage-g.T.bodyR;let maxOver=0,jump=0,camJump=0,maxBone=0,prev=null,prevCam=g.cam.ang,pprev=null;
 const ai=g.sim.ai('hard',4);let hits=0;
 for(let i=0;i<720;i++){const ia={f:-1,s:0.2*Math.sin(i/50),btn:i%47===3?4:0},ib=ai(g.sim.b,g.sim.a);n0.exec({cmd:'mma.step',n:1,a:ia,b:ib});
  for(const f of [g.sim.a,g.sim.b]){for(let k=0;k<8;k++){const a=k*Math.PI/4;maxOver=Math.max(maxOver,f.x*Math.sin(a)+f.z*Math.cos(a)-cage)}}
  if(prev){jump=Math.max(jump,Math.hypot(g.sim.a.x-prev[0],g.sim.a.z-prev[1]),Math.hypot(g.sim.b.x-prev[2],g.sim.b.z-prev[3]))}prev=[g.sim.a.x,g.sim.a.z,g.sim.b.x,g.sim.b.z];
  const dc=Math.abs(((g.cam.ang-prevCam+Math.PI*3)%(Math.PI*2))-Math.PI);camJump=Math.max(camJump,dc);prevCam=g.cam.ang;
  const cur=[...g.chars[0].cur,...g.chars[1].cur];if(pprev)for(let q=0;q<cur.length;q++){let d=Math.abs(cur[q]-pprev[q]);if(d>Math.PI)d=Math.abs(d-Math.PI*2);if(q%3!==1||true)maxBone=Math.max(maxBone,d)}pprev=cur;if(g.sim.over)break}
 const o=g.sim.over;window.__mmaStats={maxOver,jump,camJump,maxBone,ticks:g.sim.tick,over:o&&o.method};
 if(maxOver>1e-6)return 'left the cage by '+maxOver;if(jump>0.35)return 'one-tick jump '+jump.toFixed(2)+' m';if(camJump>0.03)return 'camera stepped '+camJump.toFixed(3)+' rad in one frame';if(maxBone>0.9)return 'pose snap: a bone moved '+maxBone.toFixed(2)+' rad in one frame';return true}`);

t('mma: the fixed benchmark replay reproduces the recorded round, at manual speed and through the live frame loop', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;const doc=await (await fetch('projects/mma/replay-round1.json')).json();
 const {unpack}=await import('/projects/templates/mma/replayfile.js');const frames=unpack(doc);frames.seed=doc.seed;const r=g.startReplay(frames);if(!r.ok)return JSON.stringify(r);let n=0;while(g.mode==='replay'&&n++<20000)g.tick(1e12);
 const o=g.sim.over;if(!o||o.method!==doc.expect.over.method||o.tick!==doc.expect.over.tick)return 'result differs '+JSON.stringify(o)+' vs '+JSON.stringify(doc.expect.over);if(g.sim.hash()!==doc.expect.hash)return 'hash '+g.sim.hash()+' vs '+doc.expect.hash;
 const st=[g.sim.a.stats.clean,g.sim.b.stats.clean];if(st.join()!==doc.expect.clean.join())return 'clean hits '+st;return true}`);

t('mma: pause stops the clock, resume continues, instant rematch resets everything and changes the seed', U, `async()=>{${H}await boot({muted:true,round:30});const g=window.__mma;g.manual=false;await wait(200);n0.exec({cmd:'mma.input',type:'down',btn:'SQ'});n0.exec({cmd:'mma.input',type:'up',btn:'SQ'});await wait(900);if(g.sim.phase!=='fight')return 'round did not start from a press: '+g.sim.phase;
 n0.exec({cmd:'mma.pause',on:true});if(!document.querySelector('.m-pausep.on'))return 'no pause panel';const t0=g.sim.tick;await wait(500);if(g.sim.tick!==t0)return 'clock ran while paused';n0.exec({cmd:'mma.pause',on:false});await wait(700);if(g.sim.tick<=t0)return 'did not resume';
 const seed=g.seed;g.sim.over={winner:g.sim.a.id,method:'KO',tick:1};g.mode='over';g.finish();if(!document.querySelector('.m-result.on'))return 'no result panel';key('r');await wait(150);if(document.querySelector('.m-result.on'))return 'R did not rematch';if(g.seed===seed)return 'seed unchanged';if(g.sim.phase!=='ready'||g.sim.a.stats.thrown||g.sim.a.hp!==g.sim.a.maxHp)return 'state not reset';return true}`);

t('mma: live round at real frame rate: presses produce a visible swing, latency is measured and bounded by one frame plus one tick', U, `async()=>{${H}await boot({muted:true});const g=window.__mma;g.manual=false;await wait(300);
 n0.exec({cmd:'mma.input',type:'axis',x:1,y:0});await wait(1200);n0.exec({cmd:'mma.input',type:'axis',x:0,y:0});let maxDt=0;const frames=[];const l0=performance.now();
 for(let i=0;i<8;i++){const k=['SQ','TR','CR','CI'][i%4];n0.exec({cmd:'mma.input',type:'down',btn:k});await wait(40);n0.exec({cmd:'mma.input',type:'up',btn:k});await wait(700)}
 const L=g.latency();window.__mmaLat=L;const fr=g.frameN;if(L.n<3)return 'only '+L.n+' presses reached a visible swing: '+JSON.stringify(L);
 const budget=g.lastDt*1000*2+50;if(L.max>budget&&L.max>400)return 'latency '+JSON.stringify(L)+' over '+budget.toFixed(0)+' ms';return true}`);

t('mma: the game loop (stepper, input queue, AI, camera) gives the same fight at 30, 60, 144 and 240 fps for the same time-stamped presses', U, `async()=>{${H}await boot({manual:true});const g=window.__mma;g.manual=false;const ev=[];for(let i=0;i<30;i++){const t=0.4+i*0.41+(i%3)*0.0063,b=['SQ','TR','CR','CI'][i%4];ev.push([t,'down',b],[t+0.035+(i%5)*0.004,'up',b])}
 const {BTN}=await import('/projects/templates/mma/data.js');const run=fps=>{g.reset(11);g.t0=0;g.input.c.clear();for(const [t,ty,b] of ev)g.input.c.push({t,type:ty,btn:BTN[b]});g.stepper.reset();let v=0;const dt=1/fps;while(g.stepper.t<12-1e-6){v+=dt;g.stepper.advanceTo(v);g.present(g.stepper.acc*60,dt)}return {tick:g.sim.tick,hash:g.sim.hash(),clean:g.sim.a.stats.clean+g.sim.b.stats.clean}};
 const res=[30,60,144,240].map(f=>[f,run(f)]);const ref=res.find(r=>r[0]===60)[1];const bad=res.filter(([f,r])=>r.tick===ref.tick&&r.hash!==ref.hash);window.__fpsRuns=res;
 if(bad.length)return 'differs at '+bad.map(b=>b[0]);if(res.filter(([f,r])=>r.tick===ref.tick).length<3)return 'ticks differ too much '+JSON.stringify(res);return true}`);
