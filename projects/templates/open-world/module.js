// Open world as an engine module: the streamed real-world map (terrain tiles, roads, buildings, driving). The module is the open-world TEMPLATE;
// the engine only sees routes, commands and a frame hook. app.geo and app.map stay as the template's own services.
import { defineModule } from '../../../src/core/engine/module.js';
import { GeoWorld, COMMANDS } from './manager.js';
import { OverviewMap } from './map.js';
let A = null;
export default defineModule({
  name: 'open-world', routes: ['world'], expose: 'geo', commands: COMMANDS,
  setup: (engine, app) => { A = app; const geo = new GeoWorld(app); app.map = new OverviewMap(app); return geo; },
  claims: c => c.cmd.startsWith('world.') && c.cmd !== 'world.import' && c.cmd !== 'world.remove',
  exec: (geo, c, core) => geo.exec(c, core),
  start: (geo, route, o) => { if (A.worldModes) A.worldModes.stop(); return geo.open({ resume: true, ...o }).then(() => A.ui.brand()); },
  presentation: {
    context: 'geo', phase: 'input',
    update(geo, dt, ctx) { ctx.input.clearEdges(); geo.update(dt, ctx.inp, ctx.now); },
    render(geo, ctx) { ctx.render(); },
  },
});
