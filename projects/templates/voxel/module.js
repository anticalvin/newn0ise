// Voxel world template (M2 slice): a rolling, diggable, buildable terrain with a rover you can drive into the tunnels you cut.
// Tap the left half to dig, the right half to build, T cuts a tunnel ahead of the rover, WASD drives. Every edit is a command (voxel.dig / voxel.add / voxel.tunnel / voxel.paint)
// and undoes through Core's one history stack.
import { defineModule } from '../../../src/core/engine/module.js';
import { createStandalone } from '../../../src/core/engine/standalone.js';
import { loadRapier } from '../../../src/core/phys.js';
import { VoxelTerrain, OPS, SHAPES } from './world.js';

const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export function buildVoxel(ctx, opts = {}) {
  const { THREE, scene, camera, app } = ctx; scene.background = new THREE.Color(0xdfe3e6); scene.fog = new THREE.Fog(0xdfe3e6, 90, 700);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(30, 50, 20); scene.add(sun);
  const G = { ready: false, error: null, terrain: null, rover: null, body: null, world: null, R: null, acc: 0, yaw: 0, steps: 0, edits: 0 };
  const rover = new THREE.Group(); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); const band = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.07, 8, 24), new THREE.MeshStandardMaterial({ color: 0x111111 })); rover.add(ball, band); scene.add(rover); G.rover = rover;
  const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
  loadRapier().then(R => {
    try {
      G.R = R; G.world = new R.World({ x: 0, y: -9.81, z: 0 }); G.world.timestep = 1 / 60;
      G.terrain = new VoxelTerrain({ scene, R, physics: G.world, seed: opts.seed ?? 7, amp: opts.amp ?? 3 });
      const sx = opts.at?.[0] ?? 0, sz = opts.at?.[1] ?? -18; G.terrain.focus = [Math.floor(sx / G.terrain.cs), 0, Math.floor(sz / G.terrain.cs)];
      G.terrain.flush(); const gy = G.terrain.heightAt(sx, sz) ?? 0;
      G.body = G.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(sx, gy + 1.5, sz).setLinearDamping(0.15).setAngularDamping(0.6).setCcdEnabled(true));
      G.world.createCollider(R.ColliderDesc.ball(0.6).setDensity(2).setFriction(1.4).setRestitution(0.05), G.body); G.ready = true;
    } catch (e) { G.error = e.message; console.error(e); app.ui.toast('Voxel world: ' + e.message); }
  });
  const place = (op, shape, args) => {
    if (!G.ready) return { ok: false, msg: 'The voxel world is still starting' };
    const r = G.terrain.brush(op, shape, args); if (!r.n) return { ok: false, msg: 'Nothing changed: the brush is outside the loaded world or already applied' };
    app.core.push({ label: ['Build', 'Dig', 'Paint'][op], undo: r.undo, redo: r.redo }); G.edits++; return { ok: true, changed: r.n };
  };
  const heading = () => { const p = G.body.linvel(); const sp = Math.hypot(p.x, p.z); return sp > 1 ? Math.atan2(p.x, p.z) : G.yaw; };
  const step = (dt, inp) => {
    if (!G.ready) return; const t = G.terrain, p = G.body.translation();
    if (inp) {
      const keys = inp.keys; G.yaw += ((keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)) * dt * 1.8; const hd = heading(); let d = hd - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!keys.has('q') && !keys.has('e')) G.yaw += d * Math.min(1, dt * 1.5);
      fwd.set(Math.sin(G.yaw), 0, Math.cos(G.yaw)); const side = tmp.set(fwd.z, 0, -fwd.x);
      G.body.applyImpulse({ x: (fwd.x * inp.y - side.x * inp.x) * 5.2 * dt * 60 * 0.1, y: 0, z: (fwd.z * inp.y - side.z * inp.x) * 5.2 * dt * 60 * 0.1 }, true);
      if (inp.jump && inp.tap == null && G.body.translation().y < 200) { const v = G.body.linvel(); if (Math.abs(v.y) < 0.3) G.body.applyImpulse({ x: 0, y: 4.5, z: 0 }, true); }
      if (keys.has('t') && !G.tKey) place(OPS.dig, SHAPES.capsule, { a: [p.x + fwd.x * 1.5, p.y - 0.2, p.z + fwd.z * 1.5], b: [p.x + fwd.x * 15, p.y - 0.2, p.z + fwd.z * 15], r: 1.6, k: 0.4 }); G.tKey = keys.has('t');
      if (inp.tap && inp.tap.y < 0.85) { ray.setFromCamera({ x: inp.tap.x, y: inp.tap.y }, camera); const hit = t.raycast(ray.ray.origin, ray.ray.direction, 70);
        if (hit) place(inp.tap.x > 0 ? OPS.add : OPS.dig, SHAPES.sphere, { a: hit.point.toArray(), r: inp.tap.x > 0 ? 1.4 : 1.8, k: 0.5, mat: 1 }); }
    }
    G.acc += dt; let n = 0; while (G.acc >= 1 / 60 && n++ < 4) { G.world.step(); G.acc -= 1 / 60; G.steps++; } if (G.acc > 0.1) G.acc = 0;
    const q = G.body.translation(), r = G.body.rotation(); rover.position.set(q.x, q.y, q.z); rover.quaternion.set(r.x, r.y, r.z, r.w);
    if (q.y < -40) { G.body.setTranslation({ x: q.x, y: (t.heightAt(q.x, q.z) ?? 0) + 3, z: q.z }, true); G.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    t.update(rover.position);
    const cd = 7 + Math.min(4, Math.hypot(G.body.linvel().x, G.body.linvel().z) * 0.25); camera.position.lerp(tmp.set(q.x - Math.sin(G.yaw) * cd, q.y + 3.2, q.z - Math.cos(G.yaw) * cd), Math.min(1, dt * 4)); camera.lookAt(q.x, q.y + 0.6, q.z);
  };
  Object.assign(G, {
    update: (dt, inp) => step(dt, inp),
    stepN(n) { for (let i = 0; i < n; i++) { G.world.step(); G.steps++; } const q = G.body.translation(); rover.position.set(q.x, q.y, q.z); G.terrain.update(rover.position, 64); },
    place, flush: () => G.terrain && G.terrain.flush(),
    hud: () => !G.ready ? (G.error || 'Starting voxel world…') : G.terrain.group.children.length + ' chunks · ' + G.terrain.v.edited_count() + ' edited · tap left dig · right build · T tunnel · WASD drive · Q/E turn',
    dispose() { if (G.terrain) G.terrain.dispose(); if (G.world) { try { G.world.free(); } catch (_) { /* ignore */ } } },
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
    case 'voxel.tunnel': { if (!V(c.from) || !V(c.to)) return { ok: false, msg: '"from" and "to" must be [x, y, z]' }; return g.place(OPS.dig, SHAPES.capsule, { a: c.from, b: c.to, r: Math.max(0.5, Math.min(10, +c.r || 1.8)), k: 0.3 }); }
    case 'voxel.flush': return { ok: true, meshed: g.flush() };
    case 'voxel.step': g.stepN(Math.max(1, Math.min(2000, c.n | 0 || 60))); return { ok: true, rover: g.body.translation(), steps: g.steps };
    case 'voxel.rover': { if (c.at) { if (!V(c.at)) return { ok: false, msg: '"at" must be [x, y, z]' }; g.body.setTranslation({ x: c.at[0], y: c.at[1], z: c.at[2] }, true); g.body.setLinvel({ x: 0, y: 0, z: 0 }, true); g.body.setAngvel({ x: 0, y: 0, z: 0 }, true); } if (c.vel) { if (!V(c.vel)) return { ok: false, msg: '"vel" must be [x, y, z]' }; g.body.setLinvel({ x: c.vel[0], y: c.vel[1], z: c.vel[2] }, true); } return { ok: true, rover: g.body.translation(), vel: g.body.linvel() }; }
    case 'voxel.height': return { ok: true, y: t.heightAt(+c.x || 0, +c.z || 0) };
    case 'voxel.save': return { ok: true, data: b64(t.save()), bytes: t.save().length };
    case 'voxel.load': try { return { ok: true, chunks: t.load(unb64(String(c.data || ''))) }; } catch (e) { return { ok: false, msg: String(e.message || e) }; }
    case 'voxel.state': return { ok: true, chunks: t.v.chunk_count(), edited: t.v.edited_count(), meshed: t.chunks.size, colliders: [...t.chunks.values()].filter(x => x.collider).length, pending: t.pending.size, tris: t.stats.tris, worker: t.workerReady, workerMeshes: t.stats.worker, inflight: t.inflight.size, farTris: t.far.tris, farRefills: t.far.stats.refills, farMs: +t.far.stats.ms.toFixed(1), meshMs: +t.stats.ms.toFixed(1), rover: g.body.translation(), edits: g.edits };
    default: return { ok: false, msg: 'Unknown voxel command. Try voxel.dig, voxel.add, voxel.paint, voxel.tunnel, voxel.state, voxel.save, voxel.load.' };
  }
};

export default defineModule({
  name: 'voxel', routes: ['voxel'], prefix: 'voxel.', capturesInput: true,
  setup: (engine, app) => createStandalone(app, { name: 'voxel', build: buildVoxel, exec }),
  start: (host, route, o) => host.start(o),
  exec: (host, c, core) => host.exec(c, core),
  commands: { 'voxel.dig': '{at:[x,y,z], r?, to?:[x,y,z], k?} carve with a sphere or (with "to") a capsule; undoable', 'voxel.add': '{at, r?, to?, k?, mat?} add ground; undoable', 'voxel.paint': '{at, r?, mat} change material only; undoable',
    'voxel.tunnel': '{from:[x,y,z], to:[x,y,z], r?} dig a tunnel; undoable', 'voxel.state': 'chunks, edited chunks, meshes, colliders and the rover', 'voxel.save': 'sparse edits as base64 (deltas against the base terrain)', 'voxel.load': '{data} restore a save',
    'voxel.step': '{n} advance physics n fixed steps', 'voxel.rover': '{at?} move or read the rover', 'voxel.flush': 'mesh every pending chunk now', 'voxel.height': '{x, z} ground height' },
  frame: { phase: 'pre', run: (host, dt) => { host.update(dt); return true; } },
});
