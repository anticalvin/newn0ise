import * as THREE from 'three';

// A position-based kinematic platform exposes its motion to Rapier. Characters,
// loose props and vehicles can stand on the same collider.
export class MovingPlatform {
  constructor(phys, object, size, travel, period) {
    this.phys = phys;
    this.object = object;
    this.mesh = object.children[0];
    this.local = this.mesh.position.clone();
    this.origin = this.mesh.getWorldPosition(new THREE.Vector3());
    this.rotation = object.getWorldQuaternion(new THREE.Quaternion());
    this.displacement = new THREE.Vector3(...travel).applyQuaternion(this.rotation);
    this.target = this.origin.clone();
    this.time = 0;
    this.period = period;
    const scale = object.getWorldScale(new THREE.Vector3());
    const { world, R } = phys;
    this.body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(this.origin.x, this.origin.y, this.origin.z).setRotation(this.rotation));
    this.collider = world.createCollider(R.ColliderDesc.cuboid(size[0] * scale.x / 2, size[1] * scale.y / 2, size[2] * scale.z / 2)
      .setFriction(.9), this.body);
    this.collider.userData = { platform: this };
    this.pre = dt => {
      if (this.drive) {
        this.drive(dt, this.target);
        this.body.setNextKinematicTranslation(this.target);
        return;
      }
      this.time += dt;
      const t = (1 - Math.cos(this.time * Math.PI * 2 / period)) * .5;
      this.target.copy(this.origin).addScaledVector(this.displacement, t);
      this.body.setNextKinematicTranslation(this.target);
    };
    this.post = () => {
      this.target.copy(this.body.translation());
      this.mesh.position.copy(this.target);
      object.worldToLocal(this.mesh.position);
    };
    phys.pre.push(this.pre);
    phys.post.push(this.post);
  }

  dispose() {
    const ph = this.phys;
    ph.pre.splice(ph.pre.indexOf(this.pre), 1);
    ph.post.splice(ph.post.indexOf(this.post), 1);
    ph.world.removeRigidBody(this.body);
    this.mesh.position.copy(this.local);
  }
}
