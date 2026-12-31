// Shapes laid exactly on a car's curved skin: big wrap-round lamps, bumpers, stripes, ribbons, lettering and barred windows.
// Everything is a thin patch that asks the skin where it is (`on.side(y, z)`, `on.nose(x, y)`, `on.tail(x, y)`, `on.top(x, z)`), so it follows the panel, swings with its door and costs a few triangles.
// put(triangles as a flat array, colour or null for paint, role): roles are the same as in carmodern.js fittings: 'door', 'mirror' or ''.
const lerp = (a, b, t) => a + (b - a) * t, BLACK = 0x15171a, DARK = 0x24282b, LAMP = 0xf1f3ea, RED = 0xb3241b, SILVER = 0xb9bdbb, AMBER = 0xe08a24, GLASS = 0x1a242c, BLUE = 0x1f4fa8, YELLOW = 0xf0c22e;
/** how to ask the skin. ring(z): half cross-section from sill to roof centre; hl: half length */
export function surface(ring, hl) {
  const inside = (z, x, y) => { const r = ring(z), last = r.at(-1), poly = [[0, r[0][1]], ...r.map(q => [q[0], q[1]])]; if (y > last[1]) return false; let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) hit = !hit; return hit; };
  const bow = (z, x) => { const r = ring(z), w = Math.max(...r.map(q => q[0])); return r[2][2] - z === 0 ? 0 : (r[2][2] - z) * (x / (r[2][0] || w)) ** 2; };
  const end = d => (x, y) => { x = Math.min(Math.abs(x), 5); y = Math.max(y, ring(d * hl)[0][1] + .01); let a = hl, step = .05; for (let k = 0; k < 3; k++) { while (a > hl - 1.7 && !inside(d * a, x, y)) a -= step; a += k < 2 ? step : 0; if (k < 2) { step /= 7; a = Math.min(hl, a); } } return d * a + bow(d * a, x); };
  return { belt: z => ring(z)[4][1], nose: end(1), tail: end(-1), side(y, z) { const r = ring(z); for (let i = 1; i < r.length; i++) if (y <= r[i][1] && y >= r[i - 1][1]) return lerp(r[i - 1][0], r[i][0], (y - r[i - 1][1]) / (r[i][1] - r[i - 1][1] || 1)); return y < r[0][1] ? r[0][0] : 0; }, top(x, z) { const r = ring(z); x = Math.abs(x); for (let i = r.length - 1; i > 0; i--) if (x >= r[i][0] && x <= r[i - 1][0]) return lerp(r[i][1], r[i - 1][1], (x - r[i][0]) / (r[i - 1][0] - r[i][0] || 1)); return r.at(-1)[1]; } };
}
/* a grid of points turned into triangles that face `out` */
function sheet(P, out) { const t = [], tri = (a, b, c) => { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? t.push(...a, ...b, ...c) : t.push(...a, ...c, ...b); }; for (let j = 1; j < P.length; j++) for (let i = 1; i < P[0].length; i++) { tri(P[j - 1][i - 1], P[j][i - 1], P[j - 1][i]); tri(P[j - 1][i], P[j][i - 1], P[j][i]); } return t; }
/** tools for one car */
export function pens(on, put, door) {
  const OUT = .007;
  /* on a flank: from z0 (front) to z1 (back), lower and upper edge as functions of 0..1; cut at the front door so its piece swings */
  const flank = (s, z0, z1, lo, hi, hex, { n = 1, m = 1, lift = 0 } = {}) => { const cuts = [z0, ...[door.z1, door.z0].filter(z => z < z0 && z > z1), z1]; for (let c = 1; c < cuts.length; c++) { const a = cuts[c - 1], b = cuts[c], k = Math.max(1, Math.round(n * (a - b) / (z0 - z1))), P = []; for (let j = 0; j <= m; j++) P.push(Array.from({ length: k + 1 }, (_, i) => { const z = lerp(a, b, i / k), t = (z0 - z) / (z0 - z1), y = lerp(lo(t, z), hi(t, z), j / m); return [s * (on.side(y, z) + OUT + lift), y, z]; })); const mid = (a + b) / 2; put(sheet(P, [s, 0, 0]), hex, mid < door.z1 && mid > door.z0 ? 'door' : ''); } };
  /* on the nose (d = 1) or tail (d = -1): between two x edges, lower and upper edge as functions of 0..1 across */
  const face = (d, x0, x1, lo, hi, hex, { n = 1, m = 1, lift = 0 } = {}) => { const optical = hex === LAMP || hex === RED, P = []; if(optical){n=Math.max(3,n);m=Math.max(3,m);}for (let j = 0; j <= m; j++) P.push(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, v=j/m,x = lerp(x0, x1, t), y = lerp(lo(t), hi(t), v),base=(d > 0 ? on.nose : on.tail)(x,y),crown=optical?.008*Math.sin(Math.PI*t)*Math.sin(Math.PI*v):0;return [x,y,base+d*(OUT+lift+crown)];})); const mesh=sheet(P,[0,.25,d]);if(optical){const edges=[P[0],P[m],P.map(row=>row[0]),P.map(row=>row[n])];for(const edge of edges){const back=edge.map(([x,y,z])=>[x,y,z-d*.008]);mesh.push(...sheet([edge,back],[0,.1,d]));}}put(mesh,hex,''); };
  /* on bonnet or roof */
  const lid = (x0, x1, z0, z1, hex, { n = 1, m = 1, lift = 0 } = {}) => { const P = []; for (let j = 0; j <= m; j++) P.push(Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, j / m); return [x, on.top(x, z) + OUT + lift, z]; })); put(sheet(P, [0, 1, 0]), hex, ''); };
  return { flank, face, lid };
}
/* block capitals as strokes in a 1-high, .62-wide cell: [x0, x1, y0, y1] */
const T = .19, V = (x, a = 0, b = 1) => [x, x + T, a, b], Hz = (y, a = 0, b = .62) => [a, b, y, y + T], GLYPH = { P: [V(0), Hz(1 - T, T), Hz(.42, T), V(.62 - T, .42 + T, 1 - T)], O: [V(0), V(.62 - T), Hz(0, T, .62 - T), Hz(1 - T, T, .62 - T)], L: [V(0), Hz(0, T)], I: [V(.215)], C: [V(0), Hz(0, T), Hz(1 - T, T)], E: [V(0), Hz(0, T), Hz(1 - T, T), Hz(.405, T, .52)] };
/** strokes of a word laid out left to right from 0: [x0, x1, y0, y1] in units of the letter height, and the word's length */
export function letters(word) { const out = []; let x = 0; for (const c of word) { for (const [a, b, d, e] of GLYPH[c] || []) out.push([x + a, x + b, d, e]); x += c === 'I' ? .66 : .8; } return { strokes: out, w: x - .18 }; }

