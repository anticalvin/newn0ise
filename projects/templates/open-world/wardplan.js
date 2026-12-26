// The ground floor of a hospital: a reception hall with a dispensary, a passage, treatment bays, a scan room and two wards. The same for every hospital, mirrored by its own number.
// Invented: it is nobody's real floor plan. Pure (tools/ward-test.mjs).
export const SIZE = { w: 17, d: 17, high: 3 };
/* what stands in it: width, depth, height. Everything without a height hangs or lies flat and is in nobody's way */
export const KIT = { hdesk: [2.88, .78, 1.28], hseats: [2.74, .53, .93], hseats3: [1.64, .53, .93], harm: [.79, .62, 1.05], hplant: [.7, .7, 1.15], hkiosk: [.64, .48, 1.45], hdir: [.83, .45, 2], hnotice: [1.8, .21, 0], hwater: [.56, .49, 1.16], hbin: [.5, .5, .72], hflower: [1.7, .65, 2.2], hqueue: [2.08, .28, .98], hpharm: [1.72, .66, 1.7], hshelf: [1.13, .38, 1.9], hinfo: [1.66, .37, 1.63],
  hbed: [1.07, 2.12, 1.06], hlocker: [.48, .5, .83], hover: [.76, .4, 0], hchair: [.48, .48, .99], hcurtain: [.1, 1.9, 2.2], hnurse: [2.52, .79, 1.1], hlinen: [.66, .58, 1.1], hsupply: [.66, .58, 1.03], hwash: [.68, .5, 1.02], hhead: [1.28, .16, 0], hboard: [.85, .07, 0], hcup: [.91, .51, 1.8],
  hstretch: [.89, 1.98, 1.16], hwheel: [.71, .9, 1.2], hscreen: [1.51, .52, 1.87], hdisplay: [.53, .35, 1.37], hglass: [.88, .5, 1.82], hdrawers: [.62, .55, 1.26], hcolumn: [.42, .29, 0], hportal: [2.22, .92, 2.25], hcouch: [.63, 1.86, .7], hwork: [1.16, .65, 1.69], htall: [1.12, .67, 1.9], hart: [1.65, .22, 0] };
