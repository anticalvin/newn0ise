// Neon pylons and blade signs along the main street pavement (z = 33.6, facing the road) and the side avenue. Idempotent: node tools/after-hours-neon.mjs
import fs from 'node:fs';
const f = 'projects/after-hours/commands.json', C = JSON.parse(fs.readFileSync(f, 'utf8')).filter(c => !c.neon);
const signs = [['DINER', '#ff3d8b', -52, 33.9, 0, 'pylon'], ['MOTEL', '#2fd3ff', -8, 33.9, 0, 'pylon'], ['NOODLES', '#ffb347', 22, 33.9, 0, 'pylon'], ['KARAOKE', '#a77bff', -36, 46.0, Math.PI, 'pylon'], ['PHARMACY', '#5dff9d', 12, 46.0, Math.PI, 'pylon'], ['HOTEL', '#2fd3ff', 1.0, 10, -Math.PI / 2, 'blade'], ['BAR', '#ff3d8b', 9.2, -14, Math.PI / 2, 'blade']];
for (const [text, color, x, z, yaw, style] of signs) C.push({ cmd: 'entity.create', prefab: 'district.neon', position: [x, 0.13, z], rotation: [0, yaw, 0], parameters: { text, color, glow: 2.8, style, width: style === 'blade' ? 0.9 : 2.6, height: style === 'blade' ? 1.9 : 0.95 }, neon: true });
fs.writeFileSync(f, JSON.stringify(C)); console.log('neon: ' + C.filter(c => c.neon).length + ' signs');
