// NEURAL-NET, shared by the page and the server: places, links, things, people and tuning as plain data. No DOM and no three in here.
// Units are metres, y up, yaw 0 faces +z. Every sector has its own origin. `solid` is what a body cannot walk through: ['b', x, z, half x, half z, yaw?] or ['c', x, z, radius].
export const PROTOCOL = 1;
export const LIMITS = { players: 24, name: 18, say: 120, speed: 10.5, slack: 6, reach: 3.4, bytes: 1024, rate: 60 };

// ---------- bodies ----------
export const AVATARS = {
  human: { name: 'Human', line: 'Square jaw, borrowed coat', speed: 2.6, run: 5.6, jump: 4.6, r: 0.32, cam: [1.45, 4.1], swim: 0 },
  shark: { name: 'Shark', line: 'Swims through air, tips well', speed: 3.0, run: 6.6, jump: 0, r: 0.5, cam: [1.35, 4.9], swim: 2.6 },
  dog: { name: 'Dog', line: 'Low, fast, excellent listener', speed: 2.8, run: 8.4, jump: 4.9, r: 0.34, cam: [0.85, 3.4], swim: 0 },
  tv: { name: 'Television', line: 'Walks. Broadcasts feelings', speed: 2.3, run: 4.9, jump: 5.2, r: 0.36, cam: [1.15, 4.0], swim: 0 },
};
export const TINTS = ['#e2872c', '#c8342c', '#3f7f86', '#e6c34a', '#8a4a9c', '#efe3c2', '#5f7d3a', '#d9718a'];

// ---------- things that can be carried ----------
export const ITEMS = {
  moonfish: { name: 'Moonfish', note: 'Warm. It hums the tune the bar was playing.' },
  softhour: { name: 'Soft hour', note: 'A watch that gave up. It is always nearly six.' },
  key: { name: 'Drawer key', note: 'Taken from a ribcage, politely.' },
  valve: { name: 'Glass valve', note: 'Still glowing. Nothing is plugged in.' },
  belt: { name: 'Glass Jaw belt', note: 'Won standing up.' },
};
export const DRINKS = ['Sulphur sour', 'Blue static', 'Slow dissolve', 'Second moon'];
export const TRACKS = ['Low tide in B flat', 'Smoke for two', 'The dial between stations'];
export const EMOTES = ['wave', 'dance', 'nod', 'point'];

