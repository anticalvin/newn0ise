// FIRST LIGHT as an engine module: third-person action slice with its own scene, HUD and menus. Owns input and commands while it runs.
import { defineModule } from '../../../src/core/engine/module.js';
import { createFirstLightHost } from './host.js';
export default defineModule({
  name: 'first-light', routes: ['first-light'], captures: true, expose: 'firstLight',
  setup: (engine, app) => createFirstLightHost(app),
  start: host => host.start(),
  exec: (host, c) => host.exec(c),
  frame: { phase: 'pre', run: (host, dt) => { host.update(dt); return true; } },
});
