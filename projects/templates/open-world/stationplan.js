// Two rooms of a police station: the public hall with its desk, and the room you wait in after an arrest. Scenery from the station kit, set into a plain room.
// Invented: it is nobody's real floor plan, and it only has what a visitor sees. Pure (tools/station-test.mjs).
export const HALL = { w: 24.5, d: 16.5, high: 3.7 }, STYLE = { capetown: 'cape', johannesburg: 'jozi', durban: 'durban' };
/* each waiting room: size, and where you sit: x, z and the height of the seat. Measured from the middle of the model */
export const CELLS = { sage: [4.1, 3.6, [-.9, .5, .43]], warm: [4.1, 3.6, [-.9, .5, .43]], blue: [4.1, 3.6, [-.9, .5, .43]] };
/* where the barred leaf hangs in all three, and how far it swings out */
export const GATE = { x: -.57, z: 1.555, open: -77 * Math.PI / 180 };
export const cellOf = seed => { const k = Object.keys(CELLS); return k[Math.abs(seed) % k.length]; };
const FRONT = 3.3;   // open floor in front of the waiting room: where the picture is taken from
export const cellSize = k => ({ w: CELLS[k][0] + .3, d: CELLS[k][1] + FRONT });
const inside = (P, W, D) => { const X = W / 2, Z = D / 2, o = { outer: true }; P.wall(-X, -Z, X, -Z, [], o); P.wall(-X, -Z, -X, Z, [], o); P.wall(X, -Z, X, Z, [], o); P.room(W > 12 ? 'ward' : 'cell', -X, X, -Z, Z); P.lamps.length = 0; P.seats = []; P.beds = []; P.posts = {}; };
export function hallPlan(P, W, D, style) {
  const X = W / 2, Z = D / 2; P.high = HALL.high; inside(P, W, D); P.wall(-X, Z, X, Z, [[X - 8.4, 2.2, 'window'], [X - 4.4, 2.2, 'window'], [X, 1.7, 'front'], [X + 4.4, 2.2, 'window'], [X + 8.4, 2.2, 'window']], { outer: true });
  for (const x of [-8, 0, 8]) P.lamps.push([x, -3.2, 1.15], [x, 3.4, 1]); const jozi = style === 'jozi', s = jozi ? 1 : -1, top = 1;
  for (const half of ['', '-b']) P.things.push({ k: 'hall-' + style + half, x: 0, z: 0, yaw: 0, w: 24, d: 16, h: 3.5, room: 'ward', tone: .5, up: 0 });
  const box = (x0, z0, x1, z1) => P.solid.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, top]);
  box(-X, -Z, X, -7.55); const desk = jozi ? 7.13 : -6.07; box(desk - 3.12, -5.3, desk + 3.12, -4.1); box(jozi ? -8.9 : 6.28, -4.3, jozi ? -6.1 : 8.8, -3.5);
  for (const k of [-1, 1]) { for (const z of [.8, 4.4]) { box(k * 7.7 - 1.35, z, k * 7.7 + 1.35, z + .8); for (const o of [-.72, 0, .72]) P.seats.push({ x: k * 7.7 + o, z: z + .43, yaw: 0 }); } box(k * 9.5 - .7, -1.8, k * 9.5 + .7, -1); box(k * 5 - .7, -1.8, k * 5 + .7, -1); box(k * 5 - .7, 2.6, k * 5 + .7, 3.4); box(k * 10.6 - .4, 6.4, k * 10.6 + .4, 7.2); box(k * 10.5 - .4, -6.8, k * 10.5 + .4, -6); box(k * 3.7 - .8, 6.7, k * 3.7 + .8, 7); box(k * 1.78 - .16, 7.58, k * 1.78 + .16, 7.92); }
  P.posts.desk = { x: desk, z: -6, yaw: 0, at: { x: desk, z: -3.3 } }; P.posts.guard = { x: s * 2.4, z: -6.6, yaw: 0 }; P.posts.clerk = { x: desk + 1.7, z: -6.1, yaw: .2 }; P.posts.out = { x: s * 3.4, z: -1.6 }; return P;
}
export function cellPlan(P, W, D, key) {
  const [, d, [x, z, h]] = CELLS[key]; P.high = 2.75; inside(P, W, D); P.wall(-W / 2, D / 2, W / 2, D / 2, [], { outer: true }); const Z = -D / 2 + d / 2 + .1; P.lamps.push([0, Z, 1.1]); P.things.push({ k: 'room-' + key, x: 0, z: Z, yaw: 0, w: W - .3, d, h: 2.6, room: 'ward', tone: .5, up: 0 }); P.seats.push({ x, z: Z + z, yaw: 0, h }); P.gate = { x: GATE.x, z: Z + GATE.z }; return P;
}
