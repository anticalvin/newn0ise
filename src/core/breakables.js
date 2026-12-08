// Breakable level pieces in Play: each `build.breakable` entity becomes a Voronoi-fracturable box (fracture.js + Rust fracture.rs). Cars, thrown or rolling props and the
// breakable.hit command break them into convex Rapier debris that sleeps and fades. Stop removes everything and shows the untouched records again.
import * as THREE from 'three';
import { Props } from './fracture.js';
import { rust } from './rustcore.js';

const v3 = new THREE.Vector3(), imp = new THREE.Vector3(), dir = new THREE.Vector3();
export class Breakables {
  constructor(app) { this.a = app; this.props = new Props({ scene: app.scene, R: app.phys.R, world: app.phys.world, terrain: { heightAt: (x, z) => app.ground.heightAt(x, z) } }); this.byEntity = new Map(); this.hits = 0; }
  add(rec) {
    const [x, y, z] = rec.transform.position, size = rec.parameters.size, yaw = rec.transform.rotation[1] || 0, h = [...rec.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
    const it = this.props.spawn({ at: [x, y + size[1] / 2, z], size, kind: rec.parameters.kind, yaw, count: rec.parameters.pieces, seed: h }); it.entity = rec.id; this.byEntity.set(rec.id, it); return it;
  }
  // break one by entity id; `power` is the speed (m/s) the pieces fly out at
  hit(id, at, d, power = 8) {
    const it = this.byEntity.get(id); if (!it) return { ok: false, msg: 'No breakable entity "' + id + '". Use breakable.state to list them.' }; if (it.broken) return { ok: false, msg: 'That piece is already broken.' };
    if (!rust.ok || !rust.fractureBox) return { ok: false, msg: 'Breaking needs the Rust engine, which did not load.' };
    const p = at ? v3.set(...at) : v3.copy(it.pos), n = this.props.break(it, p.clone(), (d ? dir.set(...d) : dir.set(0, 0.2, 1)).normalize().clone(), Math.max(1, Math.min(30, power))); if (!n) return { ok: false, msg: 'Nothing broke.' };
    this.hits++; this.a.events && this.a.events.emit('breakable.broken', { entity: id, pieces: n }); return { ok: true, pieces: n };
  }
  step(dt, rt) {
    this.props.update(dt);
    for (const c of rt.cars) {   // a fast car breaks whatever its nose reaches
      const v = c.body.linvel(), sp = Math.hypot(v.x, v.z); if (sp < 5) continue; const t = c.body.translation(); dir.set(v.x, 0, v.z).normalize(); imp.set(t.x, t.y, t.z).addScaledVector(dir, c.p.L * 0.5);
      const it = this.props.near(imp, 0.4); if (it) this.hit(it.entity, imp.toArray(), dir.toArray(), Math.min(18, sp * 0.8));
    }
    for (const b of this.a.boulders.items) {   // so does a heavy prop that is thrown or rolling fast
      if (!b.body || b.held || b.body.isSleeping()) continue; const v = b.body.linvel(), sp = Math.hypot(v.x, v.y, v.z); if (sp < 6.5 || (b.kind !== 'boulder' && b.kind)) continue;
      const t = b.body.translation(), it = this.props.near(imp.set(t.x, t.y, t.z), b.r + 0.15); if (it) this.hit(it.entity, imp.toArray(), dir.set(v.x, v.y, v.z).normalize().toArray(), Math.min(16, sp * 0.7));
    }
  }
  state() { return { items: [...this.byEntity.entries()].map(([id, it]) => ({ id, kind: it.kind, broken: it.broken })), debris: this.props.live(), asleep: this.props.sleeping(), despawned: this.props.stats.despawned, hits: this.hits }; }
  dispose() { for (const it of [...this.props.items]) this.props.remove(it); this.props.dispose(); this.byEntity.clear(); }
}
