// MMA as an engine module: one cage, two fighters, one round. Owns input while running; mma.* commands work any time (mma.start boots it).
import { defineModule } from '../../../src/core/engine/module.js';
import { createMmaHost } from './host.js';
export default defineModule({
  name: 'mma', routes: ['mma'], prefix: 'mma.', captures: true, expose: 'mma',
  commands: { 'mma.opening': '{seconds?:0.4–8, skip?:true} play the ringside camera beat before the bell, or skip it.', 'mma.start': '{level?:"easy"|"normal"|"hard", round?:seconds, seed?, muted?, quality?} start the round.', 'mma.training': 'choose a timed circuit (precision, defense or conditioning); omit drill for normal bout.', 'mma.export': 'export the standalone Training Camp player HTML (no save transfer).', 'mma.camp': 'persisted training XP, bests and completed circuits.', 'mma.state': 'fight snapshot: tick, fighters, stats, camera, latency.', 'mma.tune': '{path:"T.buffer"|"moves.jab.dmg", value}', 'mma.bind': '{action, key} remap a keyboard control.', 'mma.rematch': 'new round, new seed.', 'mma.replay': 'replay the last round through the same simulation.' },
  setup: (engine, app) => createMmaHost(app),
  start: (host, route, opts) => host.start(opts || {}),
  exec: (host, c) => host.exec(c),
  tick: (host, dt) => host.tickTown(dt),
  presentation: { context: 'mma', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
