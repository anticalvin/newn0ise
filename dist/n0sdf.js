/* n0sdf: signed-distance-field modelling for three.js. MIT. Original code from n0ise; distance formulas after Inigo Quilez (iquilezles.org). No dependencies. */
// src/sdf/parts.js
var D = (v, d) => v == null || !Number.isFinite(+v) ? d : +v;
var U = (name, children, k = 0, extra) => ({ t: "union", k, name, children, ...extra });
var S = (name, children, k = 0) => ({ t: "subtract", k, name, children });
var I = (children, k = 0) => ({ t: "intersect", k, children });
var P = (t, o) => ({ t, ...o });
var PARTS = {
  bolt: {
    doc: "Hex or round bolt head with washer and shank, head up.",
    params: { r: [0.012, "head radius"], h: [8e-3, "head height"], head: ["hex", "hex | round"], shank: [0.02, "length below the washer"], washer: [true, "washer under the head"] },
    make: (p) => {
      const r = D(p.r, 0.012), h = D(p.h, 8e-3), wh = h * 0.22, kids = [P("cylinder", { r: r * 0.55, h: D(p.shank, 0.02), pos: [0, -D(p.shank, 0.02) / 2, 0], name: "shank" })];
      if (p.washer !== false) kids.push(P("cylinder", { r: r * 1.45, h: wh, pos: [0, wh / 2, 0], name: "washer" }));
      const y0 = p.washer !== false ? wh : 0;
      let head = p.head === "round" ? I([P("cylinder", { r: r * 1.25, h, pos: [0, y0 + h / 2, 0] }), P("sphere", { r: r * 1.9, pos: [0, y0 + h - r * 1.9 + h * 0.55, 0] })]) : { t: "intersect", k: 0, pos: [0, y0 + h / 2, 0], children: [0, 60, 120].map((a) => P("roundbox", { size: [r * 1.7, h, r * 7], r: h * 0.18, rot: [0, a, 0] })) };
      head.name = "head";
      const cut = p.head === "round" ? P("box", { size: [r * 2.4, h * 0.3, r * 0.28], pos: [0, y0 + h, 0] }) : P("cylinder", { r: r * 0.5, h: h * 0.5, pos: [0, y0 + h, 0] });
      kids.push(S("head", [head, cut]));
      return U("bolt", kids, r * 0.08);
    }
  },
  screw: { doc: "Round-head cross screw, flush-mount style.", params: { r: [8e-3, "head radius"] }, make: (p) => {
    const r = D(p.r, 8e-3);
    return U("screw", [S("head", [I([P("cylinder", { r, h: r * 0.7, pos: [0, r * 0.35, 0] }), P("sphere", { r: r * 1.6, pos: [0, r * 0.7 - r * 1.6 + r * 0.45, 0] })]), P("box", { size: [r * 1.5, r * 0.5, r * 0.2], pos: [0, r * 0.7, 0] }), P("box", { size: [r * 0.2, r * 0.5, r * 1.5], pos: [0, r * 0.7, 0] })]), P("cylinder", { r: r * 0.4, h: r * 2, pos: [0, -r, 0] })], r * 0.05);
  } },
  rivet: { doc: "Domed rivet head.", params: { r: [6e-3, "radius"] }, make: (p) => {
    const r = D(p.r, 6e-3);
    return I([P("sphere", { r: r * 1.15, pos: [0, 0, 0], name: "rivet" }), P("box", { size: [r * 4, r * 2, r * 4], pos: [0, r, 0] })]);
  } },
  knob: {
    doc: "Control knob with grip ridges and a pointer line.",
    params: { r: [0.02, "radius"], h: [0.025, "height"], ridges: [16, "grip ridges (0 for smooth)"] },
    make: (p) => {
      const r = D(p.r, 0.02), h = D(p.h, 0.025), n = Math.max(0, Math.round(D(p.ridges, 16)));
      const body = P("roundbox", { size: [r * 2, h, r * 2], r: Math.min(r * 0.9, h * 0.35), name: "cap", pos: [0, h / 2, 0] });
      const body2 = P("cylinder", { r, h, pos: [0, h / 2, 0] });
      const cuts = n ? { repeat: { n, around: "y", radius: r * 1.02 }, of: P("cylinder", { r: r * 0.07, h: h * 1.2, pos: [0, h / 2, 0] }) } : null;
      const line = P("box", { size: [r * 0.12, h * 0.1, r * 0.8], pos: [0, h, -r * 0.45] });
      return U("knob", [S("knob body", [I([body, body2], 0), ...cuts ? [cuts] : [], line]), P("cylinder", { r: r * 0.25, h: h * 0.3, pos: [0, -h * 0.1, 0] })], 0);
    }
  },
  button: { doc: "Round push button in a bezel.", params: { r: [0.012, "radius"], h: [6e-3, "height above the surface"] }, make: (p) => {
    const r = D(p.r, 0.012), h = D(p.h, 6e-3);
    return U("button", [P("cylinder", { r: r * 1.35, h: h * 0.5, pos: [0, h * 0.25, 0], name: "bezel" }), P("roundbox", { size: [r * 2, h, r * 2], r: h * 0.45, pos: [0, h * 0.7, 0], name: "cap" })], h * 0.1);
  } },
  handle: { doc: "Bar handle on two standoff posts, lying along x.", params: { len: [0.18, "bar length"], r: [9e-3, "bar radius"], out: [0.03, "how far it stands off"] }, make: (p) => {
    const len = D(p.len, 0.18), r = D(p.r, 9e-3), out = D(p.out, 0.03);
    return U("handle", [P("capsule", { h: len * 0.8, r, rot: [0, 0, 90], pos: [0, out, 0], name: "bar" }), P("cylinder", { r: r * 1.1, h: out, pos: [len * 0.4, out / 2, 0], mirror: "x", name: "post" }), P("cylinder", { r: r * 1.6, h: r * 0.5, pos: [len * 0.4, r * 0.25, 0], mirror: "x", name: "rosette" })], r * 0.4);
  } },
  hinge: { doc: "Butt hinge with two leaves, barrel and pin.", params: { w: [0.04, "leaf width"], h: [0.07, "height"], t: [3e-3, "leaf thickness"] }, make: (p) => {
    const w = D(p.w, 0.04), h = D(p.h, 0.07), t = D(p.t, 3e-3), br = t * 1.9;
    return U("hinge", [P("roundbox", { size: [w, h, t], r: t * 0.4, pos: [-w / 2 - br * 0.5, h / 2, 0], name: "leaf a" }), P("roundbox", { size: [w, h, t], r: t * 0.4, pos: [w / 2 + br * 0.5, h / 2, 0], name: "leaf b" }), P("cylinder", { r: br, h: h * 1.02, pos: [0, h / 2, 0], name: "barrel" }), P("cylinder", { r: br * 0.45, h: h * 1.08, pos: [0, h / 2, 0], name: "pin" })], t * 0.2);
  } },
  gear: {
    doc: "Spur gear with teeth, hub hole and lightening holes, axis +y.",
    params: { r: [0.06, "pitch radius"], h: [0.015, "thickness"], teeth: [14, "number of teeth"], depth: [0.01, "tooth height"], hole: [0.012, "centre hole radius"] },
    make: (p) => {
      const r = D(p.r, 0.06), h = D(p.h, 0.015), n = Math.max(6, Math.round(D(p.teeth, 14))), td = D(p.depth, 0.01), tw = 2 * Math.PI * r / n * 0.46;
      return S("gear", [U("gear body", [P("cylinder", { r, h, pos: [0, h / 2, 0] }), { repeat: { n, around: "y", radius: r }, of: P("roundbox", { size: [tw, h, td * 1.6], r: Math.min(tw, td) * 0.3, pos: [0, h / 2, 0] }) }], 0), P("cylinder", { r: D(p.hole, 0.012), h: h * 2, pos: [0, h / 2, 0] }), { repeat: { n: 5, around: "y", radius: r * 0.55 }, of: P("cylinder", { r: r * 0.13, h: h * 2, pos: [0, h / 2, 0] }) }]);
    }
  },
  pipe: { doc: "Straight tube with flanges, along y.", params: { len: [0.3, "length"], r: [0.02, "outer radius"], wall: [4e-3, "wall thickness"], flange: [true, "flanged ends"] }, make: (p) => {
    const len = D(p.len, 0.3), r = D(p.r, 0.02), w = D(p.wall, 4e-3);
    const fl = p.flange !== false ? [P("cylinder", { r: r * 1.5, h: r * 0.45, pos: [0, r * 0.225, 0] }), P("cylinder", { r: r * 1.5, h: r * 0.45, pos: [0, len - r * 0.225, 0] })] : [];
    return S("pipe", [U("pipe outer", [P("cylinder", { r, h: len, pos: [0, len / 2, 0] }), ...fl], r * 0.1), P("cylinder", { r: Math.max(5e-4, r - w), h: len * 1.1, pos: [0, len / 2, 0] })]);
  } },
  elbow: { doc: "Quarter-turn pipe bend in the xy plane, from the origin along +y turning to +x.", params: { R: [0.08, "bend radius"], r: [0.02, "tube radius"], wall: [4e-3, "wall"] }, make: (p) => {
    const R = D(p.R, 0.08), r = D(p.r, 0.02), w = D(p.wall, 4e-3);
    return S("elbow", [I([P("torus", { R, r, rot: [90, 0, 0], pos: [R, 0, 0] }), P("box", { size: [R + r * 2, R + r * 2, r * 4], pos: [R / 2, R / 2, 0] })]), P("torus", { R, r: Math.max(5e-4, r - w), rot: [90, 0, 0], pos: [R, 0, 0] })]);
  } },
  frustum: { doc: "Cone cut flat: radius r1 at the bottom, r2 at the top.", params: { r1: [0.1, "bottom radius"], r2: [0.06, "top radius"], h: [0.2, "height"] }, make: (p) => {
    const r1 = D(p.r1, 0.1), r2 = Math.min(D(p.r2, 0.06), r1 * 0.995), h = D(p.h, 0.2), Hc = h * r1 / (r1 - r2);
    return I([P("cone", { r: r1, h: Hc, pos: [0, Hc / 2, 0] }), P("cylinder", { r: r1 * 2, h, pos: [0, h / 2, 0] })]);
  } },
  lampshade: { doc: "Open lampshade (a hollow frustum open at both ends).", params: { r1: [0.14, "bottom radius"], r2: [0.07, "top radius"], h: [0.2, "height"], wall: [4e-3, "wall"] }, make: (p) => {
    const r1 = D(p.r1, 0.14), r2 = Math.min(D(p.r2, 0.07), r1 * 0.995), h = D(p.h, 0.2), w = D(p.wall, 4e-3), f2 = (a, b, hh, y) => {
      const Hc = hh * a / (a - b);
      return { t: "intersect", k: 0, pos: [0, y, 0], children: [P("cone", { r: a, h: Hc, pos: [0, Hc / 2, 0] }), P("cylinder", { r: a * 2, h: hh, pos: [0, hh / 2, 0] })] };
    };
    const slope = (r1 - r2) / h;
    return S("lampshade", [f2(r1, r2, h, 0), f2(r1 - w + slope * h * 0.05, r2 - w - slope * h * 0.05, h * 1.1, -h * 0.05)]);
  } },
  mug: { doc: "Mug with handle, axis +y.", params: { r: [0.04, "radius"], h: [0.095, "height"], wall: [4e-3, "wall thickness"] }, make: (p) => {
    const r = D(p.r, 0.04), h = D(p.h, 0.095), w = D(p.wall, 4e-3);
    return U("mug", [S("cup", [P("roundbox", { size: [r * 2, h, r * 2], r: r * 0.95, pos: [0, h / 2, 0] }), P("roundbox", { size: [(r - w) * 2, h, (r - w) * 2], r: (r - w) * 0.9, pos: [0, h / 2 + w * 1.5, 0] })], 2e-3), S("handle", [P("torus", { R: h * 0.26, r: w * 1.1, rot: [0, 0, 0], pos: [r + h * 0.1, h * 0.52, 0], scale: [1, 1.15, 1] }), P("box", { size: [r * 1.8, h, r * 1.8], pos: [0, h / 2, 0] })])], 3e-3);
  } },
  bottle: { doc: "Bottle with shoulder, neck and cap.", params: { r: [0.035, "body radius"], h: [0.22, "body height"], neck: [0.06, "neck length"] }, make: (p) => {
    const r = D(p.r, 0.035), h = D(p.h, 0.22), nk = D(p.neck, 0.06);
    return U("bottle", [P("roundbox", { size: [r * 2, h, r * 2], r: r * 0.9, pos: [0, h / 2, 0], name: "body" }), P("cylinder", { r: r * 0.36, h: nk, pos: [0, h + nk * 0.4, 0], name: "neck" }), P("roundbox", { size: [r * 0.9, nk * 0.35, r * 0.9], r: r * 0.12, pos: [0, h + nk * 0.85, 0], name: "cap" })], r * 0.5);
  } },
  slab: { doc: "Box with properly rounded edges (use instead of a raw box).", params: { size: [[0.2, 0.05, 0.1], "x, y, z"], bevel: [4e-3, "edge radius"] }, make: (p) => {
    const s = Array.isArray(p.size) ? p.size.map(Number) : [0.2, 0.05, 0.1];
    return P("roundbox", { size: s, r: Math.min(D(p.bevel, 4e-3), Math.min(...s) * 0.49), pos: [0, s[1] / 2, 0] });
  } },
  vent: { doc: "A row of louvre slots to subtract from a panel (it is the cutter, not the panel).", params: { n: [8, "slots"], w: [0.06, "slot length"], gap: [0.012, "pitch"], t: [4e-3, "slot width"], depth: [0.02, "cut depth"] }, make: (p) => {
    const n = Math.max(1, Math.round(D(p.n, 8))), g = D(p.gap, 0.012);
    return { repeat: { n, offset: [0, 0, g], center: true }, of: P("roundbox", { size: [D(p.w, 0.06), D(p.depth, 0.02), D(p.t, 4e-3)], r: D(p.t, 4e-3) * 0.45 }) };
  } },
  port: { doc: "A rectangular socket cutter with a lip (subtract it from a body): USB, HDMI, jack.", params: { w: [0.012, "width"], h: [6e-3, "height"], depth: [0.01, "depth"] }, make: (p) => P("roundbox", { size: [D(p.w, 0.012), D(p.depth, 0.01), D(p.h, 6e-3)], r: D(p.h, 6e-3) * 0.3 }) },
  led: { doc: "Small domed LED (give it an emissive-looking material).", params: { r: [3e-3, "radius"] }, make: (p) => {
    const r = D(p.r, 3e-3);
    return I([P("sphere", { r: r * 1.2 }), P("box", { size: [r * 4, r * 2.4, r * 4], pos: [0, r * 1.2, 0] })]);
  } },
  foot: { doc: "Rubber foot: a short rounded cylinder.", params: { r: [0.012, "radius"], h: [6e-3, "height"] }, make: (p) => {
    const r = D(p.r, 0.012), h = D(p.h, 6e-3);
    return P("roundbox", { size: [r * 2, h, r * 2], r: Math.min(r, h) * 0.9, pos: [0, h / 2, 0] });
  } },
  lens: { doc: "Camera lens barrel with rings and front glass, pointing +y.", params: { r: [0.03, "radius"], len: [0.05, "length"] }, make: (p) => {
    const r = D(p.r, 0.03), L = D(p.len, 0.05);
    return U("lens", [P("cylinder", { r, h: L * 0.7, pos: [0, L * 0.35, 0], name: "barrel" }), P("cylinder", { r: r * 1.08, h: L * 0.12, pos: [0, L * 0.2, 0], name: "focus ring" }), P("cylinder", { r: r * 1.08, h: L * 0.1, pos: [0, L * 0.5, 0], name: "zoom ring" }), S("hood", [P("cylinder", { r: r * 1.05, h: L * 0.3, pos: [0, L * 0.85, 0] }), P("cylinder", { r: r * 0.86, h: L * 0.4, pos: [0, L * 0.9, 0] })]), I([P("sphere", { r: r * 1.5, pos: [0, L * 0.68 - r * 1.2, 0], name: "glass" }), P("cylinder", { r: r * 0.82, h: L * 0.2, pos: [0, L * 0.66, 0] })])], r * 0.06);
  } },
  wheel: { doc: "Wheel with tyre, rim and spokes, axle along z.", params: { r: [0.3, "outer radius"], w: [0.12, "tyre width"], spokes: [5, "spokes"] }, make: (p) => {
    const r = D(p.r, 0.3), w = D(p.w, 0.12), n = Math.max(3, Math.round(D(p.spokes, 5)));
    return U("wheel", [P("torus", { R: r - w * 0.5, r: w * 0.5, rot: [90, 0, 0], name: "tyre" }), S("rim", [P("cylinder", { r: r - w * 0.7, h: w * 0.8, rot: [90, 0, 0] }), P("cylinder", { r: r - w * 1.15, h: w, rot: [90, 0, 0] })]), { repeat: { n, around: "z", radius: 0 }, of: P("roundbox", { size: [w * 0.35, (r - w) * 0.9, w * 0.28], r: w * 0.07, pos: [0, (r - w) * 0.45, 0] }) }, P("cylinder", { r: w * 0.4, h: w * 0.9, rot: [90, 0, 0], name: "hub" })], w * 0.05);
  } },
  frame: { doc: "Window or picture frame in the xy plane with an optional glass pane.", params: { w: [0.5, "outer width"], h: [0.7, "outer height"], t: [0.04, "border width"], depth: [0.03, "depth"] }, make: (p) => {
    const w = D(p.w, 0.5), h = D(p.h, 0.7), t = D(p.t, 0.04), d = D(p.depth, 0.03);
    return S("frame", [P("roundbox", { size: [w, h, d], r: t * 0.12, pos: [0, h / 2, 0] }), P("roundbox", { size: [w - 2 * t, h - 2 * t, d * 1.4], r: t * 0.08, pos: [0, h / 2, 0] })]);
  } },
  groove: { doc: "A thin seam cutter (subtract it) to split a surface into panels.", params: { len: [0.2, "length"], w: [15e-4, "width"], depth: [2e-3, "depth"] }, make: (p) => P("roundbox", { size: [D(p.len, 0.2), D(p.depth, 2e-3) * 2, D(p.w, 15e-4)], r: D(p.w, 15e-4) * 0.45 }) }
};
var MATERIALS = {
  "brushed steel": { color: "#b4b8bc", rough: 0.38, metal: 1 },
  "polished steel": { color: "#c9cdd1", rough: 0.14, metal: 1 },
  chrome: { color: "#e6e8ea", rough: 0.05, metal: 1 },
  aluminium: { color: "#c4c7ca", rough: 0.32, metal: 1 },
  brass: { color: "#c9a24a", rough: 0.3, metal: 1 },
  copper: { color: "#c46f4a", rough: 0.3, metal: 1 },
  gold: { color: "#e0b447", rough: 0.2, metal: 1 },
  "matte black plastic": { color: "#2b2c30", rough: 0.55, metal: 0 },
  "white plastic": { color: "#e9e9e6", rough: 0.45, metal: 0 },
  "glossy plastic": { color: "#c8321f", rough: 0.14, metal: 0 },
  rubber: { color: "#17181a", rough: 0.88, metal: 0 },
  "oak wood": { color: "#a8794a", rough: 0.6, metal: 0 },
  "walnut wood": { color: "#5a3a26", rough: 0.55, metal: 0 },
  concrete: { color: "#9a9a96", rough: 0.92, metal: 0 },
  ceramic: { color: "#f1efe9", rough: 0.12, metal: 0 },
  leather: { color: "#5b3a2a", rough: 0.55, metal: 0 },
  fabric: { color: "#8b8f98", rough: 0.95, metal: 0 },
  glass: { color: "#cfe4ea", rough: 0.03, metal: 0 },
  paint: { color: "#2e5a88", rough: 0.35, metal: 0 },
  "anodised black": { color: "#25262a", rough: 0.4, metal: 0.9 }
};
var normMaterial = (m, i) => {
  const base2 = m && m.preset && MATERIALS[String(m.preset).toLowerCase()] || {}, hex = (v) => /^#[0-9a-fA-F]{6}$/.test(v), unit = (v, d) => v != null && Number.isFinite(+v) ? Math.min(1, Math.max(0, +v)) : d;
  return { name: String(m && m.name || m && m.preset || "mat" + i).slice(0, 24), color: hex(m && m.color) ? m.color : base2.color || "#b9b4ac", rough: unit(m && m.rough, base2.rough != null ? base2.rough : 0.55), metal: unit(m && m.metal, base2.metal != null ? base2.metal : 0) };
};
var XF = ["pos", "rot", "scale", "mirror", "name", "mat", "hidden", "shell", "twist", "bend", "noise", "id"];
var MAX_COPIES = 512;
function expandNode(n, fail, path = "tree", depth = 0) {
  if (!n || typeof n !== "object") return n;
  if (depth > 24) fail("Parts nest too deep. Flatten the tree.", path);
  if (n.repeat != null) {
    const r = n.repeat, of = n.of;
    if (!r || typeof r !== "object" || !of) fail('A repeat looks like {repeat:{n:8, offset:[0.05,0,0]}, of:Node} or {repeat:{n:8, around:"y", radius:0.3}, of:Node}.', path + ".repeat");
    const cnt = Math.floor(D(r.n, 0));
    if (!(cnt >= 1)) fail("repeat.n must be a whole number from 1 up.", path + ".repeat.n");
    if (cnt > MAX_COPIES) fail(`repeat.n is at most ${MAX_COPIES}.`, path + ".repeat.n");
    const kids = [];
    for (let i = 0; i < cnt; i++) {
      const inner = expandNode(JSON.parse(JSON.stringify(of)), fail, path + ".of", depth + 1), w = { t: "union", k: 0, children: [inner] };
      if (r.around) {
        const ax = String(r.around).toLowerCase(), span = D(r.spread, 360), a0 = D(r.start, 0), a = (a0 + (span >= 360 ? 360 / cnt * i : cnt > 1 ? span / (cnt - 1) * i : 0)) * Math.PI / 180, R = D(r.radius, 0.1), face = r.face !== false;
        const [c1, c2] = ax === "x" ? [1, 2] : ax === "z" ? [0, 1] : [2, 0], pos = [0, 0, 0];
        pos[c1] = Math.sin(a) * R;
        pos[c2] = Math.cos(a) * R;
        w.pos = pos;
        if (face) {
          w.rot = [0, 0, 0];
          w.rot[ax === "x" ? 0 : ax === "z" ? 2 : 1] = (ax === "z" ? -1 : 1) * a * 180 / Math.PI;
        }
      } else {
        const off = Array.isArray(r.offset) && r.offset.length === 3 ? r.offset.map(Number) : [0.1, 0, 0], c0 = r.center ? -(cnt - 1) / 2 : 0;
        w.pos = off.map((v) => v * (i + c0));
      }
      kids.push(w);
    }
    const out = { t: "union", k: D(n.k, 0), children: kids };
    XF.forEach((k) => {
      if (n[k] != null) out[k] = n[k];
    });
    if (!out.name) out.name = "repeat";
    return out;
  }
  if (n.part != null) {
    const def = PARTS[String(n.part)];
    if (!def) fail(`There is no part \u201C${n.part}\u201D. Parts: ${Object.keys(PARTS).join(", ")}.`, path + ".part");
    const params = {};
    for (const k of Object.keys(n)) if (k !== "part" && !XF.includes(k)) params[k] = n[k];
    const node = def.make(params), out = expandNode(node, fail, path, depth + 1);
    XF.forEach((k) => {
      if (n[k] != null) out[k] = n[k];
    });
    if (!out.name) out.name = n.part;
    return out;
  }
  if (Array.isArray(n.children)) return { ...n, children: n.children.map((c, i) => expandNode(c, fail, `${path}.children[${i}]`, depth + 1)) };
  return n;
}
var describeParts = () => Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, { doc: v.doc, params: Object.fromEntries(Object.entries(v.params).map(([p, [d, m]]) => [p, `${JSON.stringify(d)} ${m}`])) }]));

