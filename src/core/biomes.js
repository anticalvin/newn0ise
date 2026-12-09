// World builder: one call makes a whole, playable world (city, island, desert, highlands, blank), and the spawn dock drops enemies, vehicles,
// weapons and props in front of the player. Everything goes through core.exec / entity records, so it saves, undoes and plays like hand-built levels.
// While playing, a spawn is also made live at once (fighter, car, pickup) so you never have to stop to try it.
import { Car } from './vehicle.js';

const BIOMES = [
  ['city', 'City', 'Streets, blocks and traffic'],
  ['island', 'Island', 'Beach, palms and a pier'],
  ['desert', 'Desert', 'Dunes, mesas and heat'],
  ['highlands', 'Highlands', 'Green hills and peaks'],
  ['blank', 'Blank', 'A grid to build on'],
];
const SPAWN = {
  Enemies: [['brawler', 'Brawler'], ['heavy', 'Heavy'], ['dummy', 'Dummy']],
  Vehicles: [['coupe', 'Coupe'], ['compact', 'Compact'], ['utility', 'Utility']],
  Weapons: [['pistol', 'Pistol'], ['rifle', 'Rifle'], ['shotgun', 'Shotgun'], ['repeater', 'Repeater']],
  Props: [['crate', 'Crate'], ['barrel', 'Barrel'], ['boulder', 'Boulder'], ['health', 'Health'], ['ammo', 'Ammo']],
};
const CAR_COLORS = ['#c0392b', '#2f7fb8', '#d6a52c', '#e8e4dc', '#1d1f22', '#5fa86a'];

