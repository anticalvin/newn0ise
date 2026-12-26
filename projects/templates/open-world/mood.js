// How you feel and what people say about you. Two numbers from 0 to 100 that move with what you do: mood goes up with food, sleep, a win and a kind word, and down with hunger, wounds and being hunted;
// notoriety goes up with trouble people saw and wears off when you keep your head down. Both change how the city treats you. The rules are pure and tested in node; Mood listens to the game.
export const START = { joy: 58, fame: 0, top: 0 };
const cap = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
/* what a thing you did is worth: [mood, notoriety, seconds before it counts again, what the phone says]. The longest name that fits is the one that counts */
export const DID = {
  buy: [1.5, 0, 20, 'Bought something'], sold: [2, 0, 20, 'Sold something'], found: [3, 0, 5, 'Found something'], 'find:': [4, 0, 5, 'Found something'], 'odd:': [5, 0, 30, 'Saw something odd'], kind: [5, -1.5, 10, 'Helped somebody'], bout: [6, 2, 20, 'Fought a match'], hoop: [2.5, 0, 6, 'Sank a shot'], throw: [.5, 0, 6, 'Threw a ball'], game: [3, 0, 20, 'Played a game'], ride: [1.5, 0, 60, 'Took a ride'], spray: [3, -3, 60, 'New paint on the car'], carsold: [2, 2, 20, 'Sold a car'], deed: [14, 1, 5, 'Bought a place'], 'hotel:booked': [5, 0, 60, 'Booked a room'],
  paint: [2, 2.5, 15, 'Painted a wall'], 'rob:': [1, 7, 20, 'Robbed a shop'], loot: [2, 9, 20, 'Robbed a cash van'], 'bank:out': [6, 14, 30, 'Robbed a bank'], 'in:seen': [-1, 2.5, 20, 'Seen breaking in'], 'in:safe': [3, 1, 8, 'Opened a safe'], 'hotel:bag': [1.6, 1, 6, 'Robbed a hotel guest'], 'office:computer': [1.2, 1.4, 6, 'Took an office computer'], 'in:take': [.6, .3, 4, 'Took something'], 'in:clean': [5, -.5, 5, 'A clean job'], 'in:big': [2, .4, 5, 'Carried something big out'], 'in:froze': [-1.5, 3, 15, 'Held somebody up'], 'in:police': [-3, 1, 30, 'Raided'],
  'turf:won': [5, 6, 10, 'Took a corner'], 'turf:paid': [-4, -1, 10, 'Paid a crew'], 'den:clean': [8, 3, 5, 'Emptied a crew house unseen'], 'den:won': [6, 8, 5, 'Cleared a crew house'], 'den:scrap': [1, 0, 5, 'Picked through a ruin'], 'street:robbery': [-5, 0, 20, 'Got robbed'], 'street:saved': [6, 2, 10, 'Stepped in'], 'street:returned': [6, -2, 10, 'Gave a bag back'], 'street:snatch': [1, 4, 10, 'Snatched a bag'], win: [8, 1, 5, 'Finished a job'], fail: [-6, 0, 5, 'Lost a job'], floored: [-12, -4, 20, 'Went down'], arrest: [-14, -12, 20, 'Got arrested'], slept: [12, -3, 20, 'Slept'], ate: [4, 0, 15, 'Ate something'],
};
const KEYS = Object.keys(DID).sort((a, b) => b.length - a.length);
export const meaning = ev => { const s = String(ev || ''), k = KEYS.find(q => q.endsWith(':') ? s.startsWith(q) : s === q); return k ? [k, ...DID[k]] : null; };
/* trouble somebody could have seen, by what it was and how much of it */
export const CRIME = { crash: [.25, .6], fight: [0, .8], hazard: [0, .2], shot: [0, .5], kill: [-1.2, 4], theft: [0, 1.4] };
/* where your mood is heading when nothing happens: a full stomach, a whole body, a rested head and nobody after you */
export const rest = ({ food = 80, hp = 1, energy = 80, stars = 0, home = false, rich = 0 } = {}) => cap(18 + food * .2 + hp * 20 + energy * .14 + Math.min(6, rich / 5000) + (home ? 10 : 0) - stars * 9);
/* time going by. Mood drifts to where it is heading in minutes; notoriety goes in about an hour, a little of the worst of it stays, and it never fades while they are after you */
export function drift(m, dt, s) {
  m.joy = cap(m.joy + (rest(s) - m.joy) * Math.min(1, dt / 260)); m.top = Math.max(m.top || 0, m.fame); m.top = Math.max(0, m.top - dt / 260); const keep = m.top * .3; if (!s.stars && m.fame > keep) m.fame = Math.max(keep, m.fame - dt * (s.home ? .05 : .026)); return m;
}
export function add(m, joy, fame) { m.joy = cap(m.joy + joy); m.fame = cap(m.fame + (fame > 0 ? fame * (1.15 - m.fame / 140) : fame)); m.top = Math.max(m.top || 0, m.fame); return m; }
export const FEEL = [[15, 'Miserable'], [35, 'Low'], [55, 'Getting by'], [75, 'Good'], [101, 'On top of the world']], NAME = [[8, 'Nobody knows you'], [25, 'People have heard'], [45, 'Known'], [70, 'Feared'], [101, 'Everybody knows your face']];
export const word = (l, v) => l.find(q => v < q[0])[1];
/* what they change. zest: how fast you mend and get your breath back. eyes: from how far police know you. pull: how long they keep looking. cut: what a crew dares to ask for. */
export const zest = joy => .7 + cap(joy) * .006, eyes = fame => 1 + cap(fame - 20) * .0045, pull = fame => 1 + cap(fame) * .009, cut = fame => fame > 70 ? .25 : fame > 45 ? .6 : 1;
const TALK = { known: ['Is that not the one from the news?', 'Do not look. Keep walking.', 'I know that face.', 'Eish, it is them.', 'My cousin talks about you. A lot.'], happy: ['Somebody slept well!', 'Look at that smile, hey.', 'Good energy, my friend.'], low: ['Long day? Me too.', 'Cheer up, it is nearly Friday.', 'You look like you need a gatsby.'] };

