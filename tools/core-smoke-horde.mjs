// Horde group: rounds, reload math, zombies, points, views, audio falloff, phone HUD layout, quality presets. Each body runs in the page and gets (g, T, I, Z):
//   g the HordeGame, T(n, input?) n fixed 60 Hz ticks, I(o) an input record, Z(x, z, hp, speed) a zombie placed and set chasing.
// The game is stepped by hand (g.manual), so results do not depend on the software-GL frame rate.
export const tests = [];
const H = `const wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<100&&!window.__horde;i++)await wait(250);const g=window.__horde;if(!g)return 'Horde did not start';g.manual=true;g.reset();g.audio.muted=true;
const I=(o={})=>({move:{x:0,z:0},look:{x:0,y:0},held:{fire:false,ads:false,sprint:false,crouch:false,use:false},pressed:{},device:'keyboard',...o});
const T=(n,mk)=>{for(let k=0;k<n;k++){g.setInput(mk?mk(k):I());g.tick(1/60,k===0)}};
const freeze=()=>{g.waves.phase='break';g.waves.timer=1e9};
const Z=(x,z,hp=150,sc=1)=>{const q=g.zm.spawn({hp,speed:sc},[[x,z]]);q.x=x;q.z=z;q.state='chase';q.t=2;return q};`;
const t = (name, fn, url = '/core.html?start=horde&hordedebug&q=med&hero=0', vp) => tests.push([name, url, `async()=>{${H}return (${fn.toString()})(g,T,I,Z,freeze)}`, vp]);

