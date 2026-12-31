// The Open City and the pages inside it, as addresses. The room on the server reads these too, so there is nothing here about pictures or about the network.
//   city       the town
//   ~w:<n>     the inside of one Wikipedia page, by its number. The ~ means other people are not told you are there unless they are there too.
import { AVENUES, QUAY, polar } from './citybowl.js';
const PI = Math.PI, LOOK = { lift: [0.002, 0.003, 0.006], gain: [1.03, 1, 0.98], vig: [0.62, 0.58, 0.62], ink: '#120c10', sat: 1.08, paint: 1, style: 'photo' };
// the rest of the network stands along the sea wall as doors with nothing behind them
const OUT = [['terminal', 'g_city', 'The Terminal', '#c9c2b4'], ['street', 'start', 'Sulphur Street', '#a98a5e'], ['railway', 'street', 'Bay Line', '#6f8f92'], ['market', 'start', 'Night Market', '#a5553c'], ['moon', 'start', 'Second Moon', '#b9b4a6'], ['elm', 'start', 'Elm Close', '#8a9a74'], ['arcade', 'start', 'Arcade', '#6d5a7a'], ['hotel', 'start', 'Hotel', '#8c3f3a'], ['cinema', 'start', 'Cinema', '#7c5a3a'], ['over', 'start', 'Overhead', '#8794a0'], ['archive', 'start', 'The Archive', '#c0a27a']];
const links = { near: { kind: 'door', roving: true, at: [0, 9999], y: 0, y3: 0, w: 2.4, h: 2.92, yaw: 0, to: ['city', 'start'], label: 'Go in', how: 'portal' } }; OUT.forEach(([id, a, label, color], i) => { const s = i % 2 ? -1 : 1, b = s * (0.17 + (i >> 1) * 0.115), [x, z] = polar(QUAY[1] - 1.5, b); links[id] = { kind: 'door', at: [x, z], w: 1.7, h: 2.8, yaw: b + PI, to: [id, a], label, color, how: 'portal' }; });
const anchors = { start: [...polar(QUAY[1] - 4, 0), PI] }; AVENUES.forEach((a, i) => { anchors['stair' + i] = [...polar(QUAY[1] - 3, a), a]; });
export const OPEN_CITY = { id: 'city', film: true, city: true, name: 'The Open City', address: 'CH 00', layer: 'The Surface', about: 'everything people are reading, as a town', floors: [], solid: [], low: -6, high: 190, bounds: [-318, 318, -318, 318], round: 303, sea: 0.15, far: 1500, things: {}, laws: { glide: true, fast: 27, slack: 16 }, anchors, links, look: LOOK, sound: 'harbour', pitch: 0.05 };
export const pageAddress = t => { const m = /^~w:(\d{1,10})$/.exec(String(t)); return m && +m[1] > 0 ? '~w:' + +m[1] : null; };
const pages = new Map();
/** What is known about a page before anybody has read it: that it is a room with a way back to the town. folio.js works out the rest when the page has arrived. */
export function pageManifest(id) {
  const a = pageAddress(id); if (!a || a !== id) return null; let w = pages.get(id); if (w) return w; const n = +id.slice(3);
  w = { id, film: true, page: n, made: true, name: 'A page', address: 'EN ' + n, layer: 'The Open City', about: 'one page, as rooms', floors: [], solid: [], low: -4, high: 60, bounds: [-90, 90, -330, 30], far: 520, things: {}, laws: {}, anchors: { start: [0, 3, PI] }, links: { back: { kind: 'door', at: [0, 7.6], y: 0, w: 2.2, h: 3.2, yaw: PI, to: ['city', 'p' + n], label: 'Back to the street', how: 'portal' } }, look: { ...LOOK, vig: [0.5, 0.44, 0.42] }, sound: 'reading', pitch: 0.06 };
  if (pages.size > 300) pages.delete(pages.keys().next().value); pages.set(id, w); return w;
}

