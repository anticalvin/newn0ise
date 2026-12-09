// Sandbox-builder template: place and remove blocks on a grid. Every edit goes through the command bus (sandbox.place / sandbox.remove) and pushes onto Core's one undo stack,
// so "undo" and "redo" work here exactly as in the editor. Left-half tap places on the face you hit, right-half tap removes the block you hit.
import { defineModule } from '../../src/core/engine/module.js';
import { createStandalone } from '../../src/core/engine/standalone.js';

export function buildSandbox(ctx) {
  const { THREE, scene, camera, app } = ctx; scene.background = new THREE.Color(0xe9ecef); scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0a8, 1.7)); const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(6, 14, 9); scene.add(sun);
  const N = 16, grid = new THREE.GridHelper(N, N, 0x888888, 0xbbbbbb); scene.add(grid); const ground = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshBasicMaterial({ visible: false })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const geo = new THREE.BoxGeometry(1, 1, 1), blocks = new Map(), key = (x, y, z) => x + ',' + y + ',' + z, shades = [0x101214, 0x4a4f57, 0xffffff];
  const set = (x, y, z, c) => { const k = key(x, y, z); if (blocks.has(k)) return false; if (Math.abs(x) >= N / 2 || Math.abs(z) >= N / 2 || y < 0 || y > 24) return false; const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: shades[c % 3], roughness: 0.6 })); m.position.set(x + 0.5, y + 0.5, z + 0.5); m.userData.k = [x, y, z, c]; scene.add(m); blocks.set(k, m); return true; };
  const del = (x, y, z) => { const k = key(x, y, z), m = blocks.get(k); if (!m) return null; const c = m.userData.k[3]; scene.remove(m); m.material.dispose(); blocks.delete(k); return c; };
  const S = { color: 0, count: () => blocks.size };
  // the command-bus edits: each one returns its own undo
  const place = (x, y, z, c = S.color) => { if (!set(x, y, z, c)) return { ok: false, msg: 'Cell is taken or outside the grid' }; app.core.push({ label: 'Place block', undo: () => del(x, y, z), redo: () => set(x, y, z, c) }); return { ok: true, count: blocks.size }; };
  const remove = (x, y, z) => { const c = del(x, y, z); if (c === null) return { ok: false, msg: 'No block there' }; app.core.push({ label: 'Remove block', undo: () => set(x, y, z, c), redo: () => del(x, y, z) }); return { ok: true, count: blocks.size }; };
  const ray = new THREE.Raycaster(); let ang = 0.8;
  place(0, 0, 0); place(1, 0, 0); place(0, 1, 0);
  return {
    state: S, place, remove, blocks,
    update(dt, inp) {
      ang += (inp.x ? inp.x * dt * 1.6 : dt * 0.08); camera.position.set(Math.sin(ang) * 16, 12 - inp.y * 0 , Math.cos(ang) * 16); camera.lookAt(0, 1, 0);
      if (inp.tap && (inp.tap.y < 0.85)) {
        ray.setFromCamera(new THREE.Vector2(inp.tap.x, inp.tap.y), camera); const h = ray.intersectObjects([...blocks.values(), ground], false)[0]; if (!h) return;
        if (inp.jump || inp.tap.x > 0) { if (h.object !== ground) { const [x, y, z] = h.object.userData.k; remove(x, y, z); } }
        else { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0); const p = h.object === ground ? h.point.clone() : h.point.clone().addScaledVector(n, 0.5); place(Math.floor(p.x), Math.floor(h.object === ground ? 0 : p.y), Math.floor(p.z)); }
      }
      const c = inp.keys.has('c'); if (c && !S._c) S.color++; S._c = c;
    },
    hud: () => blocks.size + ' blocks · tap left place, right remove · C colour · A/D orbit',
    dispose() { for (const m of blocks.values()) m.material.dispose(); blocks.clear(); },
  };
}
export default defineModule({
  name: 'sandbox-builder', routes: ['builder'], prefix: 'sandbox.', capturesInput: true,
  setup: (engine, app) => createStandalone(app, { name: 'sandbox-builder', build: buildSandbox, exec: (g, c) => {
    if (!g) return { ok: false, msg: 'Sandbox is not running. Start it with start route "builder".' };
    const n = v => Math.round(Number(v)); if (c.cmd === 'sandbox.state') return { ok: true, blocks: g.state.count(), color: g.state.color };
    if (c.cmd === 'sandbox.place') return g.place(n(c.x), n(c.y), n(c.z), c.color); if (c.cmd === 'sandbox.remove') return g.remove(n(c.x), n(c.y), n(c.z));
    return { ok: false, msg: 'Unknown sandbox command. Try sandbox.place, sandbox.remove, sandbox.state.' }; } }),
  start: host => host.start(),
  exec: (host, c, core) => host.exec(c, core),
  commands: { 'sandbox.place': '{x,y,z,color?} put a block; undoable', 'sandbox.remove': '{x,y,z} take a block; undoable', 'sandbox.state': 'block count' },
  presentation: { context: 'sandbox-builder', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
