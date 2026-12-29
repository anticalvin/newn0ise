// Your three homes as plain numbers: where each building stands, what is solid in its lobby and flat, and where E does something. No three and no DOM (tools/homes-test.mjs walks through them).
/* x, z and yaw: the middle of the lobby's glass front on the building's own wall, facing the street. `up`: how high the flat is. All three buildings are real footprints; the names of two are made up. */
export const HOMES = {
  capetown: { name: '16 on Bree', city: 'Cape Town', id: 1125233758, tile: '-2_4', x: -1363.8, z: 4026.9, yaw: .843, floor: 36, look: 'bree', host: ['Thandeka', 'Reception'], flat: 'suite' },
  johannesburg: { name: 'Goudrif Court', city: 'Braamfontein', id: 1206678877, tile: '0_-2', x: 475.3, z: -1616.4, yaw: 1.68, floor: 5, look: 'jozi', host: ['Bongani', 'Caretaker'], flat: 'jozi', up: 15 },
  durban: { name: 'Salt Air Court', city: 'Durban', id: 70534388, tile: '1_-1', x: 1410.3, z: -125.5, yaw: 1.899, floor: 7, look: 'salt', host: ['Auntie Rookaya', 'Front desk'], flat: 'salt', up: 20.5 },
};
/* solid things: [x, z, half width, half depth], before your own width is added */
export const LOBBY = {
  front: 5, half: 4.82, back: -7.2, door: .98, lift: [0, -6.06], leaf: -4.92,
  solid: [[-3, 4.91, 1.98, .09], [3, 4.91, 1.98, .09], [-2.91, -4.91, 2.09, .09], [2.91, -4.91, 2.09, .09], [-1.05, -6.1, .05, 1.2], [1.05, -6.1, .05, 1.2], [-3, -2.24, 1.36, .42], [-3.25, -4.6, 1.5, .25], [3.15, -1.9, 1.1, .48], [3.15, 2.8, 1.1, .48], [3.15, .48, .62, .4], [-3.8, 3.6, .42, .42], [4.2, -3.7, .42, .42]],
  shut: [0, -4.92, .74, .06],
  spots: [[-3, -1.3, 1.6, 'Talk to reception', 'host'], [-3.1, -3.75, 1, 'Check your post', 'post'], [3.15, -1, 1.2, 'Sit for a while', 'rest'], [0, -6.06, 1, 'Go up', 'up'], [2.7, -4.2, 1, 'Go to the parking level', 'park']],
};
export const FLATS = {
  jozi: { half: 3, front: 3.4, back: -3.4, high: 2.55, enter: [2.0, 2.7], face: Math.PI, hole: [0, -3.6, 3, .9],
    solid: [[.96, -2.32, .06, 1.185], [1.14, -1.12, .12, .06], [2.655, -1.12, .445, .06]],
    things: [['jhb-single-bed', -2.25, -2.16, 0, 1], ['jhb-kitchenette', 2.71, .06, -90, 1], ['jhb-bar-fridge', 2.71, 1.38, -90, 1], ['jhb-open-wardrobe', -2.75, .03, 90, 1], ['jhb-workdesk', -.9, 2.95, 180, 1], ['jhb-wetroom-fixtures', 2.02, -2.25, 0, 0], ['jhb-bike-nook', -2.5, 3.05, 180, 1]],
    lamps: [[-.6, 2.35, .3, 1.5], [2, 2.2, -2.2, .7]], spots: [[-1.4, -2.1, 1.1, 'Sleep', 'bed'], [2.1, 1.38, .9, 'Open the fridge', 'fridge'], [-2.1, .05, .95, 'Change clothes', 'wardrobe'], [-.9, 2.3, 1, 'Use the computer', 'desk'], [1.9, -1.9, .8, 'Take a shower', 'shower'], [-.4, -2.9, 1, 'Look at the city', 'view'], [2.01, 2.95, .9, 'Take the lift down', 'lift']] },
  salt: { half: 2.98, front: 4.3, back: -2.7, high: 2.7, enter: [2.4, 1.3], face: -Math.PI / 2, hole: [0, 4, 3.1, 1.6],
    solid: [[-1.9, 2.82, 1.28, .08], [1.9, 2.82, 1.28, .08], [0, 4.47, 3.2, .06], [1.18, -1.76, .05, 1.06], [1.59, -.65, .41, .05], [2.94, -.65, .08, .05]],
    things: [['durban-bed', -2.15, -1.45, 0, 1], ['durban-kitchen', -2.6, .85, 90, 1], ['durban-fridge', -2.65, 2.18, 90, 1], ['durban-fan', -.85, -2.3, 0, 1], ['durban-gear-rack', .55, -2.45, 0, 1], ['durban-shower', 2.46, -2.19, 0, 0], ['durban-basin', 1.45, -1.25, 90, 0], ['durban-toilet', 1.58, -2.25, 0, 0], ['durban-veranda-chair', 1.91, 3.55, 0, 1], ['durban-veranda-chair', -1.91, 3.55, 0, 1]],
    lamps: [[-.4, 2.5, .4, 1.5], [2.1, 2.3, -1.7, .7], [0, 2.4, 3.7, .6]], spots: [[-1.1, -1.4, 1.1, 'Sleep', 'bed'], [-2, 2.1, .85, 'Open the fridge', 'fridge'], [.55, -1.7, .9, 'Change clothes', 'wardrobe'], [2.35, -1.5, .8, 'Take a shower', 'shower'], [0, 3.8, 1.3, 'Look at the sea', 'view'], [2.6, 1.3, .8, 'Take the lift down', 'lift']] },
};
/* what makes a flat somebody's: [model from the household kit, x, z, turned, solid, height of its middle when it hangs]. `bulbs`: a string of small lights [x, y, z] to [x, y, z] */
export const DRESS = {
  jozi: { things: [['sofa~7', -2.5, 1.62, 90, 1], ['coffee~2', -1.42, 1.62, 90, 1], ['night~1', -1.42, -3.0, 0, 1], ['books~2', .42, 3.2, 180, 1], ['plant~1', .55, -3.05, 0, 1], ['plant~4', -2.75, .92, 0, 0], ['art~6', -2.9, -2.1, 90, 0, 1.62], ['art~1', -2.9, 1.62, 90, 0, 1.62]], bulbs: [[-2.8, 2.4, -3.2], [.8, 2.4, -3.2]],
    boards: [[0x8a6242, 0x7d573a, 0x946b49], -2.98, 2.98, -3.42, 3.42, .96, -1.06], wall: 0x44584e, skirt: 0xe9e2d3, drapes: [[-2.24, -1.0], -3.4, 1.62, 1.75, 0xb7873c] },
  salt: { things: [['sofa~3', 1.86, 2.28, 180, 1], ['rug~0', -.35, .55, 0, 0], ['plant~4', .78, 2.45, 0, 1], ['plant~2', 2.68, 4.05, 0, 1], ['plant~0', -2.68, 4.05, 0, 1], ['art~0', -2.88, -1.45, 90, 0, 1.68], ['art~5', 1.95, -.55, 0, 0, 1.6]], bulbs: [[-2.8, 2.42, 4.2], [2.8, 2.42, 4.2]],
    boards: [[0xcdb48e, 0xc2a780, 0xd6bf9b], -2.96, 2.96, -2.68, 2.72, 1.18, -.6], wall: 0x7ba3a3, skirt: 0xf4efe2, drapes: [[-.78, .78], 2.66, 1.3, 2.3, 0xe8d9bd] },
};
/* Surveyed roof terrace. The raised whole-deck platform encloses a recessed
 * basin without subtracting the mapped tower slab. This is game geometry, not
 * an engineering/load claim. Coordinates and heights are suite-local metres. */
