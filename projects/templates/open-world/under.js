// What a car does to the light beneath it. The sun's shadow falls to one side; the sky is shut out straight below, and without that a car looks as if it hangs over the road.
// One soft patch per car near you, all in a single draw, turned with the car so it lies along a slope.
import * as THREE from 'three';
export const SPOTS = 40, REACH = 90;
const AIR = .55;   /* wheels this far off the ground and it is gone */
/** How dark the patch is, 0..1: fades with distance and as the car leaves the ground. */
export const shade = (away, lift = 0) => Math.max(0, Math.min(1, (REACH - away) / 30)) * Math.max(0, 1 - lift / AIR);
export class UnderCars {
  constructor(group) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = this.dark = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS), 1), size = this.size = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS * 2), 2); g.setAttribute('aDark', dark); g.setAttribute('aSize', size);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute float aDark; attribute vec2 aSize; varying float vDark; varying vec2 vAt, vHalf;\nvoid main(){ vDark = aDark; vHalf = aSize*.5; vAt = position.xz*aSize; vec4 p = modelViewMatrix*instanceMatrix*vec4(vAt.x, 0., vAt.y, 1.); p.xyz *= 1. - min(.5, .3/length(p.xyz)); gl_Position = projectionMatrix*p; }',
      /* above: the same place on the screen, a hand's length nearer, so a car that leans on its springs does not push its shade into the road */
      /* the patch is the car's outline with .3 m of soft edge either side of it; a little lighter amidships, where the light from both ends meets */
      fragmentShader: 'varying float vDark; varying vec2 vAt, vHalf;\nvoid main(){ vec2 d = abs(vAt) - (vHalf - .62); float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.); gl_FragColor = vec4(0., 0., 0., vDark*.74*(1. - smoothstep(-.02, .6, e))); }' });
    const o = this.mesh = new THREE.InstancedMesh(g, m, SPOTS); o.name = 'under cars'; o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = 1; o.raycast = () => {}; group.add(o);
    this.n = 0; this.M = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  begin() { this.n = 0; }
  /* p: on the ground under the middle of the car; q: how the car lies; W, L: its width and length */
  add(p, q, W, L, away, lift = 0) {
    const k = shade(away, lift); if (k <= .01 || this.n >= SPOTS) return false; const i = this.n++;
    this.p.copy(p); this.p.y += .115;   /* the tar is drawn a hand's breadth over the ground that is driven on: any lower and the patch lies under the road */ this.mesh.setMatrixAt(i, this.M.compose(this.p, q, this.one)); this.size.setXY(i, W + .7, L + .7); this.dark.setX(i, k); return true;
  }
  end() { const o = this.mesh; o.count = this.n; o.visible = this.n > 0; if (this.n) o.instanceMatrix.needsUpdate = this.dark.needsUpdate = this.size.needsUpdate = true; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
