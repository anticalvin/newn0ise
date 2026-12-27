// Talk to anybody. Look at somebody close by and say hello, and they stop, turn and answer as the person they are: warm, busy, proud, shy or hard. Then you can ask them something, say something nice or wind them up,
// without the game stopping. What they tell you is worth hearing: where to eat when you are hungry, a doctor when you are hurt, which way the police are when they want you. Push the wrong one and they come at you.
// nature(), pick(), answer() and need() are pure (tools/folk-test.mjs). The bodies follow the record in the simulation (sim.js, rig.js).
import { set } from './habits.js';
import { person } from './streetlife.js';
import { Brain } from '../../../src/core/combat.js';

const KINDS = [[.34, 'warm'], [.56, 'busy'], [.74, 'proud'], [.88, 'shy'], [2, 'hard']];
export const nature = a => { const r = (a.hue * 739) % 1; return KINDS.find(k => r < k[0])[1]; };
/* the one you are looking at: near, in front, and the closer to the middle of your view the better. list: [{ x, z }] */
export function pick(list, x, z, yaw, reach = 3) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw); let b = null, bs = 1e9; for (const a of list) { const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d > reach || d < .25) continue; const off = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))); if (off > (d < 1.4 ? 1 : .62)) continue; const s = d + off * 2.4; if (s < bs) { bs = s; b = a; } } return b;
}
/* how it lands. what: hello | praise | mock. s: { heart -100..100, armed, n: times you wound them up, met: greeted before }. Returns { say, do: 'stay' | 'go' | 'run' | 'fight', heart } */
export function answer(what, kind, s = {}) {
  const afraid = s.armed || (s.heart ?? 0) <= -28;
  if (what === 'hello') return afraid && kind !== 'hard' ? { say: 'afraid', do: kind === 'shy' ? 'run' : 'stay' } : { say: s.met ? 'again' : (s.heart ?? 0) >= 28 ? 'liked' : kind, do: 'stay' };
  if (what === 'praise') return kind === 'hard' ? { say: 'nohard', do: 'stay', heart: 0 } : { say: 'thanks', do: kind === 'busy' ? 'go' : 'stay', heart: s.met > 1 ? 0 : 1 };
  const n = s.n || 1; if (s.armed) return { say: 'afraid', do: kind === 'hard' ? 'go' : 'run', heart: -1 };
  if (kind === 'hard') return n > 1 || (s.heart ?? 0) > -28 ? { say: 'enough', do: 'fight', heart: -1 } : { say: 'warned', do: 'stay', heart: -1 };
  if (kind === 'proud') return n > 1 ? { say: 'enough', do: 'fight', heart: -1 } : { say: 'warned', do: 'stay', heart: -1 };
  if (kind === 'warm') return n > 2 ? { say: 'hurt', do: 'go', heart: -2 } : { say: 'laugh', do: 'stay', heart: 0 };
  return { say: 'hurt', do: kind === 'shy' ? 'run' : 'go', heart: -2 };
}
/* what you need most right now, so what people tell you is about that. s: { stars, hp 0..1, food 0..100, rounds, guns } */
export const need = s => s.stars > 0 ? 'police' : s.hp < .45 ? 'doctor' : s.food < 35 ? 'food' : s.guns && s.rounds < 12 ? 'guns' : 'secret';
/* what anybody would mention first when they see you now. s: { hp 0..1, wet 0..1, hour, driven }. Null: nothing out of the ordinary */
export const remark = s => s.hp < .45 ? 'bleeding' : s.wet > .5 ? 'rain' : s.hour >= 21 || s.hour < 4.5 ? 'late' : s.hour < 7 ? 'early' : null;
/* some people are short of a taxi fare and say so when you ask how they are. Never the proud or the hard ones, and always the same people */
export const FARE = 20, short = a => /warm|busy|shy/.test(nature(a)) && (a.hue * 5381) % 1 < .3;
/* what the next question gets you: first something you can use, then their favour, then a bit about themselves, and in the end nothing new */
export const next = (asked, favour) => asked === 0 ? 'tip' : favour && asked === 1 ? 'fare' : asked - (favour ? 1 : 0) <= 3 ? 'life' : 'told';

