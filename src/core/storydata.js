// Story data: the wider conditions and actions a mission rule may use, and the format of a conversation. Pure data checks, no scene and no DOM,
// so the same file answers for rules.check, the prefab validators, the visual editor and node tests. storyworld.js runs what is described here.
//
// References in an action: an entity id, "tag:name", "player", "it" (the thing the event is about) or "who" (the person the event is about).
import { LOOKS } from './looks.js';
const num = v => typeof v === 'number' && Number.isFinite(v);
const str = v => typeof v === 'string' && v.length > 0;
const vec = v => Array.isArray(v) && v.length === 3 && v.every(num);
const ref = (a, k) => str(a[k]) ? null : `${k} needs the name of something in the scene`;
const over = a => a.over === undefined || (num(a.over) && a.over >= 0 && a.over <= 600) ? null : 'over must be 0 to 600 seconds';

export const EASES = ['smooth', 'steady', 'slow start', 'slow end', 'bounce', 'snap'];
export const SOUNDS = { pickup: 'Collect', click: 'Click', bell: 'Bell', success: 'Success', fail: 'Fail', door: 'Heavy door', rumble: 'Rumble', alarm: 'Alarm', whoosh: 'Whoosh', thud: 'Thud', crash: 'Crash', glass: 'Glass', splash: 'Splash', horn: 'Horn', shot: 'Gunshot', magic: 'Chime' };
export const EFFECTS = { sparks: 'Sparks', dust: 'Dust', ring: 'Ring', explosion: 'Explosion', confetti: 'Confetti' };
export const WEATHER = { clear: 0, drizzle: .3, rain: .65, storm: 1 };
export const GIVES = { health: 'Health', ammo: 'Ammo', pistol: 'Pistol', rifle: 'Rifle', shotgun: 'Shotgun', revolver: 'Magnum', smg: 'SMG', repeater: 'Repeater' };

// condition key -> check(c) returning a problem in plain words, or null
export const MORE_COND = {
  near: c => ref(c, 'near') || (num(c.within) && c.within > 0 ? null : 'near needs "within", a distance in metres'),
  has: c => str(c.has) ? null : 'has needs the kind of thing collected',
  chance: c => num(c.chance) && c.chance >= 0 && c.chance <= 1 ? null : 'chance must be 0 to 1',
  hour: c => num(c.hour) && num(c.until) ? null : 'hour needs "hour" and "until", 0 to 24',
  health: c => num(c.health) && ['below', 'above'].includes(c.is || 'below') ? null : 'health needs a number and "below" or "above"',
  alive: c => ref(c, 'alive'),
};

export const MORE_ACT = {
  wait: a => num(a.wait) && a.wait >= 0 && a.wait <= 600 ? null : 'wait must be 0 to 600 seconds',
  show: a => ref(a, 'show'), hide: a => ref(a, 'hide'),
  move: a => ref(a, 'move') || (vec(a.by) || str(a.to) ? null : 'move needs "by":[x,y,z] metres or "to", the thing to move to') || over(a),
  turn: a => ref(a, 'turn') || (vec(a.by) ? null : 'turn needs "by":[x,y,z] degrees') || over(a),
  grow: a => ref(a, 'grow') || (num(a.size) && a.size > 0 && a.size <= 100 ? null : 'grow needs "size", 1 is the authored size') || over(a),
  back: a => ref(a, 'back') || over(a),
  walk: a => ref(a, 'walk') || ref(a, 'to'),
  face: a => ref(a, 'face') || ref(a, 'to'),
  fight: a => ref(a, 'fight'), calm: a => ref(a, 'calm'),
  sound: a => SOUNDS[a.sound] ? null : `unknown sound "${a.sound}"; use one of ${Object.keys(SOUNDS).join(', ')}`,
  effect: a => EFFECTS[a.effect] ? ref(a, 'at') : `unknown effect "${a.effect}"; use one of ${Object.keys(EFFECTS).join(', ')}`,
  teleport: a => ref(a, 'teleport') || ref(a, 'to'),
  spawn: a => str(a.spawn) ? ref(a, 'at') : 'spawn needs the kind of thing to make',
  hurt: a => ref(a, 'hurt') || (num(a.by) && a.by > 0 ? null : 'hurt needs "by", how much'),
  heal: a => ref(a, 'heal') || (num(a.by) && a.by > 0 ? null : 'heal needs "by", how much'),
  give: a => GIVES[a.give] ? null : `cannot give "${a.give}"; use one of ${Object.keys(GIVES).join(', ')}`,
  time: a => num(a.time) && a.time >= 0 && a.time <= 24 ? over(a) : 'time must be 0 to 24 hours',
  weather: a => a.weather in WEATHER ? null : `unknown weather "${a.weather}"; use one of ${Object.keys(WEATHER).join(', ')}`,
  look: a => LOOKS[a.look] ? over(a) : `unknown look "${a.look}"; use one of ${Object.keys(LOOKS).join(', ')}`,
  shake: a => num(a.shake) && a.shake > 0 && a.shake <= 1 ? null : 'shake must be between 0 and 1',
  slow: a => num(a.slow) && a.slow >= .05 && a.slow <= 1 && num(a.seconds) && a.seconds > 0 ? null : 'slow needs a speed from 0.05 to 1 and "seconds"',
  title: a => str(a.title) ? null : 'title needs some text',
  fade: a => ['out', 'in'].includes(a.fade) ? over(a) : 'fade must be "out" or "in"',
  talk: a => ref(a, 'talk'), bubble: a => str(a.bubble) ? ref(a, 'by') : 'bubble needs some text',
  cutscene: a => ref(a, 'cutscene'),
  power: a => ref(a, 'power') || (typeof a.on === 'boolean' ? null : 'power needs "on", true or false'),
  start: a => ref(a, 'start'),
  respawn: a => ref(a, 'respawn'),
};
// these hold up the actions after them until they are over
export const HOLDS = new Set(['talk', 'cutscene']);