// ---------- places ----------
// links: at = where you touch it, w/h/yaw = the opening; to = [sector, anchor]; how: 'portal' (the opening becomes the place) or 'melt' (the picture runs down like wax)
export const SECTORS = {
  street: {
    name: 'Sulphur Street', address: 'CH 01', bounds: [-16.4, 8.7, -35.6, 36.4],
    anchors: { start: [-1.2, 27, Math.PI], bar: [6.4, 3, -Math.PI / 2], ring: [0, -31, 0], phone: [-5.4, 15, Math.PI / 2] },
    links: {
      bar: { kind: 'door', at: [8.95, 3], y: 0.16, w: 1.9, h: 2.7, yaw: -Math.PI / 2, to: ['bar', 'street'], label: "Charlie's", how: 'portal' },
      ring: { kind: 'door', at: [0, -35.4], y: 0.9, w: 3.4, h: 3.2, yaw: 0, to: ['ring', 'street'], label: 'The Glass Jaw', how: 'portal' },
      phone: { kind: 'phone', at: [-7.3, 15], to: ['garden', 'phone'], label: 'Pick up', how: 'melt' },
    },
    things: { valve: { at: [-14.2, 6.2], item: 'valve', label: 'Take the glowing valve' }, bench: { at: [-10.6, -1.6], seat: [0.46, 0], label: 'Sit' }, bench2: { at: [-10.6, 9.6], seat: [0.46, Math.PI], label: 'Sit' } },
    solid: [
      ['b', 9.9, -16.9, 0.9, 18.9], ['b', 9.9, 20.6, 0.9, 16.6], ['b', -9.9, -20.2, 0.9, 16.2], ['b', -9.9, 23.7, 0.9, 12.7],
      ['b', -13.4, -4.9, 4, 0.9], ['b', -13.4, 11.9, 4, 0.9], ['b', -17, 3.5, 0.6, 9], ['b', -5.9, -36, 4.1, 1], ['b', 5.9, -36, 4.1, 1],
      ['b', -7.9, 15, 0.55, 0.62], ['c', -12.9, 3.4, 1.75], ['b', -15.2, 7.6, 1.2, 2.2], ['c', -5.3, -10, 0.22], ['c', 5.3, -10, 0.22], ['c', -5.3, 8, 0.22], ['c', 5.3, 12, 0.22], ['c', -5.3, 28, 0.22], ['c', 5.3, 28, 0.22],
      ['b', 7.7, -12.4, 0.75, 1.25], ['b', -10.9, -1.6, 0.35, 0.9], ['b', -10.9, 9.6, 0.35, 0.9], ['c', 7.2, 9.6, 0.42],
    ],
    // floors: [x0, x1, z0, z1, y]; the highest one under you wins
    floors: [[4.5, 9, -38, 38, 0.16], [-17, -4.5, -38, 38, 0.16], [-4.6, 4.6, -33, -32.2, 0.32], [-4.6, 4.6, -33.8, -33, 0.6], [-4.6, 4.6, -38, -33.8, 0.9]],
  },
  bar: {
    name: "Charlie's", address: 'CH 05', bounds: [-10.6, 10.6, -7.6, 7.6],
    anchors: { street: [-7.2, 0, Math.PI / 2], tv: [7.6, 0, -Math.PI / 2], red: [-8.2, -5.6, 0] },
    links: {
      street: { kind: 'door', at: [-10.95, 0], y: 0, w: 1.9, h: 2.7, yaw: Math.PI / 2, to: ['street', 'bar'], label: 'Sulphur Street', how: 'portal' },
      tv: { kind: 'tv', at: [10.35, 0], y: 0.75, w: 3.5, h: 2.5, yaw: -Math.PI / 2, to: ['garden', 'tv'], label: 'Watch the moon', how: 'portal', touch: false },
      red: { kind: 'door', at: [-8.2, -7.9], y: 0, w: 1.3, h: 2.5, yaw: 0, to: ['garden', 'red'], label: 'The red door', how: 'portal' },
    },
    things: {
      counter: { at: [0, -3.3], label: 'Order a drink', reach: 3.2 }, juke: { at: [-9.6, -3.6], label: 'Change the record' }, cabinet: { at: [-9.9, 3.9], label: 'The cabinet of found things' },
      s0: { at: [-4.55, -4.15], seat: [0.78, 0.75 + Math.PI], label: 'Sit' }, s1: { at: [-2.4, -2.85], seat: [0.78, 0.35 + Math.PI], label: 'Sit' }, s2: { at: [2.4, -2.85], seat: [0.78, -0.35 + Math.PI], label: 'Sit' }, s3: { at: [4.55, -4.15], seat: [0.78, -0.75 + Math.PI], label: 'Sit' },
      b0: { at: [-6.6, 6.2], seat: [0.5, Math.PI], label: 'Sit' }, b1: { at: [-5.3, 6.2], seat: [0.5, Math.PI], label: 'Sit' }, b2: { at: [-1.9, 6.2], seat: [0.5, Math.PI], label: 'Sit' }, b3: { at: [-0.6, 6.2], seat: [0.5, Math.PI], label: 'Sit' },
    },
    solid: [
      ['b', -10.95, -4.5, 0.3, 3.5], ['b', -10.95, 4.5, 0.3, 3.5], ['b', 0, -7.95, 11, 0.3], ['b', 0, 7.95, 11, 0.3], ['b', 10.8, 0, 0.75, 8], ['c', -10.1, -3.6, 0.75], ['b', -10.5, 3.9, 0.35, 1.3],
      ['c', -5.0, -5.0, 0.42], ['c', -3.9, -4.55, 0.55], ['c', -2.9, -4.0, 0.55], ['c', -1.9, -3.68, 0.55], ['c', -0.9, -3.5, 0.55], ['c', 0.1, -3.45, 0.55], ['c', 1.1, -3.5, 0.55], ['c', 2.1, -3.72, 0.55], ['c', 3.1, -4.05, 0.55], ['c', 4.1, -4.6, 0.55], ['c', 5.0, -5.0, 0.42], ['b', 0, -6.4, 5.2, 1.3],
      ['c', -5.95, 4.75, 0.55], ['c', -1.25, 4.75, 0.55], ['b', -5.95, 7.2, 1.7, 0.55], ['b', -1.25, 7.2, 1.7, 0.55],
    ],
    floors: [[3.9, 8.1, 3.4, 7.6, 0.35]],
  },
  garden: {
    name: 'The Held Moon', address: 'CH 02', bounds: [-40, 40, -40, 37], round: 40,
    anchors: { tv: [0, 27, Math.PI], red: [13.5, -12.4, Math.PI], phone: [2.2, -17.5, 0] },
    links: {
      tv: { kind: 'tv', at: [0, 31.2], y: 0.55, w: 3.5, h: 2.5, yaw: Math.PI, to: ['bar', 'tv'], label: "Back to Charlie's", how: 'portal' },
      red: { kind: 'door', at: [13.5, -20.6], y: 3.6, w: 1.3, h: 2.5, yaw: 0, to: ['bar', 'red'], label: 'The red door', how: 'portal' },
      phone: { kind: 'phone', at: [3.6, -20.4], to: ['ring', 'phone'], label: 'Pick up', how: 'melt' },
    },
    things: {
      fish: { at: [-11.6, -2.4], item: 'moonfish', label: 'Hold out your hand', reach: 3.6 }, hour: { at: [-14.6, -8.6], item: 'softhour', label: 'Unhook the soft hour' }, drawer: { at: [8.2, 8.3], item: 'key', label: 'Open the smallest drawer' },
      stone: { at: [-6.6, 11.2], seat: [0.62, 0.35 + Math.PI], label: 'Sit' }, stone2: { at: [-8.2, 10.6], seat: [0.62, 0.35 + Math.PI], label: 'Sit' },
    },
    solid: [['c', -13, -6, 0.75], ['c', 8.2, 7.2, 0.7], ['b', 0, 31.6, 2.1, 0.35], ['c', 3.6, -21, 0.55], ['c', 18, 14, 1.5], ['c', 21, 11.6, 0.9], ['c', -20, 16, 1.9], ['b', 11.55, -17, 0.12, 4], ['b', 15.45, -17, 0.12, 4], ['b', -7.4, 11.9, 1.7, 0.4, 0.35]],
    floors: [[11.6, 15.4, -14.0, -13.5, 0.3], [11.6, 15.4, -14.5, -14.0, 0.6], [11.6, 15.4, -15.0, -14.5, 0.9], [11.6, 15.4, -15.5, -15.0, 1.2], [11.6, 15.4, -16.0, -15.5, 1.5], [11.6, 15.4, -16.5, -16.0, 1.8], [11.6, 15.4, -17.0, -16.5, 2.1], [11.6, 15.4, -17.5, -17.0, 2.4], [11.6, 15.4, -18.0, -17.5, 2.7], [11.6, 15.4, -18.5, -18.0, 3.0], [11.6, 15.4, -19.0, -18.5, 3.3], [11.6, 15.4, -21.0, -19.0, 3.6]],
    mounds: [[-13, -6, 7, 0.7], [8.2, 7.2, 4, 0.35], [3.6, -21, 4, 0.35], [-20, 16, 5, 0.5], [18.5, 13.5, 5, 0.4]],   // x, z, radius, height
  },
  ring: {
    name: 'The Glass Jaw', address: 'CH 05B', bounds: [-15.5, 15.5, -15.5, 15.4],
    anchors: { street: [0, 12.6, Math.PI], phone: [-8.4, 11.6, Math.PI * 0.8], out: [0, 6.4, Math.PI] },
    links: {
      street: { kind: 'door', at: [0, 15.75], y: 0, w: 3.4, h: 3.2, yaw: Math.PI, to: ['street', 'ring'], label: 'Sulphur Street', how: 'portal' },
      phone: { kind: 'phone', at: [-9.9, 12.8], to: ['garden', 'phone'], label: 'Pick up', how: 'melt' },
    },
    things: {
      bell: { at: [5.3, 5.3], label: 'Take the gloves', reach: 2.8 },
      f0: { at: [-3, 8.3], seat: [0.48, Math.PI], label: 'Ringside seat' }, f1: { at: [-1.8, 8.3], seat: [0.48, Math.PI], label: 'Ringside seat' }, f2: { at: [1.8, 8.3], seat: [0.48, Math.PI], label: 'Ringside seat' }, f3: { at: [3, 8.3], seat: [0.48, Math.PI], label: 'Ringside seat' },
    },
    solid: [['b', 0, 0, 4.1, 4.1], ['b', 0, -13.4, 16, 3], ['b', -13.4, -2, 3, 11], ['b', 13.4, -2, 3, 11], ['c', 5.7, 5.7, 0.4], ['b', -10.4, 13.3, 0.5, 0.5]],
    floors: [],
  },
};
export const RING = { y: 1.05, half: 3.5, cage: 3.1, rounds: 3, round: 60, rest: 8, count: 10, downs: 3 };

