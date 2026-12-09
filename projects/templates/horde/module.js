// Horde as an engine module: round-based FPS/TPS survival. Owns input while running; horde.* commands work any time (horde.start boots it).
import { defineModule } from '../../../src/core/engine/module.js';
import { createHordeHost } from './host.js';
export default defineModule({
  name: 'horde', routes: ['horde', 'horde-tps'], prefix: 'horde.', captures: true, expose: 'horde',
  setup: (engine, app) => createHordeHost(app),
  start: (host, route) => host.start(route),
  exec: (host, c) => host.exec(c),
  presentation: { context: 'horde', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
