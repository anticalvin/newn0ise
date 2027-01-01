// Story kit: every block the visual story editor offers, as data. A block is a sentence with slots: "{entity} moves {by}". The editor draws the sentence and turns
// each slot into something you tap. Blocks read and write the plain rule JSON that rules.js runs, so a rule made by hand, by a command or here is the same rule.
//
// slot types: thing (an entity, a tag, the player ...), zone, talk, mission, objective, prefab, text, words (long text), number, offset, angles, choice, answer, name
import { LOOKS } from './looks.js';
import { SOUNDS, EFFECTS, WEATHER, GIVES, EASES } from './storydata.js';
export const TODO = '?';      // a slot nobody has filled in yet: valid to save, does nothing in Play, shown as "Choose"

const thing = (o = {}) => ({ type: 'thing', def: TODO, ...o }), number = (def, o = {}) => ({ type: 'number', def, min: 0, max: 600, step: .5, ...o });
const choice = (options, def) => ({ type: 'choice', options, def }), over = (def = 1) => number(def, { unit: 's', label: 'Time it takes' }), ease = { type: 'choice', options: Object.fromEntries(EASES.map(e => [e, e[0].toUpperCase() + e.slice(1)])), def: 'smooth', label: 'Feel' };
const people = { only: 'people' };

// ---------- When ----------
export const WHEN = [
  { id: 'start', cat: 'Story', icon: 'play', name: 'The story starts', say: 'The story starts', event: 'mission.started', fix: { mission: '$self' } },
  { id: 'enter', cat: 'Player', icon: 'enter', name: 'Player enters an area', say: 'The player enters {zone}', event: 'zone.enter', fix: { actor: 'player' }, slots: { zone: { type: 'zone', def: TODO } } },
  { id: 'leave', cat: 'Player', icon: 'leave', name: 'Player leaves an area', say: 'The player leaves {zone}', event: 'zone.exit', fix: { actor: 'player' }, slots: { zone: { type: 'zone', def: TODO } } },
  { id: 'use', cat: 'Player', icon: 'tap', name: 'Player uses something', say: 'The player uses {entity}', event: 'interaction.used', slots: { entity: thing({ needs: 'use' }) }, hint: 'Anything you choose gets a prompt when the player is near it.' },
  { id: 'collect', cat: 'Player', icon: 'star', name: 'Player collects something', say: 'The player collects {entity}', event: 'pickup.collected', slots: { entity: thing({ needs: 'pickup' }) } },
  { id: 'pick', cat: 'Player', icon: 'hand', name: 'Player picks something up', say: 'The player picks up {entity}', event: 'interaction.picked', slots: { entity: thing() } },
  { id: 'open', cat: 'Player', icon: 'door', name: 'A door opens', say: '{entity} is opened', event: 'interaction.opened', slots: { entity: thing() } },
  { id: 'getin', cat: 'Player', icon: 'car', name: 'Player gets in a car', say: 'The player gets in {entity}', event: 'vehicle.entered', slots: { entity: thing() } },
  { id: 'getout', cat: 'Player', icon: 'car', name: 'Player gets out of a car', say: 'The player gets out of {entity}', event: 'vehicle.exited', slots: { entity: thing() } },
  { id: 'ko', cat: 'Player', icon: 'heart', name: 'Player is knocked out', say: 'The player is knocked out', event: 'player.killed' },
  { id: 'talkto', cat: 'People', icon: 'talk', name: 'Player talks to someone', say: 'The player talks to {entity}', event: 'interaction.talked', slots: { entity: thing({ needs: 'talk' }) } },
  { id: 'answer', cat: 'People', icon: 'talk', name: 'Player gives an answer', say: 'In {talk}, the player answers {answer}', event: 'talk.choice', slots: { talk: { type: 'talk', def: TODO }, answer: { type: 'answer', def: TODO, from: 'talk' } } },
  { id: 'talkend', cat: 'People', icon: 'talk', name: 'A conversation ends', say: '{talk} ends', event: 'talk.end', slots: { talk: { type: 'talk', def: TODO } } },
  { id: 'cutend', cat: 'Story', icon: 'film', name: 'A cutscene ends', say: '{cutscene} ends', event: 'cutscene.end', slots: { cutscene: { type: 'cutscene', def: TODO } } },
  { id: 'beaten', cat: 'People', icon: 'fight', name: 'Someone is beaten', say: '{entity} is beaten', event: 'actor.defeated', slots: { entity: thing(people) } },
  { id: 'arrived', cat: 'People', icon: 'walk', name: 'Someone arrives', say: '{entity} arrives', event: 'actor.arrived', slots: { entity: thing(people) } },
  { id: 'wave', cat: 'People', icon: 'fight', name: 'A wave is cleared', say: 'The wave from {entity} is cleared', event: 'wave.cleared', slots: { entity: thing() } },
  { id: 'broken', cat: 'World', icon: 'burst', name: 'Something breaks', say: '{entity} breaks', event: 'breakable.broken', slots: { entity: thing() } },
  { id: 'died', cat: 'World', icon: 'burst', name: 'Something is destroyed', say: '{entity} is destroyed', event: 'entity.died', slots: { entity: thing({ needs: 'health' }) } },
  { id: 'moved', cat: 'World', icon: 'move', name: 'Something finishes moving', say: '{entity} finishes moving', event: 'object.arrived', slots: { entity: thing() } },
  { id: 'goal', cat: 'World', icon: 'flag', name: 'A goal is reached', say: 'The player reaches {entity}', event: 'goal.reached', slots: { entity: thing() } },
  { id: 'timer', cat: 'Story', icon: 'clock', name: 'A timer runs out', say: 'The timer {timer} runs out', event: 'timer', slots: { timer: { type: 'name', def: 'timer', of: 'timer' } } },
  { id: 'objdone', cat: 'Story', icon: 'check', name: 'An objective is done', say: 'The objective {objective} is done', event: 'mission.objective.done', fix: { mission: '$self' }, slots: { objective: { type: 'objective', def: TODO } } },
  { id: 'won', cat: 'Story', icon: 'trophy', name: 'A story is complete', say: '{mission} is complete', event: 'mission.complete', slots: { mission: { type: 'mission', def: TODO } } },
  { id: 'lost', cat: 'Story', icon: 'flag', name: 'A story is failed', say: '{mission} is failed', event: 'mission.failed', slots: { mission: { type: 'mission', def: TODO } } },
  { id: 'signal', cat: 'Story', icon: 'signal', name: 'A signal arrives', say: 'The signal {event} arrives', custom: true, slots: { event: { type: 'name', def: 'my.signal', of: 'emit' } }, hint: 'For a signal another rule sends, or any event the engine reports.' },
];

