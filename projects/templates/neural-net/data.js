// NEURAL-NET, shared by the page and the server: places, links, things, people and tuning as plain data. No DOM and no three in here.
// Units are metres, y up, yaw 0 faces +z. Every sector has its own origin. `solid` is what a body cannot walk through: ['b', x, z, half x, half z, yaw?] or ['c', x, z, radius].
import { BODIES } from './bodies.js';
import { CHARLIES_NEW_THINGS, CHARLIES_NEW_SOLID } from './charlies-layout.js';
import { attachStreetInteriors, streetEastAllowed } from './street-interiors.js';
import {attachReturnCourt,streetWestAllowed,RETURN_NEIGHBOURS} from './street-return-plan.js';
export const PROTOCOL = 2;
export const LIMITS = { players: 64, name: 18, say: 120, speed: 10.5, slack: 6, reach: 3.4, bytes: 6144, rate: 60, here: 24, look: 5200, home: 80 };

// ---------- bodies ----------
export const AVATARS = {
  human: { name: 'Human', line: 'The coat came with the body', speed: 2.6, run: 5.6, jump: 4.6, r: 0.32, cam: [1.45, 4.1], swim: 0 },
  shark: { name: 'Shark', line: 'Swims through air', speed: 3.0, run: 6.6, jump: 0, r: 0.5, cam: [1.35, 4.9], swim: 2.6 },
  dog: { name: 'Dog', line: 'Low and fast', speed: 2.8, run: 8.4, jump: 4.9, r: 0.34, cam: [0.85, 3.4], swim: 0 },
  tv: { name: 'Television', line: 'Walks. Shows how it feels', speed: 2.3, run: 4.9, jump: 5.2, r: 0.36, cam: [1.15, 4.0], swim: 0 },
  mine: { name: 'Your character', line: 'The one you made in the Character Builder', speed: 2.6, run: 5.8, jump: 4.7, r: 0.3, cam: [1.45, 4.1], swim: 0, group: 'People', look: true },
  ...BODIES,
};
export const TINTS = ['#e2872c', '#c8342c', '#3f7f86', '#e6c34a', '#8a4a9c', '#efe3c2', '#5f7d3a', '#d9718a'];

// ---------- things that can be carried ----------
export const ITEMS = {
  receiver: { name: 'Spare receiver', note: 'A radio from Channel 90. It catches a whisper between stations.', lib: 'radio' },
  moonfish: { name: 'Moonfish', note: 'A fish from the garden. It is warm.' },
  softhour: { name: 'Soft hour', note: 'A watch that melted at ten to six.' },
  key: { name: 'Drawer key', note: 'Opens the smallest drawer in the garden.' },
  valve: { name: 'Glass valve', note: 'From the back of a television on Sulphur Street.' },
  pebble: { name: 'Moon stone', note: 'From the crater floor. It stays warm.', lib: 'mineral' },
  die: { name: 'Giant\'s die', note: 'Normal size, now that you are.', lib: 'gem_pink' },
  feather: { name: 'Feather', note: 'From Overhead. It falls the wrong way.', lib: 'star' },
  drop: { name: 'One raindrop', note: 'From 17:17. It has not landed yet.', lib: 'crystal2' },
  pearl: { name: 'Pearl', note: 'From under the reading room.', lib: 'collectible_gear' },
  cartridge: { name: 'Cartridge', note: 'The label says LONG MOON, unfinished.', lib: 'collectible_board' },
  photo: { name: 'Photograph', note: 'A house on the Unused Block, before it was taken apart.', lib: 'parchment' },
  ball: { name: 'Lost ball', note: 'Found on Elm Close.', lib: 'heart' },
  belt: { name: 'Glass Jaw belt', note: 'Won in the ring.' },
};
export const DRINKS = ['Sulphur sour', 'Blue static', 'Slow dissolve', 'Second moon'];
export const TRACKS = ['Low tide in B flat', 'Smoke for two', 'The dial between stations'];
export const EMOTES = ['wave', 'dance', 'nod', 'point'];

