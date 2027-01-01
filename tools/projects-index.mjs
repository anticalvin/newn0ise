// Generates projects/<id>/project.n0project.json for the seed projects and projects/index.json (the registry the start sheet reads).
// Run: node tools/projects-index.mjs   (committed output; `node tools/projects-index.mjs --check` fails if it is stale)
import fs from 'node:fs';
const car = [{ cmd: 'entity.create', prefab: 'build.ramp', position: [0, 0, -14], parameters: { size: [6, 2, 10] } }, { cmd: 'entity.create', prefab: 'build.block', position: [12, 0, -8], parameters: { size: [4, 1, 4] } }, { cmd: 'entity.create', prefab: 'build.cylinder', position: [-10, 0, -6] }, { cmd: 'entity.create', prefab: 'vehicle.car', position: [0, 0, 6] }, { cmd: 'entity.create', prefab: 'spawn.player', position: [4, 0, 8], rotationDeg: [0, 200, 0] }];
import { course } from './soma-course.mjs';
const piece = (prefab,position,parameters={}) => ({cmd:'entity.create',prefab,position,parameters});
const traversal = [
  {...piece('spawn.player',[0,0,7]),rotationDeg:[0,180,0]},   // faces the stairs
  {...piece('build.stairs',[0,0,2],{width:3,length:4,height:1.2,steps:8}),rotationDeg:[0,180,0]},
  piece('build.block',[0,0,-1.5],{size:[4,1.2,3],color:'#53736c'}),
  piece('build.platform',[0,.9,-4.6],{size:[3,.3,3],travel:[0,0,-4],period:6}),
  piece('build.block',[0,0,-12],{size:[5,1.2,3.6],color:'#53736c'}),
  ...[-1,1].flatMap(side=>[
    piece('build.pillar',[side*2,1.2,-12],{size:[.34,3,.34],color:'#ec8045'}),
    piece('prop.crate',[side*4,0,2]),
  ]),
  piece('build.block',[0,4.2,-12],{size:[4.34,.32,.34],color:'#ec8045'}),
];
const SEEDS = [
  ['starter-third','Third person','third-person','blank','experimental',['physics','character'],'Editable stair course with a moving platform and an orange finish arch.',traversal],
  ['soma-03', 'SOMA / 03', 'level', 'blank', 'experimental', ['physics', 'character'], 'Moving support, contact and recovery trials.', course()],
  ['blank-level', 'Blank level', 'level', 'blank', 'ready', ['physics', 'character', 'combat', 'weapons', 'vehicle', 'rules'], 'Empty grid floor: build a level and Play it.'],
  ['coast-demo', 'Coast demo', 'third-person', 'coast', 'ready', ['physics', 'character', 'combat'], 'Sculptable island with beach props, crates, a dummy and a brawler.'],
  ['physics-sandbox', 'Physics sandbox', 'sandbox', 'physics', 'ready', ['physics'], 'Flat yard: every catalog model as a rigid body.'],
  ['proving-ground', 'Proving ground', 'sandbox', 'proving', 'ready', ['physics', 'character'], 'Test course for movement.'],
  ['shooting-range', 'Shooting range', 'fps', 'range', 'ready', ['weapons'], 'First-person range with targets.'],
  ['drone-arena', 'Drone arena', 'fps', 'arena', 'ready', ['weapons', 'ai'], 'Waves of drones. They fly straight at you: there is no pathfinding yet.'],
  ['coin-run', 'Coin run', 'platformer', 'coins', 'ready', ['physics', 'character'], 'Platforming mini game: collect the coins before time runs out.'],
  ['first-light', 'First Light', 'third-person', 'first-light', 'ready', ['character', 'combat', 'audio'], 'The full game slice.'],
  ['combat-lab', 'Combat lab', 'sandbox', 'lab', 'ready', ['character', 'combat'], 'Flat arena with the Tune panel.'],
  ['vehicle-yard', 'Vehicle yard', 'driving', 'blank', 'experimental', ['physics', 'vehicle'], 'A car, a ramp, a block and a cylinder on the grid floor. Press F to drive.', car],
];
const ah = JSON.parse(fs.readFileSync('projects/after-hours/commands.json', 'utf8'));
SEEDS.push(['after-hours', 'AFTER HOURS', 'driving', 'blank', 'experimental', ['physics', 'vehicle', 'character'], 'Fictional coastal district at night in the rain: 5,900 editable boxes as district clusters, three drivable cars. Press F near a car. Penthouse, lift, racing and phone are not wired yet.', ah]);
const sf = JSON.parse(fs.readFileSync('projects/starter-fps/commands.json', 'utf8'));
SEEDS.push(['starter-fps', 'Starter: first person', 'fps', 'blank', 'experimental', ['physics', 'combat', 'weapons', 'rules'], 'Walled range: three weapon pickups, four fighters, ammo and health, a timed mission. Starts in first person. Not rebindable yet.', sf]);
SEEDS.push(['horde', 'Horde', 'survival', 'horde', 'ready', ['weapons', 'ai', 'audio', 'combat', 'rules'], 'Round-based zombie survival in a walled yard around a house. First or third person: reload, aim down sights, buy weapons and ammo with points, rebuild the window boards, open the mystery box. Keyboard and mouse, gamepad or touch.']);
SEEDS.push(['horde-tps', 'Horde: third person', 'third-person', 'horde-tps', 'ready', ['weapons', 'ai', 'audio', 'combat'], 'Short third-person variant of Horde: over-the-shoulder camera with a shoulder swap, cover and aim-down zoom. Survive three rounds.']);
SEEDS.push(['mma', 'Marrow Street: Training Camp', 'fighting', 'mma', 'experimental', ['combat', 'input', 'animation', 'camera', 'audio', 'progression'], 'Original MMA sports game: timed cage bouts, three scored Training Camp circuits, club XP, personal bests, rematch and replay. Keyboard, gamepad or touch; remappable. Training is separate from fight purses; export the standalone game from Camp.']);
SEEDS.push(['platformer', 'Platformer', 'platformer', 'platformer', 'ready', ['physics'], 'Engine template: side-on platforming, run, jump, coins and a flag. One file on the Module API.']);
SEEDS.push(['topdown', 'Top-down arena', 'top-down', 'topdown', 'ready', ['combat'], 'Engine template: top-down arena, move and fire at waves of chasers. One file on the Module API.']);
SEEDS.push(['sandbox-builder', 'Sandbox builder', 'sandbox', 'builder', 'ready', ['rules'], 'Engine template: place and remove blocks on a grid. Edits go through the command bus and the one undo stack.']);
SEEDS.push(['voxel-world', 'Voxel world', 'sandbox', 'voxel', 'experimental', ['physics', 'rules'], 'Engine template (M2 slice): diggable, buildable SDF terrain meshed in Rust. Cut a tunnel and drive the car into it, smash walls. Edits undo.']);
const breakwater = JSON.parse(fs.readFileSync('projects/breakwater/breakwater.n0level.json','utf8'));
SEEDS.push(['breakwater','Breakwater','driving','blank','experimental',['physics','vehicle','combat','rules'],'Cross three gates in order before the harbour closes. Drive or run.',[{cmd:'level.load',doc:breakwater}]]);
const blackwater = JSON.parse(fs.readFileSync('projects/blackwater/blackwater.n0level.json','utf8'));
SEEDS.push(['blackwater','Blackwater','third-person','blank','experimental',['physics','vehicle','combat','weapons'],'The Quay Job. Scout a jewellery shop, take the diamond quietly or loudly, and get it to the boathouse.',[{cmd:'level.load',doc:blackwater}]]);
const CHECKS = { blackwater:['boots','reload'], breakwater: ['boots','gates','reload'], 'starter-fps': ['boots', 'fps.pickup', 'fps.kill', 'fps.win'], horde: ['boots', 'horde.rounds', 'horde.reload', 'horde.zombies', 'horde.points', 'horde.views', 'horde.hud'], 'horde-tps': ['boots', 'horde.views'], mma: ['boots', 'mma.sim', 'mma.input', 'mma.round'] };
const out = [], files = {};
for (const [id, name, template, route, status, systems, about, commands = []] of SEEDS) {
  const m = { format: 'n0ise.project', version: 1, name, template, startScene: { route, commands }, scenes: [], assets: [], rules: {}, tests: { checks: CHECKS[id] || ['boots'] }, seed: { status, systems, about } };
  files[`projects/${id}/project.n0project.json`] = JSON.stringify(m, null, 1) + '\n';
  out.push({ id, name, template, route, commands, status, systems, about, manifest: `projects/${id}/project.n0project.json` });
}
files['projects/index.json'] = JSON.stringify({ generated: 'node tools/projects-index.mjs', projects: out }, null, 1) + '\n';
if (process.argv.includes('--check')) { let bad = 0; for (const [p, s] of Object.entries(files)) if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { console.error('stale: ' + p); bad++; } process.exit(bad ? 1 : 0); }
for (const [p, s] of Object.entries(files)) { fs.mkdirSync(p.replace(/\/[^/]+$/, ''), { recursive: true }); fs.writeFileSync(p, s); }
console.log('wrote ' + Object.keys(files).length + ' files');
