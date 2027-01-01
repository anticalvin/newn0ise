// Ambient topic metadata belongs to a meeting, not to a render frame or the
// actor's mutable simulation RNG. No invented lines or subtitles.
const TOPICS = Object.freeze(['Music','Football','Weather','Home','Money','Jokes','Cars','Books','Food','Relationships']);
const idOf = a => String(a.id ?? a.seed ?? '');
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
export function conversation(a, b, started) {
  const people = [idOf(a), idOf(b)].sort();
  const id = JSON.stringify([people, started]);
  return Object.freeze({ id, topic: TOPICS[hash(id) % TOPICS.length] });
}
export function calmTalk(a, T) {
  return a?.kind === 'ped' && !a.dead && !a.gone && !a.injured && !a.foe && !(a.panic > T) && !(a.down > T) && !(a.inside > T) &&
    !(a.rig?.fall) && !(a.rig?.hp <= 0) && !(a.rig?.foe);
}
// Both participants must be present, actually stationary at the meetup,
// reciprocally engaged, and within their agreed time. Approaching or leaving
// is not conversation; neither is a recycled actor with the same ID.
export function activeConversation(a, T, actors) {
  const q = a?.trip, b = q?.with, r = b?.trip;
  if (!q?.conversation || q.kind !== 'talk' || r?.kind !== 'talk' || q.folk || r.folk ||
      q.go !== 0 || r.go !== 0 || !(q.until > T) || !(r.until > T) || r.with !== a || r.conversation !== q.conversation ||
      !calmTalk(a, T) || !calmTalk(b, T) || actors.get(a.id) !== a || actors.get(b.id) !== b ||
      Math.hypot(a.x-b.x, a.z-b.z) > 2) return null;
  return { key: q.conversation.id, topic: q.conversation.topic, a, b };
}

export const SHOW_DISTANCE = 18, KEEP_DISTANCE = 22, LABEL_LIMIT = 7;
// Keep slots attached to real conversations. Nearby competitors do not
// repeatedly steal their label slot as distances cross.
export function chooseLabels(held, candidates, limit = LABEL_LIMIT) {
  const eligible = new Map(candidates.map(c => [c.key, c]));
  const result = [], keys = new Set();
  for (const key of held) {
    const item = eligible.get(key);
    if (item && item.distance <= KEEP_DISTANCE && result.length < limit) { result.push(item); keys.add(key); }
  }
  const sorted = [...eligible.values()].filter(c => !keys.has(c.key) && c.distance <= SHOW_DISTANCE)
    .sort((a,b) => a.distance-b.distance || a.key.localeCompare(b.key));
  for (const item of sorted) { if (result.length >= limit) break; result.push(item); }
  return result;
}
