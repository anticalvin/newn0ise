// node tools/test-project.mjs <project-id>   Runs the gameplay checks for one seed project in headless Chrome (the Core smoke harness).
import { spawnSync } from 'node:child_process';
const id = process.argv[2]; const PREFIX = { 'starter-third':'starter-third:', breakwater: 'breakwater:', 'soma-03': 'soma-03:', 'starter-fps': 'starter-fps:', 'proving-ground': 'unified: proving-ground:', horde: 'horde:', 'horde-tps': 'horde:', mma: 'mma:' };
if (!PREFIX[id]) { console.error('No gameplay checks for "' + id + '" yet. Projects with checks: ' + Object.keys(PREFIX).join(', ')); process.exit(2); }
process.exit(spawnSync('node', ['tools/core-smoke.mjs', PREFIX[id]], { stdio: 'inherit' }).status ?? 1);
