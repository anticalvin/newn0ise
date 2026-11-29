// Places the hero coupe in the street and the player on the pavement beside it (the district package spawned inside a room): node tools/after-hours-place.mjs
// The driver's door is car-local -x, so the coupe faces -x and its door opens toward the pavement the player stands on.
import fs from 'node:fs';
const f = 'projects/after-hours/commands.json', C = JSON.parse(fs.readFileSync(f, 'utf8'));
for (const c of C) {
  if (c.prefab === 'vehicle.car' && c.parameters.model === 'coupe') { c.position = [-18, 0, 38.3]; c.rotation = [0, -Math.PI / 2, 0]; }
  if (c.prefab === 'spawn.player') { c.position = [-18.4, 0.14, 35.0]; c.rotation = [0, 0, 0]; }
}
for (const [i, extra] of [[1, { cmd: 'look.set', night: true }], [2, { cmd: 'weather.set', rain: 0.55 }]]) { if (!C.some(c => c.cmd === extra.cmd)) C.splice(i, 0, extra); }
const keys = [{ t: 0, pos: [-40, 24, 70], look: [-18, 2, 38], fov: 55 }, { t: 2.4, pos: [-30, 10, 52], look: [-18, 1.2, 38], fov: 50 }, { t: 4.8, pos: [-23, 3.2, 44], look: [-18, 1, 37], fov: 46 }, { t: 7, pos: [-20.5, 2.4, 31.6], look: [-18, 1.4, 37], fov: 52 }];
if (!C.some(c => c.cmd === 'intro.set')) C.splice(3, 0, { cmd: 'intro.set', keys });
fs.writeFileSync(f, JSON.stringify(C)); console.log('placed');