// src/sdf/eval.js
var VERSION = 1;
var LIMITS = { nodes: 1024, depth: 16, res: 400, minRes: 8, samples: 6e6, vertices: 4e5, materials: 16, k: 4, size: 200 };
var hasMacro = (n) => !!(n && (n.part != null || n.repeat != null || n.children && n.children.some(hasMacro)));
var PRIMS = ["sphere", "box", "roundbox", "capsule", "cylinder", "cone", "torus", "plane"];
var OPS = ["union", "subtract", "intersect"];
var D2R = Math.PI / 180;
var isNum = (v) => typeof v === "number" && Number.isFinite(v);
var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
var SdfError = class extends Error {
  constructor(msg, path) {
    super(msg);
    this.path = path || "";
  }
};
var num = (v, d, lo, hi, path) => {
  if (v == null) return d;
  if (!isNum(v)) throw new SdfError(`${path} must be a number`, path);
  return clamp(v, lo, hi);
};
var vec = (v, d, lo, hi, path) => {
  if (v == null) return d.slice();
  if (!Array.isArray(v) || v.length !== 3 || !v.every(isNum)) throw new SdfError(`${path} must be [x,y,z] numbers`, path);
  return v.map((n) => clamp(n, lo, hi));
};
function normalize(recipe) {
  if (!recipe || typeof recipe !== "object") throw new SdfError('An SDF recipe is an object like {"sdf":1,"tree":{...}}', "");
  if (recipe.tree && hasMacro(recipe.tree)) recipe = { ...recipe, tree: expandNode(recipe.tree, (m, p) => {
    throw new SdfError(m, p);
  }) };
  if (recipe.sdf != null && recipe.sdf !== VERSION) throw new SdfError(`This recipe is version ${recipe.sdf}; this build understands version ${VERSION}.`, "sdf");
  let count = 0;
  const S2 = LIMITS.size;
  const walk = (n, depth, path) => {
    if (!n || typeof n !== "object") throw new SdfError(`${path} must be a node object`, path);
    if (depth > LIMITS.depth) throw new SdfError(`The tree nests deeper than ${LIMITS.depth} levels. Flatten it.`, path);
    if (++count > LIMITS.nodes) throw new SdfError(`The tree has more than ${LIMITS.nodes} nodes. Simplify it.`, path);
    const o = { t: n.t };
    if (typeof n.name === "string") o.name = n.name.slice(0, 40);
    if (n.id != null) o.id = String(n.id).slice(0, 24);
    if (n.hidden) o.hidden = true;
    if (PRIMS.includes(n.t)) {
      switch (n.t) {
        case "sphere":
          o.r = num(n.r, 0.5, 5e-4, S2, path + ".r");
          break;
        case "box":
          o.size = vec(n.size, [1, 1, 1], 1e-3, S2, path + ".size");
          break;
        case "roundbox":
          o.size = vec(n.size, [1, 1, 1], 1e-3, S2, path + ".size");
          o.r = Math.min(num(n.r, 0.1, 0, S2, path + ".r"), Math.min(...o.size) * 0.5);
          break;
        // a corner radius over half the thinnest side is not a shape
        case "capsule":
          o.h = num(n.h, 1, 0, S2, path + ".h");
          o.r = num(n.r, 0.25, 5e-4, S2, path + ".r");
          break;
        case "cylinder":
          o.r = num(n.r, 0.5, 5e-4, S2, path + ".r");
          o.h = num(n.h, 1, 1e-3, S2, path + ".h");
          break;
        case "cone":
          o.r = num(n.r, 0.5, 5e-4, S2, path + ".r");
          o.h = num(n.h, 1, 1e-3, S2, path + ".h");
          break;
        case "torus":
          o.R = num(n.R, 0.5, 1e-3, S2, path + ".R");
          o.r = num(n.r, 0.15, 5e-4, S2, path + ".r");
          break;
        case "plane": {
          const v = vec(n.n, [0, 1, 0], -1, 1, path + ".n");
          const l = Math.hypot(...v) || 1;
          o.n = v.map((x) => x / l);
          o.d = num(n.d, 0, -S2, S2, path + ".d");
          break;
        }
      }
    } else if (OPS.includes(n.t)) {
      if (!Array.isArray(n.children) || n.children.length < 1) throw new SdfError(`${path} (${n.t}) needs a list of children`, path + ".children");
      o.k = num(n.k, 0, 0, LIMITS.k, path + ".k");
      o.children = n.children.map((c, i) => walk(c, depth + 1, `${path}.children[${i}]`));
    } else throw new SdfError(`${path}.t "${n.t}" is not a shape. Use: ${PRIMS.concat(OPS).join(", ")}.`, path + ".t");
    if (n.pos != null) o.pos = vec(n.pos, [0, 0, 0], -S2, S2, path + ".pos");
    if (n.rot != null) o.rot = vec(n.rot, [0, 0, 0], -36e3, 36e3, path + ".rot");
    if (n.scale != null) o.scale = isNum(n.scale) ? [clamp(n.scale, 1e-3, 1e3), clamp(n.scale, 1e-3, 1e3), clamp(n.scale, 1e-3, 1e3)] : vec(n.scale, [1, 1, 1], 1e-3, 1e3, path + ".scale");
    if (n.mirror != null) {
      const m = String(n.mirror).toLowerCase().replace(/[^xyz]/g, "");
      if (m) o.mirror = [...new Set(m)].sort().join("");
    }
    if (n.shell != null) o.shell = num(n.shell, 0, 0, S2, path + ".shell");
    if (n.twist != null) o.twist = num(n.twist, 0, -3600, 3600, path + ".twist");
    if (n.bend != null) o.bend = num(n.bend, 0, -3600, 3600, path + ".bend");
    if (n.noise != null) {
      if (typeof n.noise !== "object") throw new SdfError(`${path}.noise must be {amp,freq,seed}`, path + ".noise");
      o.noise = { amp: num(n.noise.amp, 0.02, 0, S2, path + ".noise.amp"), freq: num(n.noise.freq, 4, 0.01, 1e3, path + ".noise.freq"), seed: Math.floor(num(n.noise.seed, 1, 0, 1e9, path + ".noise.seed")) };
    }
    if (n.mat != null) o.mat = Math.floor(num(n.mat, 0, 0, LIMITS.materials - 1, path + ".mat"));
    return o;
  };
  const tree = walk(recipe.tree, 0, "tree");
  const out = { sdf: VERSION, ...recipe.auto ? { auto: true } : {}, res: Math.floor(num(recipe.res, 48, LIMITS.minRes, LIMITS.res, "res")), crease: num(recipe.crease, 40, 0, 180, "crease"), tree };
  if (recipe.bounds != null) {
    const b = recipe.bounds;
    if (!Array.isArray(b) || b.length !== 6 || !b.every(isNum) || b[0] >= b[3] || b[1] >= b[4] || b[2] >= b[5]) throw new SdfError("bounds must be [minx,miny,minz,maxx,maxy,maxz] with min below max", "bounds");
    out.bounds = b.map((x) => clamp(x, -S2, S2));
  }
  if (recipe.materials != null) {
    if (!Array.isArray(recipe.materials) || recipe.materials.length > LIMITS.materials) throw new SdfError(`materials must be a list of up to ${LIMITS.materials} {name,color}`, "materials");
    out.materials = recipe.materials.map(normMaterial);
  }
  return out;
}
function stripHidden(n) {
  if (!n || n.hidden) return null;
  if (!n.children) return n;
  const kids = n.children.map(stripHidden).filter(Boolean);
  return kids.length ? { ...n, children: kids } : null;
}
function hash3(ix, iy, iz, seed) {
  let h = Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791) ^ Math.imul(seed, 668265263);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295 * 2 - 1;
}
function vnoise(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), w = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), u), L(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), u), v),
    L(L(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), u), L(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), u), v),
    w
  );
}
var smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
var smax = (a, b, k) => {
  if (k <= 0) return Math.max(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
function eulerMatrix(rx, ry, rz) {
  const a = Math.cos(rx * D2R), b = Math.sin(rx * D2R), c = Math.cos(ry * D2R), d = Math.sin(ry * D2R), e = Math.cos(rz * D2R), f2 = Math.sin(rz * D2R);
  const ae = a * e, af = a * f2, be = b * e, bf = b * f2;
  return [c * e, -c * f2, d, af + be * d, ae - bf * d, -b * c, bf - ae * d, be + af * d, a * c];
}
function primFn(n) {
  switch (n.t) {
    case "sphere": {
      const r = n.r;
      return (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r;
    }
    case "box": {
      const [bx, by, bz] = n.size.map((v) => v / 2);
      return (x, y, z) => {
        const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz;
        return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
      };
    }
    case "roundbox": {
      const r = n.r, bx = Math.max(0, n.size[0] / 2 - r), by = Math.max(0, n.size[1] / 2 - r), bz = Math.max(0, n.size[2] / 2 - r);
      return (x, y, z) => {
        const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz;
        return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
      };
    }
    case "capsule": {
      const hh = n.h / 2, r = n.r;
      return (x, y, z) => {
        const cy = y - clamp(y, -hh, hh);
        return Math.sqrt(x * x + cy * cy + z * z) - r;
      };
    }
    case "cylinder": {
      const r = n.r, hh = n.h / 2;
      return (x, y, z) => {
        const dx = Math.hypot(x, z) - r, dy = Math.abs(y) - hh;
        return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
      };
    }
    case "cone": {
      const r = n.r, h = n.h, hh = h / 2, lx = -r, ly = h;
      const l2 = lx * lx + ly * ly;
      return (x, y, z) => {
        const px = Math.hypot(x, z), py = y + hh;
        const t = clamp(((px - r) * lx + py * ly) / l2, 0, 1), ex = r + lx * t - px, ey = ly * t - py;
        let d = Math.sqrt(ex * ex + ey * ey);
        const inside = py >= 0 && py <= h && px <= r * (1 - py / h);
        return inside ? -Math.min(d, py) : d;
      };
    }
    case "torus": {
      const R = n.R, r = n.r;
      return (x, y, z) => {
        const q = Math.hypot(x, z) - R;
        return Math.hypot(q, y) - r;
      };
    }
    case "plane": {
      const [nx, ny, nz] = n.n, d = n.d;
      return (x, y, z) => x * nx + y * ny + z * nz - d;
    }
  }
}
var inexact = (n) => !!(n.mirror || n.twist || n.bend || n.noise || n.scale && (Math.abs(n.scale[0] - n.scale[1]) > 1e-9 || Math.abs(n.scale[0] - n.scale[2]) > 1e-9) || n.children && n.children.some(inexact));
var cullBox = (n) => {
  if (n.hidden || n.t === "plane" || inexact(n)) return null;
  try {
    return boundsNode(n);
  } catch (e) {
    return null;
  }
};
function compile(recipe, opts = {}) {
  const rec = normalize(recipe), vis = stripHidden(rec.tree), minShell = opts.minShell || 0;
  const ctx = { m: 0 };
  const build = (n) => {
    let inner;
    const mat = n.mat != null ? n.mat : null;
    if (PRIMS.includes(n.t)) {
      const f2 = primFn(n);
      inner = (x, y, z) => {
        ctx.m = mat == null ? 0 : mat;
        return f2(x, y, z);
      };
    } else {
      const kids = n.children.map(build), k = n.k, op = n.t, cnt = kids.length;
      const boxes = cnt > 3 && op !== "intersect" ? n.children.map((c) => cullBox(c)) : null;
      inner = (x, y, z) => {
        let d = kids[0](x, y, z), m = ctx.m;
        for (let i = 1; i < cnt; i++) {
          if (boxes && boxes[i]) {
            const b = boxes[i], dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]), db = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (op === "union" ? db > d + k : db >= k - d) continue;
          }
          const e = kids[i](x, y, z), me = ctx.m;
          if (op === "union") {
            const pick = e < d;
            d = smin(d, e, k);
            if (pick) m = me;
          } else if (op === "subtract") {
            const ne = -e, pick = ne > d;
            d = smax(d, ne, k);
            if (pick) m = me;
          } else {
            const pick = e > d;
            d = smax(d, e, k);
            if (pick) m = me;
          }
        }
        ctx.m = mat != null ? mat : m;
        return d;
      };
    }
    const pos = n.pos, rot = n.rot, sc = n.scale;
    const hasXf = !!(pos || rot || sc), mir = n.mirror || "", mx = mir.includes("x"), my = mir.includes("y"), mz = mir.includes("z");
    const tw = (n.twist || 0) * D2R, bd = (n.bend || 0) * D2R, sh = n.shell ? Math.max(n.shell, minShell) : 0, nz = n.noise;
    if (!hasXf && !mir && !tw && !bd && !sh && !nz) return inner;
    const px = pos ? pos[0] : 0, py = pos ? pos[1] : 0, pz = pos ? pos[2] : 0;
    const RT = rot ? (() => {
      const m = eulerMatrix(rot[0], rot[1], rot[2]);
      return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
    })() : null;
    const isx = sc ? 1 / sc[0] : 1, isy = sc ? 1 / sc[1] : 1, isz = sc ? 1 / sc[2] : 1, dscale = sc ? Math.min(sc[0], sc[1], sc[2]) : 1;
    return (x0, y0, z0) => {
      let x = x0, y = y0, z = z0;
      if (mx) x = Math.abs(x);
      if (my) y = Math.abs(y);
      if (mz) z = Math.abs(z);
      x -= px;
      y -= py;
      z -= pz;
      if (RT) {
        const a = RT[0] * x + RT[1] * y + RT[2] * z, b = RT[3] * x + RT[4] * y + RT[5] * z, c = RT[6] * x + RT[7] * y + RT[8] * z;
        x = a;
        y = b;
        z = c;
      }
      x *= isx;
      y *= isy;
      z *= isz;
      if (tw) {
        const a = tw * y, c = Math.cos(a), s = Math.sin(a), tx = c * x - s * z;
        z = s * x + c * z;
        x = tx;
      }
      if (bd) {
        const a = bd * x, c = Math.cos(a), s = Math.sin(a), tx = c * x - s * y;
        y = s * x + c * y;
        x = tx;
      }
      let d = inner(x, y, z) * dscale;
      if (sh) d = Math.abs(d) - sh / 2;
      if (nz) d += nz.amp * vnoise(x0 * nz.freq, y0 * nz.freq, z0 * nz.freq, nz.seed);
      return d;
    };
  };
  const dist = vis ? build(vis) : () => 1e9;
  return { dist: (x, y, z) => dist(x, y, z), matAt: (x, y, z) => {
    dist(x, y, z);
    return ctx.m;
  }, both: (x, y, z) => {
    const d = dist(x, y, z);
    return [d, ctx.m];
  }, recipe: rec };
}
function evalAt(recipe, p) {
  return compile(recipe).dist(p[0], p[1], p[2]);
}
function gradient(dist, x, y, z, e = 1e-3) {
  const gx = dist(x + e, y, z) - dist(x - e, y, z), gy = dist(x, y + e, z) - dist(x, y - e, z), gz = dist(x, y, z + e) - dist(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}
function boundsOf(recipe) {
  const rec = normalize(recipe);
  if (rec.bounds) return rec.bounds.slice();
  const vis = stripHidden(rec.tree);
  return vis ? boundsNode(vis) : null;
}
function boundsNode(n0) {
  const prim = (n) => {
    switch (n.t) {
      case "sphere":
        return [-n.r, -n.r, -n.r, n.r, n.r, n.r];
      case "box":
      case "roundbox": {
        const [a, b, c] = n.size.map((v) => v / 2);
        return [-a, -b, -c, a, b, c];
      }
      case "capsule":
        return [-n.r, -n.h / 2 - n.r, -n.r, n.r, n.h / 2 + n.r, n.r];
      case "cylinder":
      case "cone":
        return [-n.r, -n.h / 2, -n.r, n.r, n.h / 2, n.r];
      case "torus": {
        const e = n.R + n.r;
        return [-e, -n.r, -e, e, n.r, e];
      }
      case "plane":
        return [-10, -10, -10, 10, 10, 10];
    }
  };
  const go = (n) => {
    let b;
    if (PRIMS.includes(n.t)) b = prim(n);
    else {
      const kb = n.children.map(go).filter(Boolean);
      if (n.t === "union") {
        if (!kb.length) return null;
        b = kb.reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[3], c[3]), Math.max(a[4], c[4]), Math.max(a[5], c[5])]);
        const g = n.k * 0.25;
        b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g];
      } else if (n.t === "subtract") {
        b = kb[0] || null;
        if (!b) return null;
      } else {
        if (kb.length < n.children.length) return null;
        b = kb.reduce((a, c) => [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2]), Math.min(a[3], c[3]), Math.min(a[4], c[4]), Math.min(a[5], c[5])]);
        if (b[0] >= b[3] || b[1] >= b[4] || b[2] >= b[5]) return null;
      }
    }
    if (n.mirror) {
      for (const [ax, ch] of [[0, "x"], [1, "y"], [2, "z"]]) if (n.mirror.includes(ch)) {
        const m = Math.max(Math.abs(b[ax]), Math.abs(b[ax + 3]));
        b[ax] = -m;
        b[ax + 3] = m;
      }
    }
    if (n.twist || n.bend) {
      const R = Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[1]), Math.abs(b[4])), Math.max(Math.abs(b[2]), Math.abs(b[5])));
      b = [-R, -R, -R, R, R, R];
    }
    if (n.shell) {
      const g = n.shell / 2;
      b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g];
    }
    if (n.pos || n.rot || n.scale) {
      const s = n.scale || [1, 1, 1], R = n.rot ? eulerMatrix(n.rot[0], n.rot[1], n.rot[2]) : [1, 0, 0, 0, 1, 0, 0, 0, 1], t = n.pos || [0, 0, 0];
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const x = (i & 1 ? b[3] : b[0]) * s[0], y = (i & 2 ? b[4] : b[1]) * s[1], z = (i & 4 ? b[5] : b[2]) * s[2];
        const w = [R[0] * x + R[1] * y + R[2] * z + t[0], R[3] * x + R[4] * y + R[5] * z + t[1], R[6] * x + R[7] * y + R[8] * z + t[2]];
        for (let a = 0; a < 3; a++) {
          lo[a] = Math.min(lo[a], w[a]);
          hi[a] = Math.max(hi[a], w[a]);
        }
      }
      b = [...lo, ...hi];
    }
    if (n.noise) {
      const g = n.noise.amp;
      b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g];
    }
    return b;
  };
  return go(n0);
}
function lipschitz(recipe) {
  const rec = normalize(recipe), b = boundsOf(rec), R = b ? Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[1]), Math.abs(b[4])), Math.max(Math.abs(b[2]), Math.abs(b[5]))) : 1;
  let L = 1;
  const go = (n) => {
    if (n.noise) L += n.noise.amp * n.noise.freq * 2;
    if (n.twist) L += Math.abs(n.twist * D2R) * R;
    if (n.bend) L += Math.abs(n.bend * D2R) * R;
    if (n.children) n.children.forEach(go);
  };
  go(rec.tree);
  return L;
}
function colliderBoxes(recipe, max = 48) {
  const rec = normalize(recipe), out = [], XF2 = ["pos", "rot", "scale", "twist", "bend", "shell", "noise"];
  const walk = (n, chain, carved) => {
    if (n.hidden || carved) return;
    const wrap = { ...Object.fromEntries(XF2.filter((k) => n[k] != null).map((k) => [k, n[k]])), mirror: n.mirror };
    if (n.children) n.children.forEach((c, i) => walk(c, chain.concat([wrap]), n.t === "subtract" && i > 0));
    else if (n.t !== "plane") {
      let node = { ...n, children: void 0 };
      delete node.children;
      delete node.mirror;
      for (const k of XF2) delete node[k];
      node = { ...node, ...Object.fromEntries(XF2.filter((k) => n[k] != null).map((k) => [k, n[k]])) };
      const mir = [n.mirror || ""];
      chain.slice().reverse().forEach((w) => mir.push(w.mirror || ""));
      let cur = node;
      for (const w of chain.slice().reverse()) {
        const t = { t: "union", k: 0, children: [cur] };
        for (const k of XF2) if (w[k] != null) t[k] = w[k];
        cur = t;
      }
      let b = boundsOf({ sdf: 1, tree: cur });
      if (!b) return;
      let boxes = [b];
      for (const m of mir) for (const [ax, ch] of [[0, "x"], [1, "y"], [2, "z"]]) if (m.includes(ch)) boxes = boxes.concat(boxes.map((q) => {
        const r = q.slice();
        r[ax] = -q[ax + 3];
        r[ax + 3] = -q[ax];
        return r;
      }));
      out.push(...boxes);
    }
  };
  walk(rec.tree, [], false);
  const toBox = (b) => ({ c: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], h: [(b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2] });
  if (out.length > max) {
    const all = out.reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[3], c[3]), Math.max(a[4], c[4]), Math.max(a[5], c[5])]);
    return [toBox(all)];
  }
  return out.map(toBox);
}

