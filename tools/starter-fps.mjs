// Generates projects/starter-fps/commands.json: a walled range, three weapon pickups, ammo and health, four fighters and a mission. node tools/starter-fps.mjs
import fs from 'node:fs';
const C = [], H = Math.PI;
const add = (prefab, position, parameters = {}, extra = {}) => C.push({ cmd: 'entity.create', prefab, position, parameters, ...extra });
C.push({ cmd: 'environment.set', time: 15 });
// walls: a 36 x 36 yard
for (const [x, z, w, d] of [[0, -18, 36, 1], [0, 18, 36, 1], [-18, 0, 1, 36], [18, 0, 1, 36]]) add('build.block', [x, 0, z], { size: [w, 3, d] });
// cover
for (const [x, z] of [[-7, -4], [7, -4], [0, -10], [-10, -12], [10, -12]]) add('build.pillar', [x, 0, z], { size: [1.6, 2.4, 1.6] });
add('build.block', [0, 0, 2], { size: [6, 1.1, 1] });
add('spawn.player', [0, 0, 14], {}, { rotation: [0, H, 0] });
// three weapons close to the start, then ammo and health
add('pickup.pistol', [-3, 0.3, 11], {}, { tags: ['weapon'] }); add('pickup.rifle', [3, 0.3, 9], {}, { tags: ['weapon'] }); add('pickup.shotgun', [0, 0.3, 6], {}, { tags: ['weapon'] });
add('pickup.ammo', [-12, 0.3, 8]); add('pickup.ammo', [12, 0.3, 8]); add('pickup.health', [0, 0.3, 15.5]);
// four fighters behind cover
for (const [x, z, k] of [[-10, -15, 'brawler'], [10, -15, 'brawler'], [0, -14, 'brawler'], [-4, -8, 'heavy']]) add('actor.' + k, [x, 0, z], {}, { tags: ['enemy'] });
const rules = [
  { when: { event: 'mission.started' }, then: [{ objective: 'weapon', text: 'Pick up a weapon' }, { objective: 'clear', text: 'Take down 4 fighters' }] },
  { when: { event: 'interaction.picked' }, then: [{ done: 'weapon' }] },
  { when: { event: 'weapon.hit' }, then: [{ done: 'weapon' }] },
  { when: { event: 'actor.killed', entity: 'tag:enemy' }, then: [{ add: 'down' }] },
  { when: { event: 'actor.killed', entity: 'tag:enemy' }, if: [{ count: 'down', gte: 4 }], then: [{ done: 'clear' }, { complete: 'Range cleared' }] },
  { when: { event: 'player.killed' }, then: [{ fail: 'You were taken down' }] },
];
add('logic.mission', [0, 0, 16], { title: 'Clear the range', limit: 150, autostart: true, rules: JSON.stringify(rules) });
C.push({ cmd: 'session.set', mode: 'fps', loadout: [] });
C.push({ cmd: 'level.play' });
fs.mkdirSync('projects/starter-fps', { recursive: true }); fs.writeFileSync('projects/starter-fps/commands.json', JSON.stringify(C)); console.log('starter-fps: ' + C.length + ' commands');