export function wardPlan(P, W, D, seed) {
  const X = W / 2, Z = D / 2, zh = 2.5, zc = -2.5, c = 1.4, m = seed % 2 ? 1 : -1, PI = Math.PI; P.high = SIZE.high;
  P.wall(-X, Z, X, Z, [[X - 6.2, 1.5, 'window'], [X - 3.9, 1.5, 'window'], [X, 1.7, 'front'], [X + 3.9, 1.5, 'window'], [X + 6.2, 1.5, 'window']], { outer: true });
  P.wall(-X, -Z, X, -Z, [], { outer: true }); P.wall(-X, -Z, -X, Z, [], { outer: true }); P.wall(X, -Z, X, Z, [], { outer: true });
  P.wall(-X, zh, X, zh, [[X, c * 2 - .3, 'gap']]); for (const s of [-1, 1]) { P.wall(s * c, -Z, s * c, zh, [[Z - 5.5, 1.5, 'gap'], [Z, 1.5, 'gap']]); P.wall(s < 0 ? -X : c, zc, s < 0 ? -c : X, zc); }
  P.room('lobby', -X, X, zh, Z); P.room('corridor', -c, c, -Z, zh); const side = s => s * m < 0 ? [-X, -c] : [c, X]; P.room('bays', ...side(1), zc, zh); P.room('scan', ...side(-1), zc, zh); P.room('ward', ...side(1), -Z, zc); P.room('ward', ...side(-1), -Z, zc);
  P.lamps.push([-5.6, 5.5, 1.2], [5.6, 5.5, 1.2], [0, -6, 1], [-5.6, -5.5, .8], [5.6, -5.5, .8]); P.seats = []; P.beds = []; P.posts = {};
  /* x is measured for the building the right way round; a mirrored one turns it over */
  const put = (k, x, z, yaw = 0, o = {}) => { const [w, d, h] = KIT[k], q = Math.abs(Math.sin(yaw)) > .7, f = o.fix ? 1 : m, a = f < 0 ? -yaw : yaw, T = { k, x: x * f, z, yaw: a, w, d, h, room: 'ward', tone: P.r(), up: o.up || 0 }; P.things.push(T); if (h && !o.up) P.solid.push([T.x, z, (q ? d : w) / 2, (q ? w : d) / 2, 1]); return T; };
  /* the hall */
  const desk = put('hdesk', -4.9, 4.15); P.posts.desk = { x: desk.x, z: 3.35, yaw: 0, at: { x: desk.x, z: 5.05 } }; put('hqueue', -4.9, 5.9); const ph = put('hpharm', 5.2, 4.1); P.posts.pharm = { x: ph.x, z: 3.35, yaw: 0, at: { x: ph.x, z: 4.95 } }; put('hshelf', 4.55, 2.8); put('hshelf', 5.75, 2.8); put('hnotice', -4.9, 2.62, 0, { up: .62 }); put('hdir', 2.25, 2.95); put('hkiosk', -2.35, 2.95);
  for (const [k, x, z, yaw, n] of [['hseats', -5.3, 8.05, PI, 5], ['hseats', 5.3, 8.05, PI, 5], ['hseats3', 4.6, 6.1, 0, 3]]) { const T = put(k, x, z, yaw), s = Math.cos(T.yaw) > 0 ? 1 : -1; for (let i = 0; i < n; i++) P.seats.push({ x: T.x + (i - (n - 1) / 2) * .53, z: z + s * .06, yaw: T.yaw }); }
  put('hplant', -8, 8); put('hplant', 8, 8); put('hflower', 8.1, 5.6, -PI / 2); put('hinfo', -8.25, 5.7, PI / 2); put('hwater', -8.2, 7.05, PI / 2); put('hbin', 7.9, 3.2); put('hplant', -8, 3);
  /* the passage */
  const nurse = put('hnurse', 0, -7.35); P.posts.nurse = { x: nurse.x, z: -8.1, yaw: 0, at: { x: 0, z: -6.4 } }; put('hlinen', -1, -2.5, PI / 2); put('hwheel', 1, -2.6, -PI / 2); put('hart', -1.3, -2.2, PI / 2, { up: .55 }); put('hboard', 1.31, -2.2, -PI / 2, { up: 1.3 });
  /* treatment bays, on the left; the scan room, on the right */
  for (const x of [-7.35, -5.1, -2.85]) { const T = put('hstretch', x, zc + 1.15, 0); P.beds.push({ ...T, bay: true }); put('hcolumn', x + .75, zc + .23, 0); } put('hscreen', -6.22, -1.5, PI / 2); put('hscreen', -3.97, -1.5, PI / 2); put('hglass', -7.7, 2.17, PI); put('hdrawers', -6.7, 2.12, PI); put('hdisplay', -5.95, 2.2, PI); put('hwash', -5.05, 2.17, PI); put('hsupply', -4.1, 2.12, PI); put('hbin', -3.3, 2.15, PI); P.posts.doctor = { x: -4.6 * m, z: .75, yaw: PI };
  put('hportal', 6.7, 0, -PI / 2); put('hcouch', 5.2, 0, PI / 2); put('hwork', 3.2, 2.05, PI); put('htall', 7.6, 2.08, PI); put('hchair', 4.4, 2.1, PI); put('hwash', 3.1, zc + .33); put('hglass', 4.3, zc + .33);
  /* two wards: beds along both walls, a curtain between each two, a locker and a chair to each */
  for (const s of [-1, 1]) for (const [z, f, yaw] of [[-Z, 1, 0], [zc, -1, PI]]) for (let i = 0; i < 3; i++) { const x = s * (7.45 - i * 2.2); if (s > 0 && i === 2 && f < 0) { put('hcup', x + .2, z + f * .34, yaw); put('harm', x - .75, z + f * .5, yaw); continue; } const T = put('hbed', x, z + f * 1.18, yaw); P.beds.push(T); put('hlocker', x - s * .82, z + f * .36, yaw); put('hhead', x, z + f * .16, yaw, { up: 1.55 }); if (i < 2) put('hcurtain', x - s * 1.2, z + f * 1.05, 0); if (i !== 1) put('hchair', x - s * .85, z + f * 1.3, yaw); }
  return P;
}
/* who is about at this hour: [people waiting, beds taken] */
export const busy = (hour, r) => { const day = hour > 7 && hour < 20; return [Math.round((day ? 4 : 1) + r * 2), Math.round(4 + r * 3)]; };
/* what they ask to see to you, by how badly you are hurt. Never more than you have */
export const fee = (hp, most, cash) => { const k = Math.max(0, 1 - hp / most); return k < .03 ? 0 : Math.min(Math.max(0, Math.floor(cash)), Math.round((60 + k * 340) / 10) * 10); };