// src/core/depth.js
var plain = { elements: new Float32Array(16) };
function plainProjection(camera) {
  const e = camera.projectionMatrix.elements;
  if (!camera.reversedDepth || !camera.isPerspectiveCamera) return camera.projectionMatrix;
  const p = plain.elements, n = camera.near, f2 = camera.far;
  p.set(e);
  p[10] = -(f2 + n) / (f2 - n);
  p[14] = -2 * f2 * n / (f2 - n);
  return plain;
}

// assets/engine/n0engine.js
var N0Ambient = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0AmbientFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0ambient_free(ptr, 0);
  }
  /**
   * @returns {number}
   */
  dust_ptr() {
    const ret = wasm.n0ambient_dust_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  hits_ptr() {
    const ret = wasm.n0ambient_hits_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {boolean}
   */
  is_empty() {
    const ret = wasm.n0ambient_is_empty(this.__wbg_ptr);
    return ret !== 0;
  }
  /**
   * @returns {number}
   */
  len() {
    const ret = wasm.n0ambient_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {number} count
   * @param {number} seed
   * @param {Float32Array | number[]} min
   * @param {Float32Array | number[]} max
   * @param {number} floor_y
   * @param {number} respawn_y
   */
  constructor(count, seed, min, max, floor_y, respawn_y) {
    const val3 = +count;
    const val4 = +seed;
    const val5 = +floor_y;
    const val6 = +respawn_y;
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passArrayF32ToWasm0(min, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArrayF32ToWasm0(max, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 4, 4);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 4, 4);
      }
      throw e;
    }
    const ret = wasm.n0ambient_new(val3, val4, ptr0, len0, ptr1, len1, val5, val6);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    this.__wbg_ptr = ret[0];
    N0AmbientFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * Ray against world-space boxes (min xyz, max xyz per box). Returns how many were hit; `hits_ptr()` holds their indices nearest first.
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} dx
   * @param {number} dy
   * @param {number} dz
   * @param {Float32Array | number[]} boxes
   * @returns {number}
   */
  pick(ox, oy, oz, dx, dy, dz, boxes) {
    const val2 = +ox;
    const val3 = +oy;
    const val4 = +oz;
    const val5 = +dx;
    const val6 = +dy;
    const val7 = +dz;
    const ptr0 = passArrayF32ToWasm0(boxes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0ambient_pick(this.__wbg_ptr, val2, val3, val4, val5, val6, val7, ptr0, len0);
    return ret >>> 0;
  }
  /**
   * @param {number} dt
   */
  step(dt) {
    wasm.n0ambient_step(this.__wbg_ptr, dt);
  }
};
if (Symbol.dispose) N0Ambient.prototype[Symbol.dispose] = N0Ambient.prototype.free;
var N0Engine = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0EngineFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0engine_free(ptr, 0);
  }
  /**
   * @returns {number}
   */
  alpha() {
    const ret = wasm.n0engine_alpha(this.__wbg_ptr);
    return ret;
  }
  clear_error() {
    wasm.n0engine_clear_error(this.__wbg_ptr);
  }
  /**
   * @returns {number}
   */
  cmd_capacity() {
    const ret = wasm.n0engine_cmd_capacity(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  cmd_ptr() {
    const ret = wasm.n0engine_cmd_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * Frustum-cull the scene with a column-major view-projection matrix; visible world matrices land in `visible_ptr`.
   * @param {Float32Array | number[]} view_proj
   * @returns {number}
   */
  cull(view_proj) {
    const ptr0 = passArrayF32ToWasm0(view_proj, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0engine_cull(this.__wbg_ptr, ptr0, len0);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @param {Uint8Array | number[]} bytes
   * @param {Float32Array} h
   * @returns {number}
   */
  delta_apply(bytes, h) {
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 4, 4);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 1, 1);
      }
      throw e;
    }
    const ret = wasm.n0engine_delta_apply(this.__wbg_ptr, ptr0, len0, ptr1, len1, h);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @param {Float32Array | number[]} h
   * @param {Float32Array | number[]} base
   * @returns {Uint8Array}
   */
  delta_encode(h, base2) {
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArrayF32ToWasm0(base2, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 4, 4);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 4, 4);
      }
      throw e;
    }
    const ret = wasm.n0engine_delta_encode(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    if (ret[3]) {
      throw takeFromExternrefTable0(ret[2]);
    }
    var v32 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v32;
  }
  /**
   * @returns {number}
   */
  dt() {
    const ret = wasm.n0engine_dt(this.__wbg_ptr);
    return ret;
  }
  /**
   * @param {Float32Array} h
   * @param {number} iterations
   * @param {number} talus
   */
  erode_cpu(h, iterations, talus) {
    const val2 = +iterations;
    const val3 = +talus;
    var ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
    var len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0engine_erode_cpu(this.__wbg_ptr, ptr0, len0, h, val2, val3);
    if (ret[1]) {
      throw takeFromExternrefTable0(ret[0]);
    }
  }
  /**
   * @returns {number}
   */
  events_len() {
    const ret = wasm.n0engine_events_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  events_ptr() {
    const ret = wasm.n0engine_events_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {number} words
   * @returns {number}
   */
  flush_commands(words) {
    const ret = wasm.n0engine_flush_commands(this.__wbg_ptr, words);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * Record a frame time (ms) and advance the clock; returns the number of fixed steps to run.
   * @param {number} raw_ms
   * @returns {number}
   */
  frame(raw_ms) {
    const ret = wasm.n0engine_frame(this.__wbg_ptr, raw_ms);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  grass_cols_ptr() {
    const ret = wasm.n0engine_grass_cols_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  grass_mats_ptr() {
    const ret = wasm.n0engine_grass_mats_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {boolean}
   */
  static has_gpu_support() {
    const ret = wasm.n0engine_has_gpu_support();
    return ret !== 0;
  }
  /**
   * @param {number} handle
   * @returns {boolean}
   */
  is_alive(handle) {
    const ret = wasm.n0engine_is_alive(this.__wbg_ptr, handle);
    return ret !== 0;
  }
  /**
   * @returns {string}
   */
  last_error() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.n0engine_last_error(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * @returns {number}
   */
  mesh_p_ptr() {
    const ret = wasm.n0engine_mesh_p_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  mesh_t_len() {
    const ret = wasm.n0engine_mesh_t_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  mesh_t_ptr() {
    const ret = wasm.n0engine_mesh_t_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  constructor() {
    const ret = wasm.n0engine_new();
    this.__wbg_ptr = ret;
    N0EngineFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * JS measures a kernel call (it has the clock) and reports it here so the totals sit next to frame stats.
   * @param {number} ms
   */
  record_kernel(ms) {
    wasm.n0engine_record_kernel(this.__wbg_ptr, ms);
  }
  /**
   * @param {number} seed
   * @param {boolean} blank
   * @param {Float32Array | number[]} h
   * @param {Uint8Array | number[]} paint
   * @param {number} max
   * @returns {number}
   */
  scatter_grass(seed, blank, h, paint, max) {
    const val3 = +seed;
    const val4 = +blank;
    const val5 = +max;
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArray8ToWasm0(paint, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 1, 1);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 4, 4);
      }
      throw e;
    }
    const ret = wasm.n0engine_scatter_grass(this.__wbg_ptr, val3, val4, ptr0, len0, ptr1, len1, val5);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @returns {number}
   */
  scene_len() {
    const ret = wasm.n0engine_scene_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {string} json
   * @returns {number}
   */
  scene_load_json(json) {
    const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0engine_scene_load_json(this.__wbg_ptr, ptr0, len0);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @returns {string}
   */
  scene_to_json() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.n0engine_scene_to_json(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * Fills the engine's grid buffer (`sdf_ptr`, returned length) for a triangle mesh; `dims` is [nx, ny, nz], `min` the grid origin.
   * @param {Float32Array | number[]} positions
   * @param {Uint32Array | number[]} indices
   * @param {Float64Array | number[]} min
   * @param {number} cell
   * @param {Uint32Array | number[]} dims
   * @param {boolean} watertight
   * @param {number} shell
   * @returns {number}
   */
  sdf_grid(positions, indices, min, cell, dims, watertight, shell) {
    const val5 = +cell;
    const val6 = +watertight;
    const val7 = +shell;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
      ptr0 = passArrayF32ToWasm0(positions, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArray32ToWasm0(indices, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
      ptr2 = passArrayF64ToWasm0(min, wasm.__wbindgen_malloc);
      len2 = WASM_VECTOR_LEN;
      ptr3 = passArray32ToWasm0(dims, wasm.__wbindgen_malloc);
      len3 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr3) {
        wasm.__wbindgen_free(ptr3, len3 * 4, 4);
      }
      if (ptr2) {
        wasm.__wbindgen_free(ptr2, len2 * 8, 8);
      }
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 4, 4);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 4, 4);
      }
      throw e;
    }
    const ret = wasm.n0engine_sdf_grid(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, val5, ptr3, len3, val6, val7);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * SDF surface-nets core. `nodes` is the flattened tree (see src/sdf/rustmesh.js). Returns the vertex count, or -1 past the vertex limit.
   * @param {Float64Array | number[]} nodes
   * @param {Float64Array | number[]} o
   * @param {Uint32Array | number[]} n
   * @param {number} h
   * @param {number} lp
   * @param {boolean} sharp
   * @param {number} refine
   * @param {number} max_verts
   * @returns {number}
   */
  sdf_mesh(nodes, o, n, h, lp, sharp, refine, max_verts) {
    const val4 = +h;
    const val5 = +lp;
    const val6 = +sharp;
    const val7 = +refine;
    const val8 = +max_verts;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
      ptr0 = passArrayF64ToWasm0(nodes, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArrayF64ToWasm0(o, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
      ptr2 = passArray32ToWasm0(n, wasm.__wbindgen_malloc);
      len2 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr2) {
        wasm.__wbindgen_free(ptr2, len2 * 4, 4);
      }
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 8, 8);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 8, 8);
      }
      throw e;
    }
    const ret = wasm.n0engine_sdf_mesh(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, val4, val5, val6, val7, val8);
    return ret;
  }
  /**
   * @returns {number}
   */
  sdf_ptr() {
    const ret = wasm.n0engine_sdf_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * Writes [fps, avg ms, median ms, p95 ms, p99 ms, max ms, samples, kernel ms, kernel calls] into `out`.
   * @param {Float64Array} out
   */
  stats_into(out) {
    var ptr0 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
    var len0 = WASM_VECTOR_LEN;
    wasm.n0engine_stats_into(this.__wbg_ptr, ptr0, len0, out);
  }
  /**
   * Generate heights (and biome paint) into engine-owned buffers; read them with the views below.
   * @param {number} seed
   * @param {number} preset
   */
  terrain_generate(seed, preset) {
    const ret = wasm.n0engine_terrain_generate(this.__wbg_ptr, seed, preset);
    if (ret[1]) {
      throw takeFromExternrefTable0(ret[0]);
    }
  }
  /**
   * @returns {number}
   */
  terrain_h_len() {
    const ret = wasm.n0engine_terrain_h_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  terrain_h_ptr() {
    const ret = wasm.n0engine_terrain_h_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  terrain_paint_len() {
    const ret = wasm.n0engine_terrain_paint_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  terrain_paint_ptr() {
    const ret = wasm.n0engine_terrain_paint_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {string}
   */
  static version() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.n0engine_version();
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * @returns {number}
   */
  visible_ptr() {
    const ret = wasm.n0engine_visible_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
};
if (Symbol.dispose) N0Engine.prototype[Symbol.dispose] = N0Engine.prototype.free;
var N0Launcher = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0LauncherFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0launcher_free(ptr, 0);
  }
  /**
   * @param {string} path
   * @param {string} query
   * @returns {number}
   */
  static cache_class(path, query) {
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passStringToWasm0(path, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passStringToWasm0(query, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 1, 1);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 1, 1);
      }
      throw e;
    }
    const ret = wasm.n0launcher_cache_class(ptr0, len0, ptr1, len1);
    return ret;
  }
  /**
   * @param {number} apps
   */
  constructor(apps) {
    const ret = wasm.n0launcher_new(apps);
    this.__wbg_ptr = ret;
    N0LauncherFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * event 0 = idle, 1 = intent. Returns the number of (app, depth) pairs; read them with `plan_ptr()` as u32 pairs (depth 1 = deep).
   * @param {number} event
   * @param {number} app
   * @param {number} last
   * @param {boolean} save
   * @returns {number}
   */
  plan(event, app, last, save) {
    const ret = wasm.n0launcher_plan(this.__wbg_ptr, event, app, last, save);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  plan_ptr() {
    const ret = wasm.n0launcher_plan_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
};
if (Symbol.dispose) N0Launcher.prototype[Symbol.dispose] = N0Launcher.prototype.free;
var N0RoomAnim = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0RoomAnimFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0roomanim_free(ptr, 0);
  }
  /**
   * @param {Float32Array | number[]} phase
   * @param {Float32Array | number[]} speed
   */
  constructor(phase, speed) {
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passArrayF32ToWasm0(phase, wasm.__wbindgen_malloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passArrayF32ToWasm0(speed, wasm.__wbindgen_malloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 4, 4);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 4, 4);
      }
      throw e;
    }
    const ret = wasm.n0roomanim_new(ptr0, len0, ptr1, len1);
    this.__wbg_ptr = ret;
    N0RoomAnimFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * @returns {number}
   */
  out_len() {
    const ret = wasm.n0roomanim_out_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  out_ptr() {
    const ret = wasm.n0roomanim_out_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {boolean} blinds_up
   * @param {boolean} drawer_open
   * @param {boolean} kb_up
   */
  set_targets(blinds_up, drawer_open, kb_up) {
    wasm.n0roomanim_set_targets(this.__wbg_ptr, blinds_up, drawer_open, kb_up);
  }
  /**
   * @param {number} t
   * @param {number} dt
   */
  step(t, dt) {
    wasm.n0roomanim_step(this.__wbg_ptr, t, dt);
  }
};
if (Symbol.dispose) N0RoomAnim.prototype[Symbol.dispose] = N0RoomAnim.prototype.free;
var N0Springs = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0SpringsFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0springs_free(ptr, 0);
  }
  /**
   * @returns {boolean}
   */
  is_empty() {
    const ret = wasm.n0springs_is_empty(this.__wbg_ptr);
    return ret !== 0;
  }
  /**
   * @returns {number}
   */
  len() {
    const ret = wasm.n0springs_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {number} n
   * @param {number} response
   */
  constructor(n, response) {
    const ret = wasm.n0springs_new(n, response);
    this.__wbg_ptr = ret;
    N0SpringsFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * @param {number} i
   * @param {number} t
   */
  set_target(i, t) {
    wasm.n0springs_set_target(this.__wbg_ptr, i, t);
  }
  /**
   * @param {number} i
   * @param {number} t
   */
  snap(i, t) {
    wasm.n0springs_snap(this.__wbg_ptr, i, t);
  }
  /**
   * Returns true while anything is still moving.
   * @param {number} dt
   * @returns {boolean}
   */
  step(dt) {
    const ret = wasm.n0springs_step(this.__wbg_ptr, dt);
    return ret !== 0;
  }
  /**
   * @returns {number}
   */
  values_ptr() {
    const ret = wasm.n0springs_values_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
};
if (Symbol.dispose) N0Springs.prototype[Symbol.dispose] = N0Springs.prototype.free;
var N0Voxel = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    N0VoxelFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_n0voxel_free(ptr, 0);
  }
  /**
   * `v` = [ax, ay, az, bx, by, bz, r, k]; op 0 add, 1 dig, 2 paint; shape 0 sphere, 1 box, 2 capsule a to b. Returns samples changed.
   * @param {number} op
   * @param {number} shape
   * @param {Float64Array | number[]} v
   * @param {number} mat
   * @returns {number}
   */
  brush(op, shape, v, mat) {
    const val2 = +op;
    const val3 = +shape;
    const val4 = +mat;
    const ptr0 = passArrayF64ToWasm0(v, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0voxel_brush(this.__wbg_ptr, val2, val3, ptr0, len0, val4);
    return ret >>> 0;
  }
  /**
   * Chunk keys a brush can touch, flat [cx, cy, cz, ...]; snapshot them before and after a brush for undo.
   * @param {number} shape
   * @param {Float64Array | number[]} v
   * @returns {Int32Array}
   */
  brush_keys(shape, v) {
    const val2 = +shape;
    const ptr0 = passArrayF64ToWasm0(v, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0voxel_brush_keys(this.__wbg_ptr, val2, ptr0, len0);
    var v32 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v32;
  }
  /**
   * @returns {number}
   */
  chunk_count() {
    const ret = wasm.n0voxel_chunk_count(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  static chunk_size() {
    const ret = wasm.n0voxel_chunk_size();
    return ret >>> 0;
  }
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @returns {number}
   */
  dist_at(x, y, z) {
    const ret = wasm.n0voxel_dist_at(this.__wbg_ptr, x, y, z);
    return ret;
  }
  /**
   * @returns {number}
   */
  edited_count() {
    const ret = wasm.n0voxel_edited_count(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * Base ground height on an n x n grid (see voxel.rs far_heights).
   * @param {number} x0
   * @param {number} z0
   * @param {number} step
   * @param {number} n
   * @returns {Float32Array}
   */
  far_heights(x0, z0, step, n) {
    const ret = wasm.n0voxel_far_heights(this.__wbg_ptr, x0, z0, step, n);
    var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
  }
  /**
   * @returns {number}
   */
  idx_len() {
    const ret = wasm.n0voxel_idx_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  idx_ptr() {
    const ret = wasm.n0voxel_idx_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {Uint8Array | number[]} bytes
   * @returns {number}
   */
  load(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0voxel_load(this.__wbg_ptr, ptr0, len0);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @returns {number}
   */
  mat_ptr() {
    const ret = wasm.n0voxel_mat_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * Mesh one chunk; returns the triangle count (0 = nothing to draw). Read the result through the *_ptr/*_len views before the next call.
   * @param {number} cx
   * @param {number} cy
   * @param {number} cz
   * @returns {number}
   */
  mesh_chunk(cx, cy, cz) {
    const ret = wasm.n0voxel_mesh_chunk(this.__wbg_ptr, cx, cy, cz);
    return ret >>> 0;
  }
  /**
   * @param {number} seed
   * @param {number} level
   * @param {number} amp
   * @param {number} freq
   * @param {number} h
   */
  constructor(seed, level, amp, freq, h) {
    const ret = wasm.n0voxel_new(seed, level, amp, freq, h);
    this.__wbg_ptr = ret;
    N0VoxelFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * @returns {number}
   */
  nrm_ptr() {
    const ret = wasm.n0voxel_nrm_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  pos_len() {
    const ret = wasm.n0voxel_pos_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  pos_ptr() {
    const ret = wasm.n0voxel_pos_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * Sphere-trace; hit distance or -1.
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} dx
   * @param {number} dy
   * @param {number} dz
   * @param {number} max
   * @returns {number}
   */
  raycast(ox, oy, oz, dx, dy, dz, max) {
    const ret = wasm.n0voxel_raycast(this.__wbg_ptr, ox, oy, oz, dx, dy, dz, max);
    return ret;
  }
  /**
   * @param {Uint8Array | number[]} bytes
   * @returns {number}
   */
  restore(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0voxel_restore(this.__wbg_ptr, ptr0, len0);
    if (ret[2]) {
      throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
  }
  /**
   * @returns {Uint8Array}
   */
  save() {
    const ret = wasm.n0voxel_save(this.__wbg_ptr);
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
  }
  /**
   * @param {Int32Array | number[]} keys
   * @returns {Uint8Array}
   */
  snapshot(keys) {
    const ptr0 = passArray32ToWasm0(keys, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.n0voxel_snapshot(this.__wbg_ptr, ptr0, len0);
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
  }
  /**
   * Stale chunks, flat [cx, cy, cz, ...], drained.
   * @returns {Int32Array}
   */
  take_dirty() {
    const ret = wasm.n0voxel_take_dirty(this.__wbg_ptr);
    var v1 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
  }
};
if (Symbol.dispose) N0Voxel.prototype[Symbol.dispose] = N0Voxel.prototype.free;
var N0AmbientFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0ambient_free(ptr, 1));
var N0EngineFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0engine_free(ptr, 1));
var N0LauncherFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0launcher_free(ptr, 1));
var N0RoomAnimFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0roomanim_free(ptr, 1));
var N0SpringsFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0springs_free(ptr, 1));
var N0VoxelFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_n0voxel_free(ptr, 1));
function getArrayF32FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}
function getArrayI32FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}
function getArrayU8FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}
var cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
  if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
    cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
  }
  return cachedFloat32ArrayMemory0;
}
var cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
  if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
    cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
  }
  return cachedFloat64ArrayMemory0;
}
var cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
  if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
    cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
  }
  return cachedInt32ArrayMemory0;
}
function getStringFromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}
var cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
  if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
    cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
  }
  return cachedUint32ArrayMemory0;
}
var cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
  if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
    cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
  }
  return cachedUint8ArrayMemory0;
}
function passArray32ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 4, 4) >>> 0;
  getUint32ArrayMemory0().set(arg, ptr / 4);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function passArray8ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 1, 1) >>> 0;
  getUint8ArrayMemory0().set(arg, ptr / 1);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function passArrayF32ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 4, 4) >>> 0;
  getFloat32ArrayMemory0().set(arg, ptr / 4);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function passArrayF64ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 8, 8) >>> 0;
  getFloat64ArrayMemory0().set(arg, ptr / 8);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function passStringToWasm0(arg, malloc, realloc) {
  if (realloc === void 0) {
    const buf = cachedTextEncoder.encode(arg);
    const ptr2 = malloc(buf.length, 1) >>> 0;
    getUint8ArrayMemory0().subarray(ptr2, ptr2 + buf.length).set(buf);
    WASM_VECTOR_LEN = buf.length;
    return ptr2;
  }
  let len = arg.length;
  let ptr = malloc(len, 1) >>> 0;
  const mem = getUint8ArrayMemory0();
  let offset = 0;
  for (; offset < len; offset++) {
    const code = arg.charCodeAt(offset);
    if (code > 127) break;
    mem[ptr + offset] = code;
  }
  if (offset !== len) {
    if (offset !== 0) {
      arg = arg.slice(offset);
    }
    ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
    const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
    const ret = cachedTextEncoder.encodeInto(arg, view);
    offset += ret.written;
    ptr = realloc(ptr, len, offset, 1) >>> 0;
  }
  WASM_VECTOR_LEN = offset;
  return ptr;
}
function takeFromExternrefTable0(idx) {
  const value = wasm.__wbindgen_externrefs.get(idx);
  wasm.__externref_table_dealloc(idx);
  return value;
}
var cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
cachedTextDecoder.decode();
var MAX_SAFARI_DECODE_BYTES = 2146435072;
var numBytesDecoded = 0;
function decodeText(bytes) {
  numBytesDecoded += bytes.length;
  if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
    cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
    cachedTextDecoder.decode();
    numBytesDecoded = bytes.length;
  }
  return cachedTextDecoder.decode(bytes);
}
var cachedTextEncoder = new TextEncoder();
if (!("encodeInto" in cachedTextEncoder)) {
  cachedTextEncoder.encodeInto = function(arg, view) {
    const buf = cachedTextEncoder.encode(arg);
    view.set(buf);
    return {
      read: arg.length,
      written: buf.length
    };
  };
}
var WASM_VECTOR_LEN = 0;
var wasm;