export class Mood {
  constructor(life) { this.l = life; this.w = life.w; this.t = 0; this.when = new Map(); this.sayT = 20; this.moved = { joy: 0, fame: 0 }; }
  get me() { const d = this.l.data.me; const m = d.mood ||= { ...START, log: [] }; if (!Array.isArray(m.log)) m.log = []; for (const k of ['joy', 'fame', 'top']) if (!Number.isFinite(m[k])) m[k] = START[k]; return m; }
  get joy() { return this.me.joy; } get fame() { return this.me.fame; }
  /* something happened, said the way the rest of the game says it */
  did(ev) { const q = meaning(ev); if (!q) return; const [k, joy, fame, wait, why] = q, T = this.w.sim?.time || 0; if (T < (this.when.get(k) ?? -1)) return; this.when.set(k, T + wait); this.shift(joy, fame, why); }
  shift(joy, fame, why) { const m = this.me, a = m.joy, b = m.fame; add(m, joy, fame); this.moved.joy = m.joy - a; this.moved.fame = m.fame - b; this.moveT = 3.2; if (why && Math.abs(joy) + Math.abs(fame) >= 1) { const L = m.log[0]; if (L && L[0] === why) { L[1] = Math.round((L[1] + m.joy - a) * 10) / 10; L[2] = Math.round((L[2] + m.fame - b) * 10) / 10; } else m.log.unshift([why, Math.round((m.joy - a) * 10) / 10, Math.round((m.fame - b) * 10) / 10]); m.log.length = Math.min(8, m.log.length); } }
  /* the same trouble again within a few seconds is one piece of trouble */
  crime(kind, much = 1, x, z) { const c = CRIME[kind], me = this.w.driving ? this.w.car : this.w.walker; if (kind === 'shot' && x !== undefined && Math.hypot(x - me.x, z - me.z) > 3) return;   /* somebody else's shot */ const T = this.w.sim?.time || 0; if (!c || T < (this.when.get('!' + kind) ?? -1)) return; this.when.set('!' + kind, T + (kind === 'kill' ? .4 : 4)); this.shift(c[0], c[1] * Math.min(1.6, much), { kill: 'Killed somebody', theft: 'Seen stealing', crash: 'Crashed' }[kind]); }
  update(dt) {
    const w = this.w, l = this.l, P = w.a.player, b = l.gyms.me, m = this.me; this.moveT = Math.max(0, (this.moveT || 0) - dt); if (!this.moveT) this.moved.joy = this.moved.fame = 0;
    const down = !!w.ko?.down; if (down && !this.wasDown) this.did('floored'); this.wasDown = down; const food = b.food ?? 80, energy = b.energy ?? 80; if (this.food !== undefined && food > this.food + 3) this.did('ate'); this.food = food; if (this.energy !== undefined && energy > this.energy + 18) this.did('slept'); this.energy = energy;
    drift(m, dt, { food, energy, hp: Math.max(0, (P.hp ?? 100) / (P.maxHp || 120)), stars: w.police?.stars || 0, home: !!w.home && !w.home.visit, rich: l.daily.cash });
    if ((this.sayT -= dt) < 0) { this.sayT = 9 + Math.random() * 8; this.remark(); }
  }
  /* somebody who passes close by says something about it */
  remark() {
    const w = this.w, me = w.walker, k = this.fame > 45 ? 'known' : this.joy > 78 ? 'happy' : this.joy < 26 ? 'low' : null; if (!k || w.driving || w.home || w.play.panel || w.police?.stars || Math.random() > .55) return;
    for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.dead && !a.injured && !a.panic && !a.foe && Math.hypot(a.x - me.x, a.z - me.z) < 6) { const l = TALK[k]; w.say('“' + l[Math.floor(Math.random() * l.length)] + '”', 2800); this.sayT = 45; return; }
  }
  /* a page for the phone */
  page(row) { const m = this.me, s = v => v > 0 ? '+' + v : String(v); return '<h4>How it is going</h4>' + row('Mood', 'Food, sleep and good days. You mend ' + (zest(m.joy) >= 1 ? 'faster' : 'slower') + ' for it', word(FEEL, m.joy) + ' · ' + Math.round(m.joy)) + row('Notoriety', m.fame > 45 ? 'Police know you from further off. Crews ask for less' : 'Lie low and it wears off', word(NAME, m.fame) + ' · ' + Math.round(m.fame)) + m.log.slice(0, 5).map(q => row(q[0], [q[1] ? 'Mood ' + s(q[1]) : '', q[2] ? 'Notoriety ' + s(q[2]) : ''].filter(Boolean).join(' · '), '')).join(''); }
}
