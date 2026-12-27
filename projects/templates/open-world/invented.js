// Banks in this world do not exist: you can hold them up here, so none of them carries a real name. The same bank on the map always becomes the same invented one.
export const BANKS = ['Vetplant Bank', 'Absurd Bank', 'Fee & B', 'Tannie Trust', 'Skuld Savings', 'Kleingeld Bank'];
export const bankName = n => { let h = 7; for (const c of String(n || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 4)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANKS[h % BANKS.length]; };
export const invent = (k, n) => n && /^amenity:(bank|atm|bureau_de_change)$/.test(k) && !BANKS.includes(n) ? bankName(n) : n;

/* Cash Confusers took over every pawnshop and second-hand shop on the map, and some of the electronics, furniture and phone shops. The same shop is always one, on every map and in the street. */
export const CHAIN = 'Cash Confusers', BRANCH = ['Corner', 'High Road', 'Bargain Bay', 'Second Street', 'Station Side', 'Old Market', 'Crossroads', 'Lower End'];
const sum = n => { let h = 7; for (const c of String(n || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const chained = n => String(n || '').startsWith(CHAIN);
/* what a mapped place is in this world: { k, n } */
export function dub(k, n) {
  n = invent(k, n); if (chained(n)) return { k: 'shop:second_hand', n }; if (!/^shop:/.test(k || '')) return { k, n };
  const h = sum(n), used = /^shop:(pawnbroker|second_hand)$/.test(k) || /cash (crusaders|converters)/i.test(n || ''), took = n && /^shop:(electronics|mobile_phone|houseware|variety_store|furniture|video)$/.test(k) && (h >>> 4) % 5 === 0; return used || took ? { k: 'shop:second_hand', n: CHAIN + ' ' + BRANCH[(h >>> 7) % BRANCH.length] } : { k, n };
}