const LIFE = [
  ['I fix fridges. In this heat that makes me a very popular person.', 'I drive a school bus. Nothing scares me any more.', 'I sew school blazers. January is my Christmas.', 'I am a night nurse. For me this is bedtime.', 'I sell plants. People come for a cactus and leave with a jungle.', 'I teach maths. Do not run away.'],
  ['Three of us share one bathroom. You learn to be fast.', 'My aunt has a lemon tree. The whole street has lemons.', 'My upstairs neighbour is learning the trumpet. Slowly.', 'Home is two taxis and a hill from here.', 'I have a dog who thinks he pays the rent.', 'My gogo still phones at six to ask if I ate.'],
  ['I am saving for a bakkie. White one. Radio that works.', 'One day I will open a small place. Six tables, good gravy.', 'I want to see the snow in the Drakensberg.', 'I am learning to swim. At my age!', 'My team plays on Saturday. We will lose, and I will be there.', 'I am going to paint my front door yellow. Nobody can stop me.']];
const SAY = {
  bleeding: ['Yoh, you are bleeding! Are you okay?', 'You need a doctor, not a chat.', 'What happened to you?'], rain: ['Out in this rain? You are as mad as I am.', 'My shoes are full of water. And you?', 'They said sunshine. They always say sunshine.'], late: ['Late to be out. You also cannot sleep?', 'Quiet tonight. I like it like this.', 'You gave me a fright! Hello.'], early: ['Early bird! Is there coffee anywhere?', 'Morning. Best hour of the day, this.', 'The city is still yawning. Hi.'],
  fare: ['Can I ask you something? I am R 20 short for my taxi.', 'This is embarrassing. I need R 20 to get home.'], paid: ['You are a star! Now listen, I heard something is hidden not far off. I marked it.', 'I will not forget this. Here, a tip for you: I marked a place on your map.'], paidonly: ['You are a star. I will not forget this.', 'Bless you. Now I am home before supper.'], broke: ['Your pockets are as empty as mine. Thanks for looking.'], sorry: ['No problem. Worth a try.', 'I understand. I will walk.'],
  warm: ['Howzit! Lovely day for it.', 'Hello, my friend. You well?', 'Hey hey. Looking sharp today.'], busy: ['Hi. I am late, make it quick.', 'Yes? I have a taxi to catch.', 'Morning, afternoon, whatever it is. What?'], proud: ['Good day. Do I know you?', 'Greetings. You may speak.', 'Yes. It is me.'], shy: ['Oh. Um. Hi.', 'Hello. Sorry. Hello.', 'Hi. I was just going.'], hard: ['What?', 'You have ten seconds.', 'Do I owe you something?'],
  again: ['You again! Good to see you.', 'Twice in one day. People will talk.', 'Still here? Me too.'], liked: ['It is you! My whole street talks about you.', 'For you, always.', 'You helped my neighbour. Ask me anything.'], afraid: ['Please. I do not want trouble.', 'I have nothing. Really.', 'Okay. Okay. I am going.'],
  thanks: ['Ag, thank you. That made my day.', 'You are too kind. I will tell my mother.', 'Stop it. No, go on.'], nohard: ['Save it.', 'I did not ask.', 'Mm.'], laugh: ['Ha! Good one. My brother is worse.', 'Yoh, you are cheeky.', 'I have heard better from my granny.'], warned: ['Say that again.', 'Careful now.', 'You want to think about your next word.'], enough: ['Right. Come here then!', 'That is it!', 'You asked for this.'], hurt: ['That was not nice.', 'What is wrong with you?', 'I did nothing to you.'],
  mocked: ['“Nice shoes. Did they come with the clown?”', '“I have seen faster people at a bus stop.”', '“Who dressed you, the wind?”'], praised: ['“You have a good face, you know that?”', '“That is a great jacket.”', '“This street is better with you in it.”'],
  nothing: ['No idea, sorry. I only know this corner.', 'If I knew that I would not be standing here.'], food: ['You look hungry. %n is %d that way. I marked it.'], doctor: ['You are bleeding! Go to %n, %d from here. Go now.'], guns: ['You did not hear it from me. %n, %d that way.'], police: ['They are %w of here, %d off. Go the other way.', 'I saw blue lights to the %w. %d, maybe less.'], clear: ['No police here that I can see. Walk, do not run.'], secret: ['I heard something is hidden not far from here. I marked it for you.', 'People keep walking past it. Look here. Bring a torch.'], told: ['I told you all I know. Go look.'],
};
const line = (k, n) => SAY[k][Math.abs(Math.floor(n)) % SAY[k].length], WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], way = (dx, dz) => WAYS[Math.round((Math.atan2(dx, -dz) + Math.PI * 2) / (Math.PI / 4)) % 8], far = d => d < 950 ? Math.max(50, Math.round(d / 50) * 50) + ' metres' : (d / 1000).toFixed(1) + ' km', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const FOLK_CSS = `#za-shell .z-folk{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);display:grid;gap:10px;padding:14px 18px;border-radius:24px;max-width:min(560px,88vw);text-align:center;pointer-events:auto}#za-shell .z-folk[hidden]{display:none}#za-shell .z-folk b{font-size:13px;opacity:.72;font-weight:600}#za-shell .z-folk p{margin:0;font-size:18px;line-height:1.35;font-weight:600;text-wrap:balance}#za-shell .z-folk div{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#za-shell .z-folk button{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px 0 8px;border:0;border-radius:999px;background:#ffffff1f;color:inherit;font:600 15px/1 var(--f-ui,system-ui)}#za-shell .z-folk kbd{display:grid;place-items:center;min-width:28px;height:28px;border-radius:50%;background:#fff;color:#0c0d0e;font:700 14px/1 var(--f-ui,system-ui)}`;
const ACTS = [['ask', 'Ask'], ['praise', 'Be nice'], ['mock', 'Wind them up']];