// ---------- conversations ----------
// {lines:[{id, who?, text, to?, choices?:[{text, to?, say?}]}]}. A line goes to the next one in the list unless `to` names another; `to:"end"` stops.
export const TALK_LIMITS = { lines: 200, choices: 6, text: 600 };
export function parseTalk(text) {
  let v; try { v = typeof text === 'string' ? JSON.parse(text || '[]') : text; } catch (e) { throw new Error('the conversation is not valid JSON: ' + e.message); }
  return v;
}
export function checkTalk(lines) {
  const out = []; if (!Array.isArray(lines)) return ['lines must be a list: [{"id":"a","who":"Mara","text":"Hello"}]'];
  if (lines.length > TALK_LIMITS.lines) out.push(`a conversation holds at most ${TALK_LIMITS.lines} lines`);
  const ids = new Set(); lines.forEach((l, i) => {
    if (!l || typeof l !== 'object') return out.push(`line ${i + 1}: must be an object`);
    if (!/^[\w-]{1,24}$/.test(l.id || '')) out.push(`line ${i + 1}: needs an id of letters, digits, - or _`); else if (ids.has(l.id)) out.push(`line ${i + 1}: the id "${l.id}" is used twice`); ids.add(l.id);
    if (typeof l.text !== 'string' || l.text.length > TALK_LIMITS.text) out.push(`line ${i + 1}: text must be at most ${TALK_LIMITS.text} characters`);
    if (l.who !== undefined && (typeof l.who !== 'string' || l.who.length > 40)) out.push(`line ${i + 1}: the speaker's name is too long`);
    if (l.choices !== undefined) { if (!Array.isArray(l.choices) || l.choices.length > TALK_LIMITS.choices) out.push(`line ${i + 1}: up to ${TALK_LIMITS.choices} answers`); else l.choices.forEach((c, j) => { if (!c || typeof c.text !== 'string' || !c.text || c.text.length > 120) out.push(`line ${i + 1}, answer ${j + 1}: needs text of at most 120 characters`); }); }
  });
  const go = (to, where) => { if (to !== undefined && to !== 'end' && !ids.has(to)) out.push(`${where}: goes to "${to}", which does not exist`); };
  lines.forEach((l, i) => { if (!l) return; go(l.to, `line ${i + 1}`); if (Array.isArray(l.choices)) l.choices.forEach((c, j) => c && go(c.to, `line ${i + 1}, answer ${j + 1}`)); });
  return out;
}
// where a conversation goes from line `id` (after answer `choice`, or none): the next line, or null at the end
export function nextLine(lines, id, choice) {
  const i = lines.findIndex(l => l.id === id); if (i < 0) return null; const l = lines[i], to = choice != null && l.choices && l.choices[choice] && l.choices[choice].to !== undefined ? l.choices[choice].to : l.to;
  if (to === 'end') return null; return to ? lines.find(x => x.id === to) || null : lines[i + 1] || null;
}

// easing by name; 0..1 -> 0..1 (bounce and snap may pass 1 on the way)
export function ease(name, t) {
  t = Math.min(1, Math.max(0, t));
  switch (name) {
    case 'steady': return t;
    case 'slow start': return t * t * t;
    case 'slow end': return 1 - (1 - t) ** 3;
    case 'bounce': { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
    case 'snap': { const c = 1.70158, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }
    default: return t * t * (3 - 2 * t);
  }
}