// src/core/rustcore.js
var PRESETS = ["coast", "blank", "city", "desert", "highlands"];
var rust = {
  ok: false,
  error: null,
  version: null,
  wasmBytes: 0,
  initMs: 0,
  eng: null,
  mem: null,
  mod: null,
  view: null,
  viewCanvas: null,
  viewError: null,
  viewVer: { h: -1, p: -1, g: -1 },
  viewStats: new Float64Array(4),
  vp: new Float32Array(16),
  gpu: null,
  gpuError: null,
  gpuCaps: null,
  gpuState: "off",
  // off | loading | ready | unavailable
  calls: 0,
  stats: new Float64Array(9),
  /** One call per rendered frame. */
  frame(ms) {
    if (this.ok && ms > 0 && ms < 1e3) return this.eng.frame(ms);
    return 0;
  },
  /** Frame statistics from the Rust ring buffer: fps, avg, median, p95, p99, max (ms), samples, kernel ms, kernel calls. */
  summary() {
    if (!this.ok) return null;
    const s = this.stats;
    this.eng.stats_into(s);
    return { fps: +s[0].toFixed(1), avgMs: +s[1].toFixed(2), medianMs: +s[2].toFixed(2), p95Ms: +s[3].toFixed(2), p99Ms: +s[4].toFixed(2), maxMs: +s[5].toFixed(2), samples: s[6], kernelMs: +s[7].toFixed(2), kernelCalls: s[8] };
  },
  /** Time a kernel and report it to the engine so totals sit next to frame stats. */
  timed(fn) {
    const t = performance.now();
    try {
      return fn();
    } finally {
      this.eng.record_kernel(performance.now() - t);
      this.calls++;
    }
  },
  f32(ptr, len) {
    return new Float32Array(this.mem.buffer, ptr, len);
  },
  u8(ptr, len) {
    return new Uint8Array(this.mem.buffer, ptr, len);
  },
  /** Fill `h` (and `paint` for biomes) from a seed. Returns false when Rust is unavailable or failed, so the caller runs its JS generator. */
  generateTerrain(seed, preset, h, paint) {
    if (!this.ok) return false;
    const id = PRESETS.indexOf(preset);
    if (id < 0) return false;
    try {
      this.timed(() => this.eng.terrain_generate(seed | 0, id));
      h.set(this.f32(this.eng.terrain_h_ptr(), this.eng.terrain_h_len()));
      if (id >= 2) paint.set(this.u8(this.eng.terrain_paint_ptr(), this.eng.terrain_paint_len()));
      else paint.fill(0);
      return true;
    } catch (e) {
      this.fail(e);
      return false;
    }
  },
  /** Grass instances straight into the InstancedMesh arrays. Returns the instance count, or -1 to ask for the JS path. */
  scatterGrass(seed, blank, h, paint, max, mats, cols) {
    if (!this.ok) return -1;
    try {
      const n = this.timed(() => this.eng.scatter_grass(seed | 0, !!blank, h, paint, max));
      mats.set(this.f32(this.eng.grass_mats_ptr(), n * 16));
      cols.set(this.f32(this.eng.grass_cols_ptr(), n * 3));
      return n;
    } catch (e) {
      this.fail(e);
      return -1;
    }
  },
  /** Sparse height delta (same bytes the JS packer made). Returns null to ask for the JS path. */
  deltaEncode(h, base2) {
    if (!this.ok) return null;
    try {
      return this.timed(() => this.eng.delta_encode(h, base2));
    } catch (e) {
      this.fail(e);
      return null;
    }
  },
  deltaApply(bytes, h) {
    if (!this.ok) return -1;
    try {
      return this.timed(() => this.eng.delta_apply(bytes, h));
    } catch (e) {
      this.fail(e);
      return -1;
    }
  },
  /** Studio: mesh to signed-distance grid (src/sdf/grid.js opts.rustGrid). Returns a fresh Float32Array or null to use the JS query. */
  sdfGrid(positions, indices, { min, cell, dims, watertight, shell }) {
    if (!this.ok) return null;
    try {
      const total = this.timed(() => this.eng.sdf_grid(positions, indices, Float64Array.from(min), cell, Uint32Array.from(dims), !!watertight, shell));
      return this.f32(this.eng.sdf_ptr(), total).slice();
    } catch (e) {
      this.fail(e);
      return null;
    }
  },
  /** Thermal erosion on the CPU kernel, in place. */
  erodeCpu(h, iterations, talus) {
    if (!this.ok) return false;
    try {
      this.timed(() => this.eng.erode_cpu(h, iterations, talus));
      return true;
    } catch (e) {
      this.fail(e);
      return false;
    }
  },
  /** Thermal erosion on the GPU (one upload, all iterations in one submission, one readback). Resolves to {ms, gpuMs} or null. */
  async erodeGpu(h, iterations, talus) {
    if (this.gpuState !== "ready") return null;
    const t = performance.now();
    try {
      const out = await this.gpu.erode(h, iterations, talus);
      h.set(out);
      return { ms: performance.now() - t, gpuMs: this.gpu.last_gpu_ms() };
    } catch (e) {
      this.gpuError = String(e?.message || e);
      this.gpuState = "unavailable";
      return null;
    }
  },
  /** Rust WebGPU scene view (terrain, sea, grass) in a corner canvas. Approximated: not the three.js look, no entities or sky. */
  async startView() {
    if (this.view) return true;
    if (this.gpuState === "off") await initGpu();
    for (let i = 0; i < 80 && this.gpuState === "loading"; i++) await new Promise((r) => setTimeout(r, 100));
    if (this.gpuState !== "ready" || !this.mod.N0View) {
      this.viewError = this.gpuError || "WebGPU module not ready";
      return false;
    }
    const c = document.createElement("canvas");
    c.id = "rustview";
    c.setAttribute("aria-label", "Rust WebGPU view");
    c.style.cssText = "position:fixed;right:8px;bottom:8px;width:44vw;max-width:520px;z-index:8;pointer-events:none;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.25)";
    this.sizeCanvas(c);
    document.body.appendChild(c);
    try {
      this.view = await this.mod.N0View.create(c);
      this.viewCanvas = c;
      this.viewVer = { h: -1, p: -1, g: -1 };
      this.viewError = null;
      return true;
    } catch (e) {
      c.remove();
      this.viewError = String(e?.message || e);
      return false;
    }
  },
  sizeCanvas(c) {
    const w = Math.min(innerWidth * 0.44, 520), dpr = Math.min(devicePixelRatio || 1, 2);
    c.style.aspectRatio = innerWidth + " / " + innerHeight;
    c.width = Math.max(2, Math.round(w * dpr));
    c.height = Math.max(2, Math.round(w * dpr * innerHeight / innerWidth));
  },
  stopView() {
    if (!this.view) return;
    this.viewCanvas.remove();
    try {
      this.view.free();
    } catch (_) {
    }
    this.view = this.viewCanvas = null;
  },
  /** One call per frame while the view is on: uploads only what changed, then one render call with the camera matrix. */
  drawView(camera, terrain, grass, waterLevel, time) {
    const v = this.view;
    if (!v) return;
    try {
      const c = this.viewCanvas, w = Math.min(innerWidth * 0.44, 520), dpr = Math.min(devicePixelRatio || 1, 2), W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(w * dpr * innerHeight / innerWidth));
      if (c.width !== W || c.height !== H) {
        this.sizeCanvas(c);
        v.resize(c.width, c.height);
      }
      const ver = this.viewVer;
      if (ver.h !== terrain.hTex.version) {
        v.upload_heights(terrain.h);
        ver.h = terrain.hTex.version;
      }
      if (ver.p !== terrain.pTex.version) {
        v.upload_paint(terrain.paint);
        ver.p = terrain.pTex.version;
      }
      const gm = grass.mesh.instanceMatrix;
      if (ver.g !== gm.version + ":" + grass.mesh.count) {
        v.upload_grass(gm.array, grass.mesh.instanceColor.array, grass.mesh.count);
        ver.g = gm.version + ":" + grass.mesh.count;
      }
      const a = plainProjection(camera).elements, b = camera.matrixWorldInverse.elements, o = this.vp;
      for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) o[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
      const p = camera.position;
      v.render(o, p.x, p.y, p.z, time, waterLevel);
    } catch (e) {
      this.viewError = String(e?.message || e);
      this.stopView();
    }
  },
  viewInfo() {
    if (!this.view) return { on: false, error: this.viewError };
    this.view.stats_into(this.viewStats);
    const s = this.viewStats;
    return { on: true, adapter: this.view.adapter(), drawCalls: s[0], triangles: s[1], gpuMs: s[2] < 0 ? null : +s[2].toFixed(3), frames: s[3] };
  },
  fail(e) {
    this.error = String(e?.message || e);
    console.warn("[n0 engine]", this.error);
    try {
      this.eng.clear_error();
    } catch (_) {
    }
  },
  info() {
    return { rust: this.ok, version: this.version, wasmKB: Math.round(this.wasmBytes / 1024), error: this.error, gpu: this.gpuState, gpuError: this.gpuError, gpuAdapter: this.gpuCaps ? (this.gpuCaps.name.trim() || "adapter") + " (" + this.gpuCaps.backend + ")" : null, initMs: +this.initMs.toFixed(1), wasmMemKB: this.mem ? this.mem.buffer.byteLength >> 10 : 0, view: this.viewInfo(), ...this.summary() || {} };
  }
};
var base = new URL(globalThis.__N0_PLAYER__ ? "./assets/engine/" : "./engine/", import.meta.url);
rust.engineURL = base;
async function initGpu() {
  if (rust.gpuState !== "off") return rust.gpu;
  if (typeof navigator === "undefined" || !navigator.gpu || new URLSearchParams(location.search).get("gpu") === "0") {
    rust.gpuState = "unavailable";
    rust.gpuError = "WebGPU not available";
    return null;
  }
  rust.gpuState = "loading";
  try {
    const mod = await import(
      /* @vite-ignore */
      new URL("gpu/n0engine_gpu.js", base).href
    );
    rust.mod = mod;
    await mod.default({ module_or_path: new URL("gpu/n0engine_gpu_bg.wasm", base) });
    rust.gpu = await mod.N0Gpu.create();
    rust.gpuCaps = JSON.parse(rust.gpu.caps_json());
    rust.gpuState = "ready";
  } catch (e) {
    rust.gpuState = "unavailable";
    rust.gpuError = String(e?.message || e);
  }
  return rust.gpu;
}