t('horde: starts from the registry route, takes over the screen and gives it back', async (g) => {
  const a = n0.app, reg = await (await fetch('/projects/index.json')).json(), seeds = reg.projects.filter(p => p.id === 'horde' || p.id === 'horde-tps');
  if (seeds.length !== 2) return 'registry misses horde or horde-tps';
  if (!a.horde.active || !document.body.classList.contains('horde-active')) return 'not active';
  if (!document.querySelector('.h-root')) return 'no HUD';
  if (a.session.owner() !== 'horde') return 'input owner ' + a.session.owner();
  const r = n0.exec({ cmd: 'horde.state' }); if (!r.ok || r.state.round !== 0) return 'state ' + JSON.stringify(r);
  if (n0.exec({ cmd: 'scene.new' }).ok) return 'editor command accepted while Horde runs';
  n0.exec({ cmd: 'horde.exit' }); if (a.horde.active || document.body.classList.contains('horde-active') || document.querySelector('.h-root')) return 'did not close cleanly';
  return a.session.owner() !== 'horde' || 'input owner not released';
});
t('horde: rounds advance, counts and health escalate, a break sits between rounds', async (g, T, I, Z) => {
  const W = g.waves, o = W.o; let prev = 0, prevH = 0; for (let r = 1; r <= 30; r++) { const c = o.count(r), h = o.health(r); if (c <= prev || h <= prevH) return 'curve not rising at round ' + r; prev = c; prevH = h; }
  if (o.count(1) !== 6 || o.health(1) !== 150 || o.health(9) !== 950 || o.health(10) !== 1045) return 'curve values ' + [o.count(1), o.health(1), o.health(9), o.health(10)];
  T(200); if (W.round !== 1 || W.phase !== 'spawn') return 'round 1 did not start: ' + W.round + ' ' + W.phase;
  const seen = []; let guard = 0, breakSeen = false, spawnedMax = 0;
  while (W.round < 3 && guard++ < 20000) { T(1); spawnedMax = Math.max(spawnedMax, g.zm.alive); for (const z of g.zm.list) if (!z.dead) g.zm.damage(z, 1e9, 'torso'); if (W.phase === 'break') breakSeen = true; if (!seen.includes(W.round)) seen.push(W.round); }
  if (W.round < 3) return 'stuck in round ' + W.round + ' (' + W.phase + ', budget ' + W.budget + ', alive ' + g.zm.alive + ')';
  if (!breakSeen) return 'no break between rounds'; if (W.total !== o.count(3)) return 'round 3 total ' + W.total; if (W.hp !== o.health(3)) return 'round 3 hp ' + W.hp;
  if (spawnedMax > W.o.maxAlive) return 'too many alive ' + spawnedMax; return true;
});
t('horde: magazine and reserve math, reload timing, cancel, per-shell reload', async (g, T, I) => {
  const gun = g.gun; if (gun.mag !== 12 || gun.reserve !== 48) return 'start ' + gun.mag + '/' + gun.reserve;
  g.P.guns[0].cool = 0; for (let i = 0; i < 5; i++) { g.setInput(I({ held: { fire: true, ads: false, sprint: false, crouch: false, use: false } })); g.tick(1 / 60, true); g.setInput(I()); T(30); }
  if (gun.mag !== 7) return 'after 5 shots mag ' + gun.mag;
  g.setInput(I({ pressed: { reload: true } })); g.tick(1 / 60, true); if (!gun.reloading) return 'reload did not start'; let n = 1; while (gun.reloading && n < 600) { T(1); n++; }
  const secs = n / 60; if (Math.abs(secs - gun.s.reload) > 0.1) return 'reload took ' + secs.toFixed(2) + ' s, table says ' + gun.s.reload;
  if (gun.mag !== 12 || gun.reserve !== 43) return 'after reload ' + gun.mag + '/' + gun.reserve;
  gun.mag = 5; gun.reserve = 3; gun.reload(); T(90); if (gun.mag !== 8 || gun.reserve !== 0) return 'short reserve ' + gun.mag + '/' + gun.reserve;
  gun.mag = 0; gun.reserve = 0; g.setInput(I({ held: { fire: true, ads: false, sprint: false, crouch: false, use: false } })); g.tick(1 / 60, true); if (gun.mag !== 0) return 'dry fire consumed ammo';
  gun.reserve = 20; gun.mag = 3; gun.reload(); T(20); gun.cancelReload(); if (gun.mag !== 3 || gun.reserve !== 20) return 'cancel changed ammo ' + gun.mag + '/' + gun.reserve;
  g.give('shotgun'); T(60); const sg = g.gun; if (sg.id !== 'shotgun') return 'shotgun not equipped: ' + sg.id; sg.mag = 2; sg.reserve = 30; sg.reload(); let m = 0; while (sg.reloading && m++ < 900) T(1); if (sg.mag !== 6 || sg.reserve !== 26) return 'shells ' + sg.mag + '/' + sg.reserve + ' after ' + m;
  return true;
});
t('horde: zombies path to the house, tear boards, attack with a wind-up, take zone damage', async (g, T, I, Z, freeze) => {
  freeze(); const z = Z(-6, -13, 150, 2), gate = g.map.gates[0]; const b0 = gate.boards;
  g.P.x = 0; g.P.z = 2; let t = 0; while (gate.boards === b0 && t++ < 60 * 40) T(1); if (gate.boards >= b0) return 'zombie did not tear a board (state ' + z.state + ' at ' + z.x.toFixed(1) + ',' + z.z.toFixed(1) + ')';
  let guard = 0; while (gate.boards > 0 && guard++ < 60 * 40) T(1); if (gate.boards !== 0) return 'boards left ' + gate.boards;
  const hp0 = g.P.hp; let w = 0, saw = false; while (g.P.hp === hp0 && w++ < 60 * 30) { T(1); if (z.state === 'windup') saw = true; } if (g.P.hp >= hp0) return 'zombie never reached the player (' + z.state + ' ' + z.x.toFixed(1) + ',' + z.z.toFixed(1) + ')';
  if (!saw) return 'no wind-up before the hit'; if (hp0 - g.P.hp !== 45) return 'damage ' + (hp0 - g.P.hp);
  const q = Z(10, -10, 200, 1); const body = g.zm.damage(q, 20, 'torso').dmg, head = g.zm.damage(q, 20, 'head').dmg; if (body !== 20 || head !== 50) return 'zone damage ' + body + ' ' + head;
  const c = Z(12, -10, 400, 1); for (let i = 0; i < 20 && !c.crawl; i++) g.zm.damage(c, 30, 'leg'); if (!c.crawl) return 'legs never came off'; if (!c.gone.legL && !c.gone.legR) return 'no limb flagged';
  const d = Z(14, -10, 100, 1); const r = g.zm.damage(d, 100, 'head'); if (!r.killed || !r.headshot || !d.gone.head) return 'headshot kill ' + JSON.stringify(r);
  T(150); if (d.fall < 0.99) return 'no fall animation ' + d.fall; return true;
});
t('horde: points for hits and kills, wall buy, ammo buy, mystery box, board repair', async (g, T, I, Z, freeze) => {
  freeze(); g.P.x = 0; g.P.z = 3; g.P.yaw = 0; g.P.pitch = 0; const z = Z(0, -2, 400, 0); z.state = 'rise'; z.t = -999; z.x = 0; z.z = -2;
  const sp = z.spheres([]), head = sp.find(s => s.zone === 'head'), P = g.P; P.guns[0].cool = 0;
  const eye = g.camera.position; g.tick(1 / 60, true); const dy = head.y - eye.y, dz = Math.hypot(head.x - eye.x, head.z - eye.z); P.pitch = Math.atan2(dy, dz); g.tick(1 / 60, true);
  const p0 = P.points; g.fire(g.gun, false); if (P.points < p0 + 10) return 'no points for a hit: ' + (P.points - p0);
  const shotsTried = z.hp < 400 ? 1 : 0; if (!shotsTried) return 'hit did not hurt';
  z.hp = 20; const p1 = P.points; g.gun.cool = 0; g.gun.mag = 12; g.fire(g.gun, false); if (!z.dead) { z.hp = 1; g.zm.damage(z, 5, 'head'); } const gain = P.points - p1; if (gain < 100) return 'headshot kill gave ' + gain;
  const y = Z(0, -2, 100, 0); y.state = 'rise'; y.t = -999; y.x = 0; y.z = -2; const p2 = P.points; g.zm.damage(y, 500, 'torso'); if (P.points - p2 !== 60) return 'body kill gave ' + (P.points - p2);
  // wall buy
  const buy = g.buys.find(b => b.weapon === 'rifle'); P.x = buy.x; P.z = buy.z + buy.nz * 0.9; P.points = 100; g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, true); if (P.guns[1]) return 'bought without points'; g.setInput(I()); g.tick(1 / 60, true);
  P.points = 1250; g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, true); g.setInput(I()); T(5);
  if (!P.guns.some(q => q && q.id === 'rifle')) return 'rifle not bought'; if (P.points !== 50) return 'points after buy ' + P.points;
  const rf = P.guns.find(q => q && q.id === 'rifle'); rf.mag = 3; rf.reserve = 10; P.points = 700; g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, true); g.setInput(I()); T(2); if (rf.reserve !== rf.s.reserve || P.points !== 100) return 'ammo buy ' + rf.reserve + ' pts ' + P.points;
  // mystery box
  P.x = g.box.x - 1.2; P.z = g.box.z; P.points = 1000; g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, true); g.setInput(I()); T(2); if (g.box.state !== 'spin' || P.points !== 50) return 'box ' + g.box.state + ' ' + P.points;
  T(60 * 4); if (g.box.state !== 'ready') return 'box did not present ' + g.box.state; const w = g.box.weapon; g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, true); g.setInput(I()); T(40); if (!P.guns.some(q => q && q.id === w)) return 'box weapon ' + w + ' not taken: ' + P.guns.map(q => q && q.id);
  // boards
  const gate = g.map.gates[1]; gate.boards = 2; P.x = gate.x; P.z = gate.z - gate.nz * 1.2; const b0 = P.points; for (let i = 0; i < 60; i++) { g.setInput(I({ held: { fire: false, ads: false, sprint: false, crouch: false, use: true } })); g.tick(1 / 60, i === 0); } if (gate.boards !== 3 || P.points !== b0 + 10) return 'repair ' + gate.boards + ' ' + (P.points - b0); return true;
});
t('horde: first and third person toggle, shoulder swap, ADS zoom, recoil recovery', async (g, T, I) => {
  T(10); if (g.view !== 'first') return 'not first person'; const eye = g.camera.position.y, fov0 = g.camera.fov; if (Math.abs(eye - 1.62) > 0.08) return 'eye height ' + eye;
  if (!g.vm.visible || g.body.group.visible) return 'view model or body visibility wrong in first person';
  T(40, () => I({ held: { fire: false, ads: true, sprint: false, crouch: false, use: false } })); const fovAds = g.camera.fov; if (!(fovAds < fov0 - 6)) return 'ADS did not narrow the FOV: ' + fov0 + ' -> ' + fovAds;
  T(40); g.gun.cool = 0; g.setInput(I({ held: { fire: true, ads: false, sprint: false, crouch: false, use: false } })); g.tick(1 / 60, true); g.setInput(I()); let peak = 0; for (let i = 0; i < 6; i++) { T(1); peak = Math.max(peak, Math.abs(g.P.rec.p)); } if (peak < 0.004) return 'no camera recoil ' + peak; T(80); if (Math.abs(g.P.rec.p) > 0.002) return 'recoil did not recover ' + g.P.rec.p;
  g.setInput(I({ pressed: { view: true } })); g.tick(1 / 60, true); T(60); if (g.view !== 'third') return 'did not switch to third person';
  if (g.vm.visible || !g.body.group.visible) return 'visibility wrong in third person'; const P = g.P, d = Math.hypot(g.camera.position.x - P.x, g.camera.position.z - P.z); if (d < 1.2 || d > 3.6) return 'camera distance ' + d.toFixed(2);
  const right = { x: Math.cos(P.yaw), z: -Math.sin(P.yaw) }, side = (g.camera.position.x - P.x) * right.x + (g.camera.position.z - P.z) * right.z; if (side < 0.3) return 'right shoulder offset ' + side.toFixed(2);
  g.setInput(I({ pressed: { shoulder: true } })); g.tick(1 / 60, true); T(80); const side2 = (g.camera.position.x - P.x) * right.x + (g.camera.position.z - P.z) * right.z; if (side2 > -0.3) return 'shoulder swap ' + side2.toFixed(2);
  const dFar = Math.hypot(g.camera.position.x - P.x, g.camera.position.z - P.z); T(60, () => I({ held: { fire: false, ads: true, sprint: false, crouch: false, use: false } })); const dAim = Math.hypot(g.camera.position.x - P.x, g.camera.position.z - P.z); if (!(dAim < dFar - 0.4)) return 'aim did not pull the camera in ' + dFar.toFixed(2) + ' -> ' + dAim.toFixed(2);
  P.x = -9.4; P.z = -5.2; g.setInput(I()); T(80); const c = g.camera.position; if (c.x < -24 || c.z < -18 || g.map.rayDist({ x: P.x, y: 1.5, z: P.z }, { x: (c.x - P.x) / 1, y: 0, z: (c.z - P.z) / 1 }, 0.01) < 0) return 'camera left the map';
  g.setInput(I({ pressed: { view: true } })); g.tick(1 / 60, true); return g.view === 'first' || 'did not return to first person';
});
t('horde: third person body turns to the aim, ducks into cover, never fires through walls', async (g, T, I) => {
  g.setView('third'); const P = g.P; P.x = -15; P.z = -9.1; P.yaw = Math.PI; T(30); const low = g.map.coverAt(P.x, P.z, 0, 1, 1.2); if (!low) return 'no cover box found near the test spot';
  P.yaw = Math.PI; T(60, () => I({ held: { fire: false, ads: false, sprint: false, crouch: true, use: false } })); if (!P.cover) return 'no cover stance';
  P.cover = null; P.yaw = 1.0; g.setInput(I({ held: { fire: false, ads: true, sprint: false, crouch: false, use: false } })); T(80, () => I({ held: { fire: false, ads: true, sprint: false, crouch: false, use: false } })); let diff = Math.abs(((P.bodyYaw - (P.yaw + Math.PI) + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (diff > 0.1) return 'body not facing the aim, off by ' + diff.toFixed(2);
  P.x = 0; P.z = 3; P.yaw = 0; const wall = g.trace({ x: 0, y: 1.5, z: 3 }, { x: 0, y: 0, z: -1 }, 100); if (wall.kind !== 'wall' || Math.abs(wall.t - 8.75) > 0.2) return 'bullet trace ' + JSON.stringify([wall.kind, wall.t]);
  return true;
});
t('horde: spatial audio loses level with distance and follows the listener', async (g, T) => {
  const A = g.audio; T(5); const near = A.gainAt(3), mid = A.gainAt(12), far = A.gainAt(40); if (!(near > mid && mid > far && far < 0.15 && near === 1)) return 'falloff ' + [near, mid, far];
  const p = g.camera.position; const a = A.play('groan0', { pos: { x: p.x + 4, y: 1, z: p.z } }), b = A.play('groan0', { pos: { x: p.x + 30, y: 1, z: p.z } }); if (!(a > b * 3)) return 'near ' + a + ' vs far ' + b;
  const n = A.played; g.gun.cool = 0; g.setInput(I()); g.fire(g.gun, false); if (A.played <= n) return 'a shot made no sound call'; const names = A.log.map(x => x.name); if (!names.includes('shot_pistol')) return 'no gunshot logged ' + names.slice(-4);
  return true;
});
t('horde: HUD fits a 390 px phone, controls are 44 px and do not overlap', async (g, T) => {
  g.hud.layout(true); g.hud.banner('x', '', 1); T(2); const vw = innerWidth, vh = innerHeight; if (vw !== 390) return 'viewport is ' + vw; const bad = [], rects = [];
  const R = (el, name, min) => { const r = el.getBoundingClientRect(); if (r.width === 0 && r.height === 0) return; if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) bad.push(name + ' leaves the screen ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); if (min && (r.width < min - 0.5 || r.height < min - 0.5)) bad.push(name + ' is ' + Math.round(r.width) + 'x' + Math.round(r.height)); rects.push([name, r]); };
  for (const b of document.querySelectorAll('.h-tb')) { if (getComputedStyle(b).display === 'none') continue; R(b, 'button ' + b.dataset.act, 44); }
  for (const s of ['.h-round', '.h-pts', '.h-ammo', '.h-hp']) R(document.querySelector(s), s);
  const btn = rects.filter(r => r[0].startsWith('button'));
  for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const a = btn[i][1], b = btn[j][1]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(btn[i][0] + ' overlaps ' + btn[j][0]); }
  for (const h of rects.filter(r => !r[0].startsWith('button'))) for (const b of btn) { const a = h[1], c = b[1]; if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) bad.push(h[0] + ' sits under ' + b[0]); }
  if (document.documentElement.scrollWidth > vw) bad.push('page scrolls sideways');
  g.setView('third'); T(2); R(document.querySelector('[data-act=shoulder]'), 'shoulder', 44);
  return bad.length ? bad.slice(0, 4).join('; ') : true;
}, undefined, [390, 844]);
t('horde: the touch sticks and buttons drive the game (synthetic pointers)', async (g, T, I) => {
  g.manual = false; g.hud.layout(true); const inp = g.input, zone = document.querySelector('.h-stickzone'), r = zone.getBoundingClientRect(), ev = (el, type, x, y, id = 1) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
  zone.setPointerCapture = () => {}; ev(zone, 'pointerdown', r.left + 80, r.bottom - 80); ev(zone, 'pointermove', r.left + 80, r.bottom - 160); let s = inp.poll(0.016); if (!(s.move.z > 0.8)) return 'stick forward gave ' + JSON.stringify(s.move); if (!s.held.sprint) return 'a full push should sprint'; ev(zone, 'pointerup', r.left + 80, r.bottom - 160); s = inp.poll(0.016); if (Math.abs(s.move.z) > 0.01) return 'stick did not release';
  const btn = a => { const b = document.querySelector('[data-act=' + a + ']'); b.setPointerCapture = () => {}; return b; }, fire = btn('fire'); ev(fire, 'pointerdown', 5, 5, 3); s = inp.poll(0.016); if (!s.held.fire) return 'fire button not held'; ev(fire, 'pointerup', 5, 5, 3); s = inp.poll(0.016); if (s.held.fire) return 'fire button stuck';
  const rl = btn('reload'); ev(rl, 'pointerdown', 5, 5, 4); s = inp.poll(0.016); ev(rl, 'pointerup', 5, 5, 4); if (!s.pressed.reload) return 'reload edge missing'; const pad = document.querySelector('.h-lookpad'); pad.setPointerCapture = () => {}; ev(pad, 'pointerdown', 200, 300, 5); ev(pad, 'pointermove', 240, 300, 5); s = inp.poll(0.016); if (!(s.look.x > 0.1)) return 'look pad ' + s.look.x; return true;
});
t('horde: a gamepad moves, aims, fires and reloads', async (g, T, I) => {
  g.manual = false; const inp = g.input, pad = { connected: true, mapping: 'standard', axes: [0, -1, 0.8, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }; pad.buttons[7].value = 1; pad.buttons[2].value = 1; navigator.getGamepads = () => [pad]; const s = inp.poll(0.1);
  if (!(s.move.z > 0.9)) return 'left stick ' + JSON.stringify(s.move); if (!(s.look.x > 0.05)) return 'right stick look ' + s.look.x; if (!s.held.fire) return 'trigger'; if (!s.pressed.reload) return 'X reload'; return s.device === 'gamepad' || 'device ' + s.device;
});
t('horde: 24 zombies cost a flat number of draw calls (instanced crowd)', async (g, T, I, Z, freeze) => {
  freeze(); const a = n0.app, r = a.renderer, count = () => { r.info.reset && r.info.reset(); g.render ? 0 : 0; a.horde.render(); return r.info.render.calls; };
  /* every pass is counted now, and a crowd of nobody is not drawn at all: compare a crowd of two with a big one */ Z(-14, -12, 150, 0); Z(-12, -12, 150, 1); T(5);
  a.horde.render(); const base = (r.info.reset(), a.horde.render(), r.info.render.calls); for (let i = 0; i < 24; i++) Z(-14 + i * 1.1, -14, 150, i % 4); T(5); r.info.reset(); a.horde.render(); const many = r.info.render.calls; if (many - base > 3) return 'draw calls grew from ' + base + ' to ' + many; if (g.crowd.meshes.torso.count < 24) return 'instance count ' + g.crowd.meshes.torso.count; return true;
});
t('horde: quality presets set the caps (low phone profile, med, high with the post stack)', async (g) => {
  const { QUALITY } = await import('/projects/templates/horde/data.js'); if (!(QUALITY.low.cap < QUALITY.med.cap && QUALITY.med.cap < QUALITY.high.cap && QUALITY.low.pr < QUALITY.high.pr && !QUALITY.low.post && QUALITY.high.post)) return 'preset order';
  if (g.quality !== 'med') return 'q=med not applied ' + g.quality; if (g.zm.cap !== QUALITY.med.cap) return 'zombie cap ' + g.zm.cap; if (g.lights.lamps.length !== 3) return 'lamps ' + g.lights.lamps.length;
  n0.exec({ cmd: 'horde.quality', quality: 'low' }); await new Promise(r => setTimeout(r, 600)); const g2 = window.__hordeGame || n0.app.horde.game; if (!g2 || g2.quality !== 'low' || g2.zm.cap !== QUALITY.low.cap || g2.lights.lamps.length !== 1) return 'low profile ' + (g2 && g2.quality) + ' ' + (g2 && g2.lights.lamps.length); return true;
});
t('horde: going down ends the game, shows the result, restart resets everything', async (g, T, I, Z, freeze) => {
  freeze(); g.P.points = 777; g.stats.kills = 5; const z = Z(g.P.x, g.P.z - 0.8, 150, 2); let n = 0; while (g.P.alive && n++ < 60 * 60) T(1); if (g.P.alive) return 'player never went down'; if (g.state !== 'over') return 'state ' + g.state;
  T(160); if (!document.querySelector('.h-menu') || !/went down/.test(document.querySelector('.h-menu').textContent)) return 'no game over panel'; const btn = document.querySelector('.h-menu .h-btn'); btn.click(); T(2);
  if (!g.P.alive || g.P.hp !== 100 || g.P.points !== 500 || g.waves.round !== 0 || g.zm.list.length || g.state !== 'play' || g.stats.kills) return 'restart did not reset ' + JSON.stringify(g.snapshot()); return true;
});
t('horde: the third-person variant is a three-round run that ends in a win', async (g, T, I) => {
  n0.exec({ cmd: 'horde.exit' }); await new Promise(r => setTimeout(r, 200)); const a = n0.app; if (!a.horde.start('horde-tps', { quality: 'med' }).ok) return 'tps start failed'; const q = a.horde.game; q.manual = true; q.audio.muted = true; if (q.view !== 'third' || q.waves.goal !== 3) return 'variant config ' + q.view + ' ' + q.waves.goal;
  let n = 0; while (q.state === 'play' && n++ < 60 * 400) { q.setInput(I()); q.tick(1 / 60, true); for (const z of q.zm.list) if (!z.dead) q.zm.damage(z, 1e9, 'torso'); q.P.hp = 100; } if (q.state !== 'won') return 'state ' + q.state + ' round ' + q.waves.round; if (q.waves.round !== 3) return 'ended at round ' + q.waves.round; q.tick(1 / 60, true); return /Survived/.test(document.querySelector('.h-menu')?.textContent || '') || 'no win panel';
});
