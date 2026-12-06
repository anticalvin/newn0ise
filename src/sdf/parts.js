/* Ready-made parts and repetition for SDF recipes: the quick way to hyper-detail.
   A part is a node you can drop anywhere in a tree:   {part:"bolt", r:0.012, pos:[0.1,0.5,0], rot:[90,0,0], name:"bolt 1", mat:1}
   Everything except the transform keys (pos, rot, scale, mirror, name, mat, hidden, shell, twist, bend, noise) is a parameter of the part.
   A repeat copies any node: {repeat:{n:8, offset:[0.05,0,0]}, of:{part:"rivet"}}            in a line
                             {repeat:{n:12, around:"y", radius:0.3}, of:{part:"bolt"}}      around an axis (copies face outward)
   Parts and repeats are expanded when a recipe is normalized, so the mesher, the preview and the colliders all see plain primitives.
   Parts stand on the origin and grow along +y. Sizes are metres. Real objects have no razor edges, so edges are rounded by default. */

const D = (v, d) => (v == null || !Number.isFinite(+v) ? d : +v);
const U = (name, children, k = 0, extra) => ({ t: 'union', k, name, children, ...extra });
const S = (name, children, k = 0) => ({ t: 'subtract', k, name, children });
const I = (children, k = 0) => ({ t: 'intersect', k, children });
const P = (t, o) => ({ t, ...o });