// src/sdf/rustmesh.js
var STRIDE = 40;
var D2R2 = Math.PI / 180;
var KIND = { sphere: 0, box: 1, roundbox: 2, capsule: 3, cylinder: 4, cone: 5, torus: 6, plane: 7, union: 10, subtract: 11, intersect: 12 };
function flatten(tree, minShell = 0) {
  const out = [];
  const put = (n, box) => {
    const at = out.length;
    out.length += STRIDE;
    out.fill(0, at, at + STRIDE);
    const r = out;
    let flags = 0;
    r[at] = KIND[n.t];
    r[at + 1] = n.mat != null ? n.mat : -1;
    r[at + 3] = n.k || 0;
    const mir = n.mirror || "", sh = n.shell ? Math.max(n.shell, minShell) : 0, tw = (n.twist || 0) * D2R2, bd = (n.bend || 0) * D2R2;
    if (n.pos || n.rot || n.scale || mir || tw || bd || sh || n.noise) flags |= 1;
    if (mir.includes("x")) flags |= 2;
    if (mir.includes("y")) flags |= 4;
    if (mir.includes("z")) flags |= 8;
    if (n.pos) {
      r[at + 5] = n.pos[0];
      r[at + 6] = n.pos[1];
      r[at + 7] = n.pos[2];
    }
    if (n.rot) {
      flags |= 16;
      const m = eulerMatrix(n.rot[0], n.rot[1], n.rot[2]);
      const T = [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
      for (let i = 0; i < 9; i++) r[at + 8 + i] = T[i];
    }
    const sc = n.scale;
    r[at + 17] = sc ? 1 / sc[0] : 1;
    r[at + 18] = sc ? 1 / sc[1] : 1;
    r[at + 19] = sc ? 1 / sc[2] : 1;
    r[at + 20] = sc ? Math.min(sc[0], sc[1], sc[2]) : 1;
    r[at + 21] = tw;
    r[at + 22] = bd;
    r[at + 23] = sh;
    if (n.noise) {
      flags |= 32;
      r[at + 24] = n.noise.amp;
      r[at + 25] = n.noise.freq;
      r[at + 26] = n.noise.seed;
    }
    r[at + 4] = flags;
    if (PRIMS.includes(n.t)) {
      const P2 = at + 27;
      switch (n.t) {
        case "sphere":
          r[P2] = n.r;
          break;
        case "box":
          r[P2] = n.size[0] / 2;
          r[P2 + 1] = n.size[1] / 2;
          r[P2 + 2] = n.size[2] / 2;
          break;
        case "roundbox":
          r[P2] = n.r;
          r[P2 + 1] = Math.max(0, n.size[0] / 2 - n.r);
          r[P2 + 2] = Math.max(0, n.size[1] / 2 - n.r);
          r[P2 + 3] = Math.max(0, n.size[2] / 2 - n.r);
          break;
        case "capsule":
          r[P2] = n.h / 2;
          r[P2 + 1] = n.r;
          break;
        case "cylinder":
          r[P2] = n.r;
          r[P2 + 1] = n.h / 2;
          break;
        case "cone":
          r[P2] = n.r;
          r[P2 + 1] = n.h;
          r[P2 + 2] = n.h / 2;
          r[P2 + 3] = n.r * n.r + n.h * n.h;
          break;
        case "torus":
          r[P2] = n.R;
          r[P2 + 1] = n.r;
          break;
        case "plane":
          r[P2] = n.n[0];
          r[P2 + 1] = n.n[1];
          r[P2 + 2] = n.n[2];
          r[P2 + 3] = n.d;
          break;
      }
    } else {
      r[at + 2] = n.children.length;
      const useBox = n.children.length > 3 && n.t !== "intersect";
      for (const c of n.children) put(c, useBox ? cullBox(c) : null);
    }
    if (box) {
      r[at + 31] = 1;
      for (let i = 0; i < 6; i++) r[at + 32 + i] = box[i];
    }
    r[at + 38] = out.length / STRIDE;
  };
  if (tree) put(tree, null);
  return Float64Array.from(out);
}
function rustCoreFor(fn, rec, minShell) {
  if (!rust.ok || !rust.eng || !rust.eng.sdf_mesh) return null;
  const vis = stripHidden(rec.tree);
  if (!vis) return null;
  const nodes = flatten(vis, minShell);
  return (o, n, h, p) => {
    try {
      const e = rust.eng, nv = e.sdf_mesh(nodes, Float64Array.from(o), Uint32Array.from(n), h, p.lipschitz, p.sharp, p.refine, p.maxVertices);
      if (nv < 0) return null;
      const buf = rust.mem.buffer, P2 = new Float32Array(buf, e.mesh_p_ptr(), nv * 3).slice(), tris = new Uint32Array(buf, e.mesh_t_ptr(), e.mesh_t_len()).slice();
      return { P: P2, tris };
    } catch (err) {
      rust.fail(err);
      return null;
    }
  };
}

// src/sdf/mesh.js
var LimitError = class extends SdfError {
  constructor(limit, max, msg) {
    super(msg);
    this.limit = limit;
    this.max = max;
  }
};
function hashMesh(m) {
  let h = 2166136261;
  for (const a of [m.positions, m.indices]) {
    const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    for (let i = 0; i < u.length; i++) {
      h ^= u[i];
      h = Math.imul(h, 16777619);
    }
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
var CORNER = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
var EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function mesh(field, bounds, opts = {}) {
  const res = Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(opts.res || 48)));
  const maxVerts = opts.maxVertices || LIMITS.vertices;
  const crease = opts.crease == null ? 40 : opts.crease, matAt = opts.matAt || null, refine = opts.refine == null ? 1 : opts.refine;
  const pad = 2;
  const ext = [bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2]], longest = Math.max(ext[0], ext[1], ext[2]);
  const h = longest / res;
  const n = ext.map((e) => Math.max(1, Math.ceil(e / h)) + 2 * pad);
  const o = [bounds[0] - pad * h, bounds[1] - pad * h, bounds[2] - pad * h];
  const core = (o2, n2, off, own) => {
    const cd = [n2[0] + 1, n2[1] + 1, n2[2] + 1], samples2 = cd[0] * cd[1] * cd[2];
    if (samples2 > LIMITS.samples) throw new LimitError("samples", LIMITS.samples, `This resolution needs ${samples2.toLocaleString()} samples (limit ${LIMITS.samples.toLocaleString()}). Lower the resolution or the size.`);
    const D2 = new Float32Array(samples2), exact = new Uint8Array(samples2), Lp = Math.max(1, opts.lipschitz || 1), B = 4;
    for (let bz = 0; bz < cd[2]; bz += B) for (let by = 0; by < cd[1]; by += B) for (let bx = 0; bx < cd[0]; bx += B) {
      const ex = Math.min(bx + B, cd[0]), ey = Math.min(by + B, cd[1]), ez = Math.min(bz + B, cd[2]);
      const dc = field(o2[0] + (bx + ex - 1) / 2 * h, o2[1] + (by + ey - 1) / 2 * h, o2[2] + (bz + ez - 1) / 2 * h), half = 0.5 * h * Math.hypot(ex - bx - 1, ey - by - 1, ez - bz - 1);
      const far = Math.abs(dc) > Lp * half + 1e-9;
      for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
        const i = x + cd[0] * (y + cd[1] * z);
        if (far) D2[i] = dc;
        else {
          D2[i] = field(o2[0] + x * h, o2[1] + y * h, o2[2] + z * h);
          exact[i] = 1;
        }
      }
    }
    const sidx = (x, y, z) => x + cd[0] * (y + cd[1] * z);
    const cell = new Int32Array(n2[0] * n2[1] * n2[2]).fill(-1), cidx = (x, y, z) => x + n2[0] * (y + n2[1] * z);
    const pos = [], cellOf = [], featOf = [], sharp = crease < 180 && opts.sharp !== false, sharpDot = 0.94;
    const c8 = new Float32Array(8);
    for (let z = 0; z < n2[2]; z++) for (let y = 0; y < n2[1]; y++) for (let x = 0; x < n2[0]; x++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) {
        const v = D2[sidx(x + CORNER[c][0], y + CORNER[c][1], z + CORNER[c][2])];
        c8[c] = v;
        if (v < 0) mask |= 1 << c;
      }
      if (mask === 0 || mask === 255) continue;
      for (let c = 0; c < 8; c++) {
        const X = x + CORNER[c][0], Y = y + CORNER[c][1], Z = z + CORNER[c][2], i = sidx(X, Y, Z);
        if (!exact[i]) {
          D2[i] = field(o2[0] + X * h, o2[1] + Y * h, o2[2] + Z * h);
          exact[i] = 1;
          c8[c] = D2[i];
        }
      }
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      const hp = [];
      for (const [a, b] of EDGES) {
        const va = c8[a], vb = c8[b];
        if (va < 0 === vb < 0) continue;
        const t = va / (va - vb), A = CORNER[a], B2 = CORNER[b], cx = A[0] + (B2[0] - A[0]) * t, cy = A[1] + (B2[1] - A[1]) * t, cz = A[2] + (B2[2] - A[2]) * t;
        sx += cx;
        sy += cy;
        sz += cz;
        cnt++;
        if (sharp) hp.push(o2[0] + (x + cx) * h, o2[1] + (y + cy) * h, o2[2] + (z + cz) * h);
      }
      let vx = o2[0] + (x + sx / cnt) * h, vy = o2[1] + (y + sy / cnt) * h, vz = o2[2] + (z + sz / cnt) * h, feat = 0;
      if (sharp && cnt >= 3) {
        const N = [];
        let minDot = 1;
        for (let i = 0; i < hp.length; i += 3) {
          const g = gradient(field, hp[i], hp[i + 1], hp[i + 2], h * 0.2);
          for (const q of N) minDot = Math.min(minDot, q[0] * g[0] + q[1] * g[1] + q[2] * g[2]);
          N.push(g);
        }
        if (minDot < sharpDot) {
          const mu = 0.04, m0 = [vx, vy, vz];
          let a00 = mu, a01 = 0, a02 = 0, a11 = mu, a12 = 0, a22 = mu, r0 = 0, r1 = 0, r2 = 0;
          for (let i = 0, k = 0; i < N.length; i++, k += 3) {
            const g = N[i], d = g[0] * (hp[k] - m0[0]) + g[1] * (hp[k + 1] - m0[1]) + g[2] * (hp[k + 2] - m0[2]);
            a00 += g[0] * g[0];
            a01 += g[0] * g[1];
            a02 += g[0] * g[2];
            a11 += g[1] * g[1];
            a12 += g[1] * g[2];
            a22 += g[2] * g[2];
            r0 += g[0] * d;
            r1 += g[1] * d;
            r2 += g[2] * d;
          }
          const det = a00 * (a11 * a22 - a12 * a12) - a01 * (a01 * a22 - a12 * a02) + a02 * (a01 * a12 - a11 * a02);
          if (Math.abs(det) > 1e-12) {
            const i00 = (a11 * a22 - a12 * a12) / det, i01 = (a02 * a12 - a01 * a22) / det, i02 = (a01 * a12 - a02 * a11) / det, i11 = (a00 * a22 - a02 * a02) / det, i12 = (a01 * a02 - a00 * a12) / det, i22 = (a00 * a11 - a01 * a01) / det;
            const dx = i00 * r0 + i01 * r1 + i02 * r2, dy = i01 * r0 + i11 * r1 + i12 * r2, dz = i02 * r0 + i12 * r1 + i22 * r2;
            const e = h * 0.02, cl = (v, c0, ax) => Math.min(o2[ax] + (c0 + 1) * h - e, Math.max(o2[ax] + c0 * h + e, v));
            const nx = cl(m0[0] + dx, x, 0), ny = cl(m0[1] + dy, y, 1), nz = cl(m0[2] + dz, z, 2);
            if (Number.isFinite(nx + ny + nz)) {
              vx = nx;
              vy = ny;
              vz = nz;
              feat = 1;
            }
          }
        }
      }
      cell[cidx(x, y, z)] = pos.length / 3;
      cellOf.push(x, y, z);
      featOf.push(feat);
      pos.push(vx, vy, vz);
      if (pos.length / 3 > maxVerts) throw new LimitError("vertices", maxVerts, `The model has more than ${maxVerts.toLocaleString()} vertices. Lower the resolution.`);
    }
    const P3 = Float32Array.from(pos);
    for (let step = 0; step < refine; step++) for (let i = 0; i < P3.length; i += 3) {
      if (featOf[i / 3]) continue;
      const x = P3[i], y = P3[i + 1], z = P3[i + 2], d = field(x, y, z), g = gradient(field, x, y, z, h * 0.25);
      const m = Math.min(Math.abs(d), h * 0.75) * Math.sign(d), c = i / 3 * 3, e = h * 0.02;
      const mv = (a, g1, lo) => Math.min(lo + (cellOf[c + a] + 1) * h - e, Math.max(lo + cellOf[c + a] * h + e, g1));
      P3[i] = mv(0, x - g[0] * m, o2[0]);
      P3[i + 1] = mv(1, y - g[1] * m, o2[1]);
      P3[i + 2] = mv(2, z - g[2] * m, o2[2]);
    }
    const tris2 = [];
    for (let z = 0; z <= n2[2]; z++) for (let y = 0; y <= n2[1]; y++) for (let x = 0; x <= n2[0]; x++) {
      const here = D2[sidx(x, y, z)] < 0, p = [x, y, z];
      if (own && !(x + off[0] >= own.lo[0] && x + off[0] < own.hi[0] && y + off[1] >= own.lo[1] && y + off[1] < own.hi[1] && z + off[2] >= own.lo[2] && z + off[2] < own.hi[2])) continue;
      for (let a = 0; a < 3; a++) {
        const u = (a + 1) % 3, v = (a + 2) % 3;
        if (p[a] >= n2[a] || p[u] < 1 || p[v] < 1 || p[u] >= n2[u] || p[v] >= n2[v]) continue;
        const q = [x, y, z];
        q[a]++;
        if (here === D2[sidx(q[0], q[1], q[2])] < 0) continue;
        const c = [p.slice(), p.slice(), p.slice(), p.slice()];
        c[0][u]--;
        c[0][v]--;
        c[1][v]--;
        c[3][u]--;
        const id = c.map((cc) => cell[cidx(cc[0], cc[1], cc[2])]);
        if (id[0] < 0 || id[1] < 0 || id[2] < 0 || id[3] < 0) continue;
        const flip = here ? 0 : 1, w = flip ? [id[0], id[3], id[2], id[1]] : id;
        const d = (i, j) => {
          const A = w[i] * 3, B2 = w[j] * 3;
          return (P3[A] - P3[B2]) ** 2 + (P3[A + 1] - P3[B2 + 1]) ** 2 + (P3[A + 2] - P3[B2 + 2]) ** 2;
        };
        if (d(0, 2) <= d(1, 3)) tris2.push(w[0], w[1], w[2], w[0], w[2], w[3]);
        else tris2.push(w[0], w[1], w[3], w[1], w[2], w[3]);
      }
    }
    return { P: P3, tris: tris2 };
  };
  let P2, tris;
  const chunks = res > 128 ? Math.ceil(res / 128) : 1;
  if (chunks <= 1) {
    const cd = n.map((v) => v + 1), samples2 = cd[0] * cd[1] * cd[2];
    if (samples2 > LIMITS.samples) throw new LimitError("samples", LIMITS.samples, `This resolution needs ${samples2.toLocaleString()} samples (limit ${LIMITS.samples.toLocaleString()}). Lower the resolution or the size.`);
    const rc = opts.rustCore ? opts.rustCore(o, n, h, { lipschitz: Math.max(1, opts.lipschitz || 1), sharp: crease < 180 && opts.sharp !== false, refine, maxVertices: maxVerts }) : null;
    if (rc) ({ P: P2, tris } = rc);
    else ({ P: P2, tris } = core(o, n, [0, 0, 0], null));
  } else {
    const step = n.map((v) => Math.ceil((v + 1) / chunks)), Lp0 = Math.max(1, opts.lipschitz || 1), outP = [], outT = [], weld = /* @__PURE__ */ new Map();
    for (let k = 0; k < chunks; k++) for (let j = 0; j < chunks; j++) for (let i = 0; i < chunks; i++) {
      const lo = [i * step[0], j * step[1], k * step[2]], hi = [Math.min((i + 1) * step[0], n[0] + 1), Math.min((j + 1) * step[1], n[1] + 1), Math.min((k + 1) * step[2], n[2] + 1)];
      if (lo[0] >= hi[0] || lo[1] >= hi[1] || lo[2] >= hi[2]) continue;
      const nl = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1], ol = [o[0] + (lo[0] - 1) * h, o[1] + (lo[1] - 1) * h, o[2] + (lo[2] - 1) * h];
      const cx = ol[0] + nl[0] * h / 2, cy = ol[1] + nl[1] * h / 2, cz = ol[2] + nl[2] * h / 2, half = 0.5 * h * Math.hypot(nl[0], nl[1], nl[2]);
      if (Math.abs(field(cx, cy, cz)) > Lp0 * half + h) continue;
      const r = core(ol, nl, [lo[0] - 1, lo[1] - 1, lo[2] - 1], { lo, hi }), map = new Int32Array(r.P.length / 3);
      for (let v = 0; v < map.length; v++) {
        const key = r.P[v * 3] + "," + r.P[v * 3 + 1] + "," + r.P[v * 3 + 2];
        let id = weld.get(key);
        if (id == null) {
          id = outP.length / 3;
          weld.set(key, id);
          outP.push(r.P[v * 3], r.P[v * 3 + 1], r.P[v * 3 + 2]);
        }
        map[v] = id;
      }
      for (let t = 0; t < r.tris.length; t++) outT.push(map[r.tris[t]]);
      if (outP.length / 3 > maxVerts) throw new LimitError("vertices", maxVerts, `The model has more than ${maxVerts.toLocaleString()} vertices. Lower the resolution.`);
    }
    P2 = Float32Array.from(outP);
    tris = outT;
  }
  const samples = P2.length;
  const nv = P2.length / 3;
  if (!nv || !tris.length) return { positions: new Float32Array(0), indices: new Uint32Array(0), normals: new Float32Array(0), uvs: new Float32Array(0), mats: new Uint8Array(0), groups: [], stats: { vertices: 0, triangles: 0, samples, cell: h, res, hash: "00000000" } };
  const fn = new Float32Array(tris.length);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P2[b] - P2[a], uy = P2[b + 1] - P2[a + 1], uz = P2[b + 2] - P2[a + 2], vx = P2[c] - P2[a], vy = P2[c + 1] - P2[a + 1], vz = P2[c + 2] - P2[a + 2];
    fn[t] = uy * vz - uz * vy;
    fn[t + 1] = uz * vx - ux * vz;
    fn[t + 2] = ux * vy - uy * vx;
  }
  const cosC = Math.cos(crease * Math.PI / 180), inc = new Array(nv);
  for (let i = 0; i < nv; i++) inc[i] = [];
  for (let t = 0; t < tris.length; t += 3) for (let c = 0; c < 3; c++) inc[tris[t + c]].push(t);
  const outPos = [], outNrm = [], outIdx = new Uint32Array(tris.length), remap = /* @__PURE__ */ new Map();
  const unit = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  for (let v = 0; v < nv; v++) {
    const faces = inc[v], groups2 = [];
    if (crease >= 180) groups2.push({ faces, s: [0, 0, 0] });
    else for (const f2 of faces) {
      const nf = unit(fn[f2], fn[f2 + 1], fn[f2 + 2]);
      let g = groups2.find((q) => q.r[0] * nf[0] + q.r[1] * nf[1] + q.r[2] * nf[2] >= cosC);
      if (!g) {
        g = { faces: [], s: [0, 0, 0], r: nf };
        groups2.push(g);
      }
      g.faces.push(f2);
    }
    for (const g of groups2) {
      const id = outPos.length / 3;
      outPos.push(P2[v * 3], P2[v * 3 + 1], P2[v * 3 + 2]);
      let nx, ny, nz;
      if (crease >= 180) [nx, ny, nz] = gradient(field, P2[v * 3], P2[v * 3 + 1], P2[v * 3 + 2], h * 0.25);
      else {
        nx = ny = nz = 0;
        for (const f2 of g.faces) {
          nx += fn[f2];
          ny += fn[f2 + 1];
          nz += fn[f2 + 2];
        }
        [nx, ny, nz] = unit(nx, ny, nz);
      }
      outNrm.push(nx, ny, nz);
      for (const f2 of g.faces) {
        const c = tris[f2] === v ? 0 : tris[f2 + 1] === v ? 1 : 2;
        remap.set(f2 + c, id);
      }
    }
  }
  for (let i = 0; i < tris.length; i++) outIdx[i] = remap.get(i);
  const positions = Float32Array.from(outPos), normals = Float32Array.from(outNrm), count = positions.length / 3;
  if (count > maxVerts) throw new LimitError("vertices", maxVerts, `The model has more than ${maxVerts.toLocaleString()} vertices after creasing. Lower the resolution or raise the crease angle.`);
  const mats = new Uint8Array(count);
  if (matAt) for (let i = 0; i < count; i++) mats[i] = matAt(positions[i * 3] - normals[i * 3] * h * 0.5, positions[i * 3 + 1] - normals[i * 3 + 1] * h * 0.5, positions[i * 3 + 2] - normals[i * 3 + 2] * h * 0.5);
  const triMat = (i) => mats[outIdx[i * 3]], nt = outIdx.length / 3, order = Array.from({ length: nt }, (_, i) => i).sort((a, b) => triMat(a) - triMat(b) || a - b);
  const sorted = new Uint32Array(outIdx.length), groups = [];
  order.forEach((t, i) => {
    sorted[i * 3] = outIdx[t * 3];
    sorted[i * 3 + 1] = outIdx[t * 3 + 1];
    sorted[i * 3 + 2] = outIdx[t * 3 + 2];
    const m = triMat(t);
    const g = groups[groups.length - 1];
    if (g && g.mat === m) g.count += 3;
    else groups.push({ mat: m, start: i * 3, count: 3 });
  });
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const ax = Math.abs(normals[i * 3]), ay = Math.abs(normals[i * 3 + 1]), az = Math.abs(normals[i * 3 + 2]), x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    if (ax >= ay && ax >= az) {
      uvs[i * 2] = z;
      uvs[i * 2 + 1] = y;
    } else if (ay >= az) {
      uvs[i * 2] = x;
      uvs[i * 2 + 1] = z;
    } else {
      uvs[i * 2] = x;
      uvs[i * 2 + 1] = y;
    }
  }
  const out = { positions, indices: sorted, normals, uvs, mats, groups, stats: { vertices: count, triangles: nt, samples, cell: h, res } };
  out.stats.hash = hashMesh(out);
  return out;
}
var nearlyClosed = (m) => {
  const w = isWatertight(m);
  return w.watertight || w.badEdges <= Math.max(8, w.edges * 3e-4);
};
function bakeRecipe(recipe, over = {}) {
  const rec0 = normalize(recipe);
  if (rec0.auto && !over.noAuto) {
    let res = over.res || rec0.res, out = bakeRecipe(rec0, { ...over, res, noAuto: true });
    for (let i = 0; i < 2 && res < LIMITS.res && out.stats.triangles && !nearlyClosed(out); i++) {
      res = Math.min(LIMITS.res, Math.round(res * 1.5));
      let next;
      try {
        next = bakeRecipe(rec0, { ...over, res, noAuto: true });
      } catch (e) {
        break;
      }
      out = next;
      out.stats.autoRes = res;
    }
    return out;
  }
  const rec = normalize(recipe), b = boundsOf(rec);
  const cell = b ? Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(over.res || rec.res))) : 0, minShell = cell * 1.6;
  const fn = compile(rec, { minShell });
  if (!b) return { ...mesh(() => 1, [-1, -1, -1, 1, 1, 1], { res: LIMITS.minRes }), recipe: rec, empty: true };
  const m = mesh(fn.dist, b, { res: over.res || rec.res, crease: over.crease != null ? over.crease : rec.crease, matAt: rec.tree && hasMaterials(rec.tree) ? fn.matAt : null, lipschitz: lipschitz(rec), rustCore: over.rust === false ? null : rustCoreFor(fn, rec, minShell), maxVertices: over.maxVertices, refine: over.refine, sharp: over.sharp });
  m.stats.thickened = thinShells(rec.tree, minShell).map((t) => ({ node: t.name, shell: t.shell, to: +minShell.toFixed(4) }));
  return { ...m, recipe: rec, bounds: b };
}
var thinShells = (n, min, path = [], out = []) => {
  if (n.shell && n.shell < min) out.push({ name: n.name || n.t + " " + path.join("."), shell: n.shell });
  (n.children || []).forEach((c, i) => thinShells(c, min, path.concat(i), out));
  return out;
};
var hasMaterials = (n) => n.mat != null || n.children && n.children.some(hasMaterials);
function volumeOf(m) {
  let v = 0;
  const P2 = m.positions, I2 = m.indices;
  for (let t = 0; t < I2.length; t += 3) {
    const a = I2[t] * 3, b = I2[t + 1] * 3, c = I2[t + 2] * 3;
    v += (P2[a] * (P2[b + 1] * P2[c + 2] - P2[b + 2] * P2[c + 1]) - P2[a + 1] * (P2[b] * P2[c + 2] - P2[b + 2] * P2[c]) + P2[a + 2] * (P2[b] * P2[c + 1] - P2[b + 1] * P2[c])) / 6;
  }
  return v;
}
function isWatertight(m) {
  let ext = 0;
  {
    const p = m.positions;
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], p[i + a]);
      hi[a] = Math.max(hi[a], p[i + a]);
    }
    ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1;
  }
  const q = 1 / (ext * 1e-6);
  const key = (i) => {
    const p = m.positions;
    return Math.round(p[i * 3] * q) + "," + Math.round(p[i * 3 + 1] * q) + "," + Math.round(p[i * 3 + 2] * q);
  };
  const ids = /* @__PURE__ */ new Map(), id = (i) => {
    const k = key(i);
    let v = ids.get(k);
    if (v == null) {
      v = ids.size;
      ids.set(k, v);
    }
    return v;
  };
  const e = /* @__PURE__ */ new Map();
  let bad = 0;
  for (let t = 0; t < m.indices.length; t += 3) for (let c = 0; c < 3; c++) {
    const a = id(m.indices[t + c]), b = id(m.indices[t + (c + 1) % 3]);
    if (a === b) continue;
    const k = a < b ? a + "_" + b : b + "_" + a, dir = a < b ? 1 : -1, cur = e.get(k) || [0, 0];
    cur[dir === 1 ? 0 : 1]++;
    e.set(k, cur);
  }
  for (const [, [f2, r]] of e) if (f2 !== 1 || r !== 1) bad++;
  return { watertight: bad === 0, badEdges: bad, edges: e.size };
}

