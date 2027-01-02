// Everybody has somebody at home, a job, a way of being and things they need. The people of the simulation already walk, work, cross and run; this gives each of them a life you can see and take part in:
// who they are, how hungry, tired, bored or lonely they are right now, what they think about it, who they stop to talk to (an active topic over their heads), and what they make of you, remembered between visits.
// who(), needs(), wants() and lands() are pure (tools/minds-test.mjs). Nobody's nature, job or luck is taken from how they look or where they stand: it comes from their own number.
import * as THREE from 'three';
import { meet } from './habits.js';
import { activeConversation, calmTalk, chooseLabels, KEEP_DISTANCE, LABEL_LIMIT } from './conversation-label.js';
const frac = v => v - Math.floor(v), r = (a, k) => frac(Math.sin((a.seed % 99991) * .0137 + k * 78.233) * 43758.5453), pick = (l, v) => l[Math.floor(v * l.length) % l.length], cap = v => Math.max(0, Math.min(100, v));
const JOBS = ['nurse', 'welder', 'barista', 'teacher', 'taxi driver', 'sound engineer', 'bookkeeper', 'hairdresser', 'security guard', 'chef', 'law student', 'plumber', 'call centre agent', 'florist', 'web developer', 'electrician', 'librarian', 'house painter', 'physio', 'baker', 'mechanic', 'tour guide', 'paramedic', 'tailor'];
const TRAITS = ['foodie', 'night owl', 'early bird', 'joker', 'worrier', 'romantic', 'neat', 'loud', 'dreamer', 'bookworm', 'soccer mad', 'braai master', 'gossip', 'gym regular', 'plant person', 'music head'];
const LOVES = ['Amapiano, very loud', 'her tomatoes', 'old Peugeots', 'crosswords', 'the sea before six', 'her brother’s band', 'rugby, and shouting at it', 'his ouma’s curry', 'thunderstorms', 'dominoes', 'a dog called Meneer', 'second-hand books', 'choir on Thursdays', 'long lunches'];
const WISH = ['open a small place with six tables', 'finish the wall', 'learn to swim properly', 'get the car through its test', 'move closer to the sea', 'sleep. Just sleep', 'sing in front of people once', 'be left alone for one Sunday', 'buy my mother a stove', 'see snow'];
export const who = a => ({ job: pick(JOBS, r(a, 1)), age: 21 + Math.floor(r(a, 2) ** 1.3 * 48), traits: [pick(TRAITS, r(a, 3)), pick(TRAITS, frac(r(a, 3) + .13 + r(a, 4) * .7))], loves: pick(LOVES, r(a, 5)).replace(/^her |^his /, 'my '), wish: pick(WISH, r(a, 6)) });
/* four needs, 0 empty to 100 full, at an hour of the day. m: what has happened to them lately { food, energy, fun, social } */
export function needs(a, hour, m = {}) {
  const w = who(a), owl = w.traits.includes('night owl'), lark = w.traits.includes('early bird'), meal = Math.min(...[7.5, 13, 19].map(t => { const d = (hour - t - r(a, 7) * 1.6 + 24) % 24; return d; })), up = (hour - (owl ? 9 : lark ? 5 : 6.8) + 24) % 24;
  return { food: cap(98 - meal * (w.traits.includes('foodie') ? 17 : 12.5) + (m.food || 0)), energy: cap(104 - up * (owl ? 4 : 5.6) + (r(a, 8) - .5) * 22 + (m.energy || 0)), fun: cap(34 + r(a, 9) * 56 - (hour > 9 && hour < 17 ? 16 : 0) + (m.fun || 0)), social: cap(26 + r(a, 10) * 66 + (m.social || 0)) };
}
/* what they want most, or nothing when life is good */
export function wants(n) { const [k, v] = Object.entries(n).sort((p, q) => p[1] - q[1])[0]; return v < 42 ? k : null; }
export const feels = n => { const s = (n.food + n.energy + n.fun + n.social) / 4; return s > 72 ? 'happy' : s > 52 ? 'fine' : s > 36 ? 'flat' : 'low'; };
/* how a thing you do lands: change in what they make of you. rel: -100..100 */
export function lands(what, a, n, rel) { const w = who(a), t = w.traits, tired = n.energy < 30; if (what === 'joke') { const ok = r(a, 40 + Math.floor(n.fun)) > (t.includes('worrier') ? .6 : t.includes('joker') ? .12 : .34) - rel / 400; return ok ? { rel: 9, fun: 22, say: 'laugh' } : { rel: tired ? -7 : -3, fun: -3, say: 'groan' }; } if (what === 'about') return { rel: rel < -20 ? -2 : 6, social: 26, say: rel < -20 ? 'cold' : 'story' }; if (what === 'gift') return { rel: 14, food: 30, say: 'gift' }; return { rel: 0 }; }
const JOKES = ['“Why did the pothole apply for a job? It wanted to be filled.”', '“My electricity and my ex have a schedule. Neither keeps to it.”', '“I told my GPS ‘just now’. It has been recalculating since Tuesday.”', '“A guinea fowl walks into a braai. That is it. That is the whole mistake.”', '“My car has two speeds: robot and prayer.”'];
const SAID = { laugh: ['Ha! No. Stop. Tell it again.', 'Yoh! I am stealing that one.', 'That is terrible. I love it.'], groan: ['…I will pretend you did not say that.', 'My father tells that one. Better.', 'Mm. Okay.'], cold: ['Why do you want to know?', 'I do not tell my life to people like you.'], gift: ['For me? You are a good person, hey.', 'I was so hungry I was reading menus. Thank you.', 'No, man. Really? Thank you.'], friend: ['Take my number. I mean it. Call me.', 'You are my people now. You know that?'] };
// Compact, monochrome topic symbols. The actual topic remains metadata;
// one persistent material per topic, never a flashing word or emoji sequence.
const REACTIONS = { laugh: 'Amused', heart: 'Appreciative', angry: 'Upset' };
const ICONS = Object.freeze({
  Music:'M10 25V6L25 3V22M10 6L25 3M10 25C10 30 2 30 2 25S10 20 10 25M25 22C25 27 17 27 17 22S25 17 25 22',
  Football:'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M16 10L22 14L20 21H12L10 14ZM16 10V2M22 14L29 10M20 21L25 27M12 21L7 27M10 14L3 10',
  Weather:'M16 1V5M5 5L8 8M1 16H5M23 5L26 2M27 16H31M8 16A8 8 0 1 1 21 21M5 29H26Q31 29 29 24Q28 20 23 21Q22 15 17 15Q10 15 9 21Q1 21 3 29Z',
  Home:'M2 14L16 2L30 14M6 12V30H26V12M12 30V20H20V30',
  Money:'M4 6H28V26H4ZM12 16A4 4 0 1 0 20 16A4 4 0 1 0 12 16M7 9L9 11M25 9L23 11M7 23L9 21M25 23L23 21',
  Jokes:'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M9 12L11 10L13 12M19 12L21 10L23 12M8 19Q16 29 24 19',
  Cars:'M3 18L7 8H25L29 18V25H3ZM3 18H29M8 25V29M24 25V29M8 21H11M21 21H24',
  Books:'M16 8Q9 3 2 6V26Q9 23 16 29Q23 23 30 26V6Q23 3 16 8V29',
  Food:'M6 2V13Q6 17 11 17V30M11 2V17M16 2V13Q16 17 11 17M25 2Q20 7 20 17H25V30ZM25 2V17',
  Relationships:'M16 29L4 17Q-2 8 5 4Q12 0 16 8Q20 0 27 4Q34 8 28 17Z',
  Amused:'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M9 12L11 10L13 12M19 12L21 10L23 12M8 19Q16 29 24 19',
  Appreciative:'M16 29L4 17Q-2 8 5 4Q12 0 16 8Q20 0 27 4Q34 8 28 17Z',
  Upset:'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M8 10L13 14M24 10L19 14M8 24Q16 14 24 24'
});
const materials = new Map();
export function labelMaterial(topic) {
  if (materials.has(topic)) return materials.get(topic);
  const c = document.createElement('canvas'); c.width = 136; c.height = 112;
  const g = c.getContext('2d'); g.fillStyle = '#171719'; g.strokeStyle = '#48484a'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(3, 3, c.width-6, c.height-6, 49); g.fill(); g.stroke();
  g.save();g.translate(c.width/2-32,c.height/2-32);g.scale(2,2);g.strokeStyle='#fff';g.lineWidth=2;g.lineCap='round';g.lineJoin='round';
  g.stroke(new Path2D(ICONS[topic]||'M3 7H29V23H17L10 29V23H3Z M9 15H10 M16 15H17 M23 15H24'));g.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map, transparent: true, alphaTest: .025, depthWrite: false, depthTest: true, toneMapped: false, fog: false });
  mat.userData.aspect = c.width / c.height; mat.userData.topic = topic; mat.userData.symbol = true; materials.set(topic, mat);
  return mat;
}
const labelHidden = w => w.home || w.god || w.tour?.mode || w.driving && Math.abs(w.car.speed) > 9 || w.launch?.root.visible || w.play?.panel || w.shell?.paused;
const HEAD = new THREE.Vector3();
function visibleHead(a, w) {
  const rig = a.rig;
  if (rig && !rig.plain && rig.root?.visible && rig.character?.limb) {
    const bone = rig.character.model?.boneOf?.('head');
    if (bone) bone.getWorldPosition(HEAD); else rig.character.limb('head', HEAD);
    return [HEAD.x + w.origin.x, HEAD.y + .42 * (rig.scale || 1) + .36 * (a.brolly || 0), HEAD.z + w.origin.z];
  }
  // Instanced actors expose this frame's actual display coordinate, including
  // interpolation, road/deck height and origin rebase, not a stale sim pose.
  if (a.drawn === w.sim.frame && Number.isFinite(a.dx) && Number.isFinite(a.dy) && Number.isFinite(a.dz)) return [a.dx, a.dy + 2.08 + .36 * (a.brolly || 0), a.dz];
  return null;
}
const CSS = `#za-shell .z-folk .z-who{display:grid;gap:7px;justify-items:center}#za-shell .z-folk .z-who span{font:500 12.5px/1.3 var(--f-ui,system-ui);opacity:.8}#za-shell .z-folk .z-needs{display:grid!important;grid-template-columns:repeat(5,1fr);gap:9px!important;width:100%}#za-shell .z-folk .z-needs i{display:grid;gap:4px;font:600 10.5px/1 var(--f-ui,system-ui);font-style:normal;opacity:.92}#za-shell .z-folk .z-needs u{display:block;height:5px;border-radius:9px;background:#ffffff26;overflow:hidden}#za-shell .z-folk .z-needs u::before{content:"";display:block;height:100%;width:var(--v);border-radius:9px;background:var(--c)}`;
const tone = v => v > 60 ? '#7ddb9a' : v > 35 ? '#ffc861' : '#ff7f6e';
export class Minds {
  constructor(w) { this.w = w; this.mem = new Map(); this.pool = []; this.visible = new Map(); this.t = 0; this.talks = 0; this.stats = { met: 0, friends: 0, jokes: 0 }; this.g = new THREE.Group(); this.g.name = 'thoughts'; w.group.add(this.g); }
  /* what you are to each other is kept with the save */
  get book() { return this.w.life.data.me.people ||= {}; }
  rel(a) { return this.book[a.id]?.[0] || 0; }
  of(a) { let m = this.mem.get(a.id); if (!m) { this.mem.set(a.id, m = {}); if (this.mem.size > 500) this.mem.delete(this.mem.keys().next().value); } return m; }
  needs(a) { return needs(a, this.w.a.env.p.time, this.of(a)); }
  change(a, d) { const m = this.of(a), b = this.book; for (const k of ['food', 'energy', 'fun', 'social']) if (d[k]) m[k] = Math.max(-60, Math.min(80, (m[k] || 0) + d[k])); if (!d.rel) return; const was = this.rel(a), now = Math.max(-100, Math.min(100, was + d.rel)); b[a.id] = [now, this.w.folk.name(a), who(a).job]; const K = Object.keys(b); if (K.length > 90) { const low = K.sort((p, q) => Math.abs(b[p][0]) - Math.abs(b[q][0]))[0]; delete b[low]; } if (was < 50 && now >= 50) { this.stats.friends++; this.w.life.event = 'folk:friend'; this.w.shell?.card?.(this.w.folk.name(a), 'You made a friend · ' + who(a).job, true); this.w.life.mood?.shift?.(6, 0); return 'friend'; } return null; }
  /* what the talk panel shows about them */
  card(a) { if (!this.styled) { this.styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); } const w = who(a), n = this.needs(a), R = this.rel(a), bar = (t, v, c = tone(v)) => `<i>${t}<u style="--v:${Math.round(v)}%;--c:${c}"></u></i>`; return `<div class="z-who"><span>${w.age}, ${w.job} · ${w.traits.join(', ')} · ${{ happy: 'having a good day', fine: 'doing fine', flat: 'a bit flat', low: 'having a hard day' }[feels(n)]}</span><div class="z-needs">${bar('Food', n.food)}${bar('Energy', n.energy)}${bar('Fun', n.fun)}${bar('Company', n.social)}${bar(R >= 50 ? 'Friend' : R < -20 ? 'Dislikes you' : 'You two', (R + 100) / 2, R < -20 ? '#ff7f6e' : '#ff8fb8')}</div></div>`; }
  /* the three new things to do. Gives what they say */
  do(what, O) {
    const a = O.a, n = this.needs(a), w = who(a), R = this.rel(a); if (what === 'gift') { if ((this.w.life.daily.cash || 0) < 30) return 'You check your pockets. Nothing in there but a slip.'; this.w.life.pay(-30); } const d = lands(what, a, n, R); O.k = (O.k || 0) + 1; if (O.k > 3 && what !== 'gift') d.rel = Math.min(1, d.rel); if (what === 'joke') { this.stats.jokes++; this.w.say(pick(JOKES, r(a, 50 + O.k)), 2600); } this.think(a, d.rel > 0 ? what === 'joke' ? 'laugh' : 'heart' : 'angry', 3); const f = this.change(a, d); this.w.life.save?.(); if (f) return pick(SAID.friend, r(a, 60)); if (d.say === 'story') return O.k % 2 ? `I am a ${w.job}. What keeps me going is ${w.loves}.` : `One day I want to ${w.wish}.`; return pick(SAID[d.say], r(a, 61 + O.k));
  }
  think(a, k, s = 4) { this.of(a).show = [k, this.w.sim.time + s]; }
  update(dt) {
    const w = this.w, me = w.walker, T = w.sim.time; if (labelHidden(w)) return;
    if ((this.t -= dt) < 0) { this.t = .5; const l = []; for (const a of w.sim.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near' || a.dead || a.gone || a.inside > T) continue; const d = Math.hypot(a.x - me.x, a.z - me.z); if (d < 24) l.push([d, a]); } l.sort((p, q) => p[0] - q[0]); this.near = l.slice(0, 14).map(q => q[1]);
      /* the lonely one looks for company, the same way two friends meet (habits.js) */
      if (T > (this.next || 0)) { const free = this.near.filter(a => !(a.still || a.trip || a.buddy || a.leg || a.rig?.foe || a.panic > T || a.down > T || a.gawk > T || a.busyTill > T) && Math.hypot(a.x - me.x, a.z - me.z) > 3); for (const a of free) { if (this.needs(a).social > 55) continue; const b = free.find(q => q !== a && Math.hypot(q.x - a.x, q.z - a.z) < 9 && Math.hypot(q.x - a.x, q.z - a.z) > 1.4); if (!b || !w.graph.clearOfRoads((a.x + b.x) / 2, (a.z + b.z) / 2, .5)) continue; meet(a, b, T, 9 + r(a, 12) * 9); this.change(a, { social: 30 }); this.change(b, { social: 24 }); this.talks++; this.next = T + 7; break; } } }
  }
  /* Called after this frame's sim and rig rendering, so the actual two bodies
     determine the anchor. A conversation receives one shared label. */
  render() {
    const w = this.w, { actors, time: T } = w.sim, me = w.walker, hide = labelHidden(w);
    this.g.position.set(-w.origin.x, 0, -w.origin.z); this.g.visible = !hide;
    if (hide) { this.clearLabels(); return; }
    const candidates = new Map(), list = new Set(this.near || []);
    // Retain any displayed pair while still nearby, even if the capped near
    // scan has a new entrant, and validate the same live actor objects.
    for (const item of this.visible.values()) { list.add(item.a); if (item.b) list.add(item.b); }
    const add = (item, a, b = null) => {
      if (candidates.has(item.key)) return;
      const A = visibleHead(a, w), B = b ? visibleHead(b, w) : A;
      if (!A || !B) return;
      const x = (A[0]+B[0])*.5, z = (A[2]+B[2])*.5, y = Math.max(A[1], B[1])+.1;
      const distance = Math.hypot(x-me.x, z-me.z); if (distance > KEEP_DISTANCE) return;
      candidates.set(item.key, { ...item, a, b, x,y,z,distance });
    };
    for (const a of list) {
      const talk = activeConversation(a,T,actors);
      if (talk) add(talk, talk.a, talk.b);
      // A timed explicit reaction belongs only to the live player dialogue;
      // idle hunger/thought icons are not invented conversation.
      const reaction = this.mem.get(a.id)?.show, O = w.folk?.on;
      if (O?.a === a && O.until > T && actors.get(a.id) === a && calmTalk(a,T) && reaction?.[1] > T && REACTIONS[reaction[0]]) {
        add({ key: 'reaction:'+a.id, topic: REACTIONS[reaction[0]] }, a);
      }
    }
    // Replace by key only when the actual live topic/participants changed.
    const selected = chooseLabels(this.visible.keys(), [...candidates.values()]), keep = new Set(selected.map(p=>p.key));
    for (const [key, item] of this.visible) if (!keep.has(key)) { item.sprite.visible = false; this.visible.delete(key); }
    const used = new Set([...this.visible.values()].map(p=>p.sprite));
    const cam = w.a.camera, height = Math.max(240, w.a.renderer?.domElement.clientHeight || 720), fov = (cam?.fov || 60) * Math.PI / 180;
    for (const item of selected) {
      let sprite = this.visible.get(item.key)?.sprite;
      if (!sprite) {
        sprite = this.pool.find(s=>!used.has(s));
        if (!sprite && this.pool.length < LABEL_LIMIT) { sprite = new THREE.Sprite(labelMaterial(item.topic)); sprite.center.set(.5,0); this.pool.push(sprite); this.g.add(sprite); }
      }
      if (!sprite) continue;
      used.add(sprite); const topic = item.topic;
      if (sprite.material?.userData.topic !== topic) sprite.material = labelMaterial(topic);
      sprite.position.set(item.x,item.y,item.z);
      const distance = cam?.position ? Math.hypot(item.x-w.origin.x-cam.position.x,item.y-cam.position.y,item.z-w.origin.z-cam.position.z) : item.distance+2;
      // Approximately 27 CSS pixels at the anchor, with a bounded world
      // height so a near label never covers someone's face.
      const h = Math.max(.15, Math.min(.85, 2*Math.tan(fov/2)*distance*27/height));
      sprite.scale.set(h * sprite.material.userData.aspect, h, 1);
      sprite.visible = true; this.visible.set(item.key,{...item,sprite});
    }
  }
  clearLabels() { for (const s of this.pool) s.visible = false; this.visible.clear(); }
}
