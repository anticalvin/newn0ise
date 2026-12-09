import * as THREE from 'three';

const cube = new THREE.BoxGeometry(1, 1, 1);
const dark = new THREE.MeshStandardMaterial({ color: 0x212833, roughness: .72 });
const window = new THREE.MeshStandardMaterial({ color: 0x3b515a, roughness: .35 });
const matrix = new THREE.Matrix4();

export function distantCar(profile, color) {
  const object = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: color || profile.color, roughness: .45, metalness: .25 });
  const shell = new THREE.Mesh(cube, paint);
  shell.scale.set(profile.W, profile.belt - .26, profile.L);
  shell.position.y = (profile.belt + .26) * .5 - .8;
  object.add(shell);
  const cabin = new THREE.Mesh(cube, window);
  cabin.scale.set(profile.W * .81, profile.H - profile.belt, (profile.cabin[1] - profile.cabin[0]) * .8);
  cabin.position.set(0, (profile.H + profile.belt) * .5 - .8, (profile.cabin[1] + profile.cabin[0]) * .5);
  object.add(cabin);
  const wheels = new THREE.InstancedMesh(cube, dark, 4);
  let index = 0;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    matrix.makeScale(.19, profile.wr * 1.8, profile.wr * 1.8);
    matrix.setPosition(x * profile.track / 2, profile.wr - .81, z * profile.wb / 2);
    wheels.setMatrixAt(index++, matrix);
  }
  object.add(wheels);
  return { object, dispose() { object.removeFromParent(); paint.dispose(); wheels.dispose(); } };
}