// ---------- places ----------
// links: at = where you touch it, w/h/yaw = the opening; to = [sector, anchor]; how: 'portal' (the opening becomes the place) or 'melt' (the picture runs down like wax)
export const SECTORS = {
  street: {
    name: 'Sulphur Street', address: 'CH 01', bounds: [-16.4, 8.7, -35.6, 36.4],
    anchors: { start: [-1.2, 27, Math.PI], bar: [6.4, 3, -Math.PI / 2], home: [-6.6, 22.5, Math.PI / 2], alley: [-6.6, -22.5, Math.PI / 2], arcade: [6.6, -23.2, -Math.PI / 2], stairs: [6.6, 19.7, -Math.PI / 2], ring: [0, -31, 0], phone: [-5.4, 15, Math.PI / 2] },
    links: {
      bar: { kind: 'door', at: [8.95, 3], y: 0.16, w: 1.9, h: 2.7, yaw: -Math.PI / 2, to: ['bar', 'street'], label: "Charlie's", how: 'portal' },
      ring: { kind: 'door', at: [0, -35.4], y: 0.9, w: 3.4, h: 3.2, yaw: 0, to: ['ring', 'street'], label: 'The Glass Jaw', how: 'portal' },
      phone: { kind: 'phone', at: [-7.3, 15], to: ['garden', 'phone'], label: 'Pick up', how: 'melt' },
      home: { kind: 'door', at: [-8.95, 22.5], y: 0.16, w: 1.3, h: 2.6, yaw: Math.PI / 2, to: ['home', 'start'], label: 'Your door', how: 'portal' },
      alley: { kind: 'door', at: [-8.95, -22.5], y: 0.16, w: 2, h: 2.8, yaw: Math.PI / 2, to: ['market', 'start'], label: 'Night Market', how: 'portal' },
      arcade: { kind: 'door', at: [8.95, -23.2], y: 0.16, w: 1.7, h: 2.7, yaw: -Math.PI / 2, to: ['arcade', 'start'], label: 'Dead Pixel Arcade', how: 'portal' },
      stairs: { kind: 'door', at: [8.95, 19.7], y: 0.16, w: 1.5, h: 2.6, yaw: -Math.PI / 2, to: ['railway', 'street'], label: 'Bay Line, trains', how: 'portal' },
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
      ...CHARLIES_NEW_THINGS,
    },
    solid: [
      ['b', -10.95, -4.5, 0.3, 3.5], ['b', -10.95, 4.5, 0.3, 3.5], ['b', 0, -7.95, 11, 0.3], ['b', 0, 7.95, 11, 0.3], ['b', 10.8, 0, 0.75, 8], ['c', -10.1, -3.6, 0.75], ['b', -10.5, 3.9, 0.35, 1.3],
      ['c', -5.0, -5.0, 0.42], ['c', -3.9, -4.55, 0.55], ['c', -2.9, -4.0, 0.55], ['c', -1.9, -3.68, 0.55], ['c', -0.9, -3.5, 0.55], ['c', 0.1, -3.45, 0.55], ['c', 1.1, -3.5, 0.55], ['c', 2.1, -3.72, 0.55], ['c', 3.1, -4.05, 0.55], ['c', 4.1, -4.6, 0.55], ['c', 5.0, -5.0, 0.42], ['b', 0, -6.4, 5.2, 1.3],
      ['c', -5.95, 4.75, 0.55], ['c', -1.25, 4.75, 0.55], ['b', -5.95, 7.2, 1.7, 0.55], ['b', -1.25, 7.2, 1.7, 0.55],
      ...CHARLIES_NEW_SOLID,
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
// Every other place is worked out by worlds.js, which puts itself here. Ask world(id) and never the table.
export const finder = { find: null };
export const world = id => (Object.hasOwn(SECTORS, id) ? SECTORS[id] : finder.find?.(id) || null);
export const RING = { y: 1.05, half: 3.5, cage: 3.1, rounds: 3, round: 60, rest: 8, count: 10, downs: 3 };

// ---------- people who live here (never presented as players) ----------
// path: points walked in turn, wait = seconds at each
export const PEOPLE = {
  charlie: { name: 'Charlie', sector: 'bar', body: 'suit', tint: '#efe3c2', path: [[-2.4, -5.15], [0, -4.75], [2.4, -5.15], [0, -4.75]], wait: 5, face: 0, news: true, lines: ['Evening. Drinks are free, glasses are not.', 'The television goes to the garden. Walk into it.', 'If you find something odd out there, there is a cabinet by the door for it.', 'Trains are across the street, down the stairs. Every line comes back here.', 'Your own place is the narrow door opposite. It keeps whatever you leave in it.'] },
  mrsnow: { name: 'Mr Snow', sector: 'bar', body: 'tv', tint: '#e6c34a', path: [[7.9, -2.9]], wait: 60, face: -1.2, lines: ['(static)', '(a beach, tide going out)', '(a weather map of somewhere else)', '(static, a bit louder)'] },
  vesper: { name: 'Vesper', sector: 'bar', body: 'formal', tint: '#c8342c', path: [[6, 5.6]], wait: 60, face: Math.PI + 0.5, sing: true, lines: ['Any requests? The jukebox knows three songs and so do I.', 'Press 2 if you feel like dancing.'] },
  biscuit: { name: 'Biscuit', sector: 'street', body: 'dog', tint: '#efe3c2', path: [[-6.4, 21], [-6.4, 5], [-10.4, 6.6], [-6.6, 3], [-6.6, -14], [6.3, -20], [6.3, 0]], wait: 3, speed: 2.1, lines: ['(wags)', '(sniffs your pockets)', '(looks at the telephone, then at you)'] },
  inspector: { name: 'Inspector Umber', sector: 'street', body: 'explorer', tint: '#5f7d3a', path: [[6.6, 14], [6.4, -6], [6.6, -24], [6.4, -6]], wait: 6, speed: 1.25, rounds: [{ sector: 'railway', path: [[2.4, 24], [-2.2, 4], [2.2, -22], [-2.2, 4]] }], lines: ['I am looking for a missing house. Three rooms, white boards, red door.', 'Last seen on the Unused Block. Somebody has been moving the pieces.', 'The Archive has a picture with a cloth over it. Lift the cloth.', 'I take the train at the half hour. Ask me again on the platform.'] },
  operator: { name: 'The Operator', sector: 'garden', body: 'statuefolk', tint: '#efe3c2', path: [[-3, 2], [2, -9], [-4, -14], [-9, 4]], wait: 9, speed: 0.8, lines: ['Any telephone can dial. Open the dial and type whatever you like.', 'The same words always reach the same place. Tell a friend the words.', 'I once dialled "winter shark". I would bring a coat.', 'The stairs behind you go to a red door. The red door goes to the bar.'] },
  second: { name: 'Old Resin', sector: 'ring', body: 'farmer', tint: '#8a4a9c', path: [[6.7, 4.6]], wait: 60, face: -2.2, lines: ['Ring once to wait for a person. Ring twice for the Enamel Kid.', 'Same body for everyone in there. Only the head is yours.', 'Slip first, then hit.', 'Your guard drops when you are tired. So does theirs.'] },
  // further out. `rounds` are other places the same person keeps, by the clock
  conductor: { name: 'Marguerite', sector: 'railway', body: 'manager', tint: '#2f7f7c', path: [[1.6, 32], [1.6, 12], [-1.8, -6], [1.6, -30], [-1.8, 0]], wait: 5, speed: 1.2, lines: ['Second Moon and the Eastern District on the left, Elm Close and Overhead on the right.', 'Water outside, yes. Glass has held so far.', 'The board over there says what is moving tonight.', 'Long Moon is an old line. The scenery is a bit rough.'] },
  gardener: { name: 'Osei', sector: 'moon', body: 'cosmonaut', tint: '#e6c34a', path: [[-9, 8], [-12, 14], [-4, 9], [9, 6]], wait: 7, speed: 1.1, lines: ['The oak was here when I took the job. I just water it.', 'One sixth gravity. Jump gently until you get used to it.', 'Whoever lives in the room is very tidy. I have never met them.'] },
  keeper: { name: 'Ottoline', sector: 'archive', body: 'medieval', tint: '#c8342c', path: [[3, 20], [-3, 6], [3, -12], [-3, -24]], wait: 8, speed: 1, lines: ['The frames show places you have been. Walk up to one and step in.', 'Empty frames are for later.', 'Mind the one with the cloth. It is not finished.'] },
  engineer: { name: 'Bram', sector: 'exchange', body: 'engineer', tint: '#e2872c', path: [[4, 6], [9, 3], [4, -1], [-6, 6]], wait: 6, speed: 1.3, lines: ['That wheel is the gravity. It is the same gravity everywhere, so be nice.', 'It creeps back to normal by itself after two minutes.', 'The other desk puts the Eastern District in order. People there get a warning first.'] },
  tenant: { name: 'Ines Pell', sector: 'east', body: 'neighbour', tint: '#5f7d3a', path: [[4, 47], [-4, 47], [-6, 41], [4, 43]], wait: 6, speed: 1.2, rounds: [{ sector: 'bar', path: [[-3.4, 3], [-2.2, 1.4]] }], lines: ['My flat was on the corner this morning.', 'They move the blocks four times an hour. You get a minute to stand clear.', 'In some orders there is a hatch open in the middle. I have not been down.'] },
  child: { name: 'Number nine', sector: 'elm', body: 'casual', tint: '#3f7f86', path: [[-7, -14], [-7, -26], [6, -24], [6, -12]], wait: 5, speed: 1.7, lines: ['Our attic is bigger than our house.', 'Have you seen a ball?', 'That man over there has the wrong shadow.'] },
  diver: { name: 'Tomas', sector: 'deep', body: 'dolphin', tint: '#5f7d3a', path: [[-8, 22], [8, 14], [14, -6], [-14, -10]], wait: 2, speed: 2.4, float: 2.4, lines: ['Space goes up, C goes down.', 'It is watching you. It watches everyone. It is only curious.', 'The bell still works. Try it.'] },
};
/** Where somebody is right now: people with more than one round change place every six minutes by the clock, the same on every machine. */
export const roundOf = (d, now) => { if (!d.rounds) return d; const all = [d, ...d.rounds]; return all[Math.floor(now / 360000) % all.length]; };
attachStreetInteriors(SECTORS.street);
attachReturnCourt(SECTORS.street);Object.assign(PEOPLE,RETURN_NEIGHBOURS);
export const KID = { name: 'The Enamel Kid', avatar: 'tv', tint: '#efe3c2' };

// ---------- shared movement: where the floor is and what stops you ----------
const smooth = t => t * t * (3 - 2 * t);
export function floorAt(id, x, z, y = 99) {
  const s = world(id); let h = 0;
  for (const f of s.floors) if (x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3] && f[4] > h && f[4] <= y + 0.5) h = f[4];
  for (const m of s.mounds || []) { const d = Math.hypot(x - m[0], z - m[1]) / m[2]; if (d < 1) h = Math.max(h, m[3] * smooth(1 - d)); }
  return h;
}
export function collide(id, p, r) {
  const s = world(id);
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
  const s = world(id), b = s.bounds; p.x = Math.max(id==='street'&&!streetWestAllowed(p.z)?-16.4:b[0], Math.min(id==='street'&&!streetEastAllowed(p.z)?8.7:b[1], p.x)); p.z = Math.max(b[2], Math.min(b[3], p.z));
  if (s.round) { const d = Math.hypot(p.x, p.z); if (d > s.round) { p.x *= s.round / d; p.z *= s.round / d; } }
  return p;
}
// where a link leads right now. The street telephone is conditional: it rings through to the ring until the cabinet has three different things in it.
export function destination(sector, link, state) {
  const l = world(sector)?.links[link]; if (!l) return null;
  if (sector === 'street' && link === 'phone' && !(state && state.eclipse)) return ['ring', 'phone'];
  return l.to;
}