// ---------- people who live here (never presented as players) ----------
// path: points walked in turn, wait = seconds at each
export const PEOPLE = {
  charlie: { name: 'Charlie', sector: 'bar', body: 'barman', tint: '#efe3c2', path: [[-2.4, -5.15], [0, -4.75], [2.4, -5.15], [0, -4.75]], wait: 5, face: 0, lines: ['The moon is on again. Same channel, different moon.', 'Drinks are free. Remembering them costs extra.', 'If the telephone rings, it is for whoever is nearest.', 'Put what you find in the cabinet. Three things and the weather changes.', 'The shark in the corner? Pays in teeth. Good teeth.'] },
  mrsnow: { name: 'Mr Snow', sector: 'bar', body: 'tv', tint: '#e6c34a', path: [[7.9, -2.9]], wait: 60, face: -1.2, lines: ['…', '(He shows you a beach. The tide is going out.)', '(He shows you the back of your own head.)', '(Static, but friendly.)'] },
  vesper: { name: 'Vesper', sector: 'bar', body: 'singer', tint: '#c8342c', path: [[6, 5.6]], wait: 60, face: Math.PI + 0.5, sing: true, lines: ['I only know songs from places that were switched off.', 'Dance, or lean on something. Leaning is a kind of dancing.'] },
  biscuit: { name: 'Biscuit', sector: 'street', body: 'dog', tint: '#efe3c2', path: [[-6.4, 21], [-6.4, 5], [-10.4, 6.6], [-6.6, 3], [-6.6, -14], [6.3, -20], [6.3, 0]], wait: 3, speed: 2.1, lines: ['(Biscuit has been here before you.)', '(Biscuit looks at the telephone, then at you.)', '(Biscuit approves.)'] },
  inspector: { name: 'Inspector Umber', sector: 'street', body: 'coat', tint: '#5f7d3a', path: [[6.6, 14], [6.4, -6], [6.6, -24], [6.4, -6]], wait: 6, speed: 1.25, lines: ['Somebody propped the moon up. I want to know what it was leaning on.', 'A door is only an address with manners.', 'I followed a fish here. It was a very ordinary fish.', 'They say the red door opens on the same room from the other side.'] },
  operator: { name: 'The Operator', sector: 'garden', body: 'statuefolk', tint: '#efe3c2', path: [[-3, 2], [2, -9], [-4, -14], [-9, 4]], wait: 9, speed: 0.8, lines: ['You are early. Or the clock is tired.', 'Every number here is right. Only the callers are wrong.', 'The fish will come if you do not want it to.', 'Climb down when you are finished climbing.'] },
  second: { name: 'Old Resin', sector: 'ring', body: 'coat', tint: '#8a4a9c', path: [[6.7, 4.6]], wait: 60, face: -2.2, lines: ['Ring the bell once to wait for a person. Twice for the Enamel Kid.', 'Everyone boxes in the same body here. Only the head is yours.', 'Slip first. Heroics after.', 'Guard drops when you are tired. So does everybody.'] },
};
export const KID = { name: 'The Enamel Kid', avatar: 'tv', tint: '#efe3c2' };