/* the part library: id -> {doc, params:{name:[default, meaning]}, make(p) -> node} */
export const PARTS = {
  bolt: {
    doc: 'Hex or round bolt head with washer and shank, head up.', params: { r: [0.012, 'head radius'], h: [0.008, 'head height'], head: ['hex', 'hex | round'], shank: [0.02, 'length below the washer'], washer: [true, 'washer under the head'] },
    make: p => {
      const r = D(p.r, 0.012), h = D(p.h, 0.008), wh = h * 0.22, kids = [P('cylinder', { r: r * 0.55, h: D(p.shank, 0.02), pos: [0, -D(p.shank, 0.02) / 2, 0], name: 'shank' })];
      if (p.washer !== false) kids.push(P('cylinder', { r: r * 1.45, h: wh, pos: [0, wh / 2, 0], name: 'washer' }));
      const y0 = p.washer !== false ? wh : 0;
      let head = p.head === 'round' ? I([P('cylinder', { r: r * 1.25, h: h, pos: [0, y0 + h / 2, 0] }), P('sphere', { r: r * 1.9, pos: [0, y0 + h - r * 1.9 + h * 0.55, 0] })]) : { t: 'intersect', k: 0, pos: [0, y0 + h / 2, 0], children: [0, 60, 120].map(a => P('roundbox', { size: [r * 1.7, h, r * 7], r: h * 0.18, rot: [0, a, 0] })) };
      head.name = 'head';
      const cut = p.head === 'round' ? P('box', { size: [r * 2.4, h * 0.3, r * 0.28], pos: [0, y0 + h, 0] }) : P('cylinder', { r: r * 0.5, h: h * 0.5, pos: [0, y0 + h, 0] });
      kids.push(S('head', [head, cut]));
      return U('bolt', kids, r * 0.08);
    }
  },
  screw: { doc: 'Round-head cross screw, flush-mount style.', params: { r: [0.008, 'head radius'] }, make: p => { const r = D(p.r, 0.008); return U('screw', [S('head', [I([P('cylinder', { r, h: r * 0.7, pos: [0, r * 0.35, 0] }), P('sphere', { r: r * 1.6, pos: [0, r * 0.7 - r * 1.6 + r * 0.45, 0] })]), P('box', { size: [r * 1.5, r * 0.5, r * 0.2], pos: [0, r * 0.7, 0] }), P('box', { size: [r * 0.2, r * 0.5, r * 1.5], pos: [0, r * 0.7, 0] })]), P('cylinder', { r: r * 0.4, h: r * 2, pos: [0, -r, 0] })], r * 0.05); } },
  rivet: { doc: 'Domed rivet head.', params: { r: [0.006, 'radius'] }, make: p => { const r = D(p.r, 0.006); return I([P('sphere', { r: r * 1.15, pos: [0, 0, 0], name: 'rivet' }), P('box', { size: [r * 4, r * 2, r * 4], pos: [0, r, 0] })]); } },
  knob: {
    doc: 'Control knob with grip ridges and a pointer line.', params: { r: [0.02, 'radius'], h: [0.025, 'height'], ridges: [16, 'grip ridges (0 for smooth)'] },
    make: p => { const r = D(p.r, 0.02), h = D(p.h, 0.025), n = Math.max(0, Math.round(D(p.ridges, 16))); const body = P('roundbox', { size: [r * 2, h, r * 2], r: Math.min(r * 0.9, h * 0.35), name: 'cap', pos: [0, h / 2, 0] }); const body2 = P('cylinder', { r, h, pos: [0, h / 2, 0] });
      const cuts = n ? { repeat: { n, around: 'y', radius: r * 1.02 }, of: P('cylinder', { r: r * 0.07, h: h * 1.2, pos: [0, h / 2, 0] }) } : null;
      const line = P('box', { size: [r * 0.12, h * 0.1, r * 0.8], pos: [0, h, -r * 0.45] });
      return U('knob', [S('knob body', [I([body, body2], 0), ...(cuts ? [cuts] : []), line]), P('cylinder', { r: r * 0.25, h: h * 0.3, pos: [0, -h * 0.1, 0] })], 0); }
  },
  button: { doc: 'Round push button in a bezel.', params: { r: [0.012, 'radius'], h: [0.006, 'height above the surface'] }, make: p => { const r = D(p.r, 0.012), h = D(p.h, 0.006); return U('button', [P('cylinder', { r: r * 1.35, h: h * 0.5, pos: [0, h * 0.25, 0], name: 'bezel' }), P('roundbox', { size: [r * 2, h, r * 2], r: h * 0.45, pos: [0, h * 0.7, 0], name: 'cap' })], h * 0.1); } },
  handle: { doc: 'Bar handle on two standoff posts, lying along x.', params: { len: [0.18, 'bar length'], r: [0.009, 'bar radius'], out: [0.03, 'how far it stands off'] }, make: p => { const len = D(p.len, 0.18), r = D(p.r, 0.009), out = D(p.out, 0.03); return U('handle', [P('capsule', { h: len * 0.8, r, rot: [0, 0, 90], pos: [0, out, 0], name: 'bar' }), P('cylinder', { r: r * 1.1, h: out, pos: [len * 0.4, out / 2, 0], mirror: 'x', name: 'post' }), P('cylinder', { r: r * 1.6, h: r * 0.5, pos: [len * 0.4, r * 0.25, 0], mirror: 'x', name: 'rosette' })], r * 0.4); } },
  hinge: { doc: 'Butt hinge with two leaves, barrel and pin.', params: { w: [0.04, 'leaf width'], h: [0.07, 'height'], t: [0.003, 'leaf thickness'] }, make: p => { const w = D(p.w, 0.04), h = D(p.h, 0.07), t = D(p.t, 0.003), br = t * 1.9; return U('hinge', [P('roundbox', { size: [w, h, t], r: t * 0.4, pos: [-w / 2 - br * 0.5, h / 2, 0], name: 'leaf a' }), P('roundbox', { size: [w, h, t], r: t * 0.4, pos: [w / 2 + br * 0.5, h / 2, 0], name: 'leaf b' }), P('cylinder', { r: br, h: h * 1.02, pos: [0, h / 2, 0], name: 'barrel' }), P('cylinder', { r: br * 0.45, h: h * 1.08, pos: [0, h / 2, 0], name: 'pin' })], t * 0.2); } },
  gear: {
    doc: 'Spur gear with teeth, hub hole and lightening holes, axis +y.', params: { r: [0.06, 'pitch radius'], h: [0.015, 'thickness'], teeth: [14, 'number of teeth'], depth: [0.01, 'tooth height'], hole: [0.012, 'centre hole radius'] },
    make: p => { const r = D(p.r, 0.06), h = D(p.h, 0.015), n = Math.max(6, Math.round(D(p.teeth, 14))), td = D(p.depth, 0.01), tw = (2 * Math.PI * r) / n * 0.46;
      return S('gear', [U('gear body', [P('cylinder', { r, h, pos: [0, h / 2, 0] }), { repeat: { n, around: 'y', radius: r }, of: P('roundbox', { size: [tw, h, td * 1.6], r: Math.min(tw, td) * 0.3, pos: [0, h / 2, 0] }) }], 0), P('cylinder', { r: D(p.hole, 0.012), h: h * 2, pos: [0, h / 2, 0] }), { repeat: { n: 5, around: 'y', radius: r * 0.55 }, of: P('cylinder', { r: r * 0.13, h: h * 2, pos: [0, h / 2, 0] }) }]); }
  },
  pipe: { doc: 'Straight tube with flanges, along y.', params: { len: [0.3, 'length'], r: [0.02, 'outer radius'], wall: [0.004, 'wall thickness'], flange: [true, 'flanged ends'] }, make: p => { const len = D(p.len, 0.3), r = D(p.r, 0.02), w = D(p.wall, 0.004); const fl = p.flange !== false ? [P('cylinder', { r: r * 1.5, h: r * 0.45, pos: [0, r * 0.225, 0] }), P('cylinder', { r: r * 1.5, h: r * 0.45, pos: [0, len - r * 0.225, 0] })] : []; return S('pipe', [U('pipe outer', [P('cylinder', { r, h: len, pos: [0, len / 2, 0] }), ...fl], r * 0.1), P('cylinder', { r: Math.max(0.0005, r - w), h: len * 1.1, pos: [0, len / 2, 0] })]); } },
  elbow: { doc: 'Quarter-turn pipe bend in the xy plane, from the origin along +y turning to +x.', params: { R: [0.08, 'bend radius'], r: [0.02, 'tube radius'], wall: [0.004, 'wall'] }, make: p => { const R = D(p.R, 0.08), r = D(p.r, 0.02), w = D(p.wall, 0.004); return S('elbow', [I([P('torus', { R, r, rot: [90, 0, 0], pos: [R, 0, 0] }), P('box', { size: [R + r * 2, R + r * 2, r * 4], pos: [R / 2, R / 2, 0] })]), P('torus', { R, r: Math.max(0.0005, r - w), rot: [90, 0, 0], pos: [R, 0, 0] })]); } },
  frustum: { doc: 'Cone cut flat: radius r1 at the bottom, r2 at the top.', params: { r1: [0.1, 'bottom radius'], r2: [0.06, 'top radius'], h: [0.2, 'height'] }, make: p => { const r1 = D(p.r1, 0.1), r2 = Math.min(D(p.r2, 0.06), r1 * 0.995), h = D(p.h, 0.2), Hc = h * r1 / (r1 - r2); return I([P('cone', { r: r1, h: Hc, pos: [0, Hc / 2, 0] }), P('cylinder', { r: r1 * 2, h, pos: [0, h / 2, 0] })]); } },
  lampshade: { doc: 'Open lampshade (a hollow frustum open at both ends).', params: { r1: [0.14, 'bottom radius'], r2: [0.07, 'top radius'], h: [0.2, 'height'], wall: [0.004, 'wall'] }, make: p => { const r1 = D(p.r1, 0.14), r2 = Math.min(D(p.r2, 0.07), r1 * 0.995), h = D(p.h, 0.2), w = D(p.wall, 0.004), f = (a, b, hh, y) => { const Hc = hh * a / (a - b); return { t: 'intersect', k: 0, pos: [0, y, 0], children: [P('cone', { r: a, h: Hc, pos: [0, Hc / 2, 0] }), P('cylinder', { r: a * 2, h: hh, pos: [0, hh / 2, 0] })] }; }; const slope = (r1 - r2) / h; return S('lampshade', [f(r1, r2, h, 0), f(r1 - w + slope * h * 0.05, r2 - w - slope * h * 0.05, h * 1.1, -h * 0.05)]); } },
  mug: { doc: 'Mug with handle, axis +y.', params: { r: [0.04, 'radius'], h: [0.095, 'height'], wall: [0.004, 'wall thickness'] }, make: p => { const r = D(p.r, 0.04), h = D(p.h, 0.095), w = D(p.wall, 0.004); return U('mug', [S('cup', [P('roundbox', { size: [r * 2, h, r * 2], r: r * 0.95, pos: [0, h / 2, 0] }), P('roundbox', { size: [(r - w) * 2, h, (r - w) * 2], r: (r - w) * 0.9, pos: [0, h / 2 + w * 1.5, 0] })], 0.002), S('handle', [P('torus', { R: h * 0.26, r: w * 1.1, rot: [0, 0, 0], pos: [r + h * 0.1, h * 0.52, 0], scale: [1, 1.15, 1] }), P('box', { size: [r * 1.8, h, r * 1.8], pos: [0, h / 2, 0] })])], 0.003); } },
  bottle: { doc: 'Bottle with shoulder, neck and cap.', params: { r: [0.035, 'body radius'], h: [0.22, 'body height'], neck: [0.06, 'neck length'] }, make: p => { const r = D(p.r, 0.035), h = D(p.h, 0.22), nk = D(p.neck, 0.06); return U('bottle', [P('roundbox', { size: [r * 2, h, r * 2], r: r * 0.9, pos: [0, h / 2, 0], name: 'body' }), P('cylinder', { r: r * 0.36, h: nk, pos: [0, h + nk * 0.4, 0], name: 'neck' }), P('roundbox', { size: [r * 0.9, nk * 0.35, r * 0.9], r: r * 0.12, pos: [0, h + nk * 0.85, 0], name: 'cap' })], r * 0.5); } },
  slab: { doc: 'Box with properly rounded edges (use instead of a raw box).', params: { size: [[0.2, 0.05, 0.1], 'x, y, z'], bevel: [0.004, 'edge radius'] }, make: p => { const s = Array.isArray(p.size) ? p.size.map(Number) : [0.2, 0.05, 0.1]; return P('roundbox', { size: s, r: Math.min(D(p.bevel, 0.004), Math.min(...s) * 0.49), pos: [0, s[1] / 2, 0] }); } },
  vent: { doc: 'A row of louvre slots to subtract from a panel (it is the cutter, not the panel).', params: { n: [8, 'slots'], w: [0.06, 'slot length'], gap: [0.012, 'pitch'], t: [0.004, 'slot width'], depth: [0.02, 'cut depth'] }, make: p => { const n = Math.max(1, Math.round(D(p.n, 8))), g = D(p.gap, 0.012); return { repeat: { n, offset: [0, 0, g], center: true }, of: P('roundbox', { size: [D(p.w, 0.06), D(p.depth, 0.02), D(p.t, 0.004)], r: D(p.t, 0.004) * 0.45 }) }; } },
  port: { doc: 'A rectangular socket cutter with a lip (subtract it from a body): USB, HDMI, jack.', params: { w: [0.012, 'width'], h: [0.006, 'height'], depth: [0.01, 'depth'] }, make: p => P('roundbox', { size: [D(p.w, 0.012), D(p.depth, 0.01), D(p.h, 0.006)], r: D(p.h, 0.006) * 0.3 }) },
  led: { doc: 'Small domed LED (give it an emissive-looking material).', params: { r: [0.003, 'radius'] }, make: p => { const r = D(p.r, 0.003); return I([P('sphere', { r: r * 1.2 }), P('box', { size: [r * 4, r * 2.4, r * 4], pos: [0, r * 1.2, 0] })]); } },
  foot: { doc: 'Rubber foot: a short rounded cylinder.', params: { r: [0.012, 'radius'], h: [0.006, 'height'] }, make: p => { const r = D(p.r, 0.012), h = D(p.h, 0.006); return P('roundbox', { size: [r * 2, h, r * 2], r: Math.min(r, h) * 0.9, pos: [0, h / 2, 0] }); } },
  lens: { doc: 'Camera lens barrel with rings and front glass, pointing +y.', params: { r: [0.03, 'radius'], len: [0.05, 'length'] }, make: p => { const r = D(p.r, 0.03), L = D(p.len, 0.05); return U('lens', [P('cylinder', { r, h: L * 0.7, pos: [0, L * 0.35, 0], name: 'barrel' }), P('cylinder', { r: r * 1.08, h: L * 0.12, pos: [0, L * 0.2, 0], name: 'focus ring' }), P('cylinder', { r: r * 1.08, h: L * 0.1, pos: [0, L * 0.5, 0], name: 'zoom ring' }), S('hood', [P('cylinder', { r: r * 1.05, h: L * 0.3, pos: [0, L * 0.85, 0] }), P('cylinder', { r: r * 0.86, h: L * 0.4, pos: [0, L * 0.9, 0] })]), I([P('sphere', { r: r * 1.5, pos: [0, L * 0.68 - r * 1.2, 0], name: 'glass' }), P('cylinder', { r: r * 0.82, h: L * 0.2, pos: [0, L * 0.66, 0] })])], r * 0.06); } },
  wheel: { doc: 'Wheel with tyre, rim and spokes, axle along z.', params: { r: [0.3, 'outer radius'], w: [0.12, 'tyre width'], spokes: [5, 'spokes'] }, make: p => { const r = D(p.r, 0.3), w = D(p.w, 0.12), n = Math.max(3, Math.round(D(p.spokes, 5))); return U('wheel', [P('torus', { R: r - w * 0.5, r: w * 0.5, rot: [90, 0, 0], name: 'tyre' }), S('rim', [P('cylinder', { r: r - w * 0.7, h: w * 0.8, rot: [90, 0, 0] }), P('cylinder', { r: r - w * 1.15, h: w, rot: [90, 0, 0] })]), { repeat: { n, around: 'z', radius: 0 }, of: P('roundbox', { size: [w * 0.35, (r - w) * 0.9, w * 0.28], r: w * 0.07, pos: [0, (r - w) * 0.45, 0] }) }, P('cylinder', { r: w * 0.4, h: w * 0.9, rot: [90, 0, 0], name: 'hub' })], w * 0.05); } },
  frame: { doc: 'Window or picture frame in the xy plane with an optional glass pane.', params: { w: [0.5, 'outer width'], h: [0.7, 'outer height'], t: [0.04, 'border width'], depth: [0.03, 'depth'] }, make: p => { const w = D(p.w, 0.5), h = D(p.h, 0.7), t = D(p.t, 0.04), d = D(p.depth, 0.03); return S('frame', [P('roundbox', { size: [w, h, d], r: t * 0.12, pos: [0, h / 2, 0] }), P('roundbox', { size: [w - 2 * t, h - 2 * t, d * 1.4], r: t * 0.08, pos: [0, h / 2, 0] })]); } },
  groove: { doc: 'A thin seam cutter (subtract it) to split a surface into panels.', params: { len: [0.2, 'length'], w: [0.0015, 'width'], depth: [0.002, 'depth'] }, make: p => P('roundbox', { size: [D(p.len, 0.2), D(p.depth, 0.002) * 2, D(p.w, 0.0015)], r: D(p.w, 0.0015) * 0.45 }) },
};