export const POOL = {
  half: 3.95, near: 12.25, far: 18.1, wall: .15, entry: 1.4,
  water: .46, bed: -.30, rim: .52, troughFar: 18.43,
  // All stairs are within the water. Centre is a genuine stepped entry.
  steps: [[12.25, 12.60, .24], [12.60, 12.95, -.04]],
};
const ROOF_PROPS = {
  loungers: [-8.1,-6.5,6.5,8.1].map(x=>[x,15.20,0]),
  tables: [-7.3,7.3].map(x=>[x,14.75,0]),
  lanterns: [-1,1].flatMap(s=>[[s*4.75,11.8,0],[s*4.75,17.8,0]]),
  planters: [-8.1,8.1].map(x=>[x,11.1,0]),
  olives: [[-6,10.55,.20], [6,10.55,-.20]],
  palms: [[-8.20,17.45,.35], [8.20,17.45,-.35]],
};
export const ROOF = {
  gate: 7.9, near: 9.05, far: 18.5, half: 9.5, deck: POOL.rim, rim: POOL.rim, water: POOL.water, bed: POOL.bed,
  steps: [[8,8.35,.17], [8.35,8.70,.34], [8.70,9.05,.52]], ...ROOF_PROPS,
  solid: [
    // Flush coping is not an invisible fence. Swimmers can enter from any
    // deck edge. Overflow lip/hidden catch trough form the protected far edge.
    [0, (POOL.far+POOL.troughFar)/2, POOL.half+.12, (POOL.troughFar-POOL.far)/2],
    ...ROOF_PROPS.loungers.map(([x,z])=>[x,z,.41,.95]),
    ...ROOF_PROPS.tables.map(([x,z])=>[x,z,.23,.23]),
    ...ROOF_PROPS.lanterns.map(([x,z])=>[x,z,.14,.14]),
    ...ROOF_PROPS.planters.map(([x,z])=>[x,z,.38,.38]),
    ...[...ROOF_PROPS.olives,...ROOF_PROPS.palms].map(([x,z])=>[x,z,.68,.68]),
  ],
};
export const roofFloor = (u, v) => {
  if (v < 8) return 0;
  for (const [a,b,y] of ROOF.steps) if(v>=a&&v<b) return y;
  if (Math.abs(u) < POOL.entry) for (const [a, b, y] of POOL.steps) if (v >= a && v < b) return y;
  return Math.abs(u) < POOL.half && v >= POOL.near && v < POOL.far ? POOL.bed : ROOF.deck;
};
/* Nominal water and support share the same footprint: small visual ripples
 * do not change gameplay swimming, and the inner treads stay submerged. */
