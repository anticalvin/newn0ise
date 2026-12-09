// Rapier resolves contact forces. Gameplay receives one aggregate per pair per Core tick.
const bodyKey = collider => collider.parent()?.handle ?? collider.handle;

export class Impacts {
  constructor(physics) {
    this.physics = physics;
    this.pairs = new Map();
    this.listeners = new Set();
    this.solved = new Set();
    this.time = 0;
  }

  on(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  collect(dt) {
    const { world, eq } = this.physics;
    eq.drainCollisionEvents(() => {});
    eq.drainContactForceEvents(event => {
      let a = world.getCollider(event.collider1()), b = world.getCollider(event.collider2());
      if (!a || !b) return;
      const impulse = event.totalForceMagnitude() * dt;
      if (impulse < 3) return;
      const d = event.maxForceDirection();
      const first = a, second = b;
      if (a.userData?.car || b.userData?.car) for (const listener of this.solved) listener(a, b, impulse, d);
      let ah = bodyKey(a), bh = bodyKey(b);
      const swapped = ah > bh || (ah === bh && a.handle > b.handle);
      if (swapped) { [a, b] = [b, a]; [ah, bh] = [bh, ah]; }
      // Collider handles may numerically overlap body handles.
      const key = (a.parent() ? 'b' : 'c') + ah + '/' + (b.parent() ? 'b' : 'c') + bh;
      let pair = this.pairs.get(key);
      if (!pair) {
        pair = { a, b, impulse: 0, peak: 0, point: null, direction: null };
        this.pairs.set(key, pair);
      }
      pair.impulse += impulse;
      const sign = swapped ? -1 : 1;
      const direction = { x: d.x * sign, y: d.y * sign, z: d.z * sign };
      let point = null;
      if (impulse > pair.peak) {
        world.contactPair(first, second, manifold => {
          const count = manifold.numSolverContacts();
          if (!count) return;
          const average = { x: 0, y: 0, z: 0 };
          for (let i = 0; i < count; i++) {
            const p = manifold.solverContactPoint(i);
            average.x += p.x;
            average.y += p.y;
            average.z += p.z;
          }
          point = { x: average.x / count, y: average.y / count, z: average.z / count };
        });
      }
      if (impulse > pair.peak) Object.assign(pair, { a, b, peak: impulse, direction, point });

    });
  }

  dispatch(dt) {
    this.time += dt;
    for (const pair of this.pairs.values()) for (const listener of this.listeners) listener(pair);
    this.pairs.clear();
  }
}
