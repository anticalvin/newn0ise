// Things to do at the scenes of a street (scenes.js): shoot hoops, take penalties, dance, play dominoes, search a skip, force a container, sell what you found, wash cars, get a haircut, sit down.
// One small timing game serves most of them: the ring round the key fills and empties, and you press when it is nearly full. What happened to a spot is kept for the day, so a bin is not a bank.
// People who live outside have their own lives. They talk, some ask for change, and they mind being stood over. Only a few ever grab at your cash, and only after you have been asked to go.
import * as THREE from 'three';
import { h1, kit } from './stalls.js';
import { GOODS, COND } from './goods.js';

export const LABEL = { sit: 'Sit for a while', wait: 'Ask for a taxi', tip: 'Tip the busker', search: 'Search it', crack: 'Force the container', burgle: 'Go through the rooms', scrap: 'Talk scrap', domino: 'Play dominoes', dance: 'Dance', wash: 'Car wash', drink: 'Buy a cold drink', braai: 'Buy off the braai', football: 'Take penalties', hoops: 'Shoot hoops', guard: 'Tip the car guard', camp: 'Stop and talk', haircut: 'Get a haircut', targets: 'Throw at the targets', verse: 'Say something at the microphone', care: 'Talk to the care team' };
/* rounds, speed of the ring, how full counts, pay for each hit, pay for a clean sheet */
export const GAME = { hoops: [5, .95, .8, 0, 60], football: [5, 1.05, .8, 0, 60], dance: [8, 1.35, .72, 5, 40], crack: [3, 1.2, .84, 0, 0], wash: [4, .8, .74, 18, 20], targets: [6, 1.15, .78, 5, 45], verse: [6, .9, .72, 6, 40] };
const DAY = { search: 1, crack: 1, burgle: 1 }, FIND = ['bottle', 'plate', 'marble', 'novel', 'kettle', 'radio', 'phone', 'clock'], CARGO = ['camera', 'speaker', 'lamp', 'jacketblue', 'radio', 'watch'];
/* the ring: up and down, 0 to 1 and back */
export const ring = (t, v) => { const u = (t * v) % 2; return u < 1 ? u : 2 - u; };
/* what a place holds today: the same for everyone who looks, and mostly nothing */
export function haul(seed, day, kind) { const r = h1(seed, day, 501), q = h1(seed, day, 503); if (kind === 'burgle') return { goods: [[...FIND, ...CARGO][Math.floor(q * (FIND.length + CARGO.length))], ...(r > .45 ? [CARGO[Math.floor(h1(seed, day, 505) * CARGO.length)]] : [])].filter(d => GOODS[d]), cash: r < .12 ? 900 + Math.round(q * 40) * 20 : Math.round(r * 24) * 10 }; if (kind === 'crack') return { goods: [CARGO[Math.floor(q * CARGO.length)], CARGO[Math.floor(h1(seed, day, 505) * CARGO.length)]].filter(d => GOODS[d]), cash: 80 + Math.round(r * 22) * 10 }; if (r < .38) return { goods: [], cash: 0 }; if (r < .7) return { goods: [], cash: 5 + Math.round(q * 9) * 5 }; const l = FIND.filter(d => GOODS[d]); return { goods: [l[Math.floor(q * l.length)]], cash: 0 }; }
/* what a dealer who asks nothing pays */
export const scrapPrice = it => Math.max(5, Math.round((GOODS[it.def]?.[2] || 0) * .45 * [.55, .8, 1, 1.25][it.cond ?? 2] / 5) * 5);
/* standing over someone's home: 0 fine, 1 asked to move on, 2 told, 3 one of them has had enough (only some camps, and never at once) */
export const patience = (secs, seed) => secs < 22 ? 0 : secs < 45 ? 1 : secs < 70 ? 2 : h1(seed, 1, 507) < .35 ? 3 : 2;

