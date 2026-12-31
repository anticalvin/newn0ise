// The Quiz's questions. Some are written here; most are made from the same lists the Picture House, the Stacks and the Museum use, so nothing is asked that the network cannot show you.
// Everything is worked out from the time, so everybody on the floor is asked the same thing with the answers in the same places.
import { hash } from './symbols.js';
export const ROUND = 26, OPEN = 15, DROP = 17, SHUT = 24;
const luck = (...a) => (hash(...a) >>> 0) / 4294967296;
const FACTS = [
  ['Which planet has the shortest day?', 'Jupiter', 'Mercury', 'Mars', 'Venus'], ['How many hearts has an octopus?', 'Three', 'One', 'Two', 'Eight'], ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'], ['Which metal is liquid at room temperature?', 'Mercury', 'Lead', 'Tin', 'Zinc'],
  ['What did Tim Berners-Lee invent in 1989?', 'The World Wide Web', 'Email', 'The mouse', 'The modem'], ['What does the “www” stand for?', 'World Wide Web', 'Wide World Wire', 'World Wire Web', 'Web Wide World'], ['Which ocean is the largest?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'], ['How many bits are in a byte?', 'Eight', 'Four', 'Ten', 'Sixteen'],
  ['What is the capital of Canada?', 'Ottawa', 'Toronto', 'Montreal', 'Vancouver'], ['Which element has the symbol Fe?', 'Iron', 'Fluorine', 'Lead', 'Tin'], ['How many sides has a heptagon?', 'Seven', 'Six', 'Eight', 'Nine'], ['Which is the largest planet?', 'Jupiter', 'Saturn', 'Neptune', 'Earth'],
  ['What do bees collect to make honey?', 'Nectar', 'Water', 'Sap', 'Dew'], ['Which country has the city of Cusco?', 'Peru', 'Chile', 'Bolivia', 'Ecuador'], ['What is the square root of 144?', '12', '14', '11', '16'], ['Which animal is the tallest?', 'Giraffe', 'Elephant', 'Ostrich', 'Moose'],
  ['How many strings has a standard violin?', 'Four', 'Five', 'Six', 'Three'], ['Which gas do plants take in to make sugar?', 'Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'], ['What is the capital of Japan?', 'Tokyo', 'Kyoto', 'Osaka', 'Nagoya'], ['Which is the smallest prime number?', '2', '1', '3', '0'],
  ['How many minutes are in a day?', '1,440', '1,240', '3,600', '2,400'], ['Which sea is so salty that you float?', 'The Dead Sea', 'The Black Sea', 'The Red Sea', 'The North Sea'], ['What colour do blue and yellow paint make?', 'Green', 'Purple', 'Orange', 'Brown'], ['What is a group of crows called?', 'A murder', 'A pride', 'A school', 'A colony'],
  ['In which year did people first walk on the Moon?', '1969', '1959', '1972', '1965'], ['Which bone is the longest in the body?', 'The femur', 'The spine', 'The tibia', 'The humerus'], ['What is the hardest natural material?', 'Diamond', 'Quartz', 'Steel', 'Granite'], ['Which language has the word “ubuntu”?', 'Zulu', 'Dutch', 'Finnish', 'Thai'],
];
const differ = (pool, right, key, seed) => { const out = [], seen = new Set([right]); for (const o of pool.map((v, i) => [v, luck('w', seed, i)]).sort((a, b) => a[1] - b[1])) { const v = key(o[0]); if (v && !seen.has(v)) { seen.add(v); out.push(v); if (out.length === 3) return out; } } return null; };
// a title with its maker's name in it gives the answer away
const tells = o => o.by.toLowerCase().split(/[^\p{L}]+/u).some(w => w.length > 3 && o.t.toLowerCase().includes(w));
/** Question number n, from what lists there are. */
export function question(n, L = {}) {
  const k = floorOf(luck('kind', n) * 5), pick = a => a[floorOf(luck('pick', n) * a.length)]; let q = null;
  if (k === 0 && L.films?.length > 8) { const F = L.films.filter(f => f.by && !tells(f)), f = pick(F), w = differ(F, f.by, x => x.by, n); if (w) q = ['Who made the film “' + f.t + '”?', f.by, ...w]; }
  if (k === 1 && L.films?.length > 8) { const f = pick(L.films), y = +f.y; if (y) q = ['When did “' + f.t + '” come out?', String(y), ...[-7, 5, 12].map((d, i) => String(y + d + (i ? 1 : -1) * floorOf(luck('y', n, i) * 3)))]; }
  if (k === 2 && L.books?.length > 8) { const B = L.books.filter(b => b.by && !tells(b)), b = pick(B), w = differ(B, b.by, x => x.by, n); if (w) q = ['Who wrote “' + b.t + '”?', b.by, ...w]; }
  if (k === 3 && L.works?.length > 8) { const W = L.works.filter(o => o.by && o.t.length < 60 && !tells(o)), o = pick(W), w = differ(W, o.by, x => x.by, n); if (w) q = ['Who made “' + o.t + '”?', o.by, ...w]; }
  q ||= FACTS[(n * 11 + floorOf(n / FACTS.length)) % FACTS.length]; const order = [1, 2, 3, 4].map(i => [i, luck('order', n, i)]).sort((a, b) => a[1] - b[1]).map(a => a[0]); return { n, q: q[0], a: order.map(i => q[i]), right: order.indexOf(1) };
}
const floorOf = Math.floor;
export const roundAt = (now = Date.now()) => { const t = now / 1000, n = floorOf(t / ROUND), at = t - n * ROUND; return { n, at, phase: at < OPEN ? 'ask' : at < DROP ? 'wait' : at < SHUT ? 'show' : 'mend' }; };
