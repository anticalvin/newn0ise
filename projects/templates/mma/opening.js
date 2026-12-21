// The camera anchors are offsets in the live cage camera basis. Zero offset
// is the real gameplay frame, including portrait distance and arena height.
import { Direction } from '../../../src/core/direction.js';
import { SequencePlayer } from '../../../src/core/sequence.js';

export function cageOpening(duration = 2.4) {
  const d = new Direction();
  d.anchor('corner', [2.1, 1.45, 1.5]);
  d.anchor('ringside', [0, 0, 0]);
  d.shot({ id: 'ring-reveal', from: 'corner', to: 'ringside', dur: duration, fov: 36 });
  return d;
}

export function runOpening(direction, { camera, finish }) {
  const player = new SequencePlayer(direction, {
    poses: () => ({}), place() {}, begin() {}, camera, effect() {}, control() {},
    end(how) { if (how === 'done' || how === 'skipped') finish(); }
  });
  const started = player.start();
  if (!started.ok) throw new Error(started.msg);
  return player;
}
