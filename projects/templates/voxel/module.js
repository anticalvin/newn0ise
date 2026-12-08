// Voxel world template (M2 slice): a rolling, diggable, buildable terrain with a rover you can drive into the tunnels you cut.
// Tap the left half to dig, the right half to build, T cuts a tunnel ahead of the rover, WASD drives. Every edit is a command (voxel.dig / voxel.add / voxel.tunnel / voxel.paint)
// and undoes through Core's one history stack.
import * as THREE from 'three';
import { defineModule } from '../../../src/core/engine/module.js';
import { createStandalone } from '../../../src/core/engine/standalone.js';
import { loadRapier } from '../../../src/core/phys.js';
import { Character } from '../../../src/core/character.js';
import { Car } from '../../../src/core/vehicle.js';
import { VoxelTerrain, OPS, SHAPES } from './world.js';
import { Props, PROP_KINDS } from './fracture.js';

const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export function buildVoxel(ctx, opts = {}) {
  const { THREE, scene, camera, app } = ctx; scene.background = new THREE.Color(0xdfe3e6); scene.fog = new THREE.FogExp2(0xdfe3e6, 0.0012);   // exp2: the character's Core material patch reads fogDensity
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(30, 50, 20); scene.add(sun);
  const space = !!opts.space;
  const G = { space, tool: space ? 'dig' : 'auto', fly: false, walk: false, walker: null, camYaw: 0, flyUp: 0, ready: false, error: null, terrain: null, rover: null, car: null, body: null, world: null, R: null, props: null, acc: 0, yaw: 0, steps: 0, edits: 0, shim: null };
  const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), fwd = new THREE.Vector3(), imp = new THREE.Vector3();
  loadRapier().then(R => {
    try {
      G.R = R; G.world = new R.World({ x: 0, y: -9.81, z: 0 }); G.world.timestep = 1 / 60;
      // Car expects Core's Phys (hooks around the world step, an event queue for crashes). This is the small part of it the car uses, over our own world.
      const P = G.shim = { R, world: G.world, pre: [], post: [], afterStep: [], eq: new R.EventQueue(true), sub: 0, ready: true,
        step() { const subs = P.pre.length ? 2 : 1, h = 1 / 60 / subs; for (let i = 0; i < subs; i++) { P.sub = i; P.pre.forEach(f => f(h)); G.world.timestep = h; G.world.step(P.eq); P.afterStep.forEach(f => f(h)); P.post.forEach(f => f(h)); } P.sub = 0; } };
      const A = Object.assign(Object.create(app), { phys: P, scene, combat: { actors: [], t: 0 }, weather: null, lightpool: null, rig: { addTrauma() {} }, vcrash: null, fx: null, events: null, driving: null });
      G.terrain = new VoxelTerrain({ scene, R, physics: G.world, seed: opts.seed ?? 7, amp: opts.amp ?? 3 });
      const sx = opts.at?.[0] ?? 0, sz = opts.at?.[1] ?? -18; G.terrain.focus = [Math.floor(sx / G.terrain.cs), 0, Math.floor(sz / G.terrain.cs)];
      G.terrain.flush(); const gy = G.terrain.heightAt(sx, sz) ?? 0;
      G.yaw = opts.yaw ?? 0; G.car = new Car(A, sx, gy + 0.6, sz, G.yaw, { profile: opts.car || 'coupe' }); G.car.driven = true; G.body = G.car.body; G.rover = G.car.mesh; G.props = new Props({ scene, R, world: G.world, terrain: G.terrain });
      for (const d of (opts.props ?? [{ at: [sx + 5, null, sz + 16], size: [5, 3, 0.6], kind: 'brick', yaw: 0.0 }, { at: [sx - 6, null, sz + 22], size: [3, 2.4, 0.5], kind: 'concrete', yaw: 0.35 }])) G.props.spawn({ ...d, at: [d.at[0], d.at[1] ?? undefined, d.at[2]] });
      G.ready = true; if (space) dock();
    } catch (e) { G.error = e.message; console.error(e); app.ui.toast('Voxel world: ' + e.message); }
  });
  // ---- Blank space: tool dock ----
  const TOOLS = [['dig', 'Dig'], ['build', 'Build'], ['wall', 'Wall'], ['box', 'Box'], ['smash', 'Smash']];
  let dockEl = null; const setTool = t => { G.tool = t; if (dockEl) dockEl.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); };
  const dock = () => {
    dockEl = document.createElement('div'); dockEl.className = 'n0-space-dock';
    dockEl.innerHTML = '<style>.n0-space-dock{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:31;display:flex;gap:6px;padding:8px;border-radius:26px;max-width:calc(100vw - 16px);overflow-x:auto;background:rgba(20,20,22,.58);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid #fff3;box-shadow:inset 0 1px 0 #fff4;pointer-events:auto}.n0-space-dock button{min-width:48px;min-height:44px;padding:0 12px;border-radius:18px;border:1px solid #fff2;background:#fff1;color:#fff;font:600 13px/1 ui-monospace,Menlo,monospace;cursor:pointer;touch-action:manipulation}.n0-space-dock button.on{background:#fff;color:#111}.n0-space-dock button:focus-visible{outline:2px solid #fff;outline-offset:2px}.n0-space-dock i{width:1px;background:#fff3;margin:4px 2px}</style>'
      + TOOLS.map(([id, n]) => '<button data-tool="' + id + '">' + n + '</button>').join('') + '<i></i><button data-mode="drive">Drive</button><button data-mode="walk">Walk</button><button data-mode="fly">Fly</button><i></i><button data-act="tunnel">Tunnel</button><button data-act="up">▲</button><button data-act="down">▼</button><i></i><button data-act="undo">Undo</button><button data-act="car">Car here</button><button data-act="save">Save</button><button data-act="load">Load</button>';
    document.body.appendChild(dockEl); setTool(G.tool);
    dockEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tool) return setTool(b.dataset.tool); if (b.dataset.mode) return setMode(G.fly && b.dataset.mode === 'fly' ? 'drive' : b.dataset.mode); const a = b.dataset.act;
      if (a === 'undo') app.core.exec({ cmd: 'undo' });
      else if (a === 'car') { const q = focusPos(); G.car.reset(q.x + Math.sin(G.camYaw) * 6, (G.terrain.heightAt(q.x, q.z) ?? 0) + 1.5, q.z + Math.cos(G.camYaw) * 6, G.yaw); }
      else if (a === 'tunnel') { const p = focusPos(), d = G.fly || G.walk ? [Math.sin(G.camYaw), 0, Math.cos(G.camYaw)] : carFwd().toArray(); tunnel([p.x + d[0] * 3, p.y - 0.5, p.z + d[2] * 3], [p.x + d[0] * 19, p.y - 0.5, p.z + d[2] * 19], 2.2); }
      else if (a === 'save') { try { localStorage.setItem('n0.space.save', JSON.stringify(saveSpace())); app.ui.toast('Saved'); } catch (err) { app.ui.toast('Could not save: ' + err.message + '. Free some browser storage and try again.'); } }
      else if (a === 'load') { const raw = localStorage.getItem('n0.space.save'); if (!raw) return app.ui.toast('Nothing saved yet. Press Save first.'); const r = loadSpace(JSON.parse(raw)); app.ui.toast(r.ok ? 'Loaded' : r.msg); } });
    for (const [a, v] of [['up', 1], ['down', -1]]) { const b = dockEl.querySelector('[data-act=' + a + ']'); b.addEventListener('pointerdown', () => { G.flyUp = v; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (G.flyUp === v) G.flyUp = 0; }); }
  };
  // ---- modes: drive the car, walk as the character, or fly the camera ----
  const focusPos = () => G.fly ? camera.position : G.walk && G.walker ? G.walker.body.translation() : G.body.translation();
  const setMode = m => {
    G.fly = m === 'fly'; G.walk = m === 'walk';
    if (G.walk) { if (!G.walker) makeWalker(); const q = G.fly ? camera.position : G.body.translation(), x = q.x + Math.cos(G.yaw) * 3, z = q.z - Math.sin(G.yaw) * 3; G.walker.body.setTranslation({ x, y: (G.terrain.heightAt(x, z) ?? 0) + 1.2, z }, true); G.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true); G.camYaw = G.yaw; }
    if (G.fly) G.camYaw = G.walk ? G.camYaw : G.yaw;
    if (G.walker) { G.walker.char.root.visible = G.walk; G.walker.body.setEnabled(G.walk); }
    if (dockEl) dockEl.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    return m;
  };
  const makeWalker = () => {
    const R = G.R, body = G.world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setLinearDamping(0.1).setCcdEnabled(true)); G.world.createCollider(R.ColliderDesc.capsule(0.5, 0.35).setTranslation(0, 0.85, 0).setFriction(0).setMass(70), body);
    const char = new Character(app.shared, {}); scene.add(char.root); G.walker = { body, char, grounded: false, speed: 0 };
  };
  const walkerStep = (f, turn, jump, dt) => {
    const W = G.walker; if (!W || !G.walk) return; G.camYaw -= turn * dt * 2.2; const v = W.body.linvel(), t = W.body.translation(), sp = f * (f < 0 ? 2.6 : 4.2), hx = Math.sin(G.camYaw) * sp, hz = Math.cos(G.camYaw) * sp, k = Math.min(1, dt * 12);
    const hit = G.world.castRay(new G.R.Ray({ x: t.x, y: t.y + 0.1, z: t.z }, { x: 0, y: -1, z: 0 }), 0.2, true, undefined, undefined, undefined, W.body); W.grounded = !!hit && v.y < 1.5;
    W.body.setLinvel({ x: v.x + (hx - v.x) * k, y: jump && W.grounded ? 5.2 : v.y, z: v.z + (hz - v.z) * k }, true);
  };
  const walkerRender = dt => {
    const W = G.walker; if (!W) return; const t = W.body.translation(), v = W.body.linvel(), sp = Math.hypot(v.x, v.z), r = W.char.root; r.position.set(t.x, t.y, t.z);
    const target = sp > 0.3 ? Math.atan2(v.x, v.z) : G.camYaw; let d = target - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, dt * 10);
    const fwdV = v.x * Math.sin(r.rotation.y) + v.z * Math.cos(r.rotation.y); W.char.update(dt, { speed: sp, vf: fwdV, vs: 0, onGround: W.grounded, vy: v.y, depth: 0, leanF: 0, leanR: 0, stance: 0, act: null, actT: 0, actHold: false, blocking: false, landT: 0 });
  };
  // ---- saving the space: voxel edits (sparse) + intact props + the car; broken props are rubble and are not kept ----
  const saveSpace = () => { const q = G.body.translation(), cq = G.car.mesh.quaternion; return { format: 'n0ise.space', version: 1, voxel: b64(G.terrain.save()), props: G.props.items.filter(i => !i.broken).map(i => ({ at: i.pos.toArray(), size: i.size, kind: i.kind, yaw: new THREE.Euler().setFromQuaternion(i.q, 'YXZ').y, count: i.count, seed: i.seed })), car: { at: [q.x, q.y, q.z], yaw: Math.atan2(2 * (cq.w * cq.y + cq.x * cq.z), 1 - 2 * (cq.y * cq.y + cq.z * cq.z)) }, walker: G.walker ? G.walker.body.translation() : null }; };
  const loadSpace = d => {
    if (!d || d.format !== 'n0ise.space') return { ok: false, msg: 'That is not a saved space. Use the data from space.save.' };
    try { G.terrain.load(unb64(String(d.voxel || ''))); } catch (e) { return { ok: false, msg: 'The ground data could not be read: ' + e.message }; }
    for (const it of G.props.items.slice()) G.props.remove(it); for (const p of d.props || []) G.props.spawn({ ...p, at: p.at });
    if (d.car) G.car.reset(d.car.at[0], d.car.at[1] - 0.6, d.car.at[2], d.car.yaw || 0); G.terrain.flush(); return { ok: true, props: G.props.items.length };
  };
  Object.assign(G, { setMode, saveSpace, loadSpace, walkerStep });
  const addProp = d => {
    const it = G.props.spawn(d); app.core.push({ label: 'Place prop', undo: () => G.props.remove(it), redo: () => { if (!G.props.items.includes(it)) { G.props.items.push(it); it.mesh.parent || G.props.group.add(it.mesh); } if (it.col === null && !it.broken) { it.col = G.world.createCollider(G.R.ColliderDesc.cuboid(it.h[0], it.h[1], it.h[2]).setTranslation(it.pos.x, it.pos.y, it.pos.z).setRotation({ x: it.q.x, y: it.q.y, z: it.q.z, w: it.q.w }).setFriction(0.8).setCollisionGroups(0x0001_ffff)); } } }); G.edits++; return it;
  };
  const place = (op, shape, args) => {
    if (!G.ready) return { ok: false, msg: 'The voxel world is still starting' };
    const r = G.terrain.brush(op, shape, args); if (!r.n) return { ok: false, msg: 'Nothing changed: the brush is outside the loaded world or already applied' };
    app.core.push({ label: ['Build', 'Dig', 'Paint'][op], undo: r.undo, redo: r.redo }); G.edits++; return { ok: true, changed: r.n };
  };
  // a drivable tunnel: three overlapping capsules side by side give a wide, nearly flat floor (a single round tube rolls a car onto its side). One undo entry for the lot.
  const tunnel = (a, b, r) => {
    if (!G.ready) return { ok: false, msg: 'The voxel world is still starting' }; const d = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize(); const side = [-d.z, 0, d.x], undo = [], redo = []; let n = 0;
    for (const o of [-0.62, 0, 0.62]) { const k = o * r, res = G.terrain.brush(OPS.dig, SHAPES.capsule, { a: [a[0] + side[0] * k, a[1], a[2] + side[2] * k], b: [b[0] + side[0] * k, b[1], b[2] + side[2] * k], r, k: 0.3 }); if (res.n) { n += res.n; undo.unshift(res.undo); redo.push(res.redo); } }
    if (!n) return { ok: false, msg: 'Nothing changed: the tunnel is outside the loaded world or already dug' }; app.core.push({ label: 'Dig', undo: () => undo.forEach(f => f()), redo: () => redo.forEach(f => f()) }); G.edits++; return { ok: true, changed: n };
  };
  // break a prop; one undo entry restores the intact prop and removes its pieces
  const smash = (it, at, dir, power) => {
    const n = G.props.break(it, at, dir, power); if (!n) return { ok: false, msg: 'That prop is already broken' }; const a = at.clone(), d = dir.clone();
    app.core.push({ label: 'Smash', undo: () => G.props.restore(it), redo: () => G.props.break(it, a, d, power) }); G.edits++; return { ok: true, pieces: n, id: it.id };
  };
  const carFwd = () => { const q = G.car.mesh.quaternion; fwd.set(0, 0, 1).applyQuaternion(q); fwd.y = 0; if (fwd.lengthSq() < 1e-4) fwd.set(Math.sin(G.yaw), 0, Math.cos(G.yaw)); fwd.normalize(); return fwd; };
  const drive = (inp) => { const c = G.car.input; c.thr = inp ? inp.y : 0; c.str = inp ? -inp.x : 0; c.hb = inp && inp.jump && inp.tap == null ? 1 : 0; };
  const autoSmash = () => {   // a fast car breaks any prop it reaches
    const v = G.body.linvel(), sp = Math.hypot(v.x, v.y, v.z); if (sp < 5) return; const p = G.body.translation(), d = tmp.set(v.x, 0, v.z).normalize();
    imp.set(p.x, p.y, p.z).addScaledVector(d, G.car.p.L * 0.5); const it = G.props.near(imp, 0.4); if (it) smash(it, imp.clone(), d.clone(), Math.min(18, sp * 0.8));
  };
  const step = (dt, inp) => {
    if (!G.ready) return; const t = G.terrain, car = G.car, p = G.body.translation();
    if (inp) {
      const keys = inp.keys; if (G.fly || G.walk) drive(null); else drive(inp); carFwd(); if (G.walk) walkerStep(inp.y, inp.x, inp.jump && inp.tap == null, dt);
      if (keys.has('t') && !G.tKey) tunnel([p.x + fwd.x * 3, p.y + 0.6, p.z + fwd.z * 3], [p.x + fwd.x * 19, p.y + 0.6, p.z + fwd.z * 19], 2.2); G.tKey = keys.has('t');
      if (keys.has('b') && !G.bKey) { const it = G.props.near(imp.copy(p).addScaledVector(carFwd(), 6), 6); if (it) smash(it, it.pos.clone(), fwd.clone(), 8); } G.bKey = keys.has('b');
      if (inp.tap) G.lastTap = inp.tap; const fire = space ? (inp.act || (inp.jump && inp.tap)) && G.lastTap : inp.tap; const tp = space ? G.lastTap : inp.tap;
      if (fire && tp && tp.y < 0.85 && !(space && tp.y < -0.62)) { ray.setFromCamera({ x: tp.x, y: tp.y }, camera); const hit = t.raycast(ray.ray.origin, ray.ray.direction, 90), ph = G.props.raycast(ray.ray, 90), tool = G.tool;
        if (tool === 'auto') { if (ph && (!hit || ph.dist < hit.t)) smash(ph.it, ph.point, ray.ray.direction.clone(), 9); else if (hit) place(tp.x > 0 ? OPS.add : OPS.dig, SHAPES.sphere, { a: hit.point.toArray(), r: tp.x > 0 ? 1.4 : 1.8, k: 0.5, mat: 1 }); }
        else if (tool === 'smash') { if (ph) smash(ph.it, ph.point, ray.ray.direction.clone(), 10); }
        else if (hit && (tool === 'dig' || tool === 'build')) place(tool === 'build' ? OPS.add : OPS.dig, SHAPES.sphere, { a: hit.point.toArray(), r: tool === 'build' ? 1.4 : 1.8, k: 0.5, mat: 1 });
        else if (hit && (tool === 'wall' || tool === 'box')) { const yaw = Math.atan2(ray.ray.direction.x, ray.ray.direction.z), sz = tool === 'wall' ? [4, 2.4, 0.4] : [1.2, 1.2, 1.2], pt = hit.point; addProp({ at: [pt.x, pt.y + sz[1] / 2 - 0.02, pt.z], size: sz, kind: tool === 'wall' ? 'brick' : 'wood', yaw, count: tool === 'wall' ? 26 : 12 }); } }
      if (G.fly) { G.camYaw -= inp.x * dt * 1.8; const sp = (keys.has('shift') ? 36 : 14) * dt, up = (G.flyUp + (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)) * 9 * dt; camera.position.x += Math.sin(G.camYaw) * inp.y * sp; camera.position.z += Math.cos(G.camYaw) * inp.y * sp; camera.position.y = Math.max((t.heightAt(camera.position.x, camera.position.z) ?? 0) + 0.8, camera.position.y + up); }
    } else drive(null);
    G.acc += dt; let n = 0; while (G.acc >= 1 / 60 && n++ < 4) { G.shim.step(); G.acc -= 1 / 60; G.steps++; autoSmash(); } if (G.acc > 0.1) G.acc = 0;
    car.render(G.acc * 60, dt); G.props.update(dt); if (G.walk) walkerRender(dt);
    const q = G.body.translation(); if (q.y < -40) car.reset(q.x, (t.heightAt(q.x, q.z) ?? 0) + 2, q.z, G.yaw);
    t.update(focusPos());
    if (G.walk && G.walker) { const w = G.walker.body.translation(); camera.position.lerp(tmp.set(w.x - Math.sin(G.camYaw) * 5, w.y + 2.4, w.z - Math.cos(G.camYaw) * 5), Math.min(1, dt * 6)); camera.lookAt(w.x, w.y + 1.2, w.z); return; }
    if (G.fly) { camera.lookAt(camera.position.x + Math.sin(G.camYaw) * 10, camera.position.y - 2.5, camera.position.z + Math.cos(G.camYaw) * 10); return; }
    const v = G.body.linvel(), sp = Math.hypot(v.x, v.z); carFwd(); G.yaw = Math.atan2(fwd.x, fwd.z); const cd = 7.5 + Math.min(4, sp * 0.22); camera.position.lerp(tmp.set(q.x - fwd.x * cd, q.y + 3.2, q.z - fwd.z * cd), Math.min(1, dt * 4)); camera.lookAt(q.x, q.y + 0.9, q.z);
  };
  Object.assign(G, {
    update: (dt, inp) => step(dt, inp),
    // scripted stepping has no frames to stream in, so every 20 steps it builds (synchronously) what the car now reaches
    stepN(n, input) { if (input) { const c = G.car.input; c.thr = input.thr ?? 0; c.str = input.str ?? 0; c.hb = input.hb ?? 0; }
      const wf = input ? input.thr ?? 0 : 0, wt = input ? -(input.str ?? 0) : 0; for (let i = 0; i < n; i++) { if (G.walk) { walkerStep(wf, wt, input && input.jump && i === 0, 1 / 60); } G.shim.step(); G.steps++; autoSmash(); if (i % 4 === 0) G.props.update(4 / 60); if (i % 20 === 19) { G.terrain.update(focusPos(), 64, true); } } G.car.render(1, 1 / 60); if (G.walk) walkerRender(n / 60); G.terrain.update(focusPos(), 64); },
    place, smash, tunnel, addProp, setTool, flush: () => G.terrain && G.terrain.flush(),
    hud: () => !G.ready ? (G.error || 'Starting voxel world…') : G.terrain.group.children.length + ' chunks · ' + G.terrain.v.edited_count() + ' edited · ' + Math.round(Math.hypot(G.body.linvel().x, G.body.linvel().z) * 3.6) + ' km/h · ' + (space ? G.tool + (G.fly ? ' · flying' : G.walk ? ' · walking' : '') + ' · WASD ' + (G.fly ? 'fly · E/Q up/down' : G.walk ? 'walk · space jump · drag to turn' : 'drive · space brake') : 'tap left dig · right build · T tunnel · B smash · WASD drive · space brake'),
    dispose() { if (dockEl) dockEl.remove(); if (G.props) G.props.dispose(); if (G.terrain) G.terrain.dispose(); if (G.car) { try { G.car.mesh.parent && G.car.mesh.parent.remove(G.car.mesh); } catch (_) { /* ignore */ } } if (G.world) { try { G.world.free(); } catch (_) { /* ignore */ } } },
  });
  return G;
}