/* material presets: name -> {color, rough, metal}. Use {name:"body", preset:"brushed steel"} or give color/rough/metal yourself. */
export const MATERIALS = {
  'brushed steel': { color: '#b4b8bc', rough: 0.38, metal: 1 }, 'polished steel': { color: '#c9cdd1', rough: 0.14, metal: 1 }, chrome: { color: '#e6e8ea', rough: 0.05, metal: 1 },
  aluminium: { color: '#c4c7ca', rough: 0.32, metal: 1 }, brass: { color: '#c9a24a', rough: 0.3, metal: 1 }, copper: { color: '#c46f4a', rough: 0.3, metal: 1 }, gold: { color: '#e0b447', rough: 0.2, metal: 1 },
  'matte black plastic': { color: '#2b2c30', rough: 0.55, metal: 0 }, 'white plastic': { color: '#e9e9e6', rough: 0.45, metal: 0 }, 'glossy plastic': { color: '#c8321f', rough: 0.14, metal: 0 }, rubber: { color: '#17181a', rough: 0.88, metal: 0 },
  'oak wood': { color: '#a8794a', rough: 0.6, metal: 0 }, 'walnut wood': { color: '#5a3a26', rough: 0.55, metal: 0 }, concrete: { color: '#9a9a96', rough: 0.92, metal: 0 }, ceramic: { color: '#f1efe9', rough: 0.12, metal: 0 },
  leather: { color: '#5b3a2a', rough: 0.55, metal: 0 }, fabric: { color: '#8b8f98', rough: 0.95, metal: 0 }, glass: { color: '#cfe4ea', rough: 0.03, metal: 0 }, paint: { color: '#2e5a88', rough: 0.35, metal: 0 }, 'anodised black': { color: '#25262a', rough: 0.4, metal: 0.9 },
};
export const normMaterial = (m, i) => {
  const base = (m && m.preset && MATERIALS[String(m.preset).toLowerCase()]) || {}, hex = v => /^#[0-9a-fA-F]{6}$/.test(v), unit = (v, d) => (v != null && Number.isFinite(+v) ? Math.min(1, Math.max(0, +v)) : d);
  return { name: String((m && m.name) || (m && m.preset) || 'mat' + i).slice(0, 24), color: hex(m && m.color) ? m.color : base.color || '#b9b4ac', rough: unit(m && m.rough, base.rough != null ? base.rough : 0.55), metal: unit(m && m.metal, base.metal != null ? base.metal : 0) };
};

