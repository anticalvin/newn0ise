// Top-down template: twin-stick-style arena. Move with WASD or the left-half stick, tap or press E to fire at the pointer / nearest enemy. One file on createStandalone.
import { defineModule } from '../../src/core/engine/module.js';
import { createStandalone } from '../../src/core/engine/standalone.js';
import { stream } from '../../src/core/rng.js';
const RND = stream('topdown');

export function buildTopdown(ctx) {
  const { THREE, scene, camera } = ctx; scene.background = new THREE.Color(0x0b0b0d); scene.add(new THREE.AmbientLight(0xffffff, 1.2)); const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(3, 10, 4); scene.add(sun);
  const R = 14, floor = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshStandardMaterial({ color: 0x1b1d21 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const P = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 20), new THREE.MeshStandardMaterial({ color: 0xffffff })); P.position.y = 0.4; scene.add(P);
  const eg = new THREE.ConeGeometry(0.45, 0.9, 5), em = new THREE.MeshStandardMaterial({ color: 0x8a8f96 }), bg = new THREE.SphereGeometry(0.15, 8, 6), bm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const S = { hp: 5, score: 0, wave: 0, t: 0, over: false }, foes = [], shots = [], p = new THREE.Vector3(); let cool = 0, spawn = 0;
  const aim = new THREE.Vector3(1, 0, 0), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const fire = d => { if (cool > 0) return; cool = 0.18; const b = new THREE.Mesh(bg, bm); b.position.copy(p).setY(0.5); scene.add(b); shots.push({ m: b, v: d.clone().multiplyScalar(18), life: 1.2 }); };
  return {
    state: S,
    update(dt, inp) {
      camera.position.set(0, 24, 7); camera.lookAt(0, 0, 0); cool -= dt; if (S.over) return; S.t += dt;
      p.x = Math.max(-R, Math.min(R, p.x + inp.x * 7 * dt)); p.z = Math.max(-R, Math.min(R, p.z - inp.y * 7 * dt)); P.position.set(p.x, 0.4, p.z);
      if (inp.tap) { ray.setFromCamera(new THREE.Vector2(inp.tap.x, inp.tap.y), camera); if (ray.ray.intersectPlane(plane, hit)) aim.copy(hit).sub(p).setY(0).normalize(); fire(aim); }
      else if (inp.act) { let best = null, bd = 1e9; for (const f of foes) { const d = f.m.position.distanceTo(p); if (d < bd) { bd = d; best = f; } } if (best) aim.copy(best.m.position).sub(p).setY(0).normalize(); fire(aim); }
      spawn -= dt; if (spawn <= 0) { S.wave++; spawn = Math.max(0.6, 2.2 - S.wave * 0.03); const a = RND() * 6.283, m = new THREE.Mesh(eg, em); m.position.set(Math.cos(a) * R, 0.45, Math.sin(a) * R); scene.add(m); foes.push({ m, hp: 1 }); }
      for (const s of shots) { s.m.position.addScaledVector(s.v, dt); s.life -= dt; }
      for (const f of foes) { const d = p.clone().sub(f.m.position).setY(0); const l = d.length(); if (l > 0.001) f.m.position.addScaledVector(d, 2.4 * dt / l); if (l < 0.9) { f.hp = 0; S.hp--; if (S.hp <= 0) S.over = true; } for (const s of shots) if (s.life > 0 && s.m.position.distanceTo(f.m.position) < 0.7) { f.hp = 0; s.life = 0; S.score++; } }
      for (let i = foes.length - 1; i >= 0; i--) if (foes[i].hp <= 0) { scene.remove(foes[i].m); foes.splice(i, 1); }
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].life <= 0) { scene.remove(shots[i].m); shots.splice(i, 1); }
    },
    hud: () => S.over ? 'Down · score ' + S.score : 'HP ' + S.hp + ' · score ' + S.score + ' · tap to fire',
  };
}
export default defineModule({
  name: 'topdown', routes: ['topdown'], prefix: 'topdown.', capturesInput: true,
  setup: (engine, app) => createStandalone(app, { name: 'topdown', build: buildTopdown, exec: g => g ? { ok: true, state: { ...g.state } } : { ok: false, msg: 'Top-down is not running. Start it with start route "topdown".' } }),
  start: host => host.start(),
  exec: (host, c, core) => host.exec(c, core),
  commands: { 'topdown.state': 'hp, score and wave of the running top-down arena' },
  presentation: { context: 'topdown', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
