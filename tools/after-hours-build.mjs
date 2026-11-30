// Converts the AFTER HOURS package (district.json) into Core entity commands: node tools/after-hours-build.mjs <district.json>
// Boxes are binned into 24 m cells, each one district.cluster entity (so the 2000-record cap is nowhere near), shifted down 1.2 m so the ground sits at y 0.
import fs from 'node:fs';
const src = process.argv[2] || '/home/claude/ah_pkg/district.json', d = JSON.parse(fs.readFileSync(src, 'utf8')), CELL = 24, DY = -1.2, r2 = v => Math.round(v * 100) / 100;
const cells = new Map();
for (const b of d.boxes) { const k = Math.floor(b.x / CELL) + ',' + Math.floor(b.z / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
const cmds = [];
for (const [k, list] of [...cells].sort()) { const [i, j] = k.split(',').map(Number), cx = i * CELL + CELL / 2, cz = j * CELL + CELL / 2;
  const boxes = list.map(b => [r2(b.x - cx), r2(b.y + DY), r2(b.z - cz), r2(b.w), r2(b.h), r2(b.d), b.mat, b.solid ? 1 : 0]);
  cmds.push({ cmd: 'entity.create', prefab: 'district.cluster', position: [cx, 0, cz], parameters: { label: 'district ' + k, boxes: JSON.stringify(boxes) } }); }
cmds.unshift({ cmd: 'environment.set', time: d.environment.time });
for (const v of d.vehicles) cmds.push({ cmd: 'entity.create', prefab: 'vehicle.car', position: [v.x, 0, v.z], rotation: [0, v.yaw || 0, 0], parameters: { color: v.color, model: v.profile } });
cmds.push({ cmd: 'entity.create', prefab: 'spawn.player', position: [d.spawn.x, 0.1, d.spawn.z], rotation: [0, d.spawn.yaw || 0, 0] });
fs.writeFileSync('projects/after-hours/commands.json', JSON.stringify(cmds));
console.log(cmds.length + ' commands,', d.boxes.length, 'boxes');
