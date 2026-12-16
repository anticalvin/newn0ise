// The demo board ("Try the demo" on the Board home): one canvas that uses every feature, laid out as nine frames.
// Pure document code (no DOM), so tests can build it. The image is passed in as an asset hash made by the app.
import { Board, emptyDoc } from './doc.js';

const INK = '#ede8df', MUTE = '#aeaaa4', DARK = '#0c0b0b';
const C = { blue: '#9fc2ff', amber: '#f0c46a', pink: '#ff9ec7', green: '#8fd6a0', violet: '#c4a8ff', red: '#ff6b5e' };
export const FW = 560, FH = 400, GAP = 90, TOP = 250;

/** smooth sample of a parametric curve as ink points with a pressure swell */
function strokePts(fn, n = 60) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = fn(t); out.push([x, y, 0.35 + 0.6 * Math.sin(Math.PI * t)]); } return out; }

export function buildDemo({ image = '' } = {}) {
  const b = new Board(emptyDoc('Board demo'));
  let n = 0; const id = p => p + (++n);
  const add = o => { b.add(o); return o.id; };
  const text = (x, y, t, o = {}) => add({ id: o.id || id('t'), type: 'text', x, y, w: 10, h: 10, r: 0, text: t, size: 28, font: 'sans', weight: 400, align: 'left', lh: 1.25, ls: 0, bg: 'none', list: 'none', stroke: INK, color: o.color || INK, fill: 'none', sw: 0, opacity: 1, ...o });
  const shape = (type, x, y, w, h, o = {}) => add({ id: o.id || id('o'), type, x, y, w, h, r: 0, stroke: 'none', fill: C.blue, sw: 0, opacity: 1, ...o });
  const sticky = (x, y, t, fill, o = {}) => add({ id: o.id || id('s'), type: 'sticky', x, y, w: 190, h: 170, r: 0, text: t, size: 22, font: 'sans', weight: 500, align: 'left', lh: 1.25, ls: 0, bg: 'none', list: 'none', stroke: DARK, color: DARK, fill, sw: 0, opacity: 1, rad: 6, ...o });
  const ink = (x, y, pts, stroke, sw, o = {}) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), flat = []; for (const p of pts) flat.push(+(p[0] - x0).toFixed(1), +(p[1] - y0).toFixed(1), +p[2].toFixed(2));
    return add({ id: id('k'), type: 'ink', x: x + x0, y: y + y0, w, h, iw: w, ih: h, pts: flat, stroke, fill: 'none', sw, opacity: 1, ...o });
  };
  const arrow = (a, c, o = {}) => add({ id: id('c'), type: 'line', x: 0, y: 0, x2: 10, y2: 10, w: 0, h: 0, stroke: INK, fill: 'none', sw: 3, arrow: true, ta: a, tb: c, opacity: 1, ...o });
  const col = i => (i % 3) * (FW + GAP), row = i => TOP + Math.floor(i / 3) * (FH + GAP + 30);
  const frame = (i, title) => add({ id: 'frame' + i, type: 'frame', x: col(i), y: row(i), w: FW, h: FH, title, stroke: '#ede8df4d', fill: '#ffffff05', sw: 1.5, rad: 18, opacity: 1 });

  text(0, 0, 'n0ise board', { id: 'title', size: 96, weight: 700, ls: -0.02 });
  text(4, 126, 'One canvas for everything you make. Hold anywhere to add.', { id: 'sub', size: 30, color: MUTE });
  for (const [i, t] of ['Text', 'Shapes and strokes', 'Connectors', 'Sticky notes', 'Pen and highlighter', 'Locks that never trap you', 'Groups and align', 'Images', 'Gestures'].entries()) frame(i, (i + 1) + '  ' + t);

  // 1 text
  let X = col(0), Y = row(0);
  text(X + 30, Y + 30, 'Editorial', { id: 'ed', font: 'serif', size: 56, weight: 700 });
  text(X + 30, Y + 100, 'Italic serif, set with air', { font: 'serif', italic: true, size: 28, lh: 1.4 });
  text(X + 30, Y + 150, 'const mono = fast;', { font: 'mono', size: 24, color: C.green });
  text(X + 30, Y + 198, 'Highlighted', { id: 'hl', size: 32, weight: 700, color: DARK, bg: C.amber });
  text(X + 30, Y + 258, 'Bullets\nNumbers\nLinks', { id: 'list', size: 24, list: 'bullet', lh: 1.45 });
  text(X + 270, Y + 262, 'n0ise.app', { id: 'lnk', size: 26, color: C.blue, link: 'https://example.com/n0ise', weight: 500 });
  text(X + 270, Y + 318, 'WIDE TRACKING', { size: 20, weight: 700, ls: 0.25, color: MUTE });
  text(X + 300, Y + 100, 'Aa', { size: 110, weight: 700, color: C.pink, align: 'left' });

  // 2 shapes
  X = col(1); Y = row(1);
  shape('rect', X + 36, Y + 50, 170, 120, { id: 'sh_rect', fill: C.blue, rad: 24 });
  shape('ellipse', X + 236, Y + 50, 150, 120, { fill: C.amber });
  shape('triangle', X + 410, Y + 50, 120, 120, { fill: C.pink });
  shape('diamond', X + 36, Y + 220, 150, 130, { stroke: C.green, fill: 'none', sw: 5, dash: 1 });
  shape('rect', X + 216, Y + 230, 150, 110, { stroke: C.violet, fill: 'none', sw: 6, dash: 2, rad: 18 });
  shape('ellipse', X + 396, Y + 220, 130, 130, { fill: C.red, opacity: 0.5, stroke: INK, sw: 3 });

  // 3 connectors
  X = col(2); Y = row(2);
  shape('rect', X + 40, Y + 60, 150, 90, { id: 'cn_a', fill: C.blue, rad: 16 });
  shape('ellipse', X + 370, Y + 70, 150, 100, { id: 'cn_b', fill: C.amber });
  shape('diamond', X + 210, Y + 215, 150, 105, { id: 'cn_c', fill: C.green });
  arrow('cn_a', 'cn_b', { id: 'cn_ab' });
  arrow('cn_b', 'cn_c', { id: 'cn_bc', curve: true, stroke: C.pink });
  arrow('cn_c', 'cn_a', { id: 'cn_ca', curve: true, dash: 1, stroke: C.violet });
  text(X + 40, Y + 352, 'Drag a shape. The arrows follow.', { size: 22, color: MUTE });

  // 4 stickies
  X = col(3); Y = row(3);
  sticky(X + 30, Y + 50, 'Hold empty canvas to add a note', C.amber, { id: 'st1', r: -0.05 });
  sticky(X + 190, Y + 150, 'Tap the text to edit it. Colours in the inspector', C.pink, { id: 'st2', r: 0.04 });
  sticky(X + 350, Y + 40, 'Notes wrap and scale with you', C.blue, { id: 'st3', r: -0.02, w: 170, h: 160 });

  // 5 pen
  X = col(4); Y = row(4);
  text(X + 60, Y + 56, 'Highlight me', { id: 'hl_text', size: 60, weight: 700 });
  ink(X, Y, strokePts(t => [64 + t * 340, 108 + Math.sin(t * 3) * 3]), C.amber, 34, { hl: true, opacity: 0.4, id: 'hl_band' });
  ink(X, Y, strokePts(t => [40 + t * 480, 250 + Math.sin(t * 12) * 34]), INK, 5, { id: 'pen_wave' });
  ink(X, Y, strokePts(t => [150 + Math.cos(t * 14) * (20 + t * 70), 320 + Math.sin(t * 14) * (14 + t * 40)], 120), C.pink, 6, { id: 'pen_spiral' });
  ink(X, Y, strokePts(t => [60 + t * 330, 150 + Math.sin(t * 20) * 5 + t * 6]), C.green, 4, { id: 'pen_under' });

  // 6 locks
  X = col(5); Y = row(5);
  sticky(X + 40, Y + 60, 'Locked. Tap the lock badge to unlock it.', C.violet, { id: 'lk_a', locked: true });
  shape('rect', X + 290, Y + 70, 210, 120, { id: 'lk_b', fill: C.green, rad: 20, locked: true });
  text(X + 40, Y + 290, 'Locked items stay selectable.\nThe menu always says Unlock.', { size: 22, color: MUTE, lh: 1.4 });

  // 7 groups and align
  X = col(6); Y = row(6);
  for (const [k, [dx, dy, w, h, c]] of [[40, 60, 70, 70, C.blue], [150, 110, 90, 60, C.amber], [270, 50, 60, 100, C.pink], [360, 130, 80, 80, C.green]].entries()) shape('rect', X + dx, Y + dy, w, h, { id: 'al' + (k + 1), fill: c, rad: 12 });
  shape('ellipse', X + 60, Y + 260, 90, 90, { id: 'gp1', fill: C.violet });
  shape('rect', X + 130, Y + 290, 130, 60, { id: 'gp2', fill: C.red, rad: 14 });
  text(X + 170, Y + 300, 'Group', { id: 'gp3', size: 30, weight: 700, color: DARK });
  b.group(['gp1', 'gp2', 'gp3']);
  text(X + 300, Y + 280, 'Select the four boxes,\nthen Arrange.', { size: 22, color: MUTE, lh: 1.4 });

  // 8 images
  X = col(7); Y = row(7);
  add({ id: 'img1', type: 'image', x: X + 50, y: Y + 60, w: 300, h: 200, r: -0.05, asset: image, stroke: INK, fill: 'none', sw: 4, opacity: 1 });
  text(X + 60, Y + 310, 'Drop, paste or add pictures.\nThey stay in the file.', { size: 22, color: MUTE, lh: 1.4 });
  shape('ellipse', X + 400, Y + 90, 100, 100, { fill: C.pink, opacity: 0.8 });

  // 9 gestures
  X = col(8); Y = row(8);
  text(X + 34, Y + 36, 'Hold empty canvas\nHold an object\nPinch\nTwo fingers\nTap a lock\nDrag a handle', { id: 'g1', size: 28, weight: 700, lh: 1.6 });
  text(X + 330, Y + 36, 'add anything\nits menu\nzoom\npan\nunlock\nscale, rotate', { id: 'g2', size: 28, color: MUTE, lh: 1.6 });

  b.commit();
  return b.toJSON();
}