// ---------- Only if ----------
export const IF = [
  { id: 'flag', key: 'flag', cat: 'Story', icon: 'note', name: 'Something is remembered', say: '{flag} is remembered', not: '{flag} is not remembered', slots: { flag: { type: 'name', def: 'seen', of: 'set' } } },
  { id: 'count', key: 'count', cat: 'Story', icon: 'count', name: 'A counter has reached', say: '{count} is at least {gte}', not: '{count} is below {gte}', slots: { count: { type: 'name', def: 'found', of: 'add' }, gte: number(3, { step: 1, max: 100000 }) } },
  { id: 'objective', key: 'objective', cat: 'Story', icon: 'check', name: 'An objective is done', say: 'The objective {objective} is done', not: 'The objective {objective} is not done', slots: { objective: { type: 'objective', def: TODO } } },
  { id: 'has', key: 'has', cat: 'Player', icon: 'star', name: 'Player has collected', say: 'The player has {gte} of {has}', not: 'The player has fewer than {gte} of {has}', slots: { has: { type: 'name', def: 'coin', of: 'kind' }, gte: number(1, { step: 1, max: 100000 }) } },
  { id: 'near', key: 'near', cat: 'Player', icon: 'near', name: 'Player is near', say: 'The player is within {within} of {near}', not: 'The player is further than {within} from {near}', slots: { near: thing(), within: number(5, { unit: 'm', min: .5, max: 500 }) } },
  { id: 'health', key: 'health', cat: 'Player', icon: 'heart', name: 'Player health', say: 'The player\'s health is {is} {health}', slots: { is: choice({ below: 'below', above: 'above' }, 'below'), health: number(40, { step: 5, max: 10000 }) } },
  { id: 'alive', key: 'alive', cat: 'People', icon: 'person', name: 'Someone is still standing', say: '{alive} is still standing', not: '{alive} is down', slots: { alive: thing(people) } },
  { id: 'hour', key: 'hour', cat: 'World', icon: 'sun', name: 'Time of day', say: 'It is between {hour} and {until}', not: 'It is not between {hour} and {until}', slots: { hour: number(18, { type: 'hour', max: 24 }), until: number(6, { type: 'hour', max: 24 }) } },
  { id: 'chance', key: 'chance', cat: 'Story', icon: 'dice', name: 'By chance', say: 'With a {chance} chance', slots: { chance: number(.5, { type: 'percent', max: 1, step: .05 }) } },
];