// src/sdf/glsl.js
var f = (v) => {
  const s = (+v).toFixed(6);
  return s.includes(".") ? s : s + ".0";
};
var v3 = (a) => `vec3(${f(a[0])},${f(a[1])},${f(a[2])})`;
var HELPERS = `
float n0smin(float a,float b,float k){ if(k<=0.0) return min(a,b); float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
float n0smax(float a,float b,float k){ if(k<=0.0) return max(a,b); float h=max(k-abs(a-b),0.0)/k; return max(a,b)+h*h*k*0.25; }
float n0hash(ivec3 q,uint seed){ uint h=uint(q.x)*73856093u ^ uint(q.y)*19349663u ^ uint(q.z)*83492791u ^ seed*668265263u; h=(h^(h>>13))*1274126177u; h^=h>>16; return float(h)/4294967295.0*2.0-1.0; }
float n0noise(vec3 p,uint seed){ vec3 i=floor(p),fr=p-i; vec3 u=fr*fr*fr*(fr*(fr*6.0-15.0)+10.0); ivec3 q=ivec3(i);
  float a=mix(mix(n0hash(q,seed),n0hash(q+ivec3(1,0,0),seed),u.x),mix(n0hash(q+ivec3(0,1,0),seed),n0hash(q+ivec3(1,1,0),seed),u.x),u.y);
  float b=mix(mix(n0hash(q+ivec3(0,0,1),seed),n0hash(q+ivec3(1,0,1),seed),u.x),mix(n0hash(q+ivec3(0,1,1),seed),n0hash(q+ivec3(1,1,1),seed),u.x),u.y);
  return mix(a,b,u.z); }
float n0sdBox(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float n0sdCone(vec3 p,float r,float h){ float px=length(p.xz),py=p.y+h*0.5; vec2 l=vec2(-r,h); float t=clamp(dot(vec2(px-r,py),l)/dot(l,l),0.0,1.0); vec2 e=vec2(r,0.0)+l*t-vec2(px,py); float d=length(e);
  bool inside=py>=0.0&&py<=h&&px<=r*(1.0-py/h); return inside?-min(d,py):d; }
`;
function emit(n, p, st) {
  const id = st.n++, d = "d" + id, m = "m" + id, q = "p" + id;
  const lines = st.lines;
  let hasXf = n.pos || n.rot || n.scale || n.mirror || n.twist || n.bend;
  lines.push(`vec3 ${q}=${p};`);
  if (n.mirror) {
    for (const ch of ["x", "y", "z"]) if (n.mirror.includes(ch)) lines.push(`${q}.${ch}=abs(${q}.${ch});`);
  }
  if (n.pos) lines.push(`${q}-=${v3(n.pos)};`);
  if (n.rot) {
    const M = eulerMatrix(n.rot[0], n.rot[1], n.rot[2]);
    lines.push(`${q}=mat3(${M.map(f).join(",")})*${q};`);
  }
  if (n.scale) lines.push(`${q}/=${v3(n.scale)};`);
  if (n.twist) lines.push(`{float a=${f(n.twist * Math.PI / 180)}*${q}.y,c=cos(a),s=sin(a);${q}.xz=vec2(c*${q}.x-s*${q}.z,s*${q}.x+c*${q}.z);}`);
  if (n.bend) lines.push(`{float a=${f(n.bend * Math.PI / 180)}*${q}.x,c=cos(a),s=sin(a);${q}.xy=vec2(c*${q}.x-s*${q}.y,s*${q}.x+c*${q}.y);}`);
  lines.push(`float ${d}; float ${m}=${f(n.mat || 0)};`);
  if (PRIMS.includes(n.t)) {
    switch (n.t) {
      case "sphere":
        lines.push(`${d}=length(${q})-${f(n.r)};`);
        break;
      case "box":
        lines.push(`${d}=n0sdBox(${q},${v3(n.size.map((x) => x / 2))});`);
        break;
      case "roundbox": {
        const r = n.r, b = n.size.map((x) => Math.max(0, x / 2 - r));
        lines.push(`${d}=n0sdBox(${q},${v3(b)})-${f(r)};`);
        break;
      }
      case "capsule":
        lines.push(`${d}=length(vec3(${q}.x,${q}.y-clamp(${q}.y,${f(-n.h / 2)},${f(n.h / 2)}),${q}.z))-${f(n.r)};`);
        break;
      case "cylinder":
        lines.push(`{vec2 w=vec2(length(${q}.xz)-${f(n.r)},abs(${q}.y)-${f(n.h / 2)});${d}=min(max(w.x,w.y),0.0)+length(max(w,0.0));}`);
        break;
      case "cone":
        lines.push(`${d}=n0sdCone(${q},${f(n.r)},${f(n.h)});`);
        break;
      case "torus":
        lines.push(`{vec2 w=vec2(length(${q}.xz)-${f(n.R)},${q}.y);${d}=length(w)-${f(n.r)};}`);
        break;
      case "plane":
        lines.push(`${d}=dot(${q},${v3(n.n)})-${f(n.d)};`);
        break;
    }
  } else {
    const kids = n.children.map((c) => emit(c, q, st));
    lines.push(`${d}=${kids[0].d};${m}=${kids[0].m};`);
    for (let i = 1; i < kids.length; i++) {
      const e = kids[i].d, me = kids[i].m;
      if (n.t === "union") lines.push(`if(${e}<${d})${m}=${me}; ${d}=n0smin(${d},${e},${f(n.k)});`);
      else if (n.t === "subtract") lines.push(`if(-${e}>${d})${m}=${me}; ${d}=n0smax(${d},-${e},${f(n.k)});`);
      else lines.push(`if(${e}>${d})${m}=${me}; ${d}=n0smax(${d},${e},${f(n.k)});`);
    }
    if (n.mat != null) lines.push(`${m}=${f(n.mat)};`);
  }
  if (n.scale) lines.push(`${d}*=${f(Math.min(...n.scale))};`);
  if (n.shell) lines.push(`${d}=abs(${d})-${f(n.shell / 2)};`);
  if (n.noise) lines.push(`${d}+=${f(n.noise.amp)}*n0noise(${p}*${f(n.noise.freq)},${n.noise.seed >>> 0}u);`);
  return { d, m };
}
function glslMap(recipe, name = "n0map") {
  const rec = normalize(recipe), st = { n: 0, lines: [] }, vis = stripHidden(rec.tree);
  const r = vis ? emit(vis, "p", st) : { d: "1000000.0", m: "0.0" };
  return `${HELPERS}
float ${name}_mat(vec3 p){ ${st.lines.join("\n  ")}
  return ${r.m}; }
float ${name}(vec3 p){ ${st.lines.join("\n  ")}
  return ${r.d}; }`;
}
function shaderChunk(recipe, name = "n0map") {
  return glslMap(recipe, name) + `
vec3 ${name}_normal(vec3 p){ vec2 e=vec2(0.001,0.0); return normalize(vec3(${name}(p+e.xyy)-${name}(p-e.xyy),${name}(p+e.yxy)-${name}(p-e.yxy),${name}(p+e.yyx)-${name}(p-e.yyx))); }`;
}
function previewShaders(recipe) {
  const rec = normalize(recipe), b = boundsOf(rec) || [-1, -1, -1, 1, 1, 1];
  const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], radius = Math.max(0.05, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2);
  const vert = `#version 300 es
in vec2 a;out vec2 uv;void main(){uv=a;gl_Position=vec4(a,0.0,1.0);}`;
  const frag = `#version 300 es
precision highp float;precision highp int;in vec2 uv;out vec4 o;
uniform vec2 uRes;uniform vec3 uEye;uniform vec3 uCenter;uniform vec3 uCols[16];uniform float uDark;
${glslMap(rec, "n0map")}
vec3 nrm(vec3 p){ vec2 e=vec2(0.0008*${f(radius)},0.0); return normalize(vec3(n0map(p+e.xyy)-n0map(p-e.xyy),n0map(p+e.yxy)-n0map(p-e.yxy),n0map(p+e.yyx)-n0map(p-e.yyx))); }
void main(){
  vec3 fw=normalize(uCenter-uEye),rt=normalize(cross(fw,vec3(0.0,1.0,0.0))),up=cross(rt,fw);
  vec2 q=uv*vec2(uRes.x/uRes.y,1.0);
  vec3 rd=normalize(fw*1.6+rt*q.x+up*q.y),ro=uEye;
  float t=0.0,hit=0.0; float R=${f(radius * 3)};
  for(int i=0;i<110;i++){ float d=n0map(ro+rd*t); if(d<0.0006*${f(radius)}){hit=1.0;break;} t+=d*0.9; if(t>R*3.0)break; }
  vec3 bg=vec3(uDark>0.5?0.0:1.0);
  if(hit<0.5){o=vec4(bg,1.0);return;}
  vec3 p=ro+rd*t,n=nrm(p); int mi=int(clamp(n0map_mat(p)+0.5,0.0,15.0));
  vec3 base=uCols[mi]; vec3 L=normalize(vec3(0.5,0.8,0.35));
  float dif=max(dot(n,L),0.0),rim=pow(1.0-max(dot(n,-rd),0.0),3.0),amb=0.28+0.18*n.y;
  vec3 col=base*(amb+dif*0.8)+rim*0.12; o=vec4(col,1.0);
}`;
  return { vert, frag, radius, center: c };
}

