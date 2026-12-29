/* Studio as a view: any layer can be moved, turned, sized or faded by a wire, on top of its own animation (StudioAnim.pose asks n0pose) */
import {plug, mix} from './plug.js';
const KINDS = [['o', 'opacity', 0, 1], ['s', 'size', .4, 1.6], ['r', 'turn', -180, 180], ['x', 'across', -.3, .3], ['y', 'up and down', .3, -.3]];
const start = () => {
  const D = window.__studioDoc; if (!D || !window.n0iseStudio) return setTimeout(start, 200); let held = {};
  const targets = () => D.doc.layers.filter(l => !['background', 'group', 'adjustment'].includes(l.type)).flatMap(l => KINDS.map(([k, label, min, max]) => ({k: l.id + '.' + k, label: (l.name || l.type) + ': ' + label, min, max})));
  window.n0pose = (l, size) => { const v = held[l.id]; return v ? {x: v.x * size, y: v.y * size, s: v.s, r: v.r, o: v.o} : null; };
  const again = () => window.n0iseMotion?.redraw ? window.n0iseMotion.redraw() : D.redraw();
  const P = plug('studio', {targets, drive(v) { held = {}; for (const [key, n] of Object.entries(v)) { const i = key.lastIndexOf('.'), id = key.slice(0, i), K = KINDS.find(q => q[0] === key.slice(i + 1)); if (K) (held[id] ||= {x: 0, y: 0, s: 1, r: 0, o: 1})[K[0]] = mix({min: K[2], max: K[3]}, n); } again(); }, stop() { held = {}; again(); },
    undo: () => document.getElementById('undo').click(), redo: () => document.getElementById('redo').click(), save: () => window.n0iseStudio.project(), load: p => window.n0iseStudio.open(p), picture: () => document.getElementById('preview'),
    async starter() { document.getElementById('launchClose')?.click(); await window.n0iseStudio.exec([{tool: 'canvas.resize', args: {width: 1080, height: 1080}}]); await window.n0iseStudio.exec([{tool: 'text.add', args: {text: 'LOUD', fontSize: 360, fontWeight: 800, x: 540, y: 540}}]); }});
  window.n0wire = P;
};
start();
