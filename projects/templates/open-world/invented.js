// Banks in this world do not exist: you can hold them up here, so none of them carries a real name. The same bank on the map always becomes the same invented one.
export const BANKS = ['Vetplant Bank', 'Absurd Bank', 'Fee & B', 'Tannie Trust', 'Skuld Savings', 'Kleingeld Bank'];
export const bankName = n => { let h = 7; for (const c of String(n || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 4)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANKS[h % BANKS.length]; };
export const invent = (k, n) => n && /^amenity:(bank|atm|bureau_de_change)$/.test(k) && !BANKS.includes(n) ? bankName(n) : n;
