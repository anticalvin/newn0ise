// One person is one person. Who somebody is (which of the bodies in looks.js, which skin, which hair, what colour their shirt is) is decided once, the first time they are needed, and every way of drawing them
// is told the same thing: the few-triangle figure at the end of the road, the jointed one nearer, the realistic one beside you. So nobody turns into somebody else as you walk up to them.
// Pure (tools/faces-test.mjs). `bodies` is given the looks by the character builder, because only that knows what skin and hair number 7 has.
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const TOPS = ['#d9d2c6', '#2f3b4a', '#7d2f2a', '#3d5a45', '#5a4a6a', '#b89a5e', '#2b2b2f', '#8a8f94', '#b5522e', '#39556b', '#c9bda4', '#1f4f55', '#8e6a7c', '#e8e4da'], LEGS = ['#2c3a4e', '#3a3c40', '#6a5d44', '#23262b', '#57616b', '#4a4234', '#34455c', '#8a7a5c'];
const SKIN = { young_african: '#6a4129', middleage_african: '#5c3826', young_caucasian: '#dcae8a', middleage_caucasian: '#cf9f7a', young_asian: '#c99a72' };
const HAT = s => !s ? null : /beanie|knitted_hat/.test(s) ? 'beanie' : /fishing/.test(s) ? 'sunhat' : 'cap', BARE = /dress_0|shorts|trouser_short|midi_skirt/;
/* every body there is, as the plain facts the simple figures need */
export function bodies(cast, look) {
  return cast.map((c, i) => { const L = look(i), on = k => Array.isArray(c[k]) ? c[k] : null, top = on('outer') || on('top') || on('suit'), leg = on('bottom') || on('suit'); return { i, tag: c.tag || null, also: c.also || null, female: c.sex === 'female', dyes: c.dyes || null, skin: SKIN[String(L.skinTex).replace(/_(fe)?male$/, '')] || '#8d5a3c', hair: L.hair?.color || '#1a1410', tall: (L.stature || 171) / 175, top: top?.[1] || '#555555', leg: leg?.[1] || '#3a3c40', one: !on('bottom'), bare: BARE.test(leg?.[0] || ''), shoe: on('shoes')?.[1] || '#2a2420', hat: HAT(on('head')?.[0]), hatCol: on('head')?.[1] || null }; });
}
/* who somebody is. `used` remembers when each body was last given out: of the few that suit this id, the one the street has seen least of late. */
export function pick(list, id, tag, used) {
  const fit = list.filter(b => b.tag === (tag || null) || tag && b.also === tag), L = fit.length ? fit : list.filter(b => !b.tag), h = h32(String(id)); let best = null;
  for (let k = 0; k < Math.min(5, L.length); k++) { const b = L[(h + k * 3) % L.length]; if (!best || (used?.get(b.i) || 0) < (used?.get(best.i) || 0)) best = b; } if (used && best) { used.n = (used.n || 0) + 1; used.set(best.i, used.n); } return best.i;
}
/* the colour one garment has on this person, or null to leave it as it was made. slot: outer, top, suit, bottom, head, shoes */
export function dye(b, id, slot) {
  const h = h32(String(id) + '·'); if (slot === 'shoes' || slot === 'head') return null; if (slot === 'bottom') return b.dyes ? null : LEGS[h % LEGS.length]; const P = b.dyes || TOPS; return P[(h >>> 4) % P.length];
}
/* the same person in flat colours */
export function colours(b, id) { const top = dye(b, id, 'top') || b.top, leg = b.one ? top : dye(b, id, 'bottom') || b.leg; return { top, leg, shin: b.bare ? b.skin : leg, skin: b.skin, hair: b.hatCol || b.hair, shoe: b.shoe }; }
/* somebody with a trade and a name: the right clothes, and a body that goes with the name */
export const HER = /^(Mama|Sis|Sister|Ms|Miss|Auntie|Ouma|Tannie|Thandi|Vero|Nomsa|Zodwa|Nokuthula|Mrs|Nomvula|Naledi|Irene|Sergeant (Daniels|Govender))\b/;
export function cast(ac, list, id, name, tag = null) { if (!list?.length) return null; const her = HER.test(name), l = list.filter(b => b.female === her); ac.face = pick(l.some(b => b.tag === tag) ? l : list, id, tag); ac.faceId = String(id); return list[ac.face]; }
/* somebody who is not one of the people on the street (indoors, police, a driver): the same id is always the same body, skin, hair and clothes, whoever else is about. Gives the flat colours for the simple figure, or null without a wardrobe. */
export function same(ac, list, id, tag = null) { if (!list?.length) return null; ac.face = pick(list, id, tag); ac.faceId = String(id); const b = list[ac.face], c = colours(b, ac.faceId), n = h => parseInt(h.slice(1), 16); return { jacket: n(c.top), pants: n(c.leg), skin: n(c.skin), hair: n(b.hair), trim: n(c.shoe) }; }
