// Original fictional game brand. No external names, locations, IDs or economy are rewritten by this helper.
export const CHAIN = 'Cash Confusers';
export const BRANCH = ['Corner', 'High Road', 'Bargain Bay', 'Second Street', 'Station Side', 'Old Market', 'Crossroads', 'Lower End'];
const REAL = /\bcash[\s._-]*converters?\b/i;
const OTHER = /\bcash[\s._-]*crusaders?\b/i;
const FICTION = /^\s*cash[\s._-]*confusers\b/i;
const hash = n => { let h=7; for(const c of String(n||'').toLowerCase())h=(h*31+c.charCodeAt(0))>>>0; return h; };
export const cashDisplayAllowed = k => !k || /^(shop|office|craft):/.test(k) || /^amenity:(money_transfer|marketplace|restaurant|cafe|fast_food|bar|pub|commercial)$/.test(k);
export const cashConvertersAlias = n => REAL.test(String(n||''));
export const cashPawnAlias = n => cashConvertersAlias(n) || OTHER.test(String(n||''));
export const chained = n => FICTION.test(String(n||'')) || cashPawnAlias(n);
// Same hash as the old dub() for every formerly recognised shop; normalize aliases without
// changing already-canonical names or the IDs that drive game stock and prices.
export const cashConfusersName = n => {
  if(cashPawnAlias(n)) return CHAIN+' '+BRANCH[(hash(n)>>>7)%BRANCH.length];
  if(FICTION.test(String(n||'')))return String(n).replace(FICTION,CHAIN);
  return n;
};
// Search input is never a shop's identity. Accept the old term as a search alias only.
export const cashConfusersQuery = q => String(q||'').replace(/\bcash[\s._-]*(?:convert(?:ers?)?|crusad(?:ers?)?)\b/ig,'cash confusers').replace(/\bcash[\s._-]*confusers\b/ig,'cash confusers');