// src/sdf/grid.js
function closestOnTri(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz, out) {
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let qx, qy, qz;
  if (d1 <= 0 && d2 <= 0) {
    qx = ax;
    qy = ay;
    qz = az;
  } else {
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) {
      qx = bx;
      qy = by;
      qz = bz;
    } else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        const v = d1 / (d1 - d3);
        qx = ax + abx * v;
        qy = ay + aby * v;
        qz = az + abz * v;
      } else {
        const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
        if (d6 >= 0 && d5 <= d6) {
          qx = cx;
          qy = cy;
          qz = cz;
        } else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) {
            const w = d2 / (d2 - d6);
            qx = ax + acx * w;
            qy = ay + acy * w;
            qz = az + acz * w;
          } else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
              const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
              qx = bx + (cx - bx) * w;
              qy = by + (cy - by) * w;
              qz = bz + (cz - bz) * w;
            } else {
              const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
              qx = ax + abx * v + acx * w;
              qy = ay + aby * v + acy * w;
              qz = az + abz * v + acz * w;
            }
          }
        }
      }
    }
  }
  out[0] = qx;
  out[1] = qy;
  out[2] = qz;
  return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
}
function makeClosest(positions, indices, bins = 24) {
  const nt = indices.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    lo[a] = Math.min(lo[a], positions[i + a]);
    hi[a] = Math.max(hi[a], positions[i + a]);
  }
  const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], cs = Math.max(ext[0], ext[1], ext[2], 1e-6) / bins, dim = ext.map((e) => Math.max(1, Math.ceil(e / cs)));
  const cells = /* @__PURE__ */ new Map(), key = (x, y, z) => x + dim[0] * (y + dim[1] * z);
  for (let t = 0; t < nt; t++) {
    const v = [indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]].map((i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
    const a0 = [0, 1, 2].map((a) => Math.max(0, Math.min(dim[a] - 1, Math.floor((Math.min(v[0][a], v[1][a], v[2][a]) - lo[a]) / cs)))), a1 = [0, 1, 2].map((a) => Math.max(0, Math.min(dim[a] - 1, Math.floor((Math.max(v[0][a], v[1][a], v[2][a]) - lo[a]) / cs))));
    for (let z = a0[2]; z <= a1[2]; z++) for (let y = a0[1]; y <= a1[1]; y++) for (let x = a0[0]; x <= a1[0]; x++) {
      const k = key(x, y, z);
      let l = cells.get(k);
      if (!l) cells.set(k, l = []);
      l.push(t);
    }
  }
  const q = [0, 0, 0], best = [0, 0, 0], maxR = Math.max(dim[0], dim[1], dim[2]) + 2;
  return (x, y, z) => {
    const cx = Math.floor((x - lo[0]) / cs), cy = Math.floor((y - lo[1]) / cs), cz = Math.floor((z - lo[2]) / cs);
    let bd = Infinity, bt = -1;
    for (let r = 0; r <= maxR; r++) {
      if (bt >= 0 && (r - 1) * cs > Math.sqrt(bd)) break;
      for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) continue;
        const gx = cx + dx, gy = cy + dy, gz = cz + dz;
        if (gx < 0 || gy < 0 || gz < 0 || gx >= dim[0] || gy >= dim[1] || gz >= dim[2]) continue;
        const l = cells.get(key(gx, gy, gz));
        if (!l) continue;
        for (const t of l) {
          const a2 = indices[t * 3] * 3, b2 = indices[t * 3 + 1] * 3, c2 = indices[t * 3 + 2] * 3;
          const d = closestOnTri(x, y, z, positions[a2], positions[a2 + 1], positions[a2 + 2], positions[b2], positions[b2 + 1], positions[b2 + 2], positions[c2], positions[c2 + 1], positions[c2 + 2], q);
          if (d < bd) {
            bd = d;
            bt = t;
            best[0] = q[0];
            best[1] = q[1];
            best[2] = q[2];
          }
        }
      }
    }
    if (bt < 0) return { d: 1e6, s: 1 };
    const a = indices[bt * 3] * 3, b = indices[bt * 3 + 1] * 3, c = indices[bt * 3 + 2] * 3;
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2], vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    return { d: Math.sqrt(bd), s: (x - best[0]) * nx + (y - best[1]) * ny + (z - best[2]) * nz < 0 ? -1 : 1 };
  };
}
function gridFromMesh(positions, indices, opts = {}) {
  const res = Math.max(LIMITS.minRes, Math.min(opts.res || 48, 128)), pad = opts.pad == null ? 3 : opts.pad;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    lo[a] = Math.min(lo[a], positions[i + a]);
    hi[a] = Math.max(hi[a], positions[i + a]);
  }
  const b = opts.bounds || [...lo, ...hi], ext = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], cell = Math.max(...ext, 1e-6) / res;
  const dims = ext.map((e) => Math.max(1, Math.ceil(e / cell)) + 2 * pad), min = [b[0] - pad * cell, b[1] - pad * cell, b[2] - pad * cell];
  const total = dims[0] * dims[1] * dims[2];
  if (total > LIMITS.samples) throw new Error("That mesh needs a grid of " + total.toLocaleString() + " samples; lower the resolution.");
  const wt = opts.watertight != null ? opts.watertight : isWatertight({ positions, indices }).watertight, shell = opts.shell != null ? opts.shell : cell * 1.5;
  if (opts.rustGrid && !opts.closest) {
    const d = opts.rustGrid(positions, indices, { min, cell, dims, watertight: wt, shell });
    if (d) return { min, cell, dims, data: d, open: !wt };
  }
  const closest = opts.closest || makeClosest(positions, indices), data = new Float32Array(total);
  for (let z = 0, i = 0; z < dims[2]; z++) for (let y = 0; y < dims[1]; y++) for (let x = 0; x < dims[0]; x++, i++) {
    const r = closest(min[0] + x * cell, min[1] + y * cell, min[2] + z * cell);
    data[i] = wt ? r.d * r.s : r.d - shell;
  }
  return { min, cell, dims, data, open: !wt };
}
function fieldFromGrid(g) {
  const [nx, ny, nz] = g.dims, D2 = g.data, c = g.cell, [ox, oy, oz] = g.min;
  return (x, y, z) => {
    let fx = (x - ox) / c, fy = (y - oy) / c, fz = (z - oz) / c, out = 0;
    const cl = (v2, n) => {
      if (v2 < 0) {
        out += (-v2 * c) ** 2;
        return 0;
      }
      if (v2 > n - 1) {
        out += ((v2 - (n - 1)) * c) ** 2;
        return n - 1;
      }
      return v2;
    };
    fx = cl(fx, nx);
    fy = cl(fy, ny);
    fz = cl(fz, nz);
    const ix = Math.min(nx - 2, Math.floor(fx)), iy = Math.min(ny - 2, Math.floor(fy)), iz = Math.min(nz - 2, Math.floor(fz)), tx = fx - ix, ty = fy - iy, tz = fz - iz, s = (i, j, k) => D2[ix + i + nx * (iy + j + ny * (iz + k))];
    const L = (a, b, t) => a + (b - a) * t;
    const v = L(L(L(s(0, 0, 0), s(1, 0, 0), tx), L(s(0, 1, 0), s(1, 1, 0), tx), ty), L(L(s(0, 0, 1), s(1, 0, 1), tx), L(s(0, 1, 1), s(1, 1, 1), tx), ty), tz);
    return out ? v + Math.sqrt(out) : v;
  };
}
function combineFields(op, a, b, k = 0) {
  const smin2 = (p, q) => {
    if (k <= 0) return Math.min(p, q);
    const h = Math.max(k - Math.abs(p - q), 0) / k;
    return Math.min(p, q) - h * h * k * 0.25;
  };
  const smax2 = (p, q) => {
    if (k <= 0) return Math.max(p, q);
    const h = Math.max(k - Math.abs(p - q), 0) / k;
    return Math.max(p, q) + h * h * k * 0.25;
  };
  return op === "union" ? (x, y, z) => smin2(a(x, y, z), b(x, y, z)) : op === "subtract" ? (x, y, z) => smax2(a(x, y, z), -b(x, y, z)) : (x, y, z) => smax2(a(x, y, z), b(x, y, z));
}

