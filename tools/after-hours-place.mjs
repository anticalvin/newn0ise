// Places the hero coupe in the street and the player on the pavement beside it (the district package spawned inside a room): node tools/after-hours-place.mjs
import fs from 'node:fs';
const f = 'projects/after-hours/commands.json', C = JSON.parse(fs.readFileSync(f, 'utf8'));
for (const c of C) {
  if (c.prefab === 'vehicle.car' && c.parameters.model === 'coupe') { c.position = [-18, 0, 38.6]; c.rotation = [0, Math.PI / 2, 0]; }
  if (c.prefab === 'spawn.player') { c.position = [-20.2, 0.14, 34.7]; c.rotation = [0, 0, 0]; }
}
fs.writeFileSync(f, JSON.stringify(C)); console.log('placed');
