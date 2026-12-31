// The big rooms of the internet, as addresses: one whole building for each thing people do on it. The room on the server reads these too, so there are no pictures in here.
//   terminal   where you arrive, and the way to everywhere else
//   stacks     every book can be taken down and read to the end
//   pictures   four screens showing real films, on a timetable everybody shares
//   museum     real paintings at their real size, a different hanging every day
//   pool, globe, homes, quiz, wireless
//   ~film:<file>:<minute>   a private screening: whoever has the address is watching the same frame. The ~ means nobody outside is told you are there.
const PI = Math.PI, LOOK = { lift: [0.002, 0.002, 0.004], gain: [1.02, 1, 0.99], vig: [0.66, 0.64, 0.68], ink: '#17131c', sat: 1.08, paint: 1, style: 'photo', grain: 0.22 };
const hall = (id, o) => ({ id, film: true, hall: id, layer: 'The Halls', floors: [], solid: [], low: -4, high: 60, far: 420, things: {}, laws: {}, sound: 'reading', pitch: 0.05, ...o, look: { ...LOOK, ...o.look } });
const back = (at, yaw, g, o = {}) => ({ back: { kind: 'door', at, y: 0, w: 2.4, h: 3.2, yaw, to: ['terminal', 'g_' + g], label: 'Back to the Terminal', how: 'portal', ...o } });

// ---------- the Terminal ----------
export const GATES = [
  ['stacks', 'The Stacks', 'every book, to the last page', '#6b4a2e'], ['pictures', 'Picture House', 'real films, all day', '#7a1f1a'], ['museum', 'The Museum', 'rehung every morning', '#3f5a4c'], ['pool', 'The Pool', 'nobody is swimming', '#c98a34'],
  ['globe', 'Observatory', 'the whole Earth, now', '#27395f'], ['homes', 'Homepage Lane', 'knock and listen', '#a56a8a'], ['quiz', 'The Quiz', 'wrong floors open', '#7a3f8c'], ['wireless', 'Listening Station', 'radio from everywhere', '#8a5a38'],
  ['city', 'The Open City', 'what everybody is reading', '#b08a48'], ['street', 'Sulphur Street', 'where people live', '#a98a5e'], ['railway', 'Bay Line', 'one more stop', '#6f8f92'], ['market', 'Night Market', 'open late', '#a5553c'],
  ['garden', 'The Garden', 'no reason', '#5f7a4a'], ['moon', 'Second Moon', 'bring nothing', '#b9b4a6'], ['arcade', 'Arcade', 'insert name', '#6d5a7a'], ['hotel', 'Hotel', 'your key is ready', '#8c3f3a'],
];
// the two older places that never had a front door
const WAY_IN = { railway: 'street', garden: 'tv' };
export const PITCH = 7.5, FIRST = -8, HALF = 14, LONG = FIRST - PITCH * GATES.length - 14, gateZ = i => FIRST - PITCH * i;
export const SEATS = []; for (let i = 0; i < GATES.length; i += 2) for (const s of [0, 1]) for (let k = 0; k < 5; k++) SEATS.push([-6.6 + (s ? 0.46 : -0.46), gateZ(i) - 1.6 + k * 0.72, s ? PI / 2 : -PI / 2]);
const TERMINAL = hall('terminal', { look: { style: 'cel' }, name: 'The Terminal', address: 'CH 000', about: 'between everything', bounds: [-HALF + 0.4, HALF - 0.2, LONG + 0.6, 7.6], sound: 'terminal', far: 900, anchors: { start: [-1.6, 4, PI], ...Object.fromEntries(GATES.map(([id], i) => ['g_' + id, [HALF - 3.2, gateZ(i), -PI / 2]])) },
  links: Object.fromEntries(GATES.map(([id, name, , color], i) => ['to_' + id, { kind: 'door', at: [HALF - 0.12, gateZ(i)], y: 0, w: 2.7, h: 3.3, yaw: -PI / 2, to: [id, WAY_IN[id] || 'start'], label: name, color, how: 'portal' }])),
  things: Object.fromEntries(SEATS.map(([x, z, a], i) => ['s' + i, { at: [x, z], seat: [0.44, a], label: 'Sit and wait' }])) });

// ---------- the Stacks ----------
export const CELL = 15, STACK_LIMIT = 48;
const STACKS = hall('stacks', { look: { style: 'anime' }, name: 'The Stacks', address: 'CH 001', about: 'the part of the internet that keeps', bounds: [-CELL * STACK_LIMIT, CELL * STACK_LIMIT, -CELL * STACK_LIMIT, CELL * STACK_LIMIT], sound: 'reading', far: 160, anchors: { start: [0, 3.4, PI] }, links: back([0, 5.6], PI, 'stacks') });