// ---------- Then ----------
export const THEN = [
  { id: 'title', key: 'title', cat: 'Screen', icon: 'title', name: 'Show a title', say: 'Show the title {title}', slots: { title: { type: 'text', def: 'Chapter one' } }, more: { under: { type: 'text', def: '', label: 'Line under it' }, seconds: number(3, { unit: 's', min: .5, label: 'Stays for' }) } },
  { id: 'say', key: 'say', cat: 'Screen', icon: 'note', name: 'Show a message', say: 'Show the message {say}', slots: { say: { type: 'text', def: 'Hello' } } },
  { id: 'fadeout', key: 'fade', cat: 'Screen', icon: 'fade', name: 'Fade out', say: 'Fade to {color} over {over}', fix: { fade: 'out' }, slots: { color: { type: 'colour', def: '#000000' }, over: over() } },
  { id: 'fadein', key: 'fade', cat: 'Screen', icon: 'fade', name: 'Fade in', say: 'Fade back in over {over}', fix: { fade: 'in' }, slots: { over: over() } },
  { id: 'shake', key: 'shake', cat: 'Screen', icon: 'burst', name: 'Shake the camera', say: 'Shake the camera {shake}', slots: { shake: choice({ .15: 'a little', .4: 'hard', .8: 'very hard' }, .4) } },
  { id: 'slow', key: 'slow', cat: 'Screen', icon: 'clock', name: 'Slow motion', say: 'Slow time to {slow} for {seconds}', slots: { slow: number(.3, { type: 'percent', min: .05, max: 1, step: .05 }), seconds: number(2, { unit: 's', min: .2, max: 30 }) } },

  { id: 'talk', key: 'talk', cat: 'People', icon: 'talk', name: 'Start a conversation', say: 'Start {talk}', slots: { talk: { type: 'talk', def: TODO } }, hint: 'The steps after this one wait until it ends.' },
  { id: 'cutscene', key: 'cutscene', cat: 'Screen', icon: 'film', name: 'Play a cutscene', say: 'Play {cutscene}', slots: { cutscene: { type: 'cutscene', def: TODO } }, hint: 'The steps after this one wait until it ends.' },
  { id: 'bubble', key: 'bubble', cat: 'People', icon: 'talk', name: 'Say something out loud', say: '{by} says {bubble}', slots: { by: thing(people), bubble: { type: 'text', def: 'Over here' } } },
  { id: 'walk', key: 'walk', cat: 'People', icon: 'walk', name: 'Walk somewhere', say: '{walk} {run} to {to}', slots: { walk: thing(people), run: choice({ false: 'walks', true: 'runs' }, false), to: thing() } },
  { id: 'face', key: 'face', cat: 'People', icon: 'person', name: 'Turn to look at', say: '{face} looks at {to}', slots: { face: thing(), to: thing({ def: 'player' }) } },
  { id: 'fight', key: 'fight', cat: 'People', icon: 'fight', name: 'Turn hostile', say: '{fight} attacks the player', slots: { fight: thing(people) } },
  { id: 'calm', key: 'calm', cat: 'People', icon: 'person', name: 'Calm down', say: '{calm} calms down', slots: { calm: thing(people) } },

  { id: 'show', key: 'show', cat: 'Objects', icon: 'eye', name: 'Show', say: 'Show {show}', slots: { show: thing() } },
  { id: 'hide', key: 'hide', cat: 'Objects', icon: 'eyeoff', name: 'Hide', say: 'Hide {hide}', slots: { hide: thing() } },
  { id: 'poweron', key: 'power', cat: 'Objects', icon: 'play', name: 'Turn on', say: 'Turn on {power}', slots: { power: thing() }, fix: { on: true }, when: a => a.on === true, hint: 'Starts its movement, particles and sound.' },
  { id: 'poweroff', key: 'power', cat: 'Objects', icon: 'pause', name: 'Turn off', say: 'Turn off {power}', slots: { power: thing() }, fix: { on: false }, when: a => a.on === false, hint: 'Stops its movement, particles and sound.' },
  { id: 'move', key: 'move', cat: 'Objects', icon: 'move', name: 'Move', say: 'Move {move} {by} over {over}', slots: { move: thing(), by: { type: 'offset', def: [0, 3, 0] }, over: over() }, more: { ease }, when: a => !!a.by },
  { id: 'moveto', key: 'move', cat: 'Objects', icon: 'move', name: 'Move to a place', say: 'Move {move} to {to} over {over}', slots: { move: thing(), to: thing(), over: over() }, more: { ease }, when: a => a.to !== undefined },
  { id: 'turn', key: 'turn', cat: 'Objects', icon: 'turn', name: 'Turn', say: 'Turn {turn} {by} over {over}', slots: { turn: thing(), by: { type: 'angles', def: [0, 90, 0] }, over: over() }, more: { ease } },
  { id: 'grow', key: 'grow', cat: 'Objects', icon: 'grow', name: 'Grow or shrink', say: 'Resize {grow} to {size} over {over}', slots: { grow: thing(), size: number(2, { type: 'percent', min: .05, max: 20, step: .1 }), over: over(.5) }, more: { ease } },
  { id: 'back', key: 'back', cat: 'Objects', icon: 'back', name: 'Put back', say: 'Put {back} back over {over}', slots: { back: thing(), over: over() }, more: { ease } },
  { id: 'unlock', key: 'unlock', cat: 'Objects', icon: 'door', name: 'Unlock', say: 'Unlock {unlock}', slots: { unlock: thing() } },
  { id: 'lock', key: 'lock', cat: 'Objects', icon: 'door', name: 'Lock', say: 'Lock {lock}', slots: { lock: thing() }, more: { msg: { type: 'text', def: 'It is locked.', label: 'What the player reads' } } },
  { id: 'spawn', key: 'spawn', cat: 'Objects', icon: 'plus', name: 'Make something appear', say: 'Make {count} {spawn} at {at}', slots: { count: number(1, { step: 1, min: 1, max: 10 }), spawn: { type: 'prefab', def: 'actor.brawler' }, at: thing() } },

  { id: 'sound', key: 'sound', cat: 'Sound and effects', icon: 'sound', name: 'Play a sound', say: 'Play {sound}', slots: { sound: choice(SOUNDS, 'success') }, more: { at: thing({ def: '', label: 'Comes from', empty: 'Everywhere' }), volume: number(1, { type: 'percent', max: 1, step: .1, label: 'Volume' }) } },
  { id: 'effect', key: 'effect', cat: 'Sound and effects', icon: 'burst', name: 'Play an effect', say: 'Play {effect} at {at}', slots: { effect: choice(EFFECTS, 'explosion'), at: thing() }, more: { size: number(1, { min: .2, max: 5, step: .1, label: 'Size' }) } },
  { id: 'time', key: 'time', cat: 'World', icon: 'sun', name: 'Change the time of day', say: 'Make it {time} over {over}', slots: { time: number(20, { type: 'hour', max: 24 }), over: over(4) } },
  { id: 'look', key: 'look', cat: 'World', icon: 'sun', name: 'Change the look', say: 'Change the look to {look} over {over}', slots: { look: choice(Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v.name])), 'horror'), over: over(4) }, hint: 'Light, weather and colour together.' },
  { id: 'weather', key: 'weather', cat: 'World', icon: 'rain', name: 'Change the weather', say: 'Make the weather {weather}', slots: { weather: choice(Object.fromEntries(Object.keys(WEATHER).map(k => [k, k])), 'rain') } },

  { id: 'teleport', key: 'teleport', cat: 'Player', icon: 'enter', name: 'Teleport', say: 'Teleport {teleport} to {to}', slots: { teleport: thing({ def: 'player' }), to: thing() } },
  { id: 'give', key: 'give', cat: 'Player', icon: 'gift', name: 'Give the player', say: 'Give the player {give}', slots: { give: choice(GIVES, 'health') } },
  { id: 'hurt', key: 'hurt', cat: 'Player', icon: 'heart', name: 'Hurt', say: 'Hurt {hurt} by {by}', slots: { hurt: thing({ def: 'player' }), by: number(20, { step: 5, min: 1, max: 10000 }) } },
  { id: 'heal', key: 'heal', cat: 'Player', icon: 'heart', name: 'Heal', say: 'Heal {heal} by {by}', slots: { heal: thing({ def: 'player' }), by: number(40, { step: 5, min: 1, max: 10000 }) } },
  { id: 'respawn', key: 'respawn', cat: 'Player', icon: 'flag', name: 'Set the restart point', say: 'The player restarts at {respawn}', slots: { respawn: thing() } },

  { id: 'objective', key: 'objective', cat: 'Story', icon: 'check', name: 'Give an objective', say: 'New objective: {text}', slots: { text: { type: 'text', def: 'Find the way out' } }, auto: 'objective' },
  { id: 'done', key: 'done', cat: 'Story', icon: 'check', name: 'Tick off an objective', say: 'Tick off {done}', slots: { done: { type: 'objective', def: TODO } } },
  { id: 'complete', key: 'complete', cat: 'Story', icon: 'trophy', name: 'Finish the story', say: 'The story is complete: {complete}', slots: { complete: { type: 'text', def: 'Well done' } } },
  { id: 'fail', key: 'fail', cat: 'Story', icon: 'flag', name: 'Fail the story', say: 'The story is failed: {fail}', slots: { fail: { type: 'text', def: 'Try again' } } },
  { id: 'start', key: 'start', cat: 'Story', icon: 'play', name: 'Start another story', say: 'Start {start}', slots: { start: { type: 'mission', def: TODO } } },
  { id: 'wait', key: 'wait', cat: 'Story', icon: 'clock', name: 'Wait', say: 'Wait {wait}', slots: { wait: number(1, { unit: 's' }) } },
  { id: 'set', key: 'set', cat: 'Story', icon: 'note', name: 'Remember something', say: 'Remember {set}', slots: { set: { type: 'name', def: 'seen', of: 'set' } }, when: a => a.to === undefined || a.to === true },
  { id: 'unset', key: 'set', cat: 'Story', icon: 'note', name: 'Forget something', say: 'Forget {set}', fix: { to: false }, slots: { set: { type: 'name', def: 'seen', of: 'set' } } },
  { id: 'add', key: 'add', cat: 'Story', icon: 'count', name: 'Add to a counter', say: 'Add {by} to {add}', slots: { by: number(1, { step: 1, min: -1000, max: 100000 }), add: { type: 'name', def: 'found', of: 'add' } } },
  { id: 'timer', key: 'timer', cat: 'Story', icon: 'clock', name: 'Start a timer', say: 'Start the timer {timer} for {seconds}', slots: { timer: { type: 'name', def: 'timer', of: 'timer' }, seconds: number(30, { unit: 's', min: .5, max: 3600 }) } },
  { id: 'emit', key: 'emit', cat: 'Story', icon: 'signal', name: 'Send a signal', say: 'Send the signal {emit}', slots: { emit: { type: 'name', def: 'my.signal', of: 'emit' } } },
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const slotsOf = b => ({ ...(b.slots || {}), ...(b.more || {}) });
const defaults = slots => Object.fromEntries(Object.entries(slots || {}).filter(([, s]) => s.def !== '').map(([k, s]) => [k, structuredClone(s.def)]));