const CAMP = ['We watch out for each other here. That is the whole security system.', 'I drove trucks for nineteen years. Durban, Musina, all of it. Then the knees went.', 'The shelter closes its doors at six. Work finishes at seven. You see the problem.', 'My sister is in Worcester. I phone her on Sundays, if somebody lends me a phone.', 'Rain is fine. It is the wind that takes everything you own.', 'You want to know the city? Sit still in it for one day.'];
const MOVE = ['You all right there? This is where I sleep, you know.', 'My friend, you are standing in my bedroom. Please.'];
const BUSK = ['This one is for the 5 o’clock train, may it one day arrive.', 'You have good taste. Or no taste. Either way, thank you.', 'Sharp, my friend. The next one is louder.'];
const LINES = ['“This wind knows every street by name”', '“My mother’s kettle, the whole house awake”', '“We were late for everything except each other”', '“The mountain is not listening. Tell it anyway”', '“I left the light on. Somebody might come”', '“Small town, big sky, no signal, all heart”'];
const GUARD = ['Your car is safe with me, boss. I know all the cars.', 'Shap. Nobody touches it.', 'God bless. Mind the pole when you reverse.'];

/* what is in the wallet of person `seed`: most carry little */
export const purse = seed => 20 + Math.round(h1(seed % 99991, 7, 531) ** 3 * 38) * 10;
let _purse; const purseGeo = () => { if (_purse) return _purse; const k = kit(); k.box(0, .02, 0, .13, .035, .1, 0x4a2f1f); k.box(.01, .045, .01, .11, .012, .085, 0x6b4630, .12); k.box(.05, .052, .02, .09, .004, .05, 0x7f9a6a, 0, .3); return _purse = k.done(); };