const XF = ['pos', 'rot', 'scale', 'mirror', 'name', 'mat', 'hidden', 'shell', 'twist', 'bend', 'noise', 'id'];
const MAX_COPIES = 512;
/* expand parts and repeats into plain nodes (recursively). fail(msg, path) throws the caller's error type. */
export function expandNode(n, fail, path = 'tree', depth = 0) {
  if (!n || typeof n !== 'object') return n;
  if (depth > 24) fail('Parts nest too deep. Flatten the tree.', path);
  if (n.repeat != null) {
    const r = n.repeat, of = n.of;
    if (!r || typeof r !== 'object' || !of) fail('A repeat looks like {repeat:{n:8, offset:[0.05,0,0]}, of:Node} or {repeat:{n:8, around:"y", radius:0.3}, of:Node}.', path + '.repeat');
    const cnt = Math.floor(D(r.n, 0)); if (!(cnt >= 1)) fail('repeat.n must be a whole number from 1 up.', path + '.repeat.n'); if (cnt > MAX_COPIES) fail(`repeat.n is at most ${MAX_COPIES}.`, path + '.repeat.n');
    const kids = [];
    for (let i = 0; i < cnt; i++) {
      const inner = expandNode(JSON.parse(JSON.stringify(of)), fail, path + '.of', depth + 1), w = { t: 'union', k: 0, children: [inner] };
      if (r.around) {
        const ax = String(r.around).toLowerCase(), span = D(r.spread, 360), a0 = D(r.start, 0), a = (a0 + (span >= 360 ? (360 / cnt) * i : cnt > 1 ? (span / (cnt - 1)) * i : 0)) * Math.PI / 180, R = D(r.radius, 0.1), face = r.face !== false;
        const [c1, c2] = ax === 'x' ? [1, 2] : ax === 'z' ? [0, 1] : [2, 0], pos = [0, 0, 0]; pos[c1] = Math.sin(a) * R; pos[c2] = Math.cos(a) * R;
        w.pos = pos; if (face) { w.rot = [0, 0, 0]; w.rot[ax === 'x' ? 0 : ax === 'z' ? 2 : 1] = (ax === 'z' ? -1 : 1) * a * 180 / Math.PI; }
      } else {
        const off = Array.isArray(r.offset) && r.offset.length === 3 ? r.offset.map(Number) : [0.1, 0, 0], c0 = r.center ? -(cnt - 1) / 2 : 0;
        w.pos = off.map(v => v * (i + c0));
      }
      kids.push(w);
    }
    const out = { t: 'union', k: D(n.k, 0), children: kids }; XF.forEach(k => { if (n[k] != null) out[k] = n[k]; }); if (!out.name) out.name = 'repeat'; return out;
  }
  if (n.part != null) {
    const def = PARTS[String(n.part)]; if (!def) fail(`There is no part “${n.part}”. Parts: ${Object.keys(PARTS).join(', ')}.`, path + '.part');
    const params = {}; for (const k of Object.keys(n)) if (k !== 'part' && !XF.includes(k)) params[k] = n[k];
    const node = def.make(params), out = expandNode(node, fail, path, depth + 1);
    XF.forEach(k => { if (n[k] != null) out[k] = n[k]; }); if (!out.name) out.name = n.part; return out;
  }
  if (Array.isArray(n.children)) return { ...n, children: n.children.map((c, i) => expandNode(c, fail, `${path}.children[${i}]`, depth + 1)) };
  return n;
}
export const describeParts = () => Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, { doc: v.doc, params: Object.fromEntries(Object.entries(v.params).map(([p, [d, m]]) => [p, `${JSON.stringify(d)} ${m}`])) }]));
