// FIRST LIGHT as an engine module: third-person action slice with its own scene, HUD and menus. Owns input and commands while it runs.
import { defineModule } from '../../../src/core/engine/module.js';
import { createFirstLightHost } from './host.js';
import { ENCOUNTER_COMMANDS } from './encounter-ui.js';
import { LIVING_COMMANDS } from './living-ui.js';
import { WORLD_COMMANDS } from './world-ui.js';
import { ACCESS_COMMANDS } from './access-ui.js';
export default defineModule({
  name: 'first-light', routes: ['first-light'], captures: true, expose: 'firstLight', commands: { 'firstlight.state': 'FIRST LIGHT: what is happening', ...ENCOUNTER_COMMANDS, ...LIVING_COMMANDS, ...WORLD_COMMANDS, ...ACCESS_COMMANDS },
  setup: (engine, app) => createFirstLightHost(app),
  start: host => host.start(),
  exec: (host, c) => host.exec(c),
  presentation: { context: 'firstlight', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
