// Adds the city circuit to the AFTER HOURS project: 14 race gates around the block (clockwise, start line on the main street) and one logic.race. Idempotent.
// Route: along z=40 (+x) -> down x=5 (-z) -> along z=-38 (-x) -> up x=-66 (+z). Gate yaw: +x = PI/2, -z = PI, -x = -PI/2, +z = 0. node tools/after-hours-race.mjs
import fs from 'node:fs';
const f = 'projects/after-hours/commands.json', C = JSON.parse(fs.readFileSync(f, 'utf8')).filter(c => !c.race), H = Math.PI / 2;
const gates = [[-40, 40, H], [-22, 40, H], [-4, 40, H], [5, 28, Math.PI], [5, 8, Math.PI], [5, -12, Math.PI], [5, -30, Math.PI], [-8, -38, -H], [-28, -38, -H], [-48, -38, -H], [-66, -26, 0], [-66, -6, 0], [-66, 14, 0], [-66, 32, 0]];
gates.forEach(([x, z, yaw], i) => C.push({ cmd: 'entity.create', prefab: 'race.gate', position: [x, 0, z], rotation: [0, yaw, 0], parameters: { index: i, width: 14 }, race: true }));
C.push({ cmd: 'entity.create', prefab: 'logic.race', position: [-40, 0, 36], parameters: { name: 'Harbour circuit', laps: 2, countdown: 3, ai: 3, skill: 0.85, reward: 600, startRadius: 26 }, race: true });
fs.writeFileSync(f, JSON.stringify(C)); console.log('race: ' + C.filter(c => c.race).length + ' entities');