import * as THREE from 'three';
import { Civilian, addBirds } from './citylife.js';
import { planCity, surfaceOps } from './citygen.js';
import { stream } from './rng.js';
const RND = stream('core/biomes');
export function createBiomes(app) {
  const core = app.core, ui = app.ui;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = (x, z) => app.terrain.hAt(x, z);
  const ent = (prefab, x, z, yaw = 0, parameters = {}, dy = 0) => core.exec({ cmd: 'entity.create', prefab, position: [x, g(x, z) + dy, z], rotation: [0, yaw, 0], parameters, tags: ['world'] });

  // ---- populate per biome ----
  // City: seeded, any size (blocks per side, odd, 3..5 fit the 256 m terrain). Every block gets a role, so a city reads as a place:
  // towers in the core, houses at the edge, and one each of corner shop, park, petrol station, police station and car park.
  // An elevated highway runs along one side on real pillars. Civilians walk the sidewalks (citylife.js), police idle at the station.
  function city(o = {}) {
    const plan = planCity({ size: o.size, seed: o.seed || 7 }), T = app.terrain, walk = [], cops = [], n = plan.n; city.plan = app.cityPlan = plan;
    // 1. ground: level the whole developed area (nothing floats, nothing sinks), then classify every cell: pavement, kerb, asphalt, then each block's own ground
    T.levelRect(-plan.plateau, -plan.plateau, plan.plateau, plan.plateau, 1.6, 12);
    for (const op of surfaceOps(plan)) T.paintSurf(...op);
    app.afterTerrain && app.afterTerrain(true);
    const bld = (x, z, yaw, w, h, d, wall, seed) => ent('district.building', x, z, yaw, { size: [w, h, d], wall, sky: Math.floor(h / 9), seed: seed ?? Math.floor(rnd() * 9999) });
    const box = (x, z, boxes, label) => ent('district.cluster', x, z, 0, { boxes: JSON.stringify(boxes), label });
    // 2. roads: one entity per segment between junctions, so kerbs and pavements stop at the crossing road instead of cutting through it
    for (const r of plan.roads) for (const s of r.segs) {
      const mid = (s.a + s.b) / 2, len = s.b - s.a; if (len < 6) continue;
      if (r.axis === 'x') ent('district.road', mid, r.pos, 0, { length: len, width: r.width, dashed: r.kind !== 'secondary' }); else ent('district.road', r.pos, mid, Math.PI / 2, { length: len, width: r.width, dashed: r.kind !== 'secondary' });
      if (r.kind !== 'arterial' || true) { const off = r.hw + 1.6; if (r.axis === 'x') ent('district.streetline', mid, r.pos + off, 0, { length: len, spacing: r.kind === 'arterial' ? 16 : 24, palms: r.kind === 'arterial', lamps: true, seed: Math.floor(mid) & 255 }); else ent('district.streetline', r.pos + off, mid, Math.PI / 2, { length: len, spacing: r.kind === 'arterial' ? 16 : 24, palms: r.kind === 'arterial', lamps: true, seed: Math.floor(mid) & 255 }); }
    }
    // 3. blocks: parcels, buildings, props, parked cars
    for (const b of plan.blocks) {
      const [x0, z0, x1, z1] = b.rect; for (const [sx, sz] of [[x0 - 1.2, z0 - 1.2], [x1 + 1.2, z0 - 1.2], [x0 - 1.2, z1 + 1.2], [x1 + 1.2, z1 + 1.2]]) walk.push([sx, sz]);
      for (const p of b.parcels) {
        if (p.kind === 'building') bld(p.cx, p.cz, p.yaw, p.w, p.h, p.d, p.wall, p.seed);
        else if (p.kind === 'store') ent('retail.convenience', p.cx, p.cz, p.yaw, { width: p.w, depth: p.d, height: 3.4, seed: plan.seed + b.i * 7 + b.j });
        else if (p.kind === 'canopy') { const hw = p.w / 2, hd = p.d / 2, bx = [[0, p.y, 0, p.w, 0.7, p.d, 'concrete', true], [0, p.y + 0.7, 0, p.w - 0.6, 0.12, p.d - 0.6, 'dark', false], [0, p.y - 0.08, 0, p.w - 1.2, 0.08, p.d - 1.2, 'lamp', false]]; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx.push([sx * (hw - 1.2), 0, sz * (hd - 1.2), 0.5, p.y, 0.5, 'metal', true]); box(p.cx, p.cz, bx, 'canopy'); }
      }
      for (const p of b.props) {
        if (p.t === 'palm') app.palms.add(p.x, p.z, 0.7 + rnd() * 0.6, rnd() * 6.28);
        else if (p.t === 'crate') ent('prop.crate', p.x, p.z, rnd()); else if (p.t === 'barrel') ent('prop.barrel', p.x, p.z, 0);
        else if (p.t === 'boulder') ent('prop.boulder', p.x, p.z, rnd() * 6, { r: 0.6 + rnd() * 0.6 });
        else if (p.t === 'pump') ent('interact.pump', p.x, p.z, p.yaw || 0, { fuel: 'petrol', price: 23.5 });
      }
      for (const c of b.cars) { const r = ent('vehicle.car', c.x, c.z, c.yaw, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: c.model }); if (b.role === 'police') cops.push([c.x + 2, c.z - 3]); }
    }
    // curbside parking on streets
    for (const r of plan.roads) if (r.kind === 'street') for (const s of r.segs) if (rnd() < 0.7) { const t = s.a + 8 + rnd() * (s.b - s.a - 16), side = rnd() < 0.5 ? -1 : 1, off = side * (r.hw - 1.5); if (r.axis === 'x') ent('vehicle.car', t, r.pos + off, side > 0 ? Math.PI / 2 : -Math.PI / 2, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: ['coupe', 'compact', 'utility'][Math.floor(rnd() * 3)] }); else ent('vehicle.car', r.pos + off, t, side > 0 ? Math.PI : 0, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: ['coupe', 'compact', 'utility'][Math.floor(rnd() * 3)] }); }
    // elevated highway on pillars along the north edge, when it fits on the terrain
    const hz = -plan.half - 14; if (Math.abs(hz) + 6 < 124) { ent('district.road', 0, hz, 0, { length: plan.half * 2 + 20, dashed: true }, 7); for (let x = -plan.half - 8; x <= plan.half + 8; x += 16) bld(x, hz, 0, 1.6, 7, 1.6, 'stucco2', 1); }
    // people: civilians on the sidewalks, police at the station, a few street toughs
    const before = new Set(app.combat.actors); const civ = []; for (let i = 0; i < 6 + n * 3; i++) { const w = walk[Math.floor(rnd() * walk.length)]; ent('actor.brawler', w[0] + rnd() * 2, w[1] + rnd() * 2, rnd() * 6.28); civ.push('civilian'); }
    cops.forEach(([x, z]) => { ent('actor.heavy', x, z, Math.PI); civ.push('police'); });
    const far = plan.blocks.filter(b => b.ring === Math.max(...plan.blocks.map(q => q.ring)))[0] || plan.blocks[0]; enemies([[far.cx + 6, far.cz + 6], [far.cx - 8, far.cz + 4]]);
    city.pending = { before, civ, walk };
    cars([[-plan.half + 3, 10], [plan.half - 3, -14]]); loot([[4, 4], [-6, -8]]);
  }
  function island() { cars([[6, 0], [10, 4]]); enemies([[14, -10], [20, 6], [-6, 18]]); loot([[3, 3], [5, -4]]); }
  function desert() {
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 24 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; ent('prop.boulder', x, z, rnd() * 6, { r: 0.8 + rnd() * 2.2 }); }
    cars([[8, 2], [12, -4], [-10, 6]]); enemies([[18, 12], [-20, -10], [26, -18], [-8, 26], [30, 30]]); loot([[3, 3], [-4, 4], [5, -5]]);
  }
  function highlands() {
    for (let i = 0, t = 0; i < 70 && t < 800; t++) { const x = (rnd() - 0.5) * 190, z = (rnd() - 0.5) * 190, h = g(x, z); if (h < 2 || h > 18 || Math.hypot(x, z) < 14 || app.terrain.nAt(x, z).y < 0.85) continue; app.palms.add(x, z, 0.8 + rnd() * 0.7, rnd() * 6.28); i++; }
    cars([[7, 3]]); enemies([[16, 10], [-18, 8], [10, -20]]); loot([[3, 3], [-4, -3]]);
  }
  const cars = list => list.forEach(([x, z], i) => ent('vehicle.car', x, z, rnd() * 6.28, { color: CAR_COLORS[i % 6], model: ['coupe', 'utility', 'compact'][i % 3] }));
  const enemies = list => list.forEach(([x, z], i) => ent('actor.' + (i % 3 === 2 ? 'heavy' : 'brawler'), x, z, rnd() * 6.28));
  const loot = list => list.forEach(([x, z], i) => ent('pickup.weapon', x, z, 0, { def: ['rifle', 'shotgun', 'pistol'][i % 3] }, 0.6));

  function create(kind, opts = {}) {
    const b = BIOMES.find(x => x[0] === kind); if (!b) return { ok: false, code: 'world.biome', msg: 'Pick one of: ' + BIOMES.map(x => x[0]).join(', '), path: 'biome' };
    seed = 7; app.setMode && app.mode === 'explore' && app.setMode('edit');
    app.newScene(kind === 'island' ? 'coast' : kind); app.name = b[1];
    if (kind !== 'blank') { core.muted = true; try { ({ city, island, desert, highlands })[kind](opts); } finally { core.muted = false; } }
    app.sandy = kind === 'desert';
    if (kind === 'city' && city.pending) { const { before, civ, walk } = city.pending; city.pending = null; let k = 0; for (const a of app.combat.actors) { if (before.has(a) || a.isPlayer || k >= civ.length) continue; a.social = new Civilian(app, a, walk, { role: civ[k++] }); } }
    if (app._birds) { app._birds.dispose(); cancelAnimationFrame(app._birdsRaf); app._birds = null; }
    if (kind !== 'blank') { const B = app._birds = addBirds(app, THREE); let last = performance.now(); const loop = now => { B.tick(Math.min(0.05, (now - last) / 1000)); last = now; app._birdsRaf = requestAnimationFrame(loop); }; app._birdsRaf = requestAnimationFrame(loop); }
    core.hist = []; core.ptr = 0; app.spawn = [0, 0, Math.PI, 0]; if (kind === 'island') app.spawn = app.defaultSpawn();
    app.player.respawn(app.spawn[0], app.spawn[1], app.spawn[2]); app.rig && app.rig.snap();
    ui.render(); ui.updHist(); ui.brand(); dock.sync();
    if (kind !== 'blank') app.setMode('explore');
    ui.say(b[1] + ' ready. Open + to spawn enemies, cars and weapons.', 7000); app.events && app.events.emit('world.built', { biome: kind });
    return { ok: true, msg: b[1] + ' built' };
  }

  // ---- quick spawn in front of the player ----
  function spawn(what, dist = 6) {
    const P = app.player; if (!P) return { ok: false, msg: 'No player yet' };
    const yaw = P.ryaw ?? P.yaw ?? 0, d = Math.max(2, Math.min(40, +dist || 6)), x = P.pos.x + Math.sin(yaw) * d, z = P.pos.z + Math.cos(yaw) * d, face = yaw + Math.PI;
    const live = app.lv && app.lv.rt, E = app.entities;
    const hide = id => { const rt = E.rt.get(id); if (live && rt && rt.object) { rt.object.visible = false; live.hidden.push(rt.object); } return rt; };
    const kind = Object.entries(SPAWN).find(([, l]) => l.some(i => i[0] === what)); if (!kind) return { ok: false, code: 'spawn.unknown', msg: 'Unknown "' + what + '"', path: 'what' };
    let r;
    if (kind[0] === 'Enemies') { r = ent('actor.' + what, x, z, face); if (r.ok && live) { hide(r.id); const e = app.combat.add(what, x, z, face); e.fromEntity = r.id; live.actors.push(e); } }
    else if (kind[0] === 'Vehicles') { const color = CAR_COLORS[Math.floor(RND() * 6)]; r = ent('vehicle.car', x, z, yaw + Math.PI / 2, { color, model: what }); if (r.ok && live) { const rt = hide(r.id); const car = new Car(app, x, g(x, z), z, yaw + Math.PI / 2, { color, profile: what, id: r.id }); car.fromEntity = r.id; if (rt) rt.liveObject = car.mesh; live.cars.push(car); } }
    else if (kind[0] === 'Weapons') { r = ent('pickup.weapon', x, z, 0, { def: what }, 0.6); if (r.ok && live) live.pick.push({ r: E.get(r.id), o: E.rt.get(r.id).object, k: what, on: true, back: 0 }); }
    else if (what === 'health' || what === 'ammo') { r = ent('pickup.' + what, x, z, 0, {}, 0.6); if (r.ok && live) live.pick.push({ r: E.get(r.id), o: E.rt.get(r.id).object, k: what, on: true, back: 0 }); }
    else { const rad = what === 'boulder' ? 1.1 : what === 'crate' ? 0.5 : 0.45; r = ent('prop.' + what, x, z, 0, what === 'boulder' ? { r: rad } : {}); if (r.ok && live) { hide(r.id); const b = app.boulders.add(x, g(x, z) + rad * 1.05 + 0.4, z, rad, undefined, what); b.fromEntity = r.id; live.props && live.props.push(b); } }
    if (r && r.ok) { app.fx && app.fx.play('pickup', 0.4); ui.updHist && ui.updHist(); }
    return r;
  }

  // ---- the dock: one + button, a glass sheet with World / Spawn / Sky ----
  const root = document.getElementById('ui') || document.body;
  const btn = document.createElement('button'); btn.className = 'n0-dock-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Build menu'); btn.innerHTML = '<span>+</span>';
  const sheet = document.createElement('div'); sheet.className = 'n0-dock'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Build menu'); sheet.hidden = true;
  let tab = 'Spawn';
  const render = () => {
    const t = app.env ? app.env.p.time : 12, rain = app.weather ? app.weather.target ?? 0 : 0;
    sheet.innerHTML = `<div class="n0-dock-tabs">${['World', 'Spawn', 'Sky'].map(x => `<button data-tab="${x}" aria-pressed="${x === tab}">${x}</button>`).join('')}<button class="n0-dock-x" data-close aria-label="Close">×</button></div>` +
      (tab === 'World' ? `<p class="n0-dock-note">Build a new world. It replaces this scene.</p><div class="n0-dock-grid big">${BIOMES.map(([id, n, d]) => `<button data-biome="${id}" class="n0-b-${id}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`
      : tab === 'Spawn' ? Object.entries(SPAWN).map(([cat, l]) => `<div class="n0-dock-cat">${cat}</div><div class="n0-dock-grid">${l.map(([id, n]) => `<button data-spawn="${id}">${n}</button>`).join('')}</div>`).join('') + `<p class="n0-dock-note">Appears in front of you. ${app.lv && app.lv.rt ? 'Live now.' : 'Goes live when you Play.'}</p>`
      : `<label class="n0-dock-row">Time <input type="range" min="0" max="24" step="0.1" value="${t}" data-env="time"></label><label class="n0-dock-row">Clouds <input type="range" min="0" max="1" step="0.01" value="${app.env ? app.env.p.cloud : 0.3}" data-env="cloud"></label><label class="n0-dock-row">Rain <input type="range" min="0" max="1" step="0.05" value="${rain}" data-rain></label><div class="n0-dock-grid">${[['Dawn', 6.2], ['Noon', 12.5], ['Golden', 18], ['Night', 22.5]].map(([n, v]) => `<button data-time="${v}">${n}</button>`).join('')}</div>`);
  };
  const open = v => { sheet.hidden = !v; btn.setAttribute('aria-expanded', String(v)); btn.classList.toggle('on', v); if (v) render(); app.haptic && app.haptic(); };
  btn.onclick = () => open(sheet.hidden);
  sheet.addEventListener('pointerdown', e => e.stopPropagation()); sheet.addEventListener('wheel', e => e.stopPropagation());
  sheet.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close != null) return open(false);
    if (b.dataset.tab) { tab = b.dataset.tab; render(); return; }
    if (b.dataset.biome) { open(false); create(b.dataset.biome); return; }
    if (b.dataset.spawn) { const r = spawn(b.dataset.spawn); if (r && r.ok === false) ui.toast(r.msg); else { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } return; }
    if (b.dataset.time) { core.exec({ cmd: 'environment.set', time: +b.dataset.time }); render(); }
  });
  sheet.addEventListener('input', e => { const i = e.target; if (i.dataset.env) core.exec({ cmd: 'environment.set', [i.dataset.env]: +i.value }); else if (i.dataset.rain != null) core.exec({ cmd: 'weather.set', rain: +i.value }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { open(false); return; } if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) open(sheet.hidden); });
  root.append(btn, sheet);
  const dock = { sync() { const show = !ui.startOpen && app.mode === 'explore' && !(app.phone && app.phone.open); btn.style.display = show ? '' : 'none'; if (!show && !sheet.hidden) open(false); } };
  setInterval(() => dock.sync(), 400);
  return { create, spawn, BIOMES, SPAWN, open, dock };
}
