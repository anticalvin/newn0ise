import { magazine } from './combat-readout.js';
import { shotOffset, cone } from './shot-pattern.js';
// First-person shooting for Core: hitscan weapons with a real viewmodel (drawn in its own pass so it never clips into walls), aim down sights with a
// reflex red-dot, recoil that kicks the view and settles, bloom on muzzle flash, tracers and the sight, sparks, bullet decals, hit markers, ammo and reload.
// Targets come from the game layer (app.game.targets): anything with {pos, r, alive, onHit(info)} can be shot. Weapon models are ordinary GLB assets from the catalog,
// so a different weapon is a different entry in WEAPONS and nothing else.
import * as THREE from 'three';

import { WEAPON_STATS, ALL_WEAPON_STATS } from './weapondata.js';
import { Arsenal } from './arsenal.js';
import { createHands } from './fphands.js';
import { createSkinArms } from './fparms.js';
import { RETICLES, reticleSvg } from './aimview.js';
import { loadGun, makeGun, MODEL_OF } from './gunmodels.js';
import { sample as reloadSample, drawPose, recoilState, recoilKick, recoilStep, DRAW_TIME, HOLSTER_TIME } from './weaponanim.js';
const SH = k => { const { name, dmg, mag, reserve, reload, auto, pellets, spread, range } = WEAPON_STATS[k]; return { name, dmg, mag, reserve, reload, auto, pellets, spread, range }; };   // shared stats, one table (weapondata.js)
const K = 'assets/core/kenney/';
export { WEAPONS } from './weapondef.js';
import { WEAPONS } from './weapondef.js';
import { stream } from './rng.js';
const RND = stream('core/weapons');
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };

export function createShooter(app) {
  const { renderer, scene, camera, player } = app;
  const S = { armed: false, wid: 'pistol', loadout: ['pistol', 'repeater', 'rifle', 'shotgun', 'revolver', 'smg', 'machete'], ads: 0, adsHold: false, spread: 0, rp: 0, rpv: 0, kick: 0, lp: 0, locked: false, trigger: false, want: 0, shots: 0, hits: 0, fov0: 55, hitT: 0, targets: new Set(), flashT: 0, bob: 0 };
  // weapon state is the shared Arsenal (arsenal.js); S.ammo, S.reloading and S.fireCd are views of it
  const arsenal = new Arsenal(k => WEAPONS[k] ? { mag: WEAPONS[k].mag, reserve: WEAPONS[k].reserve, reload: WEAPONS[k].reload, cooldown: 1 / WEAPONS[k].rate, auto: WEAPONS[k].auto, name: WEAPONS[k].name, perShell: !!(ALL_WEAPON_STATS[k] && ALL_WEAPON_STATS[k].perShell), melee: !!(ALL_WEAPON_STATS[k] && ALL_WEAPON_STATS[k].melee), shellFrom: k === 'revolver' ? 0.36 : undefined, shellTo: k === 'revolver' ? 0.76 : undefined } : null, (t, d) => app.events && app.events.emit(t, d), 'player');
  Object.defineProperty(S, 'active', { get: () => app.session.has('fps'), enumerable: true });   // the session owns it: enter('fps') / leave('fps')
  S.arsenal = arsenal; Object.defineProperties(S, { ammo: { get: () => arsenal.ammo, set: v => { arsenal.ammo = v; } }, reloading: { get: () => arsenal.reloadT, set: v => { arsenal.reloadT = v; } }, fireCd: { get: () => arsenal.cd, set: v => { arsenal.cd = v; } } });
  const vm = new THREE.Scene(); const hemi = new THREE.HemisphereLight(0xffffff, 0x6a6258, 1.9), key = new THREE.DirectionalLight(0xfff0dd, 2.6); key.position.set(1, 2, 1); vm.add(hemi, key);
  const root = new THREE.Group(); vm.add(root); const holder = new THREE.Group(); root.add(holder); let model = null, muzzle = new THREE.Object3D(), dot = null;
  const flashLight = new THREE.PointLight(0xffc27a, 0, 3); root.add(flashLight);
  // the viewmodel has its own camera: a fixed field of view (zooming the world for aim never distorts the gun) and a near plane of 1 cm so the arms and the stock never clip
  const vmCam = new THREE.PerspectiveCamera(62, 1, 0.01, 8); S.vmCam = vmCam; const rec = recoilState(); S.recoil = rec; let rig = null, eqTok = 0, rprev = 0, holsterT = 0, drawU = 1, swayX = 0, swayY = 0, swayVX = 0, swayVY = 0, lookDX = 0, lookDY = 0, shellN = 0;
  const hands = createHands(app); root.add(hands.group); S.hands = hands; const skinArms = createSkinArms(app, hands); hands.group.add(skinArms.group); S.skinArms = skinArms; let skinTry = 0;   // animated hands and forearms: idle, move, interact, mantle, equip, grips
  S.vm = vm;

  // ---- audio ----
  let ac = null; const buf = new Map();
  const audio = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
  async function sample(name) { if (buf.has(name)) return buf.get(name); const a = audio(); if (!a) return null; const p = fetch(K + name).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).catch(() => null); buf.set(name, p); return p; }
  async function play(name, vol = 0.7, rate = 1) { const a = audio(); if (!a || S.muted) return; const b = await sample(name); if (!b) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.96 + RND() * 0.08); g.gain.value = vol; s.connect(g).connect(a.destination); s.start(); }
  S.play = play;

  // ---- effects ----
  const glowMat = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); return m; };
  const tracers = [], tg = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(tg, glowMat(3.2, 2.2, 0.7)); m.visible = false; m.frustumCulled = false; scene.add(m); tracers.push({ m, t: 0 }); }
  const NS = 220, sp = { pos: new Float32Array(NS * 3), vel: new Float32Array(NS * 3), life: new Float32Array(NS), col: new Float32Array(NS * 3), n: 0 };
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp.pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sp.col, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true })); sparks.frustumCulled = false; scene.add(sparks);
  for (let i = 0; i < NS; i++) sp.pos[i * 3 + 1] = -999;
  function burst(p, n, speed, col, nrm) {
    for (let k = 0; k < n; k++) { const i = sp.n++ % NS; sp.pos.set([p.x, p.y, p.z], i * 3); const th = RND() * 6.283, u = RND(), s = speed * (0.3 + RND()); const v = new THREE.Vector3(Math.cos(th) * (1 - u), u + 0.2, Math.sin(th) * (1 - u)).multiplyScalar(s); if (nrm) { v.addScaledVector(nrm, s * 0.6); } sp.vel.set([v.x, v.y, v.z], i * 3); sp.life[i] = 0.25 + RND() * 0.3; sp.col.set(col, i * 3); }
  }
  const dc = document.createElement('canvas'); dc.width = dc.height = 64; { const g = dc.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(10,10,10,.95)'); gr.addColorStop(0.45, 'rgba(25,22,20,.7)'); gr.addColorStop(1, 'rgba(25,22,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const dtex = new THREE.CanvasTexture(dc), decals = []; let di = 0; const dgeo = new THREE.PlaneGeometry(1, 1);
  function decal(p, n) { if (decals.length < 48) { const m = new THREE.Mesh(dgeo, new THREE.MeshBasicMaterial({ map: dtex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; scene.add(m); decals.push(m); } const m = decals[di++ % 48]; m.position.copy(p).addScaledVector(n, 0.01); m.lookAt(p.clone().add(n)); m.rotation.z = RND() * 6; m.scale.setScalar(0.12 + RND() * 0.06); m.visible = true; }
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), glowMat(4, 2.6, 0.9)); flash.visible = false; { const fc = document.createElement('canvas'); fc.width = fc.height = 64; const g = fc.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,210,140,.8)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); flash.material.map = new THREE.CanvasTexture(fc); } root.add(flash);
  const worldLight = new THREE.PointLight(0xffc27a, 0, 14, 2); scene.add(worldLight);

  // ---- weapon model + reflex sight ----
  const cuePlay = name => { if (app.fx && app.fx.play) app.fx.play(name, 0.9); };
  async function equip(id) {
    const W = WEAPONS[id], tok = ++eqTok; if (arsenal.reloadT > 0) arsenal.cancelReload(); S.wid = id; S.armed = true; holder.visible = true; hands.equipKick(-1); if (!S.ammo[id]) S.ammo[id] = { mag: W.mag, reserve: W.reserve }; arsenal.cur = id; arsenal.cd = Math.max(arsenal.cd, DRAW_TIME); drawU = 0; holsterT = 0; rprev = 0; cuePlay('draw');
    let g = null; if (MODEL_OF[id]) { try { await loadGun(id); g = makeGun(id); } catch (e) { g = null; } } if (tok !== eqTok) return;
    if (model) holder.remove(model); if (S.sight) holder.remove(S.sight); rig = g;
    if (g) {   // a real model (gunmodels.js): the grip is the origin, the sight line and the hands come from its anchors
      model = g.group; model.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } }); holder.add(model); muzzle = g.parts.muzzle; const bx = new THREE.Box3().setFromObject(model); S.modelSize = bx.getSize(new THREE.Vector3()).toArray();
      S.sight = new THREE.Group(); S.sight.position.fromArray(g.sight); holder.add(S.sight); holder.rotation.set(0, 0, 0); holder.position.set(0, 0, 0); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true); S.dotLocal = new THREE.Vector3().fromArray(g.sight);
      const rear = Math.max(0, -(bx.min.z * -1) + bx.max.z); const rr = bx.max.z; S.hip = [g.melee ? 0.2 : 0.1, g.melee ? -0.19 : -0.125, -(0.34 + Math.max(0, rr) * 0.5)];
      S.reloading = 0; refreshHud(); void rear; return;
    }
    await app.assets.ensure(W.asset); const o = app.assets.instantiate(W.asset); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
    model = new THREE.Group(); o.position.sub(c); model.add(o); model.scale.setScalar(W.scale); model.rotation.set(...W.rot); model.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } });
    const sz = b.getSize(new THREE.Vector3()); S.modelSize = sz.toArray(); holder.add(model); S.hip = null;
    muzzle.position.set(...W.muz); holder.add(muzzle);
    // reflex sight: dark frame, faint glass, and a red dot that is brighter than 1 so bloom picks it up
    const sight = new THREE.Group(); const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5, metalness: 0.6 });
    for (const [x, y, w, h] of [[-0.022, 0.018, 0.004, 0.044], [0.022, 0.018, 0.004, 0.044], [0, 0.04, 0.048, 0.004], [0, -0.004, 0.048, 0.01]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.016), dark); m.position.set(x, y, 0); sight.add(m); }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.04), new THREE.MeshBasicMaterial({ color: 0x9fd2ff, transparent: true, opacity: 0.1, depthWrite: false })); glass.position.set(0, 0.018, 0); sight.add(glass);
    dot = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.15, 0.12), toneMapped: false })); dot.position.set(0, 0.018, -0.002); sight.add(dot);
    sight.position.set(...W.sight); holder.add(sight); S.sight = sight; holder.rotation.set(0, 0, 0); holder.position.set(0, 0, 0); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true); S.dotLocal = dot.getWorldPosition(new THREE.Vector3());
    S.reloading = 0; refreshHud();
  }
  // holster: the item drops out of the hands, then goes (view switches never call this; only the player's own unequip does)
  function unequip() {   // the state changes at once (view switches and saves read it); the model drops away over HOLSTER_TIME in update()
    if (!S.armed) return; if (arsenal.reloadT > 0) arsenal.cancelReload(); S.armed = false; S.trigger = false; S.want = 0; S.adsHold = false; arsenal.cur = null; cuePlay('holster'); holsterT = HOLSTER_TIME; hands.equipKick(1); if (app.aimv && app.aimv.sight) app.aimv.setSight(false); refreshHud();
  }
  function clearModel() { holsterT = 0; ++eqTok; if (model) { holder.remove(model); model = null; } if (S.sight) { holder.remove(S.sight); S.sight = null; } rig = null; }
  S.equip = equip; S.unequip = unequip; S.WEAPONS = WEAPONS;
  S.give = id => { if (!WEAPONS[id]) return false; const fresh = !S.loadout.includes(id); if (fresh) S.loadout.push(id); const A = S.ammo[id] = S.ammo[id] || { mag: WEAPONS[id].mag, reserve: WEAPONS[id].reserve }; if (!fresh) A.reserve += WEAPONS[id].mag * 2; if (fresh && (!model || S.loadout.length === 1)) equip(id); else refreshHud(); return fresh; };

  // ---- tracing ----
  const rc = new THREE.Raycaster(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3();
  function trace(origin, dir, range) {
    let best = { t: range, kind: 'none' };
    for (const tg2 of S.targets) { if (!tg2.alive) continue;
      for (const part of tg2.parts ? tg2.parts() : [{ pos: tg2.pos, r: tg2.r, head: false }]) { const oc = o3.copy(origin).sub(part.pos), b = oc.dot(dir), c = oc.lengthSq() - part.r * part.r, disc = b * b - c; if (disc < 0) continue; const t = -b - Math.sqrt(disc); if (t > 0.05 && t < best.t) best = { t, kind: 'target', target: tg2, head: !!part.head, point: origin.clone().addScaledVector(dir, t), normal: origin.clone().addScaledVector(dir, t).sub(part.pos).normalize() }; } }
    rc.set(origin, dir); rc.far = best.t; const hits = rc.intersectObject(app.entities.group, true);
    for (const h of hits) { let o = h.object, vis = true; while (o) { if (o.visible === false) vis = false; o = o.parent; } if (!vis) continue; const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0); best = { t: h.distance, kind: 'entity', point: h.point.clone(), normal: n }; break; }
    const tp = app.terrain.ray(origin, dir); if (tp) { const t = tp.distanceTo(origin); if (t < best.t) { const wet = tp.y < app.water.level; best = { t, kind: wet ? 'water' : 'terrain', point: tp.clone(), normal: new THREE.Vector3(0, 1, 0) }; } }
    return best;
  }
  S.trace = trace;
  const fwd = () => { const c = app.cam, p = clamp(S.lp + S.rp, -1.5, 1.5); return d3.set(-Math.sin(c.yaw) * Math.cos(p), Math.sin(p), -Math.cos(c.yaw) * Math.cos(p)).normalize(); };   // along the VIEW (look pitch plus the recoil the camera is showing): the shot leaves where the centre mark is
  // a fresh press is remembered for 0.2 s: a click shorter than a frame, or made while the gun cycles, still fires
  function pull(on) { if (on && !S.trigger) { S.want = 0.2; S.fired = false; } S.trigger = on; }
  function fire() {
    const W = WEAPONS[S.wid], A = S.ammo[S.wid]; if (!S.active || !S.armed || !model || (app.aimv && app.aimv.blocked)) return false;
    // a per-shell reload (shotgun, revolver) that already has a round in is interrupted by the trigger: that round is kept and fires
    if (S.reloading > 0) { if (ALL_WEAPON_STATS[S.wid] && ALL_WEAPON_STATS[S.wid].perShell && arsenal.shellsIn() > 0) { arsenal.cancelReload(); rprev = 0; } else return false; }
    if (S.fireCd > 0) return false;
    const fr = arsenal.fire(); if (fr === 'empty') { cuePlay('empty'); refreshHud(); return false; } if (fr !== 'fired') return false;
    S.shots++;
    const phase = RND() * Math.PI * 2, bloom = S.spread;
    let res = null; for (let n = 0; n < (W.pellets || 1); n++) res = pellet(W, n, phase, bloom);
    refreshHud(); return res;
  }
  function pellet(W, index, phase, bloom) {
    const first = index === 0;
    const dir = fwd().clone(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(dir, up).normalize(), up2 = new THREE.Vector3().crossVectors(right, dir);
    const sprd = cone(W.spread, bloom, S.ads, player.onGround, player.speed, player.crouching);
    const [x, y] = shotOffset(index, W.pellets || 1, phase, RND);
    dir.addScaledVector(right, x * sprd).addScaledVector(up2, y * sprd).normalize();
    const origin = camera.position.clone();
    let hit = trace(origin, dir, W.range);
    { const ps = app.boulders.items.filter(b => b.body && !b.held).map(b => b.mesh); if (ps.length) { rc.set(origin, dir); rc.far = hit.t; const ph = rc.intersectObjects(ps, true)[0]; if (ph) { let o = ph.object, pr = null; while (o && !(pr = o.userData.prop)) o = o.parent; if (pr && pr.body) hit = { t: ph.distance, kind: 'prop', prop: pr, point: ph.point.clone(), normal: ph.face ? ph.face.normal.clone().transformDirection(ph.object.matrixWorld) : new THREE.Vector3(0, 1, 0) }; } } } const end = origin.clone().addScaledVector(dir, hit.t); const mp = muzzle.getWorldPosition(new THREE.Vector3());
    if (app.glass) app.glass.shoot(origin, dir, hit.t, W.pellets > 1 ? 0.12 : 0.2);   // panes along the ray break first (glass.js)
    // tracer starts at the muzzle (as seen through the viewmodel camera, which is the main camera), drawn in the world
    const tr = tracers.find(x => !x.m.visible) || tracers[0]; const from = mp.clone(); tr.t = 0.09; tr.m.visible = true; const len = from.distanceTo(end); tr.m.position.copy(from).add(end).multiplyScalar(0.5); tr.m.scale.set(0.012, 0.012, len); tr.m.lookAt(end);
    if (first) { S.rpv += W.recoil * 50 * (1 - S.ads * 0.35); recoilKick(rec, Math.min(1.6, 0.35 + W.kick * 7) * (1 - S.ads * 0.3), rig && rig.len > 0.6 ? 1.1 : 1); S.slideT = 0; S.kick = Math.min(1, S.kick + 1); S.spread = Math.min(W.grow * 6, S.spread + W.grow); S.flashT = 0.05; flash.visible = true; flash.rotation.z = RND() * 6; flash.scale.setScalar(0.8 + RND() * 0.6); flashLight.intensity = 5; worldLight.position.copy(mp); worldLight.intensity = 30; }
    if (first) { if (W.synth && app.fx && app.fx.audio) app.fx.play(W.synth, 0.9); else play(W.sound, 0.6, 1); }
    if (hit.kind === 'target') { S.hits++; S.hitT = 0.18; burst(hit.point, 14, 4, [3, 0.9, 0.5], hit.normal); const info = { dmg: W.dmg * (hit.head ? 2 : 1), head: hit.head, point: hit.point, dist: hit.t, weapon: S.wid }; const was = hit.target.alive; hit.target.onHit(info); if (was && !hit.target.alive) { S.killT = 0.3; } hud.hm.classList.toggle('kill', !hit.target.alive); hud.hm.classList.add('on'); play(hit.target.alive ? 'snd-enemy_hurt.ogg' : 'snd-enemy_destroy.ogg', 0.5, 1); }
    else if (hit.kind === 'prop') { const pr = hit.prop, k = Math.min(60, W.dmg * 0.9 * (hit.t > 60 ? 0.6 : 1)); pr.body.applyImpulseAtPoint({ x: dir.x * k, y: dir.y * k + k * 0.08, z: dir.z * k }, { x: hit.point.x, y: hit.point.y, z: hit.point.z }, true); burst(hit.point, 10, 3, [3, 2.4, 1.2], hit.normal); play('snd-enemy_hurt.ogg', 0.2, 1.8); }
    else if (hit.kind === 'entity') { burst(hit.point, 12, 3.4, [3, 2.4, 1.2], hit.normal); decal(hit.point, hit.normal); }
    else if (hit.kind === 'terrain') { burst(hit.point, 10, 2.4, [1.1, 0.95, 0.7], hit.normal); decal(hit.point, hit.normal); }
    else if (hit.kind === 'water') burst(hit.point, 12, 3, [0.7, 0.9, 1.2], hit.normal);
    if (first) refreshHud(); if (app.game && app.game.onShot) app.game.onShot(hit);
    return hit;
  }
  S.fire = fire;
  function reload() { if (!S.armed || holsterT > 0 || !arsenal.reload()) return false; rprev = 0; shellN = 0; refreshHud(); return true; }
  S.cancelReload = () => { const r = arsenal.cancelReload(); if (r) { rprev = 0; refreshHud(); } return r; }
  S.reload = reload;
  function finishReload() { refreshHud(); }
  S.giveAmmo = n => { for (const id of S.loadout) { S.ammo[id] = S.ammo[id] || { mag: WEAPONS[id].mag, reserve: 0 }; S.ammo[id].reserve += Math.round(n * WEAPONS[id].mag / 12); } refreshHud(); };

  // ---- HUD ----
  const hud = { root: null };
  function buildHud() {
    const r = el('div', 'sw', `<style>
.sw{position:fixed;inset:0;z-index:25;pointer-events:none;font:600 13px/1.2 ui-monospace,Menlo,monospace;color:#fff;display:none}.sw.on{display:block}
.sw .vig{position:absolute;inset:0;opacity:0;transition:opacity .15s;background:radial-gradient(circle at 50% 50%,transparent 38%,rgba(0,0,0,.72) 100%)}
.sw .ch{position:absolute;left:50%;top:50%;width:0;height:0}.sw .ch i{position:absolute;background:#fff;box-shadow:0 0 3px #000a;opacity:.92}
.sw .ch .a{width:2px;height:9px;left:-1px}.sw .ch .b{width:9px;height:2px;top:-1px}.sw .ch .dt{width:3px;height:3px;left:-1.5px;top:-1.5px;border-radius:50%}
.sw .ch svg{position:absolute;left:-40px;top:-40px;overflow:visible}.sw .scope{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 27vmin,#000 27.4vmin);transition:opacity .12s}.sw .scope:before,.sw .scope:after{content:'';position:absolute;background:#000c}.sw .scope:before{left:50%;top:calc(50% - 27vmin);width:1px;height:54vmin}.sw .scope:after{top:50%;left:calc(50% - 27vmin);height:1px;width:54vmin}
.sw .hm{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0;transform:rotate(45deg) scale(.7);transition:opacity .12s,transform .12s}.sw .hm.on{opacity:1;transform:rotate(45deg) scale(1)}
.sw .hm:before,.sw .hm:after{content:"";position:absolute;background:#fff;left:12px;top:0;width:2px;height:26px}.sw .hm:after{left:0;top:12px;width:26px;height:2px}.sw .hm.kill:before,.sw .hm.kill:after{background:#ff4a3d}
.sw .amm{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(62px,calc(env(safe-area-inset-bottom) + 56px));text-align:right;text-shadow:0 1px 6px #000}.sw .amm b{font-size:34px;letter-spacing:-.02em;display:block;line-height:1}.sw .amm span{opacity:.75;font-size:12px}
.sw .rl{position:absolute;left:50%;top:58%;width:140px;margin-left:-70px;height:3px;background:#fff3;border-radius:2px;opacity:0;transition:opacity .12s}.sw .rl i{display:block;height:100%;width:0;background:#fff;border-radius:2px}.sw .rl em{position:absolute;left:0;right:0;bottom:9px;text-align:center;font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;font-style:normal;text-shadow:0 1px 6px #000}
.sw .tip{position:absolute;left:50%;top:70%;transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(20,20,22,.6);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid #fff3;font-size:12px;white-space:nowrap}
.sw .tb{position:absolute;display:none;pointer-events:auto;border-radius:50%;width:76px;height:76px;border:1px solid #fff4;background:rgba(20,20,22,.55);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;font:600 12px ui-monospace,Menlo,monospace;touch-action:none}
.sw .tb.fire{right:max(24px,env(safe-area-inset-right));bottom:120px;width:88px;height:88px;background:rgba(255,80,60,.5)}.sw .tb.aim{right:120px;bottom:150px;width:64px;height:64px}.sw .tb.rel{right:130px;bottom:84px;width:56px;height:56px}.sw .tb.sw2{right:24px;bottom:222px;width:56px;height:56px}
@media (pointer:coarse){.sw .tb{display:block}.sw .tip{display:none}}
.sw .dmg{position:absolute;inset:0;background:radial-gradient(circle,transparent 45%,rgba(255,30,20,.55));opacity:0;transition:opacity .25s}
@media (prefers-reduced-motion:reduce){.sw .vig,.sw .hm,.sw .dmg{transition:none}}
</style><div class="vig"></div><div class="scope"></div><div class="dmg"></div><div class="ch"></div><div class="hm"></div>
<div class="rl"><em></em><i></i></div><div class="amm"><b></b><span></span></div><div class="tip">Click to capture the mouse · Left fires · Hold right to aim, double-tap for sight · R reload · X holster · F interact · Esc frees the mouse</div>
<button class="tb fire" aria-label="Fire">Fire</button><button class="tb aim" aria-label="Aim">Aim</button><button class="tb rel" aria-label="Reload">R</button><button class="tb sw2" aria-label="Switch weapon">⇄</button>`);
    document.body.appendChild(r); hud.root = r; hud.vig = r.querySelector('.vig'); hud.ch = r.querySelector('.ch'); hud.scope = r.querySelector('.scope'); hud.hm = r.querySelector('.hm'); hud.amm = r.querySelector('.amm'); hud.rl = r.querySelector('.rl'); hud.tip = r.querySelector('.tip'); hud.dmg = r.querySelector('.dmg');
    const hold = (b, on, off) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); on(); }); const up = () => off && off(); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); };
    hold(r.querySelector('.fire'), () => pull(true), () => { S.trigger = false; }); hold(r.querySelector('.aim'), () => { S.adsHold = !S.adsHold; }); hold(r.querySelector('.rel'), () => reload()); hold(r.querySelector('.sw2'), () => cycle());
  }
  function refreshHud() { if (!hud.root) return; hud.amm.style.display = S.armed ? '' : 'none'; if (!S.armed) return; const W = WEAPONS[S.wid], A = S.ammo[S.wid] || { mag: 0, reserve: 0 }; const melee = !!(ALL_WEAPON_STATS[S.wid] && ALL_WEAPON_STATS[S.wid].melee); if (melee) delete hud.amm.dataset.mag;
    else magazine(hud.amm, A, W.mag, arsenal);
    hud.amm.querySelector('b').textContent = melee ? '' : A.mag + ' / ' + W.mag; hud.amm.querySelector('span').textContent = melee ? W.name : W.name + ' · ' + A.reserve + ' in reserve'; }
  S.hurt = () => { if (!hud.dmg) return; hud.dmg.style.opacity = 1; setTimeout(() => { hud.dmg.style.opacity = 0; }, 160); };
  function cycle() { if (!S.loadout.length) return; const i = S.loadout.indexOf(S.wid); equip(S.loadout[(i + 1) % S.loadout.length]); play('snd-weapon_change.ogg', 0.4, 1); }

  // ---- input ----
  const sens = 0.0022;
  S.look = (dx, dy) => { lookDX += dx; lookDY += dy; const c = app.cam; c.yaw -= dx * sens * (1 - S.ads * 0.45); S.lp = clamp(S.lp - dy * sens * (1 - S.ads * 0.45), -1.45, 1.45); };
  const onMove = e => { if (!S.active || document.pointerLockElement !== app.renderer.domElement) return; S.look(e.movementX, e.movementY); if (e.buttons !== undefined) { pull(!!(e.buttons & 1)); S.adsHold = !!(e.buttons & 2); } };
  // Mouse buttons are read from the `buttons` bitmask: holding right-click (aim) and then pressing left-click sends NO pointerdown (only a pointermove), so reading e.button alone made it impossible to fire while aiming.
  const syncMouse = e => { if (!S.active || app.phone?.open || e.pointerType === 'touch') return; pull(!!(e.buttons & 1)); S.adsHold = !!(e.buttons & 2); if (app.aimv) app.aimv.press(S.adsHold); };
  const onDown = e => { if (!S.active || app.phone?.open || app.ui.modalOpen()) return; const cv = renderer.domElement; if (e.target !== cv) return; if (e.pointerType === 'mouse' && document.pointerLockElement !== cv) { cv.requestPointerLock && cv.requestPointerLock(); audio(); if (e.buttons & 2) syncMouse(e); return; } /* the first right-click still aims down the sights while it takes the pointer */ syncMouse(e); };
  const onUp = e => { if (e.pointerType === 'touch') return; syncMouse(e); };
  const onKey = e => { if (!S.active || app.phone?.open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); let used = true; if (k === 'r') reload(); else if (k === '1') { if (S.loadout[0] !== S.wid) { equip(S.loadout[0]); play('snd-weapon_change.ogg', 0.4); } } else if (k === '2') { if (S.loadout[1] && S.loadout[1] !== S.wid) { equip(S.loadout[1]); play('snd-weapon_change.ogg', 0.4); } } else if (k === '3' || k === '4') { const w = S.loadout[+k - 1]; if (w && w !== S.wid) { equip(w); play('snd-weapon_change.ogg', 0.4); } } else if (k === 'q' || k === 'v') { if (k === 'v') exit(); else cycle(); } else if (k === 'x') { unequip(); } else if (k === 'e' || k === 'b' || (k >= '5' && k <= '8')) { if (k === 'e') { exit(); } } else used = false; if (used) { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('mousemove', onMove); addEventListener('pointermove', e => { if (S.active && e.pointerType === 'mouse' && document.pointerLockElement === app.renderer.domElement) syncMouse(e); }, true); addEventListener('pointerdown', onDown, true); addEventListener('pointerup', onUp, true); addEventListener('keydown', onKey, true);
  addEventListener('keydown', e => { if (e.code !== 'KeyV' || e.repeat || S.active || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (app.session.owner() !== 'play') || app.mode !== 'explore') return; S.enter({}); });
  document.addEventListener('pointerlockchange', () => { S.locked = document.pointerLockElement === renderer.domElement; if (hud.tip) hud.tip.style.display = S.locked ? 'none' : ''; });

  // ---- lifecycle ----
  // First person is a VIEW. Entering it never equips: you keep what you were holding in third person (or nothing). Only `opts.equip` or a project loadout (plan.mode 'fps') arms you.
  S.enter = async (opts = {}) => {
    if (S.active) return; if (opts.loadout) S.loadout = opts.loadout; const G = app.guns, carried = G && G.cur && WEAPONS[G.cur] ? G.cur : null;
    const start = opts.equip || (opts.loadout && opts.loadout.length ? opts.loadout[0] : carried);
    app.session.enter('fps'); S.fov0 = camera.fov; S.lp = 0; S.ammo = {}; S.shots = S.hits = 0; S.armed = false; holder.visible = false; app.mode !== 'explore' && app.setMode('explore'); if (!hud.root) buildHud(); hud.root.classList.add('on'); app.character.root.visible = false;
    if (start && carried === start && G.inv[start]) S.ammo[start] = { mag: G.inv[start].mag, reserve: G.inv[start].reserve };   // continue the magazine you had
    hands.syncAppearance(); app.post.set({ on: true }); app.post.overlay = vm; app.post.overlayCamera = vmCam; S.pending = start || null; try { if (start) await equip(start); } finally { S.pending = null; } if (!opts.keep) app.ui.say('First person: WASD move · mouse look · F interact · hold right mouse to aim · X holsters', 5000);
  };
  function exit() {
    if (!S.active) return; const G = app.guns, was = S.armed ? S.wid : null;
    if (app.aimv) { app.aimv.sight = false; app.aimv.sightFromTp = false; app.aimv.aimHeld = false; }
    app.session.leave('fps'); S.trigger = false; S.want = 0; S.adsHold = false; S.ads = 0; if (document.pointerLockElement) document.exitPointerLock(); hud.root && hud.root.classList.remove('on'); app.character.root.visible = true; camera.fov = S.fov0; camera.updateProjectionMatrix(); app.post.set({ on: false }); app.post.overlay = null; app.post.overlayCamera = null; if (app.game && app.game.active) app.game.stop();
    // hand the equip state back to third person unchanged: same item (or none), same magazine
    if (G) { const have = G.cur || null; if (was !== have) { if (was && G.inv[was]) { G.arsenal.equip(was); } else if (!was) G.arsenal.equip(null); G.sync(); G.hud(); } else if (was && S.ammo[was] && G.inv[was]) { G.inv[was].mag = S.ammo[was].mag; G.inv[was].reserve = S.ammo[was].reserve; G.hud(); } }
  }
  S.exit = exit;
  S.cameraUpdate = () => {
    const W = WEAPONS[S.wid], c = app.cam; const eye = camera.position.set(player.pos.x, player.pos.y + 1.62 + Math.sin(S.bob) * 0.012 * Math.min(1, player.speed / 5), player.pos.z);
    const pitch = S.lp + S.rp; camera.up.set(0, 1, 0); camera.lookAt(eye.x - Math.sin(c.yaw) * Math.cos(pitch), eye.y + Math.sin(pitch), eye.z - Math.cos(c.yaw) * Math.cos(pitch));
    const f = lerp(S.fov0 + 6, W.fov, S.ads); if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); }   // the world zooms for aim; the viewmodel camera (vmCam) never does
    vmCam.position.copy(camera.position); vmCam.quaternion.copy(camera.quaternion); vmCam.aspect = camera.aspect; vmCam.updateProjectionMatrix();
  };
  S.update = dt => {
    if (!S.active) return; if (app.mode !== 'explore') { exit(); return; }
    const W = WEAPONS[S.wid]; const wantAds = S.armed && !(app.aimv && app.aimv.blocked) && (S.adsHold || (app.aimv && app.aimv.sight)); S.ads = lerp(S.ads, wantAds ? 1 : 0, 1 - Math.exp(-16 * dt)); S.spread = Math.max(0, S.spread - dt * W.grow * 6);
    if (arsenal.step(dt)) finishReload();
    const pulled = S.trigger || S.want > 0; S.want = Math.max(0, S.want - dt);
    if (!pulled) S.fired=false;
    else if (!S.armed && !S.fired && holsterT<=0 && app.level && app.session.owner()==='fps') {
      S.fired=true; S.want=0;
      player.tryAttack('p');
    } else if (S.armed && (W.auto || !S.fired) && fire()) { S.fired=true; S.want=0; }
    { const h = Math.min(dt, 0.05), w = 10; S.rpv += (-w * w * S.rp - 2 * w * S.rpv) * h; S.rp += S.rpv * h; } S.kick = Math.max(0, S.kick - dt * 9);   // view recoil: a critically damped spring (impulse in, settles in ~0.4 s) that does not depend on the frame rate
    S.bob += dt * (player.onGround ? player.speed * 1.6 : 0);
    // ---- the viewmodel: draw, aim, sway, bob, recoil, reload, wall pull-back, all on one holder, all springs ----
    root.position.copy(camera.position); root.quaternion.copy(camera.quaternion); vm.environment = scene.environment || null; vm.environmentIntensity = scene.environmentIntensity != null ? scene.environmentIntensity : 1; recoilStep(rec, dt); S.slideT = (S.slideT == null ? 9 : S.slideT) + dt;
    const a = S.ads, ob = app.aimv ? app.aimv.obstruct : 0, ww = Math.min(1, player.speed / 5), hipP = rig && S.hip ? [S.hip[0] * Math.min(1, 0.35 + camera.aspect * 0.55), S.hip[1], S.hip[2]] : W.pos, dl = S.dotLocal || new THREE.Vector3(0, 0, -0.3);
    // look sway: the item lags the turn of the view, then settles (a damped spring on the look delta)
    { const k = 1 - a * 0.6, ix = clamp(-lookDX * 0.0032, -0.09, 0.09) * k, iy = clamp(lookDY * 0.0032, -0.07, 0.07) * k; lookDX = lookDY = 0; swayVX += (ix - swayX) * 60 * dt * 0.5; swayVY += (iy - swayY) * 60 * dt * 0.5; swayVX *= Math.exp(-11 * dt); swayVY *= Math.exp(-11 * dt); swayX = clamp(swayX + swayVX * dt * 8, -0.1, 0.1); swayY = clamp(swayY + swayVY * dt * 8, -0.08, 0.08); swayX *= Math.exp(-6 * dt); swayY *= Math.exp(-6 * dt); }
    const bobx = Math.cos(S.bob * 0.5) * 0.009 * (1 - a * 0.85), boby = Math.abs(Math.sin(S.bob)) * 0.009 * (1 - a * 0.85), breathe = Math.sin(hands.t * 1.7) * 0.0016 * (1 - a * 0.8);
    // draw and holster
    if (S.armed) drawU = Math.min(1, drawU + dt / DRAW_TIME); let dp = drawPose(S.armed ? drawU : 1); if (!S.armed && holsterT > 0) { holsterT -= dt; dp = drawPose(Math.max(0, holsterT / HOLSTER_TIME)); if (holsterT <= 0) clearModel(); }
    // reload choreography (weaponanim.js): the same table the third person reads
    const style = rig ? rig.style : 'mag', reloading = S.reloading > 0 && S.armed, rl = reloading ? 1 - S.reloading / W.reload : 0, need = Math.min(W.mag - (S.ammo[S.wid] ? S.ammo[S.wid].mag : 0), S.ammo[S.wid] ? S.ammo[S.wid].reserve : 0);
    const rs = reloading ? reloadSample(style, rl, { prev: rprev, need: need || (style === 'revolver' ? 6 : 4) }) : null; if (reloading) { for (const ev of rs.events) { cuePlay(ev); if (ev === 'magin' || ev === 'rack' || ev === 'pump' || ev === 'cylclose') S.rpv += 0.2; } rprev = rl; } else rprev = 0;
    const tilt = rs ? rs.tilt : 0, rpitch = rs ? rs.pitch : 0, rlift = rs ? rs.lift : 0, sprint = 0;
    const vs = rig ? (rig.len > 0.6 ? 0.78 : rig.len > 0.35 ? 0.84 : 0.9) : 1;   // the item is drawn a little under real size: real size crowds the screen at this field of view
    holder.scale.setScalar(vs); const sx = lerp(hipP[0], -dl.x * vs, a), sy = lerp(hipP[1], -dl.y * vs - 0.012, a), sz = lerp(hipP[2], -0.3 - dl.z * vs, a);
    holder.position.set(sx + bobx + swayX * 0.5 + dp.yaw * 0.04 - tilt * 0.05, sy + boby + breathe + swayY * 0.4 + dp.y + rlift - tilt * 0.035, sz + rec.z * 0.45 * (1 - a * 0.4) + dp.z + tilt * 0.02);
    holder.rotation.set(rec.p * 0.09 + rpitch + dp.pitch - swayY * 0.5, -swayX * 0.8 + dp.yaw + tilt * 0.3 + 0.04 * (1 - a), rec.r * 0.05 + dp.roll + tilt * -0.52 + swayX * 0.3);
    if (ob > 0.001) { holder.position.z += ob * 0.07; holder.position.y -= ob * 0.09; holder.rotation.x += ob * 0.6; }   // a wall in front: the item lowers and pulls in
    holder.visible = S.armed || holsterT > 0; S.kick = Math.max(S.kick, 0);
    // ---- moving parts ----
    if (rig) {
      const P = rig.parts, kick = Math.max(0, 1 - (S.slideT || 0) * 12);
      if (P.slide) P.slide.position.z = 0.04 * kick + (rs ? 0.045 * rs.rack : 0);
      if (P.pump) P.pump.position.z = (rs ? 0.1 * rs.rack : 0) + (!rs && rig.style === 'pump' ? 0.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, ((S.slideT || 0) - 0.18) / 0.3))) * (S.slideT > 0.18 && S.slideT < 0.48 ? 1 : 0) : 0);
      if (P.cylinder) { const c = rs ? rs.cyl : 0; P.cylinder.position.set(-0.045 * c, 0, 0); P.cylinder.rotation.set(0, 1.1 * c, 0); if (P.cylinderPivot) P.cylinderPivot.rotation.z = 0; }
      if (P.mag) { P.mag.position.set(0, 0, 0); P.mag.visible = true; if (rs && (style === 'mag' || style === 'pistol')) { P.mag.position.y = rs.mag.y; P.mag.visible = rs.mag.show; if (rs.mag.carry > 0) { const lp = anchorAt('pouch'); P.mag.position.set(lp.x * rs.mag.carry, rs.mag.carry * (lp.y + 0.12) , lp.z * rs.mag.carry + 0.0); } if (P.proxyMag) P.mag.visible = rs.mag.show && (rs.mag.y < -0.001 || rs.mag.carry > 0.01 || (rl > 0.1 && rl < 0.66)); } }
    }
    // ---- hands ----
    holder.updateMatrix(); holder.updateMatrixWorld(true); const hm = holder.matrix;
    function anchorAt(name) { const g = rig; if (!g) return new THREE.Vector3(); if (name === 'fore') return new THREE.Vector3().fromArray(g.lhand); if (name === 'mag') return new THREE.Vector3().fromArray(g.lmag).setY(Math.min(g.lmag[1] + 0.05, -0.02)); if (name === 'pouch') return new THREE.Vector3(-0.13, -0.34, 0.12); if (name === 'slide') return new THREE.Vector3(0.012, g.sight[1] * 0.85, g.sight[2] + 0.035); if (name === 'port') return new THREE.Vector3(0.0, -0.075, g.len * -0.08); if (name === 'cyl') return new THREE.Vector3(-0.03, 0.01, -0.05); return new THREE.Vector3(); }
    let lhold = null;
    if (rig) {
      const lp = anchorAt(rs ? rs.anchor[0] : 'fore').lerp(anchorAt(rs ? rs.anchor[1] : 'fore'), rs ? rs.anchor[2] : 0), isFore = !rs || (rs.anchor[0] === 'fore' && rs.anchor[1] === 'fore');
      if (rig.melee) lp.set(0.02, -0.03, 0.02);
      lp.y -= 0.022; const qs = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0))), qr = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)));
      const gq = new THREE.Quaternion().setFromRotationMatrix(hm), rp = new THREE.Vector3(0.027, 0, 0.022).applyMatrix4(hm);
      const R = { p: rp.toArray(), q: gq.clone().multiply(qr).toArray() };
      // the support hand leaves the weapon in a reload: free orientation blend (a little roll) while it fetches
      const lq = gq.clone().multiply(qs); if (rs && !isFore) lq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0, 0.3)));
      lhold = { R, L: { p: lp.applyMatrix4(hm).toArray(), q: lq.toArray() }, curlR: 0.9, curlL: rig.melee ? 0.1 : 0.85 };
      if (rig.melee) { R.p = new THREE.Vector3(0.0, 0, 0.0).applyMatrix4(hm).toArray(); lhold.noL = true; }
    }
    hands.setMantle(player.state === 'mantle');
    // the player's own skinned arms (Character page body) replace the capsule arms once the template is built; the capsules stay as the fallback
    if (!skinArms.ready && app.bchars && app.bchars.userT && app.bchars.userT !== skinArms.T && skinTry < 3) { skinTry++; skinArms.build(app.bchars.userT); } hands.L.g.visible = hands.R.g.visible = !skinArms.ready; hands.update(dt, { armed: S.armed || holsterT > 0, hold: lhold, speed: player.speed, onGround: player.onGround, bob: S.bob, reload: rl, obstruct: ob, ads: S.ads, aspect: innerWidth / innerHeight, snap: false, hidden: false,
      strike: player.state==='attack' ? player.atk : null, strikeTime: player.atkT, plant: player.character.plant || 0 });
    skinArms.update(hands,false);
    void ww; void sprint;
    if (S.flashT > 0) { S.flashT -= dt; if (S.flashT <= 0) { flash.visible = false; flashLight.intensity = 0; worldLight.intensity = 0; } }
    flash.position.copy(root.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3()))); flash.quaternion.identity();
    tracers.forEach(t => { if (t.m.visible) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t / 0.09); if (t.t <= 0) t.m.visible = false; } });
    for (let i = 0; i < NS; i++) { if (sp.life[i] > 0) { sp.life[i] -= dt; sp.vel[i * 3 + 1] -= 9 * dt; sp.pos[i * 3] += sp.vel[i * 3] * dt; sp.pos[i * 3 + 1] += sp.vel[i * 3 + 1] * dt; sp.pos[i * 3 + 2] += sp.vel[i * 3 + 2] * dt; if (sp.life[i] <= 0) sp.pos[i * 3 + 1] = -999; } }
    sg.attributes.position.needsUpdate = true;
    if (hud.root) { const kind = RETICLES[S.wid] || 'three', gap = Math.round(((W.spread + S.spread) * 700 * (1 - S.ads)) / 2), rk = S.armed ? kind + ':' + gap : 'dot'; if (hud.rk !== rk) { hud.rk = rk; hud.ch.innerHTML = S.armed ? reticleSvg(kind, gap) : '<svg viewBox="-40 -40 80 80" width="80" height="80"><circle r="1.8" fill="#fff"/></svg>'; }
    if (S.armed && arsenal.reloading && hud.amm) magazine(hud.amm, arsenal.state, W.mag, arsenal);
    const scoped = 0; hud.scope.style.opacity = '0'; hud.vig.style.opacity = '0'; /* no black ring when aiming down the sights */ hud.ch.style.opacity = String(!S.armed ? 0.5 : app.aimv && app.aimv.blocked ? 0.25 : Math.max(0.55, 1 - S.ads * (scoped ? 0.2 : 1))); hud.rl.style.opacity = S.reloading > 0 ? 1 : 0; { const bar = hud.rl.querySelector('i'), lab = hud.rl.querySelector('em'); bar.style.width = (S.reloading > 0 ? (1 - S.reloading / W.reload) * 100 : 0) + '%'; const sh = arsenal.shellsIn(), pr = ALL_WEAPON_STATS[S.wid] && ALL_WEAPON_STATS[S.wid].perShell, txt = S.reloading > 0 ? (pr ? 'Reloading ' + ((S.ammo[S.wid] ? S.ammo[S.wid].mag : 0) + sh) + '/' + W.mag : 'Reloading') : ''; if (lab.textContent !== txt) lab.textContent = txt; } if (S.hitT > 0) { S.hitT -= dt; if (S.hitT <= 0) hud.hm.classList.remove('on'); } }
  };
  S.render = () => { if (!S.active) return false; app.post.render(); return true; };
  // turn the view to look at a world point (used by the game layer, tests and the pad)
  S.aim = p => { const e = new THREE.Vector3(player.pos.x, player.pos.y + 1.62, player.pos.z), d = p.clone().sub(e); app.cam.yaw = Math.atan2(-d.x, -d.z); S.lp = Math.atan2(d.y, Math.hypot(d.x, d.z)); S.rp = 0; S.rpv = 0; };
  S.stats = () => ({ shots: S.shots, hits: S.hits, ammo: S.ammo[S.wid], weapon: S.wid });
  return S;
}