const exec = (g, c, core) => {
  if (!g) return { ok: false, msg: 'The voxel world is not running. Start it with the "voxel" route.' };
  if (!g.ready) return { ok: false, msg: g.error || 'The voxel world is still starting. Try again in a second.' };
  const t = g.terrain, V = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), shape = c.shape in SHAPES ? SHAPES[c.shape] : SHAPES.sphere;
  switch (c.cmd) {
    case 'voxel.dig': case 'voxel.add': case 'voxel.paint': { if (!V(c.at)) return { ok: false, msg: '"at" must be [x, y, z] in metres' }; if (c.to !== undefined && !V(c.to)) return { ok: false, msg: '"to" must be [x, y, z]' };
      return g.place(OPS[c.cmd.slice(6)], c.to ? SHAPES.capsule : shape, { a: c.at, b: c.to || c.at, r: Math.max(0.3, Math.min(20, +c.r || 1.5)), k: Math.max(0, Math.min(8, +c.k || 0)), mat: (c.mat | 0) & 7 }); }
    case 'voxel.tunnel': { if (!V(c.from) || !V(c.to)) return { ok: false, msg: '"from" and "to" must be [x, y, z]' }; return c.flat === false ? g.place(OPS.dig, SHAPES.capsule, { a: c.from, b: c.to, r: Math.max(0.5, Math.min(10, +c.r || 1.8)), k: 0.3 }) : g.tunnel(c.from, c.to, Math.max(0.5, Math.min(10, +c.r || 1.8))); }
    case 'voxel.flush': return { ok: true, meshed: g.flush() };
    case 'voxel.step': g.stepN(Math.max(1, Math.min(2000, c.n | 0 || 60)), c.thr !== undefined || c.str !== undefined || c.hb !== undefined || c.jump ? { thr: +c.thr || 0, str: +c.str || 0, hb: +c.hb || 0, jump: !!c.jump } : null); return { ok: true, rover: g.body.translation(), speed: +Math.hypot(g.body.linvel().x, g.body.linvel().z).toFixed(2), steps: g.steps };
    case 'voxel.rover': { if (c.at) { if (!V(c.at)) return { ok: false, msg: '"at" must be [x, y, z]' }; g.car.reset(c.at[0], c.at[1] - 0.4, c.at[2], Number.isFinite(+c.yaw) ? +c.yaw : g.yaw); g.yaw = Number.isFinite(+c.yaw) ? +c.yaw : g.yaw; } if (c.vel) { if (!V(c.vel)) return { ok: false, msg: '"vel" must be [x, y, z]' }; g.body.setLinvel({ x: c.vel[0], y: c.vel[1], z: c.vel[2] }, true); } return { ok: true, rover: g.body.translation(), vel: g.body.linvel() }; }
    case 'fracture.spawn': { if (!V(c.at) && !(Array.isArray(c.at) && c.at.length === 3 && c.at[1] === null)) return { ok: false, msg: '"at" must be [x, y, z] (y may be null to stand on the ground)' }; const size = c.size || [3, 2, 0.5]; if (!V(size) || size.some(x => x < 0.2 || x > 30)) return { ok: false, msg: '"size" must be [w, h, d] between 0.2 and 30 m' };
      const kind = c.kind in PROP_KINDS ? c.kind : 'concrete'; const it = g.addProp({ at: [c.at[0], c.at[1] ?? undefined, c.at[2]], size, kind, yaw: +c.yaw || 0, count: c.count ? Math.max(2, Math.min(96, c.count | 0)) : undefined, seed: c.seed }); return { ok: true, id: it.id, at: it.pos.toArray() }; }
    case 'fracture.hit': { const it = c.id ? g.props.get(c.id | 0) : (V(c.at) ? g.props.near(new THREE.Vector3(...c.at), 1.5) : null); if (!it) return { ok: false, msg: 'No intact prop there. Pass {id} or an "at" point within 1.5 m of one.' }; const at = new THREE.Vector3(...(V(c.at) ? c.at : it.pos.toArray())), dir = new THREE.Vector3(...(V(c.dir) ? c.dir : [0, 0, 1])).normalize();
      return g.smash(it, at, dir, Math.max(1, Math.min(30, +c.power || 8))); }
    case 'fracture.state': return { ok: true, props: g.props.items.length, intact: g.props.items.filter(i => !i.broken).length, broken: g.props.stats.broken, pieces: g.props.stats.pieces, debris: g.props.live(), asleep: g.props.sleeping(), despawned: g.props.stats.despawned, reused: g.props.stats.reused, pool: g.props.free.length, items: g.props.items.map(i => ({ id: i.id, kind: i.kind, at: i.pos.toArray(), size: i.size, broken: i.broken })) };
    case 'space.mode': { if (!['drive', 'walk', 'fly'].includes(c.mode)) return { ok: false, msg: '"mode" must be drive, walk or fly' }; g.setMode(c.mode); const q = g.walker ? g.walker.body.translation() : null; return { ok: true, mode: c.mode, walker: q }; }
    case 'space.save': { const d = g.saveSpace(); return { ok: true, data: d, props: d.props.length }; }
    case 'space.load': return g.loadSpace(c.data);
    case 'voxel.height': return { ok: true, y: t.heightAt(+c.x || 0, +c.z || 0) };
    case 'voxel.save': return { ok: true, data: b64(t.save()), bytes: t.save().length };
    case 'voxel.load': try { return { ok: true, chunks: t.load(unb64(String(c.data || ''))) }; } catch (e) { return { ok: false, msg: String(e.message || e) }; }
    case 'voxel.state': return { ok: true, chunks: t.v.chunk_count(), edited: t.v.edited_count(), meshed: t.chunks.size, colliders: [...t.chunks.values()].filter(x => x.collider).length, pending: t.pending.size, tris: t.stats.tris, worker: t.workerReady, workerMeshes: t.stats.worker, inflight: t.inflight.size, farTris: t.far.tris, farRefills: t.far.stats.refills, farMs: +t.far.stats.ms.toFixed(1), meshMs: +t.stats.ms.toFixed(1), mode: g.fly ? 'fly' : g.walk ? 'walk' : 'drive', walker: g.walker && g.walk ? g.walker.body.translation() : null, rover: g.body.translation(), speed: +Math.hypot(g.body.linvel().x, g.body.linvel().z).toFixed(2), wheels: g.car.onGround, edits: g.edits };
    default: return { ok: false, msg: 'Unknown voxel command. Try voxel.dig, voxel.add, voxel.paint, voxel.tunnel, voxel.state, voxel.save, voxel.load.' };
  }
};

