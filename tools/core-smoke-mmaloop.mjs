// MMA slice 3: the loop through the real page. Round -> payout once -> open the door -> same character -> car -> street encounter -> flat -> sleep -> next day, and the same state
// from a save slot and from the portable .n0project in a clean store. Software GL runs a few frames a second, so rounds are stepped by hand and long drives are shortened by
// placing the car (the physics still runs; the test says so). Run: node tools/core-smoke.mjs mmaloop:
export const tests = [];
const U = '/core.html?start=island';
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const store=await import('/src/core/projectstore.js');
const wipe=async a=>{for(const k of await store.kvKeys())await store.kvDel(k);localStorage.clear()};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const mkHandle=(name,bytes)=>{const h={kind:'file',name,data:bytes,writes:0,queryPermission:async()=>'granted',requestPermission:async()=>'granted',getFile:async()=>new File([h.data],name),createWritable:async()=>{const buf=[];return{write:async b=>{buf.push(b)},close:async()=>{h.writes++}}}};return h};
const win=async(seed=1)=>{const w=n0.exec({cmd:'mma.start',debug:true,muted:true,manual:true,seed});await wait(300);const g=window.__mma;g.sim.phase='fight';g.sim.a.x=-0.55;g.sim.b.x=0.55;g.sim.b.hp=3;g.sim.a.yaw=Math.PI/2;g.sim.b.yaw=-Math.PI/2;n0.exec({cmd:'mma.step',n:1,a:{f:0,s:0,btn:4}});n0.exec({cmd:'mma.step',n:50});return g};
const until=async(f,ms=5000)=>{for(let i=0;i<ms/150;i++){if(f())return true;await wait(150)}return false};const key=(k,c)=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:c,bubbles:true}));};const keyUp=(k,c)=>window.dispatchEvent(new KeyboardEvent('keyup',{key:k,code:c,bubbles:true}));
const {TOWN}=await import('/projects/templates/mma/town.js');const st=()=>n0.exec({cmd:'mma.town.state'});const car=()=>n0.app.lv.rt.cars.find(c=>c.fromEntity==='mma.car.1');`;
const t = (name, body) => tests.push(['mmaloop: ' + name, U, '(async()=>{' + PRE + '\nawait wipe(n0.app);return await (' + body.toString() + ')()})']);

t('a won round pays once; replaying the end of the round, claiming again and reloading the save never pays twice', async () => {
  const a = n0.app, w0 = a.save.get('wallet'), g = await win(); if (!g.sim.over) return 'round did not end'; const w1 = a.save.get('wallet'); if (w1 - w0 !== 450) return 'win by KO should pay 450, paid ' + (w1 - w0);
  g.finish(); g.finish(); const id = n0.exec({ cmd: 'mma.loop' }).loop.last; const t = a.mma.town; t.payout(id); t.payout(id); if (a.save.get('wallet') !== w1) return 'paid again: ' + a.save.get('wallet');
  a.save.commit(); a.save.d = a.save.load(); const s = a.save.get('mma'); if (!s || s.payouts.join() !== id || !s.bouts[id].claimed) return 'save does not carry the claim: ' + JSON.stringify(s && s.payouts); if (a.save.get('wallet') !== w1) return 'wallet changed on reload';
  g.rematch(); await wait(100); if (a.save.get('wallet') !== w1) return 'rematch paid'; return true;
});

t('open the door: same character outside, the car and the venue are where they should be, the transition is a deliberate beat', async () => {
  const a = n0.app, g = await win(); const t0 = performance.now(); await a.mma.openDoor(); await wait(1200); const s = st(); if (!s.active || s.place !== 'venue') return 'not in town: ' + JSON.stringify(s);
  const L = a.mma.town.state.look, m = a.player.character.mats; if (m[2].color.getHex() !== L.skin || m[1].color.getHex() !== L.shorts || m[3].color.getHex() !== L.hair) return 'player does not look like the fighter';
  const cg = [g.chars[0].mats[2].color.getHex(), g.chars[0].mats[1].color.getHex()]; if (cg[0] !== L.skin || cg[1] !== L.shorts) return 'cage fighter and loop look differ';
  if (document.querySelector('.t-fade.on')) return 'still faded to black'; if (!car()) return 'no car in play'; const c = st().car; if (Math.abs(c.x + 86) > 1.5 || Math.abs(c.z - 15) > 1.5) return 'car not at the lot ' + JSON.stringify(c);
  if (s.zone !== 'venue.door') return 'no door prompt: ' + s.zone; if (!document.querySelector('.t-prompt.on')) return 'prompt not shown'; return true;
});

t('drive: the owned car moves under real input, the stalled van offers the street encounter, the choice is saved and remembered', async () => {
  const a = n0.app; await win(); await a.mma.openDoor(); await wait(1200); n0.exec({ cmd: 'player.teleport', x: -84.4, z: 15 }); await wait(400); key('f', 'KeyF'); await wait(60); keyUp('f', 'KeyF'); await until(() => a.driving, 25000);
  if (!a.driving) return 'could not get into the car'; const c0 = car().pos.x; key('w', 'KeyW'); await until(() => Math.abs(car().pos.x - c0) > 1.2, 9000); keyUp('w', 'KeyW'); const moved = Math.abs(car().pos.x - c0); if (moved < 1.2) return 'car moved only ' + moved.toFixed(2) + ' m';
  const cr = car(); cr.body.setTranslation({ x: 3, y: 0.8, z: 20.5 }, true); cr.body.setLinvel({ x: 0, y: 0, z: 0 }, true); cr.body.setRotation({ x: 0, y: Math.sin(Math.PI / 4), z: 0, w: Math.cos(Math.PI / 4) }, true); await until(() => st().zone === 'enc.stalled-van');
  const s = st(); if (s.zone !== 'enc.stalled-van') return 'no encounter offer near the van: ' + s.zone; n0.exec({ cmd: 'mma.town.use' }); await wait(200); if (!st().dialogue) return 'no conversation'; if (!document.querySelector('.t-dlg.on')) return 'no dialogue panel';
  n0.exec({ cmd: 'mma.town.choose', choice: 1 }); await wait(300); const loop = n0.exec({ cmd: 'mma.loop' }).loop; if (loop.facts.delivery !== 'helped') return 'choice not saved ' + JSON.stringify(loop.facts); if (!loop.messages.some(m => /jump/i.test(m.text))) return 'no message remembers it';
  n0.exec({ cmd: 'mma.town.use' }); await wait(100); if (st().dialogue) return 'one-shot encounter offered again'; return true;
});

t('home: flat door, bed, sleep moves to day 2, the car stays where it was left and the hall remembers the choice next morning', async () => {
  const a = n0.app; await win(); await a.mma.openDoor(); await wait(1200); const t = a.mma.town; t.state.facts.delivery = 'helped'; const cr = car(); cr.body.setTranslation({ x: 75, y: 0.8, z: 20 }, true); cr.body.setLinvel({ x: 0, y: 0, z: 0 }, true); await wait(600);
  if (a.driving) { a.lv.exitCar(); await wait(300); } n0.exec({ cmd: 'player.teleport', x: 85, z: 9 }); await until(() => st().zone === 'home.door'); if (st().zone !== 'home.door') return 'no flat door prompt: ' + st().zone + ' player ' + a.player.pos.x.toFixed(1) + ',' + a.player.pos.z.toFixed(1) + ' driving ' + !!a.driving + ' active ' + st().active + ' place ' + st().place; await t.act('home-in'); if (st().place !== 'home') return 'not at home';
  n0.exec({ cmd: 'player.teleport', x: 86.5, z: -60 }); await until(() => st().zone === 'room.bed'); if (st().zone !== 'room.bed') return 'no bed prompt: ' + st().zone; await t.act('rest'); const s = t.state; if (s.day !== 2) return 'day ' + s.day; if (!s.messages.some(m => /Day 2/.test(m.text))) return 'no morning message';
  await t.act('home-out'); const cp = st().car; if (!cp || Math.abs(cp.x - 75) > 3) return 'car moved while sleeping: ' + JSON.stringify(cp);
  n0.exec({ cmd: 'player.teleport', x: -80, z: 12 }); await until(() => st().zone === 'venue.door'); await t.act('venue'); await until(() => a.mma.active); await wait(300);
  const txt = document.querySelector('.m-toast'); if (!txt || !/moving again/.test(txt.textContent)) return 'the hall did not remember: ' + (txt && txt.textContent); if (!t.state.messages.some(m => /moving again/.test(m.text))) return 'no message remembers it'; const sv = a.save.get('mma'); if (Math.abs(sv.car.x - 75) > 3) return 'saved car x ' + sv.car.x; return true;
});

t('portable: save slot + .n0project in a clean store restores character, outfit, car, bout result, payout and the encounter choice, and cannot pay twice', async () => {
  const a = n0.app; const g = await win(7); await a.mma.openDoor(); await wait(1200); const t = a.mma.town; t.state.facts.delivery = 'helped'; t.state.look.top = 0x884433; t.paintLook(); const cr = car(); cr.body.setTranslation({ x: 77, y: 0.8, z: 21 }, true); cr.body.setLinvel({ x: 0, y: 0, z: 0 }, true); await wait(600);
  t.rt.progress.facts.delivery = 'helped'; const before = JSON.parse(JSON.stringify(a.save.get('mma'))); const wallet = a.save.get('wallet'); await t.leave('portable'); await a.mma.town.enter('venue'); await wait(800);
  const sv = await a.projects.save('Marrow Street'); if (sv && sv.ok === false) return 'project save: ' + sv.msg; const slot = await a.save.saveSlot(1, 'after the fight'); if (!slot.ok) return 'slot: ' + slot.msg;
  const id = a.projects.current.id, pk = await a.projects.pack(id); const bytes = pk.bytes; if (!bytes || bytes.length < 500) return 'no package';
  const zipInfo = store.importZip(bytes); if (!zipInfo.slots.length) return 'the package carries no save slot';
  await a.mma.town.leave('x'); a.mma.town.dispose(); await wipe(a); a.save.d = a.save.load();
  const h = mkHandle('marrow.n0project', bytes); const r = await a.files.handle(await h.getFile(), h); if (r && r.ok === false) return 'open failed: ' + r.msg; await wait(1500);
  const sl = await a.save.loadSlot(a.projects.current.id, 1); if (!sl.ok) return 'load slot: ' + sl.msg; const m = a.save.get('mma');
  if (!m) return 'no loop state after reopen'; if (m.facts.delivery !== 'helped') return 'encounter choice lost'; if (m.look.top !== 0x884433) return 'outfit lost'; if (m.payouts.join() !== before.payouts.join() || !m.bouts[before.last].result || m.bouts[before.last].result.outcome !== 'win') return 'bout or payout lost';
  if (a.save.get('wallet') !== wallet) return 'wallet ' + a.save.get('wallet') + ' vs ' + wallet; if (Math.abs(m.car.x - 77) > 3) return 'car location lost ' + m.car.x;
  const t2 = a.mma.town || (await (async () => { return null; })()); await a.mma.exec ? 0 : 0; void t2; const tp = a.mma.exec({ cmd: 'mma.town', at: 'venue' }); await tp; await wait(1500);
  if (st().car && Math.abs(st().car.x - 77) > 8) return 'car not at its saved spot after reopen ' + JSON.stringify(st().car); const id2 = n0.exec({ cmd: 'mma.loop' }).loop.last; a.mma.town.payout(id2); if (a.save.get('wallet') !== wallet) return 'reopening paid again'; return true;
});
