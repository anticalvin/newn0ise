// The town leg: one venue, one road, one apartment, one owned car, authored as ordinary Core entities with stable ids, so Play, Save, the .n0project package and the
// Export player all treat it like any other scene. Slice 2 dresses it; this is the layout and the rules. Units metres; the road runs east along +x.
export const TOWN = {
  id: 'mma.scene.town', name: 'Marrow Street',
  ids: { car: 'mma.car.1', venueDoor: 'mma.door.venue', homeDoor: 'mma.door.home', roadDoor: 'mma.door.home.inside', spawn: 'mma.spawn.venue', van: 'mma.van.1', hall: 'mma.building.hall', flat: 'mma.building.flat', bed: 'mma.bed.1' },
  // everything stays inside Core's +-120 m play space
  venue: { x: -80, z: 0, door: [-80, 8.2] }, flat: { x: 85, z: 0, door: [85, 7.2] }, room: { x: 85, z: -60 }, van: { x: 0, z: 20.5 }, car: [-86, 15],
  zones: [
    { id: 'venue.door', x: -80, z: 9.8, r: 2.6, label: 'Enter the hall', act: 'venue' },
    { id: 'venue.training', x: -71, z: 9.8, r: 2.4, label: 'Enter Training Camp', act: 'training' },
    { id: 'home.door', x: 85, z: 8.8, r: 2.4, label: 'Go up to the flat', act: 'home-in' },
    { id: 'room.door', x: 85, z: -56.8, r: 1.8, label: 'Back outside', act: 'home-out' },
    { id: 'room.bed', x: 87.5, z: -61.4, r: 2.0, label: 'Sleep until morning', act: 'rest' },
  ],
};
// the commands that build the scene (replayed by project.open as commands.json, and by mma.town.build)
export function townCommands() {
  const I = TOWN.ids, e = (prefab, id, position, parameters, extra = {}) => ({ cmd: 'entity.create', prefab, id, position, parameters, ...extra });
  const c = [{ cmd: 'scene.new', preset: 'blank' }, { cmd: 'environment.set', time: 22.5, cloud: 0.3, wind: 0.2 }];
  c.push(e('district.road', 'mma.road.lime', [0, 0, 20], { length: 190, width: 9, dashed: true }, { rotationDeg: [0, 90, 0] }));
  c.push(e('district.road', 'mma.road.lot', [-80, 0, 16], { length: 30, width: 10, dashed: false }, { rotationDeg: [0, 90, 0] }));
  c.push(e('district.building', I.hall, [TOWN.venue.x, 0, TOWN.venue.z], { size: [26, 9, 16], front: '+z' }));
  c.push(e('interact.door', I.venueDoor, [TOWN.venue.door[0], 0, TOWN.venue.door[1]], { width: 1.6, color: '#59606a' }));
  c.push(e('interact.door', 'mma.door.training', [-71, 0, 8.2], { width: 1.6, color: '#997039' }));
  c.push(e('build.block', 'mma.training.sign', [-71, 2.65, 8.45], { size: [2.5, .48, .12], color: '#bd934a' }));
  c.push(e('district.building', I.flat, [TOWN.flat.x, 0, TOWN.flat.z], { size: [24, 12, 14], front: '+z' }));
  c.push(e('interact.door', I.homeDoor, [TOWN.flat.door[0], 0, TOWN.flat.door[1]], { width: 1.2, color: '#6b5b4b' }));
  // the flat: a lit room off to the east, a bed, a door
  c.push(e('build.block', 'mma.room.floor', [TOWN.room.x, -0.1, TOWN.room.z], { size: [8, 0.2, 6] }));
  for (const [id, p, s] of [['n', [TOWN.room.x, 1.5, -3], [8, 3, 0.3]], ['s', [TOWN.room.x, 1.5, 3], [8, 3, 0.3]], ['w', [TOWN.room.x - 4, 1.5, 0], [0.3, 3, 6]], ['e', [TOWN.room.x + 4, 1.5, 0], [0.3, 3, 6]]]) c.push(e('build.block', 'mma.room.wall.' + id, p, { size: s }));
  c.push(e('build.block', 'mma.room.ceiling', [TOWN.room.x, 3.1, TOWN.room.z], { size: [8.4, 0.2, 6.4] }));
  c.push(e('build.block', I.bed, [TOWN.room.x + 2.5, 0.25, TOWN.room.z - 1.4], { size: [1.6, 0.5, 2.2] }));
  c.push(e('spawn.player', I.spawn, [TOWN.venue.x, 0, 12], {}, { rotationDeg: [0, 0, 0] }));
  c.push(e('vehicle.car', I.car, [TOWN.car[0], 0, TOWN.car[1]], { color: '#3a4a5a', model: 'compact' }, { rotationDeg: [0, 90, 0] }));
  c.push(e('vehicle.car', I.van, [TOWN.van.x, 0, TOWN.van.z], { color: '#d8d4c8', model: 'utility' }, { rotationDeg: [0, 90, 0] }));
  return c;
}