// ---------- the Picture House ----------
// every auditorium is the same room in its own coordinates: you come in at u=0 and the screen is at the far end
export const AUD = { W: 8.2, L: 23, H: 9.4, rows: 7, seats: 8, rise: 0.24, first: 6.2, pitch: 1.75 };
export const SCREENS = [{ at: [-13, -7], a: -PI / 2 }, { at: [13, -7], a: PI / 2 }, { at: [-13, -26], a: -PI / 2 }, { at: [13, -26], a: PI / 2 }];
/** u across, v towards the screen, in the frame of screen k, as x and z */
export const audAt = (S, u, v) => { const c = Math.cos(S.a), s = Math.sin(S.a); return [S.at[0] + s * v + c * u, S.at[1] + c * v - s * u]; };
export const rowV = r => AUD.first + r * AUD.pitch, rowY = r => (AUD.rows - 1 - r) * AUD.rise;
const seatsOf = (S, tag) => { const o = {}; for (let r = 0; r < AUD.rows; r++) for (let k = 0; k < AUD.seats; k++) { const side = k < AUD.seats / 2 ? -1 : 1, i = k % (AUD.seats / 2), u = side * (1.35 + i * 0.86); o[tag + r + '_' + k] = { at: audAt(S, u, rowV(r)), y3: rowY(r), seat: [0.44, S.a], label: 'Sit down', reach: 1.1 }; } return o; };
const PICTURES = hall('pictures', { name: 'Picture House', address: 'CH 002', about: 'four screens, real films', bounds: [-38, 38, -42, 10], sound: 'foyer', far: 200, anchors: { start: [0, 5, PI], hall: [0, -30, PI] }, links: back([0, 8.4], PI, 'pictures'), things: Object.assign({}, ...SCREENS.map((S, i) => seatsOf(S, 'c' + (i + 1) + '_'))) });
const ONE = { at: [0, -4], a: PI };
const shows = new Map();
export const filmAddress = t => { const m = /^~film:(\d{4,10}):(\d{6,9})$/.exec(String(t)); return m ? '~film:' + +m[1] + ':' + +m[2] : null; };
export const screening = (file, now = Date.now()) => '~film:' + file + ':' + Math.floor(now / 60000);
export function filmManifest(id) {
  const a = filmAddress(id); if (!a || a !== id) return null; let w = shows.get(id); if (w) return w; const [, file, minute] = id.split(':');
  w = { ...hall(id, { name: 'A private screening', address: 'SCREEN ' + file.slice(-4), about: 'one film, whoever has the address', bounds: [-9, 9, -29, 4], sound: 'still', far: 120, anchors: { start: [0, -1.4, PI] }, links: { back: { kind: 'door', at: [0, 2.6], y: 0, w: 2.2, h: 3, yaw: PI, to: ['pictures', 'hall'], label: 'Back to the foyer', how: 'portal' } }, things: seatsOf(ONE, 'c0_') }), hall: 'pictures', show: { file: +file, from: +minute * 60000 }, one: ONE };
  if (shows.size > 60) shows.delete(shows.keys().next().value); shows.set(id, w); return w;
}

// ---------- the Museum ----------
// rooms one behind another: [name, department numbers, half width, length, height, wall colour, floor kind]
export const WINGS = [['Paintings', [11], 8.5, 19, 7.6, '#6d2a2a', 'boards'], ['America', [1, 21], 8, 17, 7.2, '#2f4a42', 'boards'], ['Painted in Asia', [6], 7.5, 17, 5.6, '#b9ab8c', 'stone'], ['Old masters', [11], 9.5, 21, 8.8, '#27354f', 'boards'], ['Prints and drawings', [9], 6.5, 15, 5, '#cfc6b2', 'boards'], ['Photographs', [19], 6.5, 15, 5, '#dcdad4', 'stone'], ['The ancient world', [10, 13, 4, 17, 12], 8, 17, 7.4, '#a5805a', 'stone']];
let zz = -11; export const WING_Z = WINGS.map(w => { const z0 = zz; zz -= w[3] + 0.8; return z0; }); export const MUSEUM_END = zz;
const benches = {}; WINGS.forEach((w, i) => { const z = WING_Z[i] - w[3] / 2; [-0.6, 0.6].forEach((q, k) => { benches['b' + i + k] = { at: [k ? 0.5 : -0.5, z + q], seat: [0.46, k ? PI / 2 : -PI / 2], label: 'Sit in front of it' }; }); });
const MUSEUM = hall('museum', { name: 'The Museum', address: 'CH 003', about: 'real things, real sizes', bounds: [-12, 12, MUSEUM_END + 0.5, 9], sound: 'gallery', far: 260, anchors: { start: [0, 4.6, PI] }, links: { ...back([0, 7.6], PI, 'museum'), round: { kind: 'door', at: [0, MUSEUM_END + 0.95], y: 0, w: 2.4, h: 3.2, yaw: 0, to: ['museum', 'start'], label: 'Round to the first room', how: 'portal' } }, things: benches });