// which block a piece of rule JSON is (null: something only the JSON view can show)
export function blockOf(kind, o) {
  if (!o || typeof o !== 'object') return null;
  if (kind === 'when') return WHEN.find(b => b.event && b.event === o.event && (!b.slots || Object.keys(b.slots).every(k => k in o || b.slots[k].type === 'thing')) && Object.keys(o).every(k => k === 'event' || (b.slots && k in b.slots) || (b.fix && k in b.fix))) || (typeof o.event === 'string' ? WHEN.find(b => b.custom) : null);
  if (kind === 'if') { const c = o.not || o, b = IF.find(b => c[b.key] !== undefined); return b && Object.keys(c).every(k => k in b.slots) && !(o.not && !b.not) ? b : null; }
  return THEN.find(b => o[b.key] !== undefined && (!b.fix || Object.entries(b.fix).every(([k, v]) => same(o[k], v))) && (!b.when || b.when(o)) && Object.keys(o).every(k => k === b.key || k in slotsOf(b) || (b.fix && k in b.fix))) || null;
}
// the JSON a new block starts as
export function makeBlock(kind, b, self) {
  const fix = Object.fromEntries(Object.entries(b.fix || {}).map(([k, v]) => [k, v === '$self' ? self : v])), v = { ...fix, ...defaults(b.slots) };
  if (kind === 'when') return b.custom ? v : { event: b.event, ...v };
  if (b.auto === 'objective') return { objective: 'o' + Math.random().toString(36).slice(2, 7), ...v };
  return v;
}
// "{a} moves to {b}" -> ['', {slot:'a'}, ' moves to ', {slot:'b'}]
export const partsOf = text => text.split(/(\{\w+\})/).filter(Boolean).map(p => p[0] === '{' ? { slot: p.slice(1, -1) } : p);
export function unfilled(rules) { let n = 0; const walk = o => { for (const v of Object.values(o || {})) if (v === TODO) n++; else if (v && typeof v === 'object') walk(v); }; rules.forEach(walk); return n; }

