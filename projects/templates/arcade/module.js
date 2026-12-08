// Arcade as an engine module: three tiny rule sets (range, arena, coins) that run on the engine's own pieces. They keep the editor mode, so a shipped player stays in play.
import { defineModule } from '../../../src/core/engine/module.js';
import { createGame } from './game.js';
export default defineModule({
  name: 'arcade', routes: ['range', 'arena', 'coins'], keepsMode: true, expose: 'game',
  setup: (engine, app) => createGame(app),
  start: (game, route) => game.start(route),
  tick: (game, dt) => game.update(dt),
});