// src/sdf/presets.js
var STARTER = { sdf: 1, res: 48, crease: 40, materials: [{ name: "surface", color: "#b9b4ac" }], tree: { t: "union", k: 0.25, children: [{ t: "sphere", r: 0.5, pos: [0, 0.5, 0] }, { t: "box", size: [0.5, 0.5, 0.5], pos: [0.38, 0.45, 0] }] } };

// src/sdf/tools.js
var clone = (o) => JSON.parse(JSON.stringify(o));
var isOp = (n) => !!(n && n.children);
var pathStr = (p) => p.length ? p.join(".") : "root";
var label = (n, path) => n.name || n.t + (path.length ? " " + pathStr(path) : "");
function walkNodes(tree) {
  const out = [], go = (n, path, parent) => {
    out.push({ path, node: n, parent });
    if (isOp(n)) n.children.forEach((c, i) => go(c, path.concat(i), n));
  };
  go(tree, [], null);
  return out;
}
var nodeAtPath = (tree, p) => p.reduce((n, i) => {
  if (!n || !n.children || !n.children[i]) throw new SdfError("No part at path " + pathStr(p) + ".", pathStr(p));
  return n.children[i];
}, tree);
function resolve(tree, ref) {
  if (ref == null || ref === "root" || ref === "") return [];
  if (Array.isArray(ref)) {
    nodeAtPath(tree, ref);
    return ref.slice();
  }
  if (typeof ref === "number") return resolve(tree, [ref]);
  const s = String(ref);
  if (/^\d+(\.\d+)*$/.test(s)) {
    const p = s.split(".").map(Number);
    nodeAtPath(tree, p);
    return p;
  }
  const all = walkNodes(tree), hit = all.filter((x) => x.node.name === s);
  if (hit.length === 1) return hit[0].path;
  if (hit.length > 1) throw new SdfError(`More than one part is called \u201C${s}\u201D (paths ${hit.map((h) => pathStr(h.path)).join(", ")}). Use a path, or rename one.`, s);
  const names = all.filter((x) => x.node.name).map((x) => x.node.name);
  const near = names.find((n) => n.toLowerCase() === s.toLowerCase()) || names.find((n) => n.toLowerCase().includes(s.toLowerCase()));
  throw new SdfError(`No part is called \u201C${s}\u201D.` + (near ? ` Did you mean \u201C${near}\u201D?` : names.length ? ` Named parts: ${names.join(", ")}.` : ' Give parts a name with {set:{name:"\u2026"}} or use a path like "0.1".'), s);
}
var brief = (n) => {
  if (isOp(n)) return n.t + (n.k ? " blend " + n.k : "");
  const f2 = { sphere: `r ${n.r}`, box: `size ${n.size}`, roundbox: `size ${n.size} r ${n.r}`, capsule: `h ${n.h} r ${n.r}`, cylinder: `r ${n.r} h ${n.h}`, cone: `r ${n.r} h ${n.h}`, torus: `R ${n.R} r ${n.r}`, plane: `n ${n.n} d ${n.d}` }[n.t];
  return n.t + " " + f2;
};
function outline(recipe) {
  const rec = normalize(recipe);
  return walkNodes(rec.tree).map(({ path, node: n }) => {
    const xf = [];
    if (n.pos) xf.push("at " + n.pos.map((v) => +v.toFixed(3)));
    if (n.rot) xf.push("rot " + n.rot);
    if (n.scale) xf.push("scale " + n.scale.map((v) => +v.toFixed(3)));
    ["mirror", "shell", "twist", "bend", "mat"].forEach((k) => {
      if (n[k] != null) xf.push(k + " " + n[k]);
    });
    if (n.noise) xf.push("noise " + n.noise.amp);
    if (n.hidden) xf.push("HIDDEN");
    return "  ".repeat(path.length) + `[${pathStr(path)}] ${n.name ? "\u201C" + n.name + "\u201D " : ""}${brief(n)}${xf.length ? " \xB7 " + xf.join(" \xB7 ") : ""}`;
  });
}
function editRecipe(recipe, edits) {
  const rec = clone(normalize(recipe));
  (Array.isArray(edits) ? edits : [edits]).forEach((e, i) => {
    const where = `Edit ${i + 1}: `;
    try {
      if (e.add) {
        const pp = resolve(rec.tree, e.parent != null ? e.parent : []), par = nodeAtPath(rec.tree, pp);
        if (isOp(par)) {
          const at = e.index == null ? par.children.length : Math.max(0, Math.min(par.children.length, e.index));
          par.children.splice(at, 0, clone(e.add));
        } else {
          const wrap = { t: "union", k: e.k != null ? e.k : 0.1, children: [clone(par), clone(e.add)] };
          if (!pp.length) rec.tree = wrap;
          else nodeAtPath(rec.tree, pp.slice(0, -1)).children[pp[pp.length - 1]] = wrap;
        }
        normalize(rec);
        return;
      }
      const path = resolve(rec.tree, e.node), n = nodeAtPath(rec.tree, path), parent = path.length ? nodeAtPath(rec.tree, path.slice(0, -1)) : null, idx = path[path.length - 1];
      if (e.remove) {
        if (!parent) throw new SdfError('The root can\u2019t be removed. Replace the tree with {cmd:"sdf",op:"set",tree:\u2026}.');
        parent.children.splice(idx, 1);
        if (!parent.children.length) {
          const gp = path.length > 1 ? nodeAtPath(rec.tree, path.slice(0, -2)) : null;
          if (!gp) throw new SdfError("That was the last part. Add another first.");
          gp.children.splice(path[path.length - 2], 1);
        }
      } else if (e.duplicate) {
        if (!parent) throw new SdfError("The root can\u2019t be duplicated. Wrap it first.");
        const cp = clone(n), o = e.offset || [0.15, 0, 0];
        cp.pos = (cp.pos || [0, 0, 0]).map((v, k) => v + o[k]);
        if (cp.name) cp.name += " copy";
        parent.children.splice(idx + 1, 0, cp);
      } else if (e.wrap) {
        if (!OPS.includes(e.wrap)) throw new SdfError(`wrap must be ${OPS.join(", ")}.`);
        const w = { t: e.wrap, k: e.k != null ? e.k : e.wrap === "union" ? 0.1 : 0.03, children: [clone(n)] };
        if (!parent) rec.tree = w;
        else parent.children[idx] = w;
      } else {
        if (e.rename != null) n.name = String(e.rename);
        if (e.move) {
          const m = e.move;
          n.pos = (n.pos || [0, 0, 0]).map((v, k) => v + (+m[k] || 0));
        }
        if (e.set) for (const [k, v] of Object.entries(e.set)) {
          if (v === null) delete n[k];
          else if (k === "children") throw new SdfError(`\u201C${k}\u201D can\u2019t be set that way.`);
          else n[k] = v;
        }
        if (e.rename == null && !e.move && !e.set) throw new SdfError("An edit needs one of: set, move, rename, remove, duplicate, wrap, add.");
      }
      normalize(rec);
    } catch (err) {
      if (err instanceof SdfError) throw new SdfError(where + err.message, err.path);
      throw err;
    }
  });
  return normalize(rec);
}
var carvedPath = (tree, path) => {
  let n = tree;
  for (const i of path) {
    if (n.t === "subtract" && i > 0) return true;
    n = n.children[i];
  }
  return false;
};
function analyze(recipe, over = {}) {
  const rec = normalize(recipe), res = Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(over.res || rec.res)));
  const b = boundsOf(rec), warnings = [], parts = [], thin = [];
  const cell = b ? Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / res : 0;
  walkNodes(rec.tree).forEach(({ path, node: n, parent }) => {
    const nm = label(n, path);
    let nb = null;
    try {
      nb = boundsOf({ sdf: 1, tree: { ...n, hidden: void 0, pos: void 0, rot: void 0, scale: void 0, mirror: void 0 } });
    } catch (e) {
    }
    if (!isOp(n)) {
      parts.push({ path: pathStr(path), name: n.name || null, t: n.t, bounds: nb ? nb.map((v) => +v.toFixed(4)) : null });
      if (n.hidden) return;
      const small = n.t === "sphere" ? n.r * 2 : n.t === "torus" ? n.r * 2 : n.t === "plane" ? Infinity : Math.min(...n.size || [n.r * 2 || 1, n.r * 2 || 1, n.h || 1]) * (n.scale ? Math.min(...n.scale) : 1);
      if (cell && small < cell * 1.2 && !carvedPath(rec.tree, path)) thin.push({ nm, small });
      if (n.noise && n.noise.amp > cell * 2) warnings.push(`\u201C${nm}\u201D has roughness ${n.noise.amp} above two cells (${(cell * 2).toFixed(3)}). Raise res or lower the roughness size, or it will look spiky.`);
    } else if (n.k && n.children.length > 1 && cell) {
      let sm = Infinity, who = "";
      n.children.forEach((c, i) => {
        let q = null;
        try {
          q = boundsOf({ sdf: 1, tree: { ...c, hidden: void 0 } });
        } catch (e) {
        }
        if (!q || c.hidden || c.t === "plane") return;
        const w = Math.min(q[3] - q[0], q[4] - q[1], q[5] - q[2]) * (c.scale ? Math.min(...c.scale) : 1);
        if (w < sm) {
          sm = w;
          who = c.name || label(c, path.concat(i));
        }
      });
      if (n.k > sm * 1.05) warnings.push(`\u201C${nm}\u201D blends by ${n.k} m, more than the thinnest part, \u201C${who}\u201D (${sm.toFixed(3)} m across). That part will melt into its neighbours; lower the blend.`);
    }
    if (n.shell && cell && n.shell < cell * 1.6) warnings.push(`\u201C${nm}\u201D is a shell ${n.shell} m thick, under 1.6 cells (${(cell * 1.6).toFixed(3)} m). It is thickened to that when baked; raise res for a thinner wall.`);
    if (n.hidden) warnings.push(`\u201C${nm}\u201D is hidden, so it adds nothing to the bake.`);
    if (n.t === "subtract" && parent === null && n.children.length < 2) warnings.push("The root subtract has nothing to cut with. Add a second part.");
  });
  if (thin.length) {
    const named = thin.filter((t) => !/^[a-z]+ [\d.]+$/.test(t.nm)), ex = (named.length ? named : thin).slice(0, 3).map((t) => "\u201C" + t.nm + "\u201D").join(", "), sm = Math.min(...thin.map((t) => t.small));
    warnings.unshift(`${thin.length} part${thin.length > 1 ? "s are" : " is"} thinner than one cell (${(cell * 100).toFixed(2)} cm; the thinnest is ${(sm * 100).toFixed(2)} cm), e.g. ${ex}. They may look ragged or vanish: raise res (now ${res}), or turn on auto detail with {auto:true}.`);
  }
  if (!b) warnings.push("Nothing solid to bake yet (everything is hidden, or the first part of a subtract is missing).");
  const size = b ? [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map((v) => +v.toFixed(4)) : null;
  if (b && cell && Math.min(...size) < cell * 4 && Math.min(...size) > 0) warnings.push(`The whole shape is only ${(Math.min(...size) * 100).toFixed(1)} cm across one side, about ${Math.round(Math.min(...size) / cell)} cells. Raise res (now ${res}) for a smooth result.`);
  if (warnings.length > 8) {
    const more = warnings.length - 8;
    warnings.length = 8;
    warnings.push(`\u2026and ${more} more.`);
  }
  return { nodes: parts.length, res, cell: +cell.toFixed(5), bounds: b ? b.map((v) => +v.toFixed(4)) : null, size, parts, warnings };
}
function pickPart(recipe, compileFn, origin, dir, maxT = 40) {
  const rec = normalize(recipe), whole = compileFn(rec);
  let t = 0, hit = false;
  for (let i = 0; i < 160 && t < maxT; i++) {
    const d = whole.dist(origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t);
    if (d < 1e-3 * Math.max(1, t)) {
      hit = true;
      break;
    }
    t += Math.max(d * 0.9, 1e-4);
  }
  if (!hit) return null;
  const p = [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t];
  let best = null;
  walkNodes(rec.tree).forEach(({ path, node: n }) => {
    if (isOp(n) || n.hidden) return;
    const lone = leafField(rec, path);
    if (!lone) return;
    const d = Math.abs(compileFn(lone).dist(p[0], p[1], p[2]));
    if (!best || d < best.d) best = { d, path };
  });
  return best ? { path: best.path, name: nodeAtPath(rec.tree, best.path).name || null, point: p, t } : null;
}
function leafField(rec, path) {
  const XF2 = ["pos", "rot", "scale", "twist", "bend", "shell", "noise", "mirror"];
  const chain = [];
  let n = rec.tree;
  chain.push(n);
  for (const i of path) {
    n = n.children[i];
    chain.push(n);
  }
  let cur = clone(n);
  delete cur.name;
  delete cur.hidden;
  for (let i = chain.length - 2; i >= 0; i--) {
    const a = chain[i], w = { t: "union", k: 0, children: [cur] };
    XF2.forEach((k) => {
      if (a[k] != null) w[k] = a[k];
    });
    cur = w;
  }
  return { sdf: 1, res: 16, tree: cur };
}
export {
  HELPERS,
  LIMITS,
  LimitError,
  MATERIALS,
  OPS,
  PARTS,
  PRIMS,
  STARTER,
  SdfError,
  VERSION,
  analyze,
  bakeRecipe,
  boundsOf,
  colliderBoxes,
  combineFields,
  compile,
  describeParts,
  editRecipe,
  eulerMatrix,
  evalAt,
  expandNode,
  fieldFromGrid,
  glslMap,
  gradient,
  gridFromMesh,
  hashMesh,
  isWatertight,
  leafField,
  lipschitz,
  mesh,
  normalize,
  outline,
  pathStr,
  pickPart,
  previewShaders,
  resolve,
  shaderChunk,
  smax,
  smin,
  stripHidden,
  vnoise,
  volumeOf,
  walkNodes
};
