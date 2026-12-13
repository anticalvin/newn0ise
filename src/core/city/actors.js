import { SimLod } from './simlod.js';
import { skipSubtree } from '../subtreeskip.js';
import { FarPeople, FAR_PEOPLE } from './farpeople.js';

const CITY_TIERS = [
  { maxDist: 24, hz: 60, budget: 12 },
  { maxDist: 48, hz: 30, budget: 16 },
  { maxDist: 83, hz: 10, budget: 48 },
  { maxDist: Infinity, hz: 0, budget: Infinity },
];

// Far pedestrians keep their Actor, identity, destination, health and motion pose.
// Removing their collider avoids applying expensive world queries to distant idle actors.
export class CityActors {
  constructor(app) { this.app = app; this.lod = new SimLod({ tiers: CITY_TIERS }); this.far = null; }

  clear() { if (this.far) { this.far.begin(); this.far.end(); } }   // left the city: no stray silhouettes

  tick(actors, player, dt) {
    const entries = [];
    for (const actor of actors) {
      const entry = actor.cityLod;
      if (!entry) continue;
      entry.x = actor.pos.x;
      entry.z = actor.pos.z;
      entry.forceTier = actor.fall || actor.state !== 'free' ? 0 : null;
      entries.push(entry);
    }
    this.lod.assign(entries, player.pos, dt);
    if (!this.far) this.far = new FarPeople(this.app); this.far.begin();
    for (const entry of entries) {
      const actor = entry.actor;
      // a character is a dozen separate meshes, so far people are not drawn at all and mid-distance people cast no shadow (this was most of the city's draw calls)
      const d = Math.hypot(actor.pos.x - player.pos.x, actor.pos.z - player.pos.z), near = d < FAR_PEOPLE.near + (actor.root.visible ? 4 : -4);
      // full character within 30 m; the 3-part silhouette (one instanced draw for everybody) out to 90 m; nothing beyond
      const eligible = !near && d < FAR_PEOPLE.far && actor.alive !== false && !actor.fall && actor.state === 'free', proxy = eligible && this.far.add(actor), show = near || (!proxy && d < 72);
      if (actor.root.visible !== show) { actor.root.visible = show; skipSubtree(actor.root, !show); }   // hidden people are not walked by three's matrix pass (a figure is ~37 nodes); shown again, the next frame refreshes them
      const sh = d < 26; if (actor._sh !== sh) { actor._sh = sh; actor.root.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
      if (entry.tier > 1) {
        actor.rpos.copy(actor.pos);
        actor.root.position.copy(actor.pos);
        actor.root.rotation.y = actor.yaw;
      }
      if (entry.tier <= 1) this.app.phys.makeActorBody(actor);
      else if (actor.body) this.app.phys.suspendActor(actor);
    }
    this.far.end();
  }
}