/* the minibus taxi of every South African road: white, high-roofed, a black wrap-round bumper, big silver lamps, a yellow line and a ribbon in the colours of the flag */
const RIBBON = [[0xd8392f, .19], [0xf1b931, .115], [0x1d8a4d, .05], [0xf1b931, -.02], [0x2452b8, -.085], [0x16191d, -.15]];
export function taxi(p, on, put, door) {
  const { flank, face } = pens(on, put, door), hl = p.L / 2, k = v => () => v, R = p.wr + .05;
  face(1, -.9, .9, k(.3), k(.665), BLACK, { n: 20, m: 3, lift: .022 }); for (const y of [.405, .46, .515]) face(1, -.5, .5, k(y), k(y + .018), SILVER, { n: 6, lift: .03 }); face(1, -.6, .6, k(.375), k(.39), DARK, { n: 6, lift: .031 });
  face(1, -.47, .47, t => .75 - .02 * Math.sin(t * 3.14), t => .855, BLACK, { n: 8, lift: .004 }); face(1, -.46, .46, k(.785), k(.812), SILVER, { n: 8, lift: .014 }); face(1, -.44, .44, k(.69), k(.725), SILVER, { n: 8, lift: .006 });
  for (const s of [-1, 1]) {
    const X = (a, b) => [s * a, s * b];
    face(1, ...X(.455, .875), t => .69 + .03 * t, t => .895 + .075 * t, DARK, { n: 6, m: 2, lift: .004 }); face(1, ...X(.475, .85), t => .712 + .03 * t, t => .872 + .072 * t, LAMP, { n: 6, m: 2, lift: .012 });
    for (const x of [.55, .69]) face(1, ...X(x, x + .012), t => .735, t => .88, SILVER, { lift: .018 }); face(1, ...X(.82, .872), t => .745, t => .93, AMBER, { n: 2, lift: .018 });
    face(1, ...X(.6, .74), k(.545), k(.62), DARK, { n: 2, lift: .028 }); face(1, ...X(.635, .705), k(.56), k(.605), LAMP, { lift: .034 });   // fog lamps
    flank(s, hl - .06, p.wb / 2 + R + .02, k(.3), k(.665), BLACK, { n: 9, m: 3, lift: .016 }); flank(s, -p.wb / 2 - R - .02, -hl + .04, k(.3), k(.6), BLACK, { n: 7, m: 3, lift: .016 });
    { const y = (t, z) => Math.min(1.055, on.belt(z) - .055); flank(s, hl - .5, -hl + .3, y, (t, z) => y(t, z) + .034, YELLOW, { n: 18, lift: .003 }); } flank(s, .3 * hl, -hl + .16, k(1.2), k(1.212), BLACK, { n: 8 });
    // the ribbon: six strands that cross once and run out to a point
    const z0 = p.wb / 2 - R - .03, z1 = -p.wb / 2 + .12, mid = t => .775 + .15 * t + .035 * Math.sin(t * 5.6), off = (o, t) => o * Math.cos(t * 2.9) * (1 - .42 * t) * .8, w = t => .031 * (1 - t) ** .8 + .003;
    RIBBON.forEach(([hex, o], i) => flank(s, z0, z1, t => mid(t) + off(o, t) - w(t), t => mid(t) + off(o, t) + w(t), hex, { n: 18, lift: .001 * i }));
    face(-1, ...X(.765, .9), k(.76), k(1.22), DARK, { n: 7, m: 4, lift: .012 }); face(-1, ...X(.775, .892), k(.775), k(1.205), RED, { n: 7, m: 4, lift: .02 }); face(-1, ...X(.78, .885), k(.9), k(.97), 0xe3e1d2, { n: 6, lift: .026 });
    flank(s, .06, -hl + .3, k(1.98), k(1.995), DARK, { n: 6 });   // rain gutter under the raised roof
  }
  face(-1, -.9, .9, k(.3), k(.6), BLACK, { n: 16, m: 3, lift: .022 }); face(-1, -.3, .3, k(.86), k(.9), SILVER, { n: 4, lift: .01 }); face(-1, -.7, .7, k(.67), k(.675), BLACK, { n: 6 });
}
/* the police double-cab: raised canopy with barred windows, blue and yellow bands, plain POLICE lettering and an invented shield. No official badge. */
export function policeVan(p, on, put, door, canopy) {
  const { flank, face, lid } = pens(on, put, door), hl = p.L / 2, k = v => () => v, R = p.wr + .05, WORD = letters('POLICE'), c0 = canopy * hl;
  const write = (s, zc, y, h, hex) => { const L = WORD.w * h; for (const [a, b, d, e] of WORD.strokes) { const A = zc - s * (a * h - L / 2) , B = zc - s * (b * h - L / 2); flank(s, Math.max(A, B), Math.min(A, B), k(y + d * h), k(y + e * h), hex, { lift: .004 }); } };
  const back = (y, h, hex) => { const L = WORD.w * h; for (const [a, b, d, e] of WORD.strokes) face(-1, L / 2 - a * h, L / 2 - b * h, k(y + d * h), k(y + e * h), hex, { lift: .012 }); };
  for (const s of [-1, 1]) {
    { const y = (t, z) => Math.min(.885, on.belt(z) - .165), up = a => (t, z) => y(t, z) + a; flank(s, hl - .34, -hl + .24, y, up(.1), BLUE, { n: 22 }); flank(s, hl - .34, -hl + .24, up(.11), up(.138), YELLOW, { n: 22 }); } flank(s, c0 - .05, -hl + .2, k(1.12), k(1.19), BLUE, { n: 5 }); flank(s, c0 - .05, -hl + .2, k(1.2), k(1.22), YELLOW, { n: 5 });
    write(s, .02, .575, .225, BLUE); const q = s > 0 ? -.77 : .86, sh = (r, hex, l) => flank(s, q + r, q - r, t => .7 - r * 1.15 * (1 - Math.abs(2 * t - 1)), t => .7 + r * (.85 + .15 * (1 - Math.abs(2 * t - 1))), hex, { n: 6, lift: l }); sh(.095, YELLOW, .003); sh(.072, BLUE, .006); sh(.026, YELLOW, .009);
    const a = c0 - .2, b = -hl + .2; flank(s, a, b, k(1.32), k(1.72), DARK, { n: 2, lift: .004 }); flank(s, a - .04, b + .04, k(1.355), k(1.685), GLASS, { n: 2, lift: .008 }); for (const y of [1.45, 1.57]) flank(s, a, b, k(y), k(y + .02), DARK, { n: 2, lift: .03 }); for (let i = 1; i < 8; i++) { const z = lerp(a, b, i / 8); flank(s, z + .009, z - .009, k(1.32), k(1.72), DARK, { lift: .034 }); }
    write(s, (a + b) / 2, 1.76, .1, BLUE);
    face(1, s * .42, s * .84, t => .73, t => .905 + .015 * t, DARK, { n: 5, m: 2, lift: .004 }); face(1, s * .44, s * .82, t => .748, t => .888 + .015 * t, LAMP, { n: 5, m: 2, lift: .012 }); face(1, s * .765, s * .825, k(.755), k(.89), AMBER, { n: 2, lift: .018 });
    face(-1, s * .75, s * .885, k(.68), k(1.08), DARK, { n: 7, m: 3, lift: .012 }); face(-1, s * .76, s * .878, k(.76), k(1.065), RED, { n: 7, m: 3, lift: .018 }); face(-1, s * .76, s * .878, k(.695), k(.75), 0xe3e1d2, { n: 7, lift: .018 });
  }
  face(1, -.42, .42, k(.735), k(.9), BLACK, { n: 6, m: 2, lift: .004 }); for (const y of [.765, .81, .855]) face(1, -.4, .4, k(y), k(y + .014), SILVER, { n: 6, lift: .012 }); face(1, -.88, .88, k(.4), k(.65), null, { n: 18, m: 3, lift: .03 }); face(1, -.88, .88, k(.57), k(.605), BLUE, { n: 18, lift: .036 }); face(1, -.55, .55, k(.44), k(.5), BLACK, { n: 8, lift: .036 });
  { const h = .2, L = WORD.w * h, z = hl * .64; for (const [a, b, d, e] of WORD.strokes) lid(a * h - L / 2, b * h - L / 2, z - d * h, z - e * h, BLUE, { lift: .004 }); }
  face(-1, -.42, .42, k(1.3), k(1.66), DARK, { n: 4, lift: .004 }); face(-1, -.38, .38, k(1.335), k(1.625), GLASS, { n: 4, lift: .009 }); for (let i = 1; i < 9; i++) { const x = lerp(-.42, .42, i / 9); face(-1, x - .008, x + .008, k(1.3), k(1.66), SILVER, { lift: .024 }); } face(-1, -.42, .42, k(1.47), k(1.49), SILVER, { n: 4, lift: .022 });
  face(-1, -.72, .72, k(.885), k(1.08), BLUE, { n: 6 }); face(-1, -.72, .72, k(1.09), k(1.12), YELLOW, { n: 6 }); back(.91, .145, 0xf4f4ee); face(-1, -.006, .006, k(1.13), k(1.95), BLACK, { lift: .002 }); face(-1, -.88, .88, k(.36), k(.5), BLACK, { n: 16, m: 2, lift: .025 });
}
