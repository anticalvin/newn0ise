// Platformer template: side-on 3D platforming, run right, jump, collect the coins, reach the flag. One file of game code on createStandalone.
import { defineModule } from '../../src/core/engine/module.js';
import { createStandalone } from '../../src/core/engine/standalone.js';

const PLATS = [[0, -1, 12, 1], [10, 1, 4, 0.6], [16, 2.6, 4, 0.6], [23, 4, 4, 0.6], [30, 2.6, 5, 0.6], [37, 1, 4, 0.6], [44, -1, 14, 1]];   // x, y(top), w, h
export function buildPlatformer(ctx) {
  const { THREE, scene, camera } = ctx; scene.background = new THREE.Color(0xdfe5ea); scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(5, 12, 8); scene.add(sun);
  const mat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.7 });
  for (const [x, top, w, h] of PLATS) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), mat); m.position.set(x, top - h / 2, 0); scene.add(m); }
  const coins = PLATS.slice(1, 6).map(([x, top]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0.6, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.position.set(x, top + 1, 0); scene.add(m); return m; });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x111111 })); flag.position.set(55, 0.5, 0); scene.add(flag);
  const P = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); scene.add(P);
  const S = { x: 0, y: 0.5, vy: 0, ground: false, got: 0, t: 0, won: false };
  const land = () => { for (const [x, top, w] of PLATS) if (Math.abs(S.x - x) < w / 2 + 0.3) { if (S.vy <= 0 && S.y >= top - 0.4 && S.y + S.vy * 0.02 <= top + 0.6) return top; } return null; };
  return {
    state: S, coinsTotal: coins.length,
    update(dt, inp) {
      if (S.won) return; S.t += dt; S.x += inp.x * 7 * dt; if (inp.jump && S.ground) { S.vy = 9.5; S.ground = false; }
      S.vy -= 24 * dt; S.y += S.vy * dt; const top = land(); S.ground = false; if (top !== null && S.y <= top + 0.6 && S.vy <= 0) { S.y = top + 0.6; S.vy = 0; S.ground = true; }
      if (S.y < -12) { S.x = 0; S.y = 2; S.vy = 0; }
      coins.forEach((c, i) => { if (c.visible) { c.rotation.z += dt * 3; if (Math.hypot(c.position.x - S.x, c.position.y - S.y) < 0.9) { c.visible = false; S.got++; } } });
      if (S.x > 54.5) S.won = true; P.position.set(S.x, S.y, 0);
      camera.position.x += (S.x + 3 - camera.position.x) * Math.min(1, dt * 5); camera.position.set(camera.position.x, S.y * 0.4 + 3, 14); camera.lookAt(camera.position.x, S.y * 0.4 + 1.5, 0);
    },
    hud: () => S.won ? 'You made it · ' + S.got + '/' + coins.length + ' coins · ' + S.t.toFixed(1) + 's' : 'Coins ' + S.got + '/' + coins.length + ' · A/D move · Space jump',
  };
}
export default defineModule({
  name: 'platformer', routes: ['platformer'], prefix: 'platformer.', capturesInput: true, keepsMode: false,
  setup: (engine, app) => createStandalone(app, { name: 'platformer', build: buildPlatformer, exec: (g, c) => g ? { ok: true, state: { ...g.state, coins: g.coinsTotal } } : { ok: false, msg: 'Platformer is not running. Start it with start route "platformer".' } }),
  start: host => host.start(),
  exec: (host, c, core) => host.exec(c, core),
  commands: { 'platformer.state': 'position, coins and time of the running platformer' },
  presentation: { context: 'platformer', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