// ---------- ready-made rules: each fills a whole rule (or a few), with slots left to choose ----------
export const RECIPES = [
  { id: 'opening', icon: 'title', name: 'Opening scene', about: 'Fade in, show a title and give the first objective', make: self => [{ when: { event: 'mission.started', mission: self }, then: [{ fade: 'out', over: 0 }, { title: 'Chapter one', under: 'The beginning', seconds: 3 }, { wait: 1.5 }, { fade: 'in', over: 2 }, { wait: 1.5 }, { objective: 'first', text: 'Look around' }] }] },
  { id: 'gate', icon: 'door', name: 'Button opens a gate', about: 'Use one thing, and another slides away', make: () => [{ once: true, when: { event: 'interaction.used', entity: TODO }, then: [{ sound: 'door' }, { shake: .15 }, { move: TODO, by: [0, -3, 0], over: 2, ease: 'smooth' }] }] },
  { id: 'collect', icon: 'star', name: 'Find them all', about: 'Count what the player collects and reward the last one', make: self => [{ when: { event: 'mission.started', mission: self }, then: [{ objective: 'collect', text: 'Find all three' }] }, { when: { event: 'pickup.collected', entity: TODO }, then: [{ add: 'found', by: 1 }, { sound: 'pickup' }, { emit: 'found.one' }] }, { once: true, when: { event: 'found.one' }, if: [{ count: 'found', gte: 3 }], then: [{ done: 'collect' }, { sound: 'success' }, { say: 'You found them all' }] }] },
  { id: 'ambush', icon: 'fight', name: 'Ambush', about: 'Enemies appear when the player walks in', make: () => [{ once: true, when: { event: 'zone.enter', zone: TODO, actor: 'player' }, then: [{ sound: 'alarm' }, { shake: .4 }, { spawn: 'actor.brawler', count: 3, at: TODO }, { say: 'It is a trap' }] }] },
  { id: 'betray', icon: 'talk', name: 'Choice with consequences', about: 'One answer makes a friend, the other a fight', make: () => [{ once: true, when: { event: 'talk.choice', talk: TODO, answer: TODO }, then: [{ give: 'health' }, { set: 'friends' }] }, { once: true, when: { event: 'talk.choice', talk: TODO, answer: TODO }, then: [{ bubble: 'You will regret that', by: TODO }, { wait: 1 }, { fight: TODO }] }] },
  { id: 'escape', icon: 'clock', name: 'Race against time', about: 'A countdown, and a place to reach before it ends', make: self => [{ when: { event: 'mission.started', mission: self }, then: [{ objective: 'escape', text: 'Get out before it collapses' }, { timer: 'collapse', seconds: 60 }] }, { when: { event: 'zone.enter', zone: TODO, actor: 'player' }, then: [{ done: 'escape' }, { complete: 'You made it' }] }, { when: { event: 'timer', timer: 'collapse' }, then: [{ shake: .8 }, { sound: 'rumble' }, { fail: 'Too late' }] }] },
  { id: 'nightfall', icon: 'rain', name: 'The mood turns', about: 'Night falls and the rain starts', make: () => [{ once: true, when: { event: 'zone.enter', zone: TODO, actor: 'player' }, then: [{ time: 21, over: 6 }, { weather: 'storm' }, { sound: 'rumble' }] }] },
  { id: 'ending', icon: 'trophy', name: 'The end', about: 'Slow motion, a fade and the last title', make: () => [{ once: true, when: { event: 'zone.enter', zone: TODO, actor: 'player' }, then: [{ slow: .3, seconds: 2 }, { fade: 'out', over: 2 }, { wait: 2.5 }, { title: 'The end', under: 'Thank you for playing', seconds: 5 }, { complete: 'The end' }] }] },
];