// ---------- the Pool ----------
export const POOL = { W: 11, Z0: 8, Z1: -58, H: 8.2, basin: [[0, -22], [-28, -50]], deep: 1.5, level: -0.32, chair: [-8.6, -25, 0.9], keys: -25 };
const POOLS = hall('pool', { name: 'The Pool', address: 'CH 004', about: 'always warm, always empty', bounds: [-10.8, 10.8, -57.6, 7.7], sound: 'pool', low: -9, anchors: { start: [0, 4.6, PI] }, links: { ...back([-7.4, 7.9], PI, 'pool'), on: { kind: 'door', at: [0, -57.95], y: 0, w: 2.6, h: 3.3, yaw: 0, to: ['homes', 'start'], label: 'Where it is warmer', color: '#e8b56a', how: 'portal' } }, things: { chair: { at: POOL.chair.slice(0, 2), seat: [0.46, POOL.chair[2]], label: 'Sit' } }, look: { style: 'anime' } });

// ---------- the Observatory ----------
export const GLOBE = { r: 4.6, y: 6.1, wall: 17, seat: i => i / 12 * 2 * PI + PI / 12 };
const EARTH = hall('globe', { name: 'Observatory', address: 'CH 005', about: 'the whole Earth, now', bounds: [-16.6, 16.6, -16.6, 16.6], round: 16.6, sound: 'dome', anchors: { start: [0, 13, PI] }, links: back([Math.sin(PI / 4) * 16.6, Math.cos(PI / 4) * 16.6], PI * 1.25, 'globe'), things: Object.fromEntries([...Array(12)].map((_, i) => { const a = GLOBE.seat(i); return ['s' + i, { at: [Math.sin(a) * 11.6, Math.cos(a) * 11.6], seat: [0.42, a + PI], label: 'Sit and look' }]; })) });

// ---------- Homepage Lane ----------
export const HOMES = { Z0: 9, Z1: -64, W: 14, n: 24 };
/** Plot i: which side, where, and how big everything on it is. Even numbers on the left. The street shrinks as it goes. */
export const plotAt = i => { let z = 0, k = 1; const r = i >> 1; for (let q = 0; q < r; q++) { z -= 4.35 * k * 1.75; k *= 0.875; } const s = i % 2 ? 1 : -1; return { x: s * 4.3 * k, z: z - 1, k, s }; };
const LANE_END = plotAt(HOMES.n - 1).z - 5;
const LANE = hall('homes', { name: 'Homepage Lane', address: 'CH 006', about: 'somebody made every one of these', bounds: [-13.4, 13.4, LANE_END - 0.6, 11.6], sound: 'lane', far: 500, anchors: { start: [0, 9.6, PI] }, links: { ...back([-6.4, 11.4], PI, 'homes'), last: { kind: 'door', at: [0, LANE_END], y: 0, w: 1.3, h: 2, yaw: 0, to: ['globe', 'start'], label: 'The last house', color: '#e6a0b4', how: 'portal' } }, look: { style: 'cel' } });

// ---------- the Quiz ----------
export const QUIZ = { W: 17, Z0: 13, Z1: -15, pit: 3.4, F: { x: 11.2, z0: -9.4, z1: -4, w: 2.55 }, padX: i => (i - 1.5) * 5.6, row: r => 6.4 + r * 1.7, seatX: i => (i < 5 ? -8 + i * 1.3 : 2.8 + (i - 5) * 1.3) };
const SHOW = hall('quiz', { name: 'The Quiz', address: 'CH 007', about: 'stand on the answer', bounds: [-16.6, 16.6, -14.4, 12.6], sound: 'show', low: -9, anchors: { start: [0, 2, PI] }, links: back([-13, 12.8], PI, 'quiz'), things: Object.assign({}, ...[0, 1, 2].map(r => Object.fromEntries([...Array(10)].map((_, i) => ['s' + r + '_' + i, { at: [QUIZ.seatX(i), QUIZ.row(r)], y3: r * 0.4, seat: [0.44, PI], label: 'Watch' }])))) });

// ---------- the Listening Station ----------
export const BOOTHS = [['Cape Town', 'ZA'], ['Tokyo', 'JP'], ['Lagos', 'NG'], ['New York', 'US'], ['Mumbai', 'IN'], ['Paris', 'FR'], ['São Paulo', 'BR'], ['Mexico City', 'MX'], ['Reykjavík', 'IS'], ['Nairobi', 'KE'], ['Sydney', 'AU'], ['Hong Kong', 'HK']];
export const WIRELESS = { W: 3.6, Z0: 7, Z1: -27, H: 3.9, D: 3.6, bay: 4.6 }, boothAt = i => ({ s: i % 2 ? 1 : -1, z: 0.6 - (i >> 1) * WIRELESS.bay });
const RADIO = hall('wireless', { name: 'Listening Station', address: 'CH 008', about: 'what is on everywhere', bounds: [-7, 7, -26.6, 6.6], sound: null, far: 200, anchors: { start: [0, 4, PI] }, links: { ...back([0, 6.8], PI, 'wireless', { h: 3 }) }, things: Object.fromEntries(BOOTHS.map((_, i) => { const b = boothAt(i); return ['s' + i, { at: [b.s * (WIRELESS.W + 0.78), b.z], seat: [0.44, b.s * PI / 2], label: 'Sit and listen' }]; })) });

export const HALLS = { terminal: TERMINAL, stacks: STACKS, pictures: PICTURES, museum: MUSEUM, pool: POOLS, globe: EARTH, homes: LANE, quiz: SHOW, wireless: RADIO };