export class Folk {
  constructor(world) { this.w = world; this.on = null; this.met = new Map(); this.robbed = new Set(); this.helped = new Set(); this.t = 0; this.stats = { hello: 0, asked: 0, fights: 0, robbed: 0 }; }
  open(a, T) { return a.kind === 'ped' && a.tier === 'near' && !a.gone && !a.dead && !a.injured && !a.foe && !a.thief && !(a.panic > T) && !(a.down > T) && !(a.inside > T) && !a.leg && !a.rig?.foe && a.still?.kind !== 'swim' && !(a.trip && a.trip.kind !== 'talk' && a.trip.kind !== 'window' && a.trip.kind !== 'watch' && a.trip.kind !== 'call'); }
  /* somebody to speak to, or with their hands up in front of you */
  aim() {
    const w = this.w, me = w.walker, T = w.sim.time; if (w.driving || w.home || w.tour.mode || me.swimming || me.c) return null; const yaw = w.a.cam.yaw + Math.PI, near = []; for (const a of w.sim.actors.values()) if (a.kind === 'ped' && Math.abs(a.x - me.x) < 3.2 && Math.abs(a.z - me.z) < 3.2) near.push(a);
    const up = pick(near.filter(a => a.trip?.kind === 'fear' && a.trip.pose === 'hands' && !this.robbed.has(a.id) && !a.purse), me.x, me.z, yaw, 2.6); if (up && w.brawl.weapon !== 'fists') return { kind: 'holdup', a: up, text: 'Take their money', hold: Math.min(1, this.t / .9) };
    if (this.on) return this.on.over ? null : { kind: 'greet', bye: true, text: 'Goodbye' }; if (w.police?.stars > 2 || w.brawl.stance > 0 || w.life.foes.some(f => !f.out && !f.calm)) return null; const a = pick(near.filter(a => this.open(a, T)), me.x, me.z, yaw, 2.8); return a ? { kind: 'greet', a, text: this.met.has(a.id) ? 'Talk to ' + this.name(a) : 'Say hello' } : null;
  }
  use(t) { if (t.bye) { const O = this.on; if (O) { this.tell('Go well.'); O.over = this.w.sim.time + 1; } return; } if (t.a.still?.kind === 'rough') return this.w.streetlife.greet(t.a); this.hello(t.a); }
  name(a) { return a.still?.name || person(a); }
  state() { const w = this.w; return { heart: w.life.mood?.heart || 0, armed: w.brawl.gunOut }; }
  hello(a) {
    const w = this.w, T = w.sim.time, n = this.met.get(a.id) || 0, kind = nature(a); this.met.set(a.id, n + 1); if (this.met.size > 400) this.met.delete(this.met.keys().next().value); const r = answer('hello', kind, { ...this.state(), met: n }); this.on = { a, kind, n: 0, met: n + 1, until: T + 9, asked: 0, short: short(a) && !this.helped.has(a.id) }; this.stats.hello++; this.hold(8); if (!n) w.life.daily.me.met = (w.life.daily.me.met || 0) + 1; w.a.hap?.(); const see = r.say === kind && kind !== 'hard' && remark({ hp: w.a.player.hp / (w.a.player.maxHp || 120), wet: w.a.weather?.wet || 0, hour: w.a.env.p.time }); this.tell(line(see || r.say, a.seed + n)); this.then(r); return this.on;
  }
  /* they stop, turn to you and stay for a bit */
  hold(s) { const w = this.w, a = this.on.a, T = w.sim.time, me = w.walker, yaw = Math.atan2(me.x - a.x, me.z - a.z); this.on.until = T + s; if (a.still) { a.greet = T + s; a.still.face = yaw; return; } if (a.trip?.with) a.trip.with.trip = null; if (a.buddy) a.buddy = null; if (a.trip?.kind === 'talk' && a.trip.folk) { a.trip.until = T + s; a.trip.yaw = a.trip.look = yaw; return; } a.trip = null; set(a, 'talk', a.x - (a.ox || 0), a.z - (a.oz || 0), T, s, yaw); Object.assign(a.trip, { pose: 'talk', folk: true, go: 0, yaw, until: T + s }); a.busyTill = T + 60; }
  tell(t) { if (this.on) { this.on.line = t; this.dirty = true; } }
  then(r) {
    const w = this.w, O = this.on, a = O.a, T = w.sim.time; if (r.heart) w.life.mood?.lean(r.heart); if (r.do === 'stay') return this.hold(8);
    O.over = T + 2.2; if (r.do === 'fight') { this.hold(1.4); O.over = T + .9; O.fight = true; } else { this.hold(1.1); O.leave = r.do; }
  }
  /* the three things you can do now: while they wait for an answer, answering */
  get choices() { return this.on?.asking ? [['give', 'Give R ' + FARE], ['sorry', 'Not today'], ['mock', 'Wind them up']] : ACTS; }
  give(O) {
    const w = this.w, L = w.life; if ((w.play.record?.credits || 0) < FARE) return this.tell(line('broke', 0)); L.pay(-FARE); this.helped.add(O.a.id); O.short = false; this.stats.helped = (this.stats.helped || 0) + 1; L.mood?.lean(2); L.mood?.shift(3, 0); w.a.fx?.play?.('crate', .3);
    const q = L.finds.tip(); if (q) L.setNav({ lat: q.lat, lon: q.lon, n: 'What ' + this.name(O.a) + ' told you about' }); this.tell(line(q ? 'paid' : 'paidonly', O.a.seed));
  }
  /* i: which of the three you chose */
  act(i) {
    const O = this.on, w = this.w; if (!O || O.over || !ACTS[i]) return false; const what = this.choices[i][0], a = O.a; O.asking = false; w.a.fx?.play?.('click', .5); w.a.hap?.();
    if (what === 'give' || what === 'sorry') { if (what === 'give') this.give(O); else { O.short = false; this.tell(line('sorry', a.seed)); } this.hold(8); return true; }
    if (what === 'ask') { const k = next(O.asked, O.wasShort ??= O.short); if (k === 'tip') this.tell(this.ask(O)); else if (k === 'fare') { O.asking = true; this.tell(line('fare', a.seed)); } else if (k === 'life') { const l = LIFE[(O.asked - 1 - (O.wasShort ? 1 : 0)) % 3]; this.tell(l[(a.seed >> 3) % l.length]); } else this.tell(line('told', 0)); O.asked++; this.hold(9); return true; } if (what === 'mock') O.n++; const r = answer(what, O.kind, { ...this.state(), n: O.n, met: O.met }); if (what === 'praise') O.met++; w.say(line(what === 'mock' ? 'mocked' : 'praised', a.seed + O.n + O.met), 1900); this.tell(line(r.say, a.seed + O.n)); if (what === 'praise' && r.heart) w.life.mood?.shift(1.5, 0); this.then(r); return true;
  }
  /* something you can use, about what you need most */
  ask(O) {
    const w = this.w, me = w.walker, P = w.a.player, L = w.life; this.stats.asked++; const A = w.brawl.arsenal?.ammo || {}, own = Object.keys(A), k = need({ stars: w.police?.stars || 0, hp: P.hp / (P.maxHp || 120), food: L.gyms.me.food ?? 80, guns: own.length, rounds: own.reduce((n, g) => n + (A[g].mag || 0) + (A[g].reserve || 0), 0) });
    const to = (key, x, z, n) => { const d = Math.hypot(x - me.x, z - me.z), q = w.frame.toLatLon(x, z); if (key !== 'police') L.setNav({ lat: q.lat, lon: q.lon, n }); return line(key, O.a.seed).replace('%n', n).replace('%d', far(d)).replace('%w', way(x - me.x, z - me.z)); };
    if (k === 'police') { let b = null, bd = 400; for (const u of w.police.units || []) { const d = Math.hypot(u.x - me.x, u.z - me.z); if (d < bd) { bd = d; b = u; } } return b ? to('police', b.x, b.z, '') : line('clear', 0); }
    if (k === 'food' || k === 'guns') { let b = null, bd = 1600; for (const s of L.stalls.all()) { if (s.kind !== (k === 'food' ? 'spaza' : 'guns') || L.shut?.(s)) continue; const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < bd) { bd = d; b = s; } } if (b) return to(k, b.x, b.z, b.name); }
    if (k === 'doctor' && w.land?.on) { const l = w.land.pois(me.x, me.z, 3000, p => /^amenity:(hospital|clinic|doctors|pharmacy)/.test(p.k)).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z)); if (l[0]) return to('doctor', l[0].x, l[0].z, l[0].n || 'the clinic'); }
    const q = L.finds.tip(); if (q) { L.setNav({ lat: q.lat, lon: q.lon, n: 'What ' + this.name(O.a) + ' told you about' }); return line('secret', O.a.seed); } return line('nothing', O.a.seed);
  }
  /* they had enough of you. The same body stays; only who steers it changes */
  fight(a) {
    const w = this.w, ac = a.rig; if (!ac || ac.hp <= 0 || ac.fall) return; a.trip = null; w.rig.map.delete(a.id); w.sim.actors.delete(a.id); a.rig = null; Object.assign(ac, { simId: null, guided: false, civilian: false, posed: null, poseOverride: null, metOnce: true, name: this.name(a) }); ac.character.poser = null; ac.brain = new Brain(ac, .25); ac.brain.aggro = true; ac.brain.mode = 'approach'; ac.target = w.a.player; w.life.floor(ac);
    w.life.foes.push({ ac, owner: 'folk', t: 0, who: { kind: 'ped', tier: 'near', foe: true, rig: ac, seed: a.seed, x: a.x, z: a.z } }); this.stats.fights++; w.sim.events.emit('hazard', a.x, a.z, { strength: .3, radius: 16, ttl: 8, by: null });
  }
  /* hands up and nobody to stop you: what is in their pockets, once each. People saw it */
  rob(a) {
    const w = this.w, me = w.walker; if (this.robbed.has(a.id) || a.purse) return; this.robbed.add(a.id); a.purse = true; const n = 20 + Math.round(((a.hue * 389) % 1) ** 2 * 26) * 10; w.life.pay(n); this.stats.robbed++; w.say('“' + ['Take it. Just take it.', 'That was for the rent.', 'Here! Here. Please go.'][a.seed % 3] + '” · R ' + n, 3000); w.life.mood?.did('in:froze'); if (w.law?.seen(me.x, me.z)) w.brawl.report('theft', me.x, me.z, 1.1, 40, 20); w.wits?.run(a, me.x, me.z, 14); w.a.fx?.play?.('crate', .4);
  }
  update(dt) {
    const w = this.w, T = w.sim.time, t = w.life.target; if (t?.kind === 'holdup' && w.life.holding) { this.t += dt; if (this.t > .9) { this.t = 0; w.life.holding = false; this.rob(t.a); } } else this.t = 0;
    const O = this.on; if (!O) return this.draw(); const a = O.a, me = w.walker, d = Math.hypot(a.x - me.x, a.z - me.z); if (O.over && T > O.over) { if (O.fight) this.fight(a); else if (O.leave === 'run') w.wits?.run(a, me.x, me.z, 5); this.on = null; } else if (d > 5 || T > O.until || w.driving || w.home || a.dead || a.gone || a.panic > T || a.trip?.kind === 'fear' || w.police?.stars > 2) this.on = null; else if (!O.over && !a.still && a.trip?.folk) a.trip.yaw = a.trip.look = Math.atan2(me.x - a.x, me.z - a.z);
    if (this.on !== O && a.trip?.folk) a.trip.until = 0; if (this.on !== O && a.still) a.greet = 0; this.draw();
  }
  draw() {
    const w = this.w, sh = w.shell; if (!sh?.el) return; let el = this.el; if (!el || el.parentNode !== sh.el) { if (!this.on) return; el = this.el = document.createElement('div'); el.className = 'z-folk z-glass'; el.setAttribute('role', 'status'); el.onclick = e => { const b = e.target.closest('button'); if (b) this.act(+b.dataset.i); }; sh.el.append(el); this.dirty = true; }
    const O = this.on, pad = w.a.input.pad.active; el.hidden = !O || !!w.play.panel || sh.paused; if (!O || !this.dirty && pad === this.pad && !!O.over === this.shut) return; this.dirty = false; this.pad = pad; this.shut = !!O.over; const K = pad ? ['←', '↑', '→'] : ['1', '2', '3'];
    el.innerHTML = `<b>${esc(this.name(O.a))}</b><p>“${esc(O.line || '')}”</p>` + (O.over ? '' : `<div>${this.choices.map(([, t], i) => `<button data-i="${i}" tabindex="-1"><kbd>${K[i]}</kbd>${t}</button>`).join('')}</div>`);
  }
  clear() { this.on = null; this.draw(); }
}
