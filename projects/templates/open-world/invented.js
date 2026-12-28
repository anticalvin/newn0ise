// Game-only financial sponsors; every branch shares the same fictional EishBank account.
// Alias rules are display-only. Never rewrite the mapped POI id or saved transaction keys.
export const EISH = 'EishBank';
const BRANDS = {
  [EISH]: ['#382d48', '#f9d77b'],
  'First Naartjie Bank': ['#344c3a', '#f4d29a'],
  'Ordinary Bank': ['#192e35', '#e0dfb0'],
  'Oops Bank': ['#3c2948', '#ffc59b'],
  'Vetplant Bank': ['#72523b', '#fcf0ca'],
  'Kleingeld Bank': ['#244b57', '#f7dbc5'],
  'Stoep Savings': ['#4a3430', '#f6e5c9'],
  'Tannie Trust': ['#4a4857', '#e7e2cf'],
  'TeaTime Bank': ['#153e37', '#ead7ba'],
  'Surprise Bank': ['#5a293d', '#ebdbb4'],
  'Bids & Bobs Bank': ['#323833', '#f0c57a'],
  'Almost Nothing Bank': ['#25304b', '#f1e6ce'],
  'Skuld Savings': ['#403438', '#f5e4b9'],
  'Till & Trade Bank': ['#273c43', '#f7d5a1'],
  'Boland-ish Savings': ['#414039', '#f2cd9c'],
  'Absurd Bank': ['#392e36', '#f3df9b'],
  'Fee & B': ['#2a4441', '#f7e3bc'],
};
export const BANKS = Object.freeze(Object.keys(BRANDS));
const tidy = n => String(n || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const known = new Map(BANKS.map(n => [tidy(n), n]));
const ALIASES = [
  [/\b(?:first national(?: bank)?|fnb|f n b)\b/, 'First Naartjie Bank'],
  [/\b(?:standard bank|standardbank)\b/, 'Ordinary Bank'],
  [/\b(?:absa|a b s a|amalgamated banks(?: of south africa)?)\b/, 'Oops Bank'],
  [/\b(?:nedbank|ned bank)\b/, 'Vetplant Bank'],
  [/\b(?:capitec|capi tec)\b/, 'Kleingeld Bank'],
  [/\bafrican bank\b/, 'Stoep Savings'],
  [/\binvestec\b/, 'Tannie Trust'],
  [/\b(?:tymebank|tyme bank)\b/, 'TeaTime Bank'],
  [/\bdiscovery(?: bank)?\b/, 'Surprise Bank'],
  [/\bbidvest(?: bank)?\b/, 'Bids & Bobs Bank'],
  [/\bbank zero\b/, 'Almost Nothing Bank'],
  [/\bsasfin(?: bank)?\b/, 'Skuld Savings'],
  [/\bmercantile(?: bank)?\b/, 'Till & Trade Bank'],
  [/\bboland bank\b/, 'Boland-ish Savings'],
];
export const isBankKind = k => /^amenity:(bank|atm|bureau_de_change)$/.test(k || '');
/* Canonical aliases do not depend on a location suffix or how the name was capitalised. Unknown/unnamed financial POIs get the fictional parent rather than exposing raw business names. */
export function bankName(n) {
  const name = tidy(n);
  if (known.has(name)) return known.get(name);
  for (const [rule, brand] of ALIASES) if (rule.test(name)) return brand;
  return EISH;
}
export const invent = (k, n) => isBankKind(k) ? bankName(n) : n;
export function bankStyle(n) {
  const [bg, fg] = BRANDS[bankName(n)];
  return { bg, fg, awn: null };
}
/* The machine remains EishBank even when hosted by another fictional sponsor or a shop. */
export function atmLabel(k, n) {
  const host = isBankKind(k) ? bankName(n) : String(n || '').trim();
  return !host || host === EISH ? EISH + ' cash machine' : EISH + ' at ' + host;
}

/* Cash Confusers took over every pawnshop and second-hand shop on the map, and some of the electronics, furniture and phone shops. The same shop is always one, on every map and in the street. */
import { CHAIN, BRANCH, chained, cashConfusersName, cashDisplayAllowed } from './cash-confusers-brand.js';
export { CHAIN, BRANCH, chained, cashConfusersName, cashConfusersQuery } from './cash-confusers-brand.js';
import { BUSINESS_ALIASES, displayBusinessName } from './business-names.js';
/* Country cells can pass through dub twice (cell decoding and tile preparation).
   Never reroll the seeded resale branch conversion using a newly fictionalized name. */
const branded = new Set(BUSINESS_ALIASES.flatMap(([n, , kinds]) => kinds.map(k => k + '\0' + n)));
const sum = n => { let h = 7; for (const c of String(n || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/* what a mapped place is in this world: { k, n } */
export function dub(k, n) {
  if (isBankKind(k)) return { k, n: bankName(n) };
  if (cashDisplayAllowed(k)) { n = cashConfusersName(n); if (chained(n)) return { k: 'shop:second_hand', n }; }
  if (!/^shop:/.test(k || '')) return { k, n: displayBusinessName(k, n) };
  const h = sum(n), used = /^shop:(pawnbroker|second_hand)$/.test(k) || /cash (crusaders|converters)/i.test(n || ''), took = n && !branded.has(k + '\0' + n) && /^shop:(electronics|mobile_phone|houseware|variety_store|furniture|video)$/.test(k) && (h >>> 4) % 5 === 0;
  return used || took ? { k: 'shop:second_hand', n: CHAIN + ' ' + BRANCH[(h >>> 7) % BRANCH.length] } : { k, n: displayBusinessName(k, n) };
}
