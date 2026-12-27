// How you feel and what people say about you. Two numbers from 0 to 100 that move with what you do: mood goes up with food, sleep, a win and a kind word, and down with hunger, wounds and being hunted;
// notoriety goes up with trouble people saw and wears off when you keep your head down. Both change how the city treats you. The rules are pure and tested in node; Mood listens to the game.
export const START = { joy: 58, fame: 0, top: 0, heart: 0 };
const cap = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
/* what a thing you did is worth: [mood, notoriety, seconds before it counts again, what the phone says]. The longest name that fits is the one that counts */
export const DID = {
  buy: [1.5, 0, 20, 'Bought something'], sold: [2, 0, 20, 'Sold something'], found: [3, 0, 5, 'Found something'], 'find:': [4, 0, 5, 'Found something'], 'odd:': [5, 0, 30, 'Saw something odd'], kind: [5, -1.5, 10, 'Helped somebody'], bout: [6, 2, 20, 'Fought a match'], hoop: [2.5, 0, 6, 'Sank a shot'], throw: [.5, 0, 6, 'Threw a ball'], game: [3, 0, 20, 'Played a game'], ride: [1.5, 0, 60, 'Took a ride'], spray: [3, -3, 60, 'New paint on the car'], carsold: [2, 2, 20, 'Sold a car'], deed: [14, 1, 5, 'Bought a place'], 'hotel:booked': [5, 0, 60, 'Booked a room'],
  paint: [2, 2.5, 15, 'Painted a wall'], 'rob:': [1, 7, 20, 'Robbed a shop'], loot: [2, 9, 20, 'Robbed a cash van'], 'bank:out': [6, 14, 30, 'Robbed a bank'], 'in:seen': [-1, 2.5, 20, 'Seen breaking in'], 'in:safe': [3, 1, 8, 'Opened a safe'], 'hotel:bag': [1.6, 1, 6, 'Robbed a hotel guest'], 'office:computer': [1.2, 1.4, 6, 'Took an office computer'], 'in:take': [.6, .3, 4, 'Took something'], 'in:clean': [5, -.5, 5, 'A clean job'], 'in:big': [2, .4, 5, 'Carried something big out'], 'in:froze': [-1.5, 3, 15, 'Held somebody up'], 'in:police': [-3, 1, 30, 'Raided'],
  'turf:won': [5, 6, 10, 'Took a corner'], 'turf:paid': [-4, -1, 10, 'Paid a crew'], 'den:clean': [8, 3, 5, 'Emptied a crew house unseen'], 'den:won': [6, 8, 5, 'Cleared a crew house'], 'den:scrap': [1, 0, 5, 'Picked through a ruin'], 'street:robbery': [-5, 0, 20, 'Got robbed'], 'street:saved': [6, 2, 10, 'Stepped in'], 'street:returned': [6, -2, 10, 'Gave a bag back'], 'street:snatch': [1, 4, 10, 'Snatched a bag'], win: [8, 0, 5, 'Finished a job'], fail: [-6, 0, 5, 'Lost a job'], floored: [-12, -4, 20, 'Went down'], arrest: [-14, -12, 20, 'Got arrested'], slept: [12, -3, 20, 'Slept'], ate: [4, 0, 15, 'Ate something'],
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
const TALK = { liked: ['There they are! Howzit, my friend!', 'My aunt says you are one of the good ones.', 'If you need something, you ask. Hey? You ask.', 'We saw nothing. We never see anything.'], afraid: ['Take the other side. Now. Do not run.', 'I have a family. I am just walking.', 'Please. I did not look at you.', 'That is the one. Get inside.'], known: ['Is that not the one from the news?', 'Do not look. Keep walking.', 'I know that face.', 'Eish, it is them.', 'My cousin talks about you. A lot.'], happy: ['Somebody slept well!', 'Look at that smile, hey.', 'Good energy, my friend.'], low: ['Long day? Me too.', 'Cheer up, it is nearly Friday.', 'You look like you need a gatsby.'] };

/* the other half of a name: what it is known for, -100 feared to 100 respected. What you did to people moves it, not what you own */
export const HEART = { kind: 5, 'street:saved': 9, 'street:returned': 7, 'work:': 1, win: 1.5, 'turf:won': -1, 'rob:': -4, loot: -2, 'bank:out': -3, 'in:froze': -5, 'in:seen': -1.5, 'in:clean': .5, 'street:snatch': 0, arrest: 2, care: 8 }, HARM = { fight: -1.4, kill: -9, shot: -.5, theft: -1.2, crash: -.6 };
export const heartOf = ev => { const s = String(ev || ''), k = Object.keys(HEART).sort((a, b) => b.length - a.length).find(q => q.endsWith(':') ? s.startsWith(q) : s === q); return k ? HEART[k] : 0; };
/* the further out you are, the less one more of the same does; turning round goes at full speed */
export const sway = (h, d) => cap(h + d * (Math.sign(d) === Math.sign(h) ? 1 - Math.abs(h) / 130 : 1), -100, 100);
export const LINE = 28, side = h => h <= -LINE ? 'feared' : h >= LINE ? 'respected' : '';
export const STAND = { feared: [[-80, 'A psychopath, they say'], [-55, 'People cross the street'], [101, 'Feared']], respected: [[55, 'Respected'], [80, 'One of ours'], [101, 'A legend round here']] };
export const standing = h => { const s = side(h); if (!s) return h < -8 ? 'Rough' : h > 8 ? 'Decent' : 'Nobody is sure about you'; return s === 'feared' ? (h <= -80 ? STAND.feared[0][1] : h <= -55 ? STAND.feared[1][1] : 'Feared') : STAND.respected.find(q => h < q[0])[1]; };
/* what it does. shy: from how far people get out of your way. hush: how likely somebody who saw it keeps quiet about it. off: what a shop takes off the price. till: how much more a frightened till gives */
export const shy = (h, fame) => h > -LINE ? 0 : 3 + (-h - LINE) * .06 + fame * .03, hush = h => h >= LINE ? Math.min(.65, .2 + (h - LINE) * .007) : h <= -55 ? .25 : 0, off = h => h >= LINE ? Math.min(.2, .06 + (h - LINE) * .002) : 0, tillUp = h => h <= -LINE ? 1 + Math.min(.6, (-h - LINE) * .01) : 1;

export class Mood {
  constructor(life) { this.l = life; this.w = life.w; this.t = 0; this.when = new Map(); this.sayT = 20; this.moved = { joy: 0, fame: 0 }; }
  get me() { const d = this.l.data.me; const m = d.mood ||= { ...START, log: [] }; if (!Array.isArray(m.log)) m.log = []; for (const k of ['joy', 'fame', 'top', 'heart']) if (!Number.isFinite(m[k])) m[k] = START[k]; return m; }
  get joy() { return this.me.joy; } get fame() { return this.me.fame; } get heart() { return this.me.heart; }
  lean(d) { const m = this.me, was = side(m.heart); m.heart = sway(m.heart, d); const now = side(m.heart); if (now && now !== was) { this.w.shell?.card?.(standing(m.heart), now === 'feared' ? 'People keep out of your way, tills open faster, and the police know your face' : 'Shops take a little off, and not everybody who saw you phones', true); this.l.event = 'name:' + now; } }
  /* something happened, said the way the rest of the game says it */
  did(ev) { { const h = heartOf(ev), T = this.w.sim?.time || 0; if (h && !(T < (this.when.get('h' + ev) ?? -1))) { this.when.set('h' + ev, T + 4); this.lean(h); } } const q = meaning(ev); if (!q) return; const [k, joy, fame, wait, why] = q, T = this.w.sim?.time || 0; if (T < (this.when.get(k) ?? -1)) return; this.when.set(k, T + wait); this.shift(joy, fame, why); }
  shift(joy, fame, why) { const m = this.me, a = m.joy, b = m.fame; add(m, joy, fame); this.moved.joy = m.joy - a; this.moved.fame = m.fame - b; this.moveT = 3.2; if (why && Math.abs(joy) + Math.abs(fame) >= 1) { const L = m.log[0]; if (L && L[0] === why) { L[1] = Math.round((L[1] + m.joy - a) * 10) / 10; L[2] = Math.round((L[2] + m.fame - b) * 10) / 10; } else m.log.unshift([why, Math.round((m.joy - a) * 10) / 10, Math.round((m.fame - b) * 10) / 10]); m.log.length = Math.min(8, m.log.length); } }
  /* the same trouble again within a few seconds is one piece of trouble */
  crime(kind, much = 1, x, z) { const c = CRIME[kind], me = this.w.driving ? this.w.car : this.w.walker; if (kind === 'shot' && x !== undefined && Math.hypot(x - me.x, z - me.z) > 3) return;   /* somebody else's shot */ const T = this.w.sim?.time || 0; if (!c || T < (this.when.get('!' + kind) ?? -1)) return; this.when.set('!' + kind, T + (kind === 'kill' ? .4 : 4)); { const n = this.near(x, z), foe = n && (n.foe || n.rig?.foe); if (HARM[kind] && !foe) this.lean(HARM[kind] * Math.min(1.5, much)); } this.shift(c[0], c[1] * Math.min(1.6, much), { kill: 'Killed somebody', theft: 'Seen stealing', crash: 'Crashed' }[kind]); }
  /* who it was done to: somebody who came at you is nobody's victim */
  near(x, z) { if (x === undefined) return null; for (const f of this.l.foes) if (Math.hypot(f.who.x - x, f.who.z - z) < 1.6) return f.who; return null; }
  /* feared: whoever sees you coming turns and goes, and the closest ones run */
  part(dt) {
    if ((this.partT = (this.partT || 0) - dt) > 0) return; this.partT = .6; const w = this.w, r = shy(this.heart, this.fame), me = w.walker, T = w.sim.time; if (!r || w.driving || w.home) return;
    for (const a of w.sim.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near' || a.dead || a.injured || a.foe || a.still || a.trip || a.panic > T || a.feared > T || a.rig?.foe) continue; const d = Math.hypot(a.x - me.x, a.z - me.z); if (d > r) continue; const front = Math.sin(a.yaw) * (me.x - a.x) + Math.cos(a.yaw) * (me.z - a.z) > 0; if (!front || w.bi.inside((a.x + me.x) / 2, (a.z + me.z) / 2)) continue; a.feared = T + 25; a.dread = { x: me.x, z: me.z }; if ((a.hue * 613) % 1 < .55) { a.panic = T + 2.5; w.sim.flee?.(a); } else { a.gawk = T + 1.6; a.face = Math.atan2(me.x - a.x, me.z - a.z); } }
  }
  update(dt) {
    this.part(dt); const w = this.w, l = this.l, P = w.a.player, b = l.gyms.me, m = this.me; this.moveT = Math.max(0, (this.moveT || 0) - dt); if (!this.moveT) this.moved.joy = this.moved.fame = 0;
    const down = !!w.ko?.down; if (down && !this.wasDown) { this.did('floored'); l.nemesis?.floored(); } this.wasDown = down; const food = b.food ?? 80, energy = b.energy ?? 80; if (this.food !== undefined && food > this.food + 3) this.did('ate'); this.food = food; if (this.energy !== undefined && energy > this.energy + 18) this.did('slept'); this.energy = energy;
    drift(m, dt, { food, energy, hp: Math.max(0, (P.hp ?? 100) / (P.maxHp || 120)), stars: w.police?.stars || 0, home: !!w.home && !w.home.visit, rich: l.daily.cash });
    if ((this.sayT -= dt) < 0) { this.sayT = 9 + Math.random() * 8; this.remark(); }
  }
  /* somebody who passes close by says something about it */
  remark() {
    const w = this.w, me = w.walker, k = this.heart >= LINE && Math.random() < .7 ? 'liked' : this.heart <= -LINE && Math.random() < .7 ? 'afraid' : this.fame > 45 ? 'known' : this.joy > 78 ? 'happy' : this.joy < 26 ? 'low' : null; if (!k || w.driving || w.home || w.play.panel || w.police?.stars || Math.random() > .55) return;
    for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.dead && !a.injured && !a.panic && !a.foe && Math.hypot(a.x - me.x, a.z - me.z) < 6) { const l = TALK[k]; w.say('“' + l[Math.floor(Math.random() * l.length)] + '”', 2800); this.sayT = 45; return; }
  }
  /* a page for the phone */
  page(row) { const m = this.me, s = v => v > 0 ? '+' + v : String(v); return '<h4>How it is going</h4>' + row('Mood', 'Food, sleep and good days. You mend ' + (zest(m.joy) >= 1 ? 'faster' : 'slower') + ' for it', word(FEEL, m.joy) + ' · ' + Math.round(m.joy)) + row('Notoriety', m.fame > 45 ? 'Police know you from further off. Crews ask for less' : 'Lie low and it wears off', word(NAME, m.fame) + ' · ' + Math.round(m.fame)) + row('Your name', side(m.heart) === 'feared' ? 'People keep clear and tills open faster. Help somebody to turn it round' : side(m.heart) ? 'Shops take a little off, and some witnesses say nothing' : 'What you do to people decides it', standing(m.heart)) + (this.l.nemesis?.page(row) || '') + (this.l.longway?.page(row) || '') + m.log.slice(0, 5).map(q => row(q[0], [q[1] ? 'Mood ' + s(q[1]) : '', q[2] ? 'Notoriety ' + s(q[2]) : ''].filter(Boolean).join(' · '), '')).join(''); }
}