// ---------- shared movement: where the floor is and what stops you ----------
const smooth = t => t * t * (3 - 2 * t);
export function floorAt(id, x, z, y = 99) {
  const s = SECTORS[id]; let h = 0;
  for (const f of s.floors) if (x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3] && f[4] > h && f[4] <= y + 0.5) h = f[4];
  for (const m of s.mounds || []) { const d = Math.hypot(x - m[0], z - m[1]) / m[2]; if (d < 1) h = Math.max(h, m[3] * smooth(1 - d)); }
  return h;
}
export function collide(id, p, r) {
  const s = SECTORS[id];
  for (let pass = 0; pass < 2; pass++) for (const c of s.solid) {
    if (c[0] === 'c') { const dx = p.x - c[1], dz = p.z - c[2], d = Math.hypot(dx, dz), m = c[3] + r; if (d < m) { const k = d > 1e-5 ? m / d : 0; p.x = c[1] + (d > 1e-5 ? dx * k : m); p.z = c[2] + dz * k; } continue; }
    const a = c[5] || 0, ca = Math.cos(a), sa = Math.sin(a), dx = p.x - c[1], dz = p.z - c[2], lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, qx = Math.max(-c[3], Math.min(c[3], lx)), qz = Math.max(-c[4], Math.min(c[4], lz));
    let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz); if (d >= r) continue;
    let nx, nz;
    if (d > 1e-5) { nx = qx + ox / d * r; nz = qz + oz / d * r; } else { const ex = c[3] - Math.abs(lx), ez = c[4] - Math.abs(lz); nx = lx; nz = lz; if (ex < ez) nx = (lx < 0 ? -1 : 1) * (c[3] + r); else nz = (lz < 0 ? -1 : 1) * (c[4] + r); }
    p.x = c[1] + nx * ca + nz * sa; p.z = c[2] - nx * sa + nz * ca;
  }
  return clampTo(id, p);
}
export function clampTo(id, p) {
  const s = SECTORS[id], b = s.bounds; p.x = Math.max(b[0], Math.min(b[1], p.x)); p.z = Math.max(b[2], Math.min(b[3], p.z));
  if (s.round) { const d = Math.hypot(p.x, p.z); if (d > s.round) { p.x *= s.round / d; p.z *= s.round / d; } }
  return p;
}
// where a link leads right now. The street telephone is conditional: it rings through to the ring until the cabinet has three different things in it.
export function destination(sector, link, world) {
  const l = SECTORS[sector]?.links[link]; if (!l) return null;
  if (sector === 'street' && link === 'phone' && !(world && world.eclipse)) return ['ring', 'phone'];
  return l.to;
}