let _cash; const cashGeo = () => { if (_cash) return _cash; const k = kit(); [[0, .012, 0, 0x8a6f4a, .2], [.03, .03, .02, 0x6d8a5e, -.35], [-.02, .046, -.01, 0x9a7f9a, .1]].forEach(([x, y, z, c, r]) => k.box(x, y, z, .15, .016, .072, c, r)); k.box(0, .034, 0, .022, .05, .08, 0xe8e2d2, .1); [[.19, .1, .9], [-.17, .13, -.5], [.05, -.2, 1.9], [-.12, -.15, .3]].forEach(([x, z, r], i) => k.box(x, .004, z, .145, .003, .068, [0x7f9a6a, 0xb08a5a, 0x8f7fa8, 0xa8664e][i], r)); return _cash = k.done(); };
export class Errands {
  constructor(daily) { this.d = daily; this.w = daily.w; this.l = daily.l; this.job = null; this.by = 0; this.warned = 0; this.stats = { played: 0, found: 0 }; this.purses = []; }
  get log() { const m = this.d.me, day = Math.floor(this.d.goods.d.clock / 24); if (m.spots?.day !== day) m.spots = { day, done: {} }; return m.spots; }
  /* somebody goes down hard and their wallet lands beside them. Once a person, twelve at a time, and gone after two minutes. */
  dropped(a, floor) {
    const w = this.w; if (a.purse || a.kind !== 'ped' || w.life.gyms?.bout) return; a.purse = true; if (h1((a.seed || 1) % 99991, 3, 533) < .3) return; this.pm ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
    const near = floor === undefined ? 1.6 : .7, x = a.x + (Math.random() - .5) * near, z = a.z + (Math.random() - .5) * near, m = new THREE.Mesh(purseGeo(), this.pm); m.scale.setScalar(1.5); m.rotation.y = Math.random() * 6; this.l.group.add(m); this.purses.push({ x, z, y: floor ?? w.groundAt(x, z), in: floor !== undefined, m, n: purse(a.seed || 1), t: 120 }); if (this.purses.length > 12) this.purses.shift().m.removeFromParent();
  }
  /* notes on the ground where somebody went down. They are yours when you bend down for them, not before. got: what happens when this is picked up */
  cash(x, z, n, { text = 'Pick up R ' + n, got = null, secs = 240 } = {}) {
    const w = this.w, a = Math.random() * 6.28, f = w.resolve(x + Math.cos(a) * .55, z + Math.sin(a) * .55, .2); this.cm ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }); const m = new THREE.Mesh(cashGeo(), this.cm); m.scale.setScalar(1.35); m.rotation.y = a; m.castShadow = true; this.l.group.add(m);
    const o = { x: f.x, z: f.z, y: w.groundAt(f.x, f.z), in: !!w.home, m, n, t: secs, text, got, loot: true }; this.purses.push(o); if (this.purses.length > 16) this.purses.shift().m.removeFromParent(); return o;
  }
  purseNear() { const p = this.w.walker; return this.purses.find(o => Math.hypot(o.x - p.x, o.z - p.z) < 1.8 && Math.abs(o.y - p.y) < 1.4) || null; }
  pocket(o) { const w = this.w; if (!this.purses.includes(o)) return;   /* once each */ o.m.removeFromParent(); this.purses.splice(this.purses.indexOf(o), 1); if (o.n) this.l.pay(o.n); this.l.save(); w.a.hap?.(); w.a.fx?.play?.('pickup', .8); if (o.loot) { if (o.n) w.say('+ R ' + o.n, 1800); o.got?.(); return; } w.say('R ' + o.n + ' in the wallet', 2600); w.brawl.report('theft', o.x, o.z, .5, 28, 14); }
  key(s) { return Math.round(s.x) + '_' + Math.round(s.z); }
  aim() {
    const w = this.w, me = w.walker, j = this.job, o = !j && this.purseNear(); if (o) return { kind: 'purse', o, text: o.text || 'Take the wallet' }; if (j) return { kind: 'scene', s: j.s, text: j.text, hold: ring(j.t, j.v) };
    if (w.ball?.game) return null; const s = w.stage?.near(me.x, me.z, 1.1), k = s?.q.do; if (!k || !LABEL[k]) return null; if (s.q.from != null && !this.open(s.q)) return null; if (DAY[k] && this.log.done[this.key(s)]) return null; if (k === 'burgle' && !w.stage.room(me.x, me.z)) return null; return { kind: 'scene', s, text: LABEL[k] };
  }
  open(q) { const h = this.w.a.env.p.time, a = q.from ?? 0, b = q.to ?? 24; return a <= b ? h >= a && h < b : h >= a || h < b; }
  start(s, k, text) { const G = GAME[k]; this.job = { s, k, text, t: 0, v: G[1], n: 0, hits: 0, x: this.w.walker.x, z: this.w.walker.z }; this.stats.played++; }
  use(t) {
    const w = this.w, s = t.s, k = s.q.do, sh = w.shell, seed = s.s.seed; if (this.job) return this.press(); w.a.hap?.();
    if (k === 'hoops') return this.hoops(s); if (k === 'football') return this.start(s, k, 'Kick'); if (k === 'dance') return this.start(s, k, 'On the beat');
    if (k === 'targets') { if (this.d.spend(10)) this.start(s, k, 'Throw'); return; } if (k === 'verse') return this.start(s, k, 'Next line');
    if (k === 'crack') return sh.talk('Shipping container', 'Padlocked', 'Somebody will hear this. Somebody may also be paid to hear this.', [['life:spot:crack', 'Force it'], ['close', 'Leave it']]) || (this.at = s);
    this.at = s;
    if (k === 'burgle') { const h = haul(seed, this.log.day, k), t = w.a.env.p.time, late = t < 6 || t >= 21, home = h1(seed, this.log.day, 527) < (late ? .5 : .16); this.log.done[this.key(s)] = 1; this.gain(h, 'took'); this.l.event = 'loot'; w.brawl.report('theft', s.x, s.z, late ? .8 : .45, 30, 14); if (home) { this.l.foesAt({ x: s.x + Math.sin(s.yaw) * 5, z: s.z + Math.cos(s.yaw) * 5 }, 1, 'The owner', 'guard', true); w.say('A key turns in the gate. They live here', 3200); } this.l.save(); return; }
    if (k === 'search') { const h = haul(seed, this.log.day, k); this.log.done[this.key(s)] = 1; this.gain(h, 'found'); this.l.save(); return; }
    if (k === 'sit' && w.sitting.sit(w.sitting.street())) return;
    if (k === 'sit') return sh.fade(() => { const P = w.a.player, e = w.a.env; e.set({ time: (e.p.time + .5) % 24 }); this.l.gyms.rested(.5); P.hp = Math.min(P.maxHp || 120, P.hp + 25); w.say('Half an hour, well spent', 2600); });
    if (k === 'wait') return this.l.rides.ask(null);
    if (k === 'tip' || k === 'guard') { if (!this.d.spend(k === 'tip' ? 10 : 5)) return; const l = k === 'tip' ? BUSK : GUARD; return w.say('“' + l[Math.floor(h1(seed, this.stats.played++, 511) * l.length)] + '”', 4200); }
    if (k === 'care') { const P = w.a.player, hurt = P.hp < (P.maxHp || 120) - 4, did = this.log.done['care']; return sh.talk('Neighbour care', 'Free, for everybody', hurt ? 'Sit down before you fall down. Water, a plaster, and you tell us nothing you do not want to.' : 'You look fine, which makes one of us. We could use hands with these boxes, if you have half an hour.', [...(hurt ? [['life:spot:heal', 'Get patched up', 'Free']] : []), ...(did ? [] : [['life:spot:help', 'Help for an hour', 'People remember it']]), ['close', 'Go well']]); }
    if (k === 'drink') return this.sell('Cold drink', 14); if (k === 'braai') return this.sell(h1(seed, this.log.day, 513) > .5 ? 'Boerewors roll' : 'Pap and wors', 35);
    if (k === 'scrap') { const l = this.loot(), sum = l.reduce((a, i) => a + scrapPrice(i), 0); return sh.talk('Scrap dealer', 'No questions', l.length ? `I can see ${l.length === 1 ? 'one thing' : l.length + ' things'} I would take. Cash, now, and we never met.` : 'Nothing for me? Come back when there is. I buy what people find.', [...(l.length ? [['life:spot:sell', 'Sell the lot', 'R ' + sum]] : []), ['close', 'Not today']]); }
    if (k === 'domino') return sh.talk('Domino table', 'Lunch break', 'Four of us and one box. Winner gets a cold drink, loser buys nothing, we are not animals. Which end?', [['life:spot:domino:0', 'Play the six'], ['life:spot:domino:1', 'Play the blank'], ['life:spot:domino:2', 'Knock'], ['close', 'Just watching']]);
    if (k === 'wash') return sh.talk('Car wash', 'Buckets and pride', 'We are short a pair of hands. Keep the rhythm, wipe when the ring is full, and you get paid by the panel.', [['life:spot:wash', 'Work a car'], ['close', 'Not now']]);
    if (k === 'haircut') return sh.talk('Street barber', 'One chair, one mirror', 'Sit. Do not move. Do not look worried, it makes the line crooked.', [['life:spot:cut:fade', 'Short fade', 'R 60'], ['life:spot:cut:crop', 'Crop', 'R 60'], ['life:spot:cut:shave', 'All off', 'R 40'], ['close', 'Leave it']]);
    if (k === 'camp') return sh.talk('Someone who lives here', '', CAMP[Math.floor(h1(seed, this.log.day, 515) * CAMP.length)], [['life:spot:give', 'Give some change', 'R 20'], ...(this.d.goods.food().length ? [['life:spot:food', 'Share your food']] : []), ['close', 'Go well']]);
  }
  /* a real ball at a real hoop (ball.js): five throws, paid once */
  hoops(s) { this.stats.played++; this.w.ball.play(s, (hits, n) => { if (n < 5) return this.w.say('You walk off', 1600); const G = GAME.hoops, pay = hits === n ? G[4] : 0; if (pay) { this.l.pay(pay); this.l.event = 'game'; } this.w.say(`${hits} of ${n}` + (pay ? ` · R ${pay}` : hits > 2 ? ' · not bad' : ' · they have seen worse'), 3200); this.l.save(); }); }
  sell(name, n) { const d = this.d; if (!d.fits(name)) return this.w.say('Your hands and your bag are full', 2400); if (d.spend(n)) d.give(name); }
  /* what is in the bag, and in the boot when the car is standing here too */
  loot() { return [...this.d.goods.in('bag'), ...(this.l.haul.nearCar(30) ? this.d.goods.in('car') : [])].filter(i => GOODS[i.def]); }
  gain(h, by) { const w = this.w, got = []; for (const def of h.goods) if (this.d.goods.add(def, { by, cond: Math.floor(h1(def.length, h.cash, 517) * COND.length), place: w.shell.place?.() })) got.push(GOODS[def][0].toLowerCase()); else w.say('Your bag is full', 2400); if (h.cash) { this.l.pay(h.cash); got.push('R ' + h.cash); } this.stats.found += got.length; w.say(got.length ? 'You found ' + got.join(' and ') : 'Nothing but packaging', 3000); }
  act(a) {
    const [k, v] = a.split(':'), w = this.w, s = this.at; w.play.close(); if (!s) return; const me = w.walker; if (Math.hypot(s.x - me.x, s.z - me.z) > 16) return;
    if (k === 'crack' || k === 'wash') this.start(s, k, k === 'crack' ? 'Lever' : 'Wipe');
    else if (k === 'sell') { const l = this.loot(); let sum = 0; for (const i of l) { sum += scrapPrice(i); this.d.goods.use(i.id); } if (sum) { this.l.pay(sum); this.l.event = 'sold'; w.say(`Sold for R ${sum}`, 3000); } this.l.save(); }
    else if (k === 'domino') { const r = h1(s.s.seed, this.stats.played++, 519 + +v); if (r > .5) { this.d.goods.add('Cold drink', { by: 'found' }); w.say('“Hau! Beginner.” They hand you a cold drink', 3600); } else w.say('“Eish. Go and practise on your granny.”', 3600); this.l.save(); }
    else if (k === 'give') { if (this.d.spend(20)) { this.calm(s); w.say('“Thank you. I mean it. Go well.”', 3600); } }
    else if (k === 'food') { const f = this.d.goods.food()[0]; if (f) { this.d.goods.use(f.id); this.calm(s); this.l.save(); w.say('“You have no idea. Sit, if you like.”', 3600); } }
    else if (k === 'heal') w.shell.fade(() => { const P = w.a.player; P.hp = P.maxHp || 120; w.a.env.set({ time: (w.a.env.p.time + .25) % 24 }); w.say('“Good as new. Drink more water.”', 3200); });
    else if (k === 'help') { if (this.log.done.care) return; this.log.done.care = 1; w.shell.fade(() => { w.a.env.set({ time: (w.a.env.p.time + 1) % 24 }); this.l.mood?.shift(10, -12, 'An hour at the care tent'); this.l.event = 'care'; this.l.save(); w.say('“Same time tomorrow?” Word gets round that you helped', 3600); }); }
    else if (k === 'cut') this.cut(v);
  }
  cut(v) { const w = this.w; if (!this.d.hair) return; if (!this.d.spend(v === 'shave' ? 40 : 60)) return; w.shell.fade(() => { this.d.hair(v).then(ok => { if (ok) w.say('“There. Now you look like you pay rent.”', 3600); else { this.l.pay(v === 'shave' ? 40 : 60); w.say('The clippers are flat. He gives your money back', 3200); } }); }); }
  calm(s) { this.by = -90; this.warned = 0; this.kind = this.key(s); }
  press() {
    const j = this.job, G = GAME[j.k], w = this.w, hit = ring(j.t, j.v) >= G[2]; j.n++; if (hit) j.hits++; j.t = h1(j.n, j.hits, 521) * .4; j.v = G[1] * (1 + j.n * .09); w.a.hap?.();
    if (j.k === 'crack') { const me = w.walker; w.a.fx?.play?.('crate', .7, { x: me.x - w.origin.x, y: w.a.player.pos.y + 1, z: me.z - w.origin.z }); w.sim.events.emit('hazard', me.x, me.z, { strength: .5, radius: 40, ttl: 8, by: null }); }
    if (j.n < G[0]) return w.say({ hoops: hit ? 'Swish' : 'Off the rim', football: hit ? 'Goal' : 'Over the bar', dance: hit ? 'Yoh!' : 'Two left feet', crack: hit ? 'It gives a little' : 'It slips', wash: hit ? 'Spotless' : 'Streaks', targets: hit ? 'Knocked it down' : 'Just past it', verse: hit ? LINES[(j.n + j.s.s.seed) % LINES.length] : 'You lose the line' }[j.k] + ` · ${j.hits} of ${j.n}`, 1200);
    this.job = null; const pay = j.hits * G[3] + (j.hits === G[0] ? G[4] : 0);
    if (j.k === 'crack') { if (j.hits < 2) return w.say('The bar bends before the lock does', 2800); this.log.done[this.key(j.s)] = 1; const me = w.walker; this.gain(haul(j.s.s.seed, this.log.day, 'crack'), 'took'); w.brawl.report('theft', me.x, me.z, .9, 45, 20); if (h1(j.s.s.seed, this.log.day, 523) > .5) this.l.foesAt({ x: j.s.x + Math.sin(j.s.yaw) * 9, z: j.s.z + Math.cos(j.s.yaw) * 9 }, 1, 'Guards', 'guard', true); this.l.save(); return; }
    if (j.k === 'verse' && j.hits > 3) this.l.mood?.shift(5 + j.hits, 0, 'Said a verse in public');
    if (pay) { this.l.pay(pay); this.l.event = 'game'; } w.say(`${j.hits} of ${G[0]}` + (pay ? ` · R ${pay}` : j.hits > 2 ? ' · not bad' : ' · they have seen worse'), 3200); this.l.save();
  }
  /* people who live here mind being stood over; walking on is always enough */
  update(dt) {
    const w = this.w, me = w.walker, j = this.job; for (const o of [...this.purses]) { o.m.position.set(o.x - w.origin.x, o.y + .01, o.z - w.origin.z); if (o.in && !o.loot && w.home && Math.hypot(o.x - me.x, o.z - me.z) < .8 && Math.abs(o.y - me.y) < 1.4) { this.pocket(o); continue; } if ((o.t -= dt) < 0 || !!w.home !== o.in) { o.m.removeFromParent(); this.purses.splice(this.purses.indexOf(o), 1); } } if (j) { j.t += dt; if (w.driving || w.home || Math.hypot(me.x - j.x, me.z - j.z) > 2.2) { this.job = null; w.say('You walk off', 1600); } }
    if ((this.tick = (this.tick || 0) + dt) < .5) return; const step = this.tick; this.tick = 0; const s = w.driving || w.home || w.play.panel || w.tour?.mode ? null : w.stage?.near(me.x, me.z, 2.4);
    if (s?.q.do !== 'camp' || this.key(s) !== this.kind && this.by < 0) { this.by = this.by < 0 && s?.q.do !== 'camp' ? this.by : Math.max(0, this.by - step * 2); if (!this.by) this.warned = 0; if (s?.q.do !== 'camp') return; }
    this.kind = this.key(s); this.by += step; const p = patience(this.by, s.s.seed); if (p <= this.warned) return; this.warned = p; if (p < 3) return w.say('“' + MOVE[p - 1] + '”', 4600);
    const n = Math.min(60, Math.round(this.d.cash * .1)); this.by = -120; if (n > 0) { this.l.pay(-n); this.l.save(); w.say(`Someone snatches R ${n} out of your pocket and is gone between the tents`, 4600); w.a.hap?.(); }
  }
}