export default defineModule({
  name: 'voxel', routes: ['voxel', 'space'], claims: c => c.cmd.startsWith('voxel.') || c.cmd.startsWith('fracture.') || c.cmd.startsWith('space.'), capturesInput: true,
  setup: (engine, app) => createStandalone(app, { name: 'voxel', build: buildVoxel, exec }),
  start: (host, route, o) => host.start(route === 'space' ? { amp: 0, props: [], at: [0, -6], ...o, space: true } : o),
  exec: (host, c, core) => host.exec(c, core),
  commands: { 'voxel.dig': '{at:[x,y,z], r?, to?:[x,y,z], k?} carve with a sphere or (with "to") a capsule; undoable', 'voxel.add': '{at, r?, to?, k?, mat?} add ground; undoable', 'voxel.paint': '{at, r?, mat} change material only; undoable',
    'voxel.tunnel': '{from:[x,y,z], to:[x,y,z], r?, flat?} dig a tunnel (wide flat floor so wheels stay on it; flat:false for a round tube); undoable', 'voxel.state': 'chunks, edited chunks, meshes, colliders and the rover', 'voxel.save': 'sparse edits as base64 (deltas against the base terrain)', 'voxel.load': '{data} restore a save',
    'voxel.step': '{n, thr?, str?, hb?} advance physics n fixed steps with the car inputs held', 'voxel.rover': '{at?, yaw?, vel?} put the car somewhere or read it', 'fracture.spawn': '{at:[x,y|null,z], size?:[w,h,d], kind?, yaw?, count?} place a breakable prop', 'fracture.hit': '{id|at, dir?, power?} Voronoi-break a prop into pooled debris; undoable', 'space.mode': '{mode: drive|walk|fly} choose what you control', 'space.save': 'the whole space as JSON: voxel edits, intact props, car', 'space.load': '{data} restore a space.save', 'fracture.state': 'props, broken, live debris, sleeping, despawned, pool', 'voxel.flush': 'mesh every pending chunk now', 'voxel.height': '{x, z} ground height' },
  frame: { phase: 'pre', run: (host, dt) => { host.update(dt); return true; } },
});