export const inPool = (u, v) => Math.abs(u) < POOL.half && v >= POOL.near && v < POOL.far;
/* push a point out of boxes it is inside, each time along the shorter way */
/* does the straight line from one spot to another go through a wall? furniture (a fifth value) does not count. Exact, however thin the wall or long the step */
export function crosses(list, u, v, a, b) { const du = a - u, dv = b - v; for (const s of list) { if (s[4]) continue; let t0 = 0, t1 = 1, ok = true; for (const [p, d, m, h] of [[u, du, s[0], s[2]], [v, dv, s[1], s[3]]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) { ok = false; break; } continue; } const q = (m - h - p) / d, r = (m + h - p) / d; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); if (t0 >= t1) { ok = false; break; } } if (ok) return true; } return false; }
export function clear(u, v, list, r = .3) { for (const [a, b, w, d] of list) { const x = u - a, z = v - b, W = w + r, D = d + r; if (Math.abs(x) >= W || Math.abs(z) >= D) continue; if (W - Math.abs(x) < D - Math.abs(z)) u = a + (x < 0 ? -W : W); else v = b + (z < 0 ? -D : D); } return [u, v]; }
export function inLobby(u, v, open) { [u, v] = clear(u, v, open ? LOBBY.solid : [...LOBBY.solid, LOBBY.shut]); const L = LOBBY, r = .3, out = v > 4.62; const w = out ? L.door - r : v < -4.7 ? .82 - r : L.half - r; return [Math.max(-w, Math.min(w, u)), Math.max(L.back + r, Math.min(5.8, v))]; }
export function onRoof(u, v) {
  const gate = v < ROOF.near, w=(gate ? ROOF.gate : ROOF.half)-.3;
  u=Math.max(-w,Math.min(w,u));v=Math.max(7,Math.min(ROOF.far-.3,v));
  // The hidden infinity catch trough is never a walkable exit or fall-through.
  // Clamp its entire central section toward the live pool, not over the edge.
  const cap=()=>{if(Math.abs(u)<POOL.half+.42&&v>POOL.far-.3)v=POOL.far-.3;};
  cap();
  if(!gate){for(let i=0;i<2;i++){[u,v]=clear(u,v,ROOF.solid);u=Math.max(-w,Math.min(w,u));v=Math.max(7,Math.min(ROOF.far-.3,v));cap();}}
  return [u,v];
}
export const toWorld = (h, u, v) => { const c = Math.cos(h.yaw ?? h.angle), s = Math.sin(h.yaw ?? h.angle); return { x: h.x + u * c + v * s, z: h.z - u * s + v * c }; };
export const toHome = (h, x, z) => { const c = Math.cos(h.yaw ?? h.angle), s = Math.sin(h.yaw ?? h.angle), a = x - h.x, b = z - h.z; return [a * c - b * s, a * s + b * c]; };
/* a level landing before the glass, on a street that slopes: how much of it there is at a spot, 1 at the door and nothing out by the kerb. u, v from the street door */
export const landing = (u, v) => { const f = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); return v < -.4 ? 0 : f((4.6 - v) / 2.8) * f((8 - Math.abs(u)) / 2.6); };
/* the lift: seconds for the doors, seconds on the way, and what the panel says */
/* the ground in front of a home's street door, from the glass to the kerb: nothing is ever put there */
/* ground that is spoken for by something bigger than a doorway (icons.js), for every kind of planting and furniture */
export const KEEP = { taken: null };
export const doorway = (x, z, r = 0) => { if (KEEP.taken?.(x, z)) return true; for (const k in HOMES) { const h = HOMES[k]; if (Math.abs(x - h.x) > 24 + r || Math.abs(z - h.z) > 24 + r) continue; const [u, v] = toHome(h, x, z); if (Math.abs(u) < 3.2 + r && v > -1 - r && v < 13 + r || Math.abs(u) < 11 + r && v > -.4 - r && v < 2.6 + r) return true;   /* and the strip along the wall that arrival.js furnishes */ } return false; };
export const RIDE = { doors: .9, up: 3.2 };
export const floorAt = (t, top, down) => { const k = Math.max(0, Math.min(1, (t - RIDE.doors) / (RIDE.up - .5))); return Math.round((down ? 1 - k : k) * top); };
export const POST = ['Nothing with your name on it. Two flyers for a car wash.', 'A water bill for the flat above. You put it back.', 'A postcard with no signature. It says: nice view, hey.', 'A menu for a place that closed last year.', 'A church bazaar invitation. There will be cake.', 'Your bank would like to talk about your future. You would not.'];
export const TALK = {
  bree: ['Morning. The lift is behaving today, so please do not thank it out loud.', 'The pool on the roof is warm. The wind up there is not.', 'Somebody parked across two bays again. I have written a very polite note.', 'If you see the man from the sixth floor, his parcels are now a wall.'],
  jozi: ['Power is on, water is on, lift is on. Take a photo, nobody will believe us.', 'The students upstairs have a drum kit now. I am telling you as a friend.', 'Highveld storm coming in this afternoon, you can smell it.', 'If the lift stops between floors, just wait. It is thinking.'],
  salt: ['You smell like the sea, which is better than last week, my darling.', 'Leave the veranda door open, the breeze does the rest.', 'The monkeys got into number twelve. Close your kitchen window.', 'Chilli bites on the counter. Take two, I am counting.'],
};
