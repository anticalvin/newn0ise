// Breakable level pieces in Play: each `build.breakable` entity becomes a Voronoi-fracturable box (fracture.js + Rust fracture.rs). Cars, thrown or rolling props and the
// breakable.hit command break them into convex Rapier debris that sleeps and fades. Stop removes everything and shows the untouched records again.
import * as THREE from 'three';
import { Props } from './fracture.js';
import { rust } from './rustcore.js';

const v3 = new THREE.Vector3(), dir = new THREE.Vector3();
export class Breakables {
  constructor(app) { this.a = app; this.props = new Props({ scene: app.scene, R: app.phys.R, world: app.phys.world, terrain: { heightAt: (x, z) => app.ground.heightAt(x, z) } }); this.byEntity = new Map(); this.hits = 0; this.unsub = app.phys.impacts.on(contact => this.contact(contact)); }
  add(rec) {
    const [x, y, z] = rec.transform.position, size = rec.parameters.size, yaw = rec.transform.rotation[1] || 0, h = [...rec.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
    const it = this.props.spawn({ at: [x, y + size[1] / 2, z], size, kind: rec.parameters.kind, yaw, count: rec.parameters.pieces, seed: h }); it.entity = rec.id;
    it.col.userData = { breakable: it, material: it.kind === 'brick' ? 'concrete' : it.kind };
    it.col.setActiveEvents(this.a.phys.R.ActiveEvents.CONTACT_FORCE_EVENTS);
    it.col.setContactForceEventThreshold(1800); this.byEntity.set(rec.id, it); return it;
  }
  // break one by entity id; `power` is the speed (m/s) the pieces fly out at
  hit(id, at, d, power = 8) {
    const it = this.byEntity.get(id); if (!it) return { ok: false, msg: 'No breakable entity "' + id + '". Use breakable.state to list them.' }; if (it.broken) return { ok: false, msg: 'That piece is already broken.' };
    if (!rust.ok || !rust.fractureBox) return { ok: false, msg: 'Breaking needs the Rust engine, which did not load.' };
    const p = at ? v3.set(...at) : v3.copy(it.pos), n = this.props.break(it, p.clone(), (d ? dir.set(...d) : dir.set(0, 0.2, 1)).normalize().clone(), Math.max(1, Math.min(30, power))); if (!n) return { ok: false, msg: 'Nothing broke.' };
    this.hits++; this.a.events && this.a.events.emit('breakable.broken', { entity: id, pieces: n }); return { ok: true, pieces: n };
  }
  step(dt) { this.props.update(dt); }
  contact({ a, b, impulse, direction, point }) {
    const target = a.userData?.breakable || b.userData?.breakable;
    if (!target || target.broken) return;
    const source = a.userData?.breakable ? b : a;
    if (!source.userData?.car && !source.userData?.prop) return;
    const threshold = { glass: 44, wood: 125, brick: 250, concrete: 380 }[target.kind] || 380;
    if (impulse < threshold || Math.abs(direction.y) > .8) return;
    const sign = b.userData?.breakable ? 1 : -1;
    this.hit(target.entity, point ? [point.x, point.y, point.z] : target.pos.toArray(),
      [direction.x * sign, direction.y * sign, direction.z * sign], Math.min(14, 2 + impulse / threshold));
  }
  state() { return { items: [...this.byEntity.entries()].map(([id, it]) => ({ id, kind: it.kind, broken: it.broken })), debris: this.props.live(), asleep: this.props.sleeping(), despawned: this.props.stats.despawned, hits: this.hits }; }
  dispose() { this.unsub(); for (const it of [...this.props.items]) this.props.remove(it); this.props.dispose(); this.byEntity.clear(); }
}
