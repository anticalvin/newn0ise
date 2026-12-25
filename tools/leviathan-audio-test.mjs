// LEVIATHAN audio mapping (pure numbers; no Web Audio). Proves the rules the city audio follows.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { engineHz, voiceGain, assignVoices, ambience, indoorFilter, gearRpm } from '../src/core/city/audiomap.js';

test('engines differ by class and rise with speed; Doppler drops pitch when a car moves away', () => {
  assert.ok(engineHz('truck', 0) < engineHz('sedan', 0) && engineHz('sedan', 0) < engineHz('sports', 0), 'idle pitch ordering');
  assert.ok(engineHz('sedan', 20) > engineHz('sedan', 5));
  const still = engineHz('sedan', 15, 0), away = engineHz('sedan', 15, 25), toward = engineHz('sedan', 15, -25);
  assert.ok(away < still && still < toward); assert.ok(Math.abs(away / still - 343 / 368) < 1e-9);
});
test('voice level falls with distance, is silent beyond range, and trucks are louder than sedans', () => {
  const g = d => voiceGain('sedan', 12, d); assert.ok(g(5) > g(20) && g(20) > g(60) && g(60) > 0 && voiceGain('sedan', 12, 95) === 0 && voiceGain('sedan', 12, 200) === 0);
  assert.ok(voiceGain('truck', 12, 20) > voiceGain('sedan', 12, 20)); assert.ok(voiceGain('sedan', 15, 20) > voiceGain('sedan', 0, 20), 'idling is quieter than moving');
});
test('voice assignment takes the nearest cars, ignores the out of range, and keeps a car that already has a voice', () => {
  const cars = Array.from({ length: 20 }, (_, i) => ({ id: 'c' + i, d: 10 + i * 5 })); const p = assignVoices(cars, new Map(), 8);
  assert.deepEqual(p, ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);
  const q = assignVoices(cars, new Map([['c9', 1]]), 8); assert.ok(q.includes('c9') && q.length === 8, 'a held voice survives a slightly nearer newcomer');
  assert.equal(assignVoices([{ id: 'far', d: 120 }], new Map(), 8).length, 0);
});
test('ambience follows the hour: birds by day, crickets by night, more traffic in rush hour than at 3am', () => {
  const day = ambience(13, 80, 0.3), night = ambience(2, 80, 0.3), rush = ambience(17.5, 100, 0.3), dead = ambience(3, 100, 0.3);
  assert.ok(day.birds > night.birds && night.crickets > day.crickets && rush.traffic > dead.traffic);
  assert.ok(ambience(12, 0, 0.3).traffic === 0, 'no cars, no traffic wash'); assert.ok(ambience(12, 50, 0.9).wind > ambience(12, 50, 0.1).wind);
});
test('indoor transition lowers the cutoff and level smoothly and monotonically', () => {
  let prev = indoorFilter(0); assert.equal(Math.round(prev.cutoff), 20000);
  for (let i = 1; i <= 10; i++) { const f = indoorFilter(i / 10); assert.ok(f.cutoff < prev.cutoff && f.gain < prev.gain); prev = f; } assert.ok(prev.cutoff <= 900 + 1);
});
test('automatic gearbox: rpm rises through each gear then drops on the shift; faster means higher gear', () => {
  const a = gearRpm(8, 36), b = gearRpm(13.9, 36), c = gearRpm(30, 36); assert.ok(a.gear < c.gear && a.rpm <= 1 && c.rpm <= 1 && a.rpm >= 0.18);
  let drops = 0, last = 0; for (let v = 0; v < 36; v += 0.5) { const r = gearRpm(v, 36); if (r.rpm < last - 0.2) drops++; last = r.rpm; } assert.ok(drops >= 3, 'shifts drop the rpm ' + drops); void b;
});

test('insect bed is silent by day and only fades in close to dusk', () => {
  for (let h = 7; h <= 17; h++) assert.equal(ambience(h, 30, 0.2).crickets, 0, 'daytime hour ' + h);
  assert.equal(ambience(0, 30, 0.2).crickets, 0.4);
  assert.ok(ambience(18, 30, 0.2).crickets > ambience(17.5, 30, 0.2).crickets);
});

test('actual CityAudio insect graph uses bounded noise modulation upstream of its independent zero gain', async () => {
  const { CityAudio } = await import('../src/core/cityaudio.js');
  const nodes = [], param = (owner, name) => ({ owner, name, value: 0 });
  function make(kind) {
    const n = { kind, connections: [], connect(to) { this.connections.push(to); }, disconnect() { this.connections = []; }, start() {}, stop() {} };
    for (const name of ['gain', 'frequency', 'Q']) n[name] = param(n, name);
    nodes.push(n); return n;
  }
  const c = {
    sampleRate: 48000, createBuffer: (_, size) => ({ getChannelData: () => new Float32Array(size) }),
    createBufferSource: () => make('buffer'), createGain: () => make('gain'), createBiquadFilter: () => make('filter'),
    createOscillator: () => make('oscillator'), createPanner: () => make('panner')
  };
  const dest = make('destination'), a = new CityAudio({ fx: { out: dest } }, {});
  a.build(c);
  const gate = a.crickets;
  assert.equal(gate.gain.value, 0, 'day/start envelope is hard-muted initially');
  assert.equal(nodes.filter(n => n.connections.includes(gate.gain)).length, 0, 'NO AudioParam input may bypass the ambience envelope');
  assert.deepEqual(gate.connections, [a.out]);
  assert.equal(a.v.length, 8, 'bounded spatial voices');
  assert.ok(a.v.every(v => v.p.panningModel === 'HRTF'), 'all nearby traffic voices use binaural panning');
  const pulse = nodes.find(n => n.connections.includes(gate));
  const lfoGain = nodes.find(n => n.connections.includes(pulse.gain));
  const lfo = nodes.find(n => n.connections.includes(lfoGain));
  assert.equal(lfo.kind, 'oscillator'); assert.equal(lfo.frequency.value, 17);
  assert.ok(pulse.gain.value - lfoGain.gain.value >= 0 && pulse.gain.value + lfoGain.gain.value <= 1, 'modulation cannot exceed the envelope');
  const filter = nodes.find(n => n.connections.includes(pulse));
  assert.equal(filter.kind, 'filter'); assert.equal(filter.type, 'bandpass'); assert.ok(filter.Q.value <= 1.5);
  const noise = nodes.find(n => n.connections.includes(filter));
  assert.equal(noise.kind, 'buffer'); assert.equal(noise.loop, true);
  assert.ok(!nodes.some(n => n.kind === 'oscillator' && n.frequency.value >= 2000), 'no sustained insect carrier');
});

test('radio goes foreground in an active cabin, then restores world mix on mute, exit, pause and off', async () => {
  const { Radio, STATIONS, barLen } = await import('../projects/templates/open-world/radio.js');
  const { cabinMix } = await import('../src/core/city/audiomap.js');
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
  const node = () => ({ gain: param(), frequency: param(), connect() {}, disconnect() {}, context: C });
  const C = { state: 'running', currentTime: 10, createGain: node, createBiquadFilter: node };
  const w = { driving: true, tour: {}, launch: { root: { visible: false } }, life: { daily: { me: { radio: 0 } } }, play: {}, shell: {}, a: { ui: {}, fx: { sound: true, audio: C, out: node() } } };
  const r = new Radio(w); r.now = () => barLen(STATIONS[0]) * 12;
  let scheduled = 0; r.voice = () => { scheduled++; }; r.update(.02);
  assert.ok(scheduled > 0, 'the actual radio scheduler emits score events');
  assert.equal(r.bus.gain.value, .72);
  assert.equal(r.priority(), true);
  const on = cabinMix(r.priority()); assert.ok(on.street < 0.5 && on.engine < 0.4 && on.tyres > 0.5);
  w.shell.paused = true; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false); assert.equal(r.next, -1);
  w.shell.paused = false; w.a.map = { el: { classList: { contains: x => x === 'on' } } }; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false); assert.equal(r.next, -1);
  delete w.a.map; w.a.ui.modalOpen = () => true; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false);
  w.a.ui.modalOpen = () => false; w.life.daily.me.radio = -1; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false);
  assert.deepEqual(cabinMix(r.priority()), { street: 1, engine: 1, tyres: 1 });
  w.life.daily.me.radio = 0; w.a.fx.sound = false; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false);
  w.a.fx.sound = true; w.driving = false; r.update(.02); assert.equal(r.bus.gain.value, 0); assert.equal(r.priority(), false);
  w.driving = true; r.update(.02); assert.equal(r.bus.gain.value, .72); assert.equal(r.priority(), true);
});


test('city loops fade while master sound is muted, even with an existing audio graph', async () => {
  const { CityAudio } = await import('../src/core/cityaudio.js');
  const param = () => ({ value: 1, setTargetAtTime(v) { this.value = v; } });
  let stopped = 0;
  const fx = { sound: false, audio: { state: 'running', currentTime: 10 }, eng: {}, engine(on) { assert.equal(on, false); stopped++; this.eng = null; } };
  const a = new CityAudio({ fx }, { ready: true, driving: true });
  a.built = true; a.out = { gain: param() }; a.squeal = { g: { gain: param() } };
  a.update(.02);
  assert.equal(a.out.gain.value, 0); assert.equal(a.squeal.g.gain.value, 0); assert.equal(stopped, 1);
  a.stop(); assert.equal(stopped, 1);
});

test('game radio plays until an online station is really started, and online stations use official players only', async () => {
  const { Radio, LIVE_STATIONS, STATIONS, DIAL, liveFor } = await import('../projects/templates/open-world/radio.js');
  const w = { active: true, ready: true, mode: 'play', regionKey: 'capetown', driving: false, tour: {}, launch: { root: { visible: false } }, life: { daily: { me: { radio: 2 } } }, play: {}, shell: {}, a: { ui: {}, fx: { sound: true, audio: { state: 'suspended' } } } };
  let opened = 0, removed = 0;
  const host = { ownerDocument: { createElement(kind) { assert.equal(kind, 'iframe'); opened++; return { style: {}, setAttribute() {}, remove() { removed++; } }; } }, append() {} };
  const r = new Radio(w);
  assert.equal(STATIONS.length, 6); assert.deepEqual(DIAL.length, 3); assert.ok(LIVE_STATIONS.length >= 25 && new Set(LIVE_STATIONS.map(x => x.url)).size === LIVE_STATIONS.length); for (const x of LIVE_STATIONS) assert.match(x.url, /^https:\/\/iframe\.iono\.fm\/s\/\d+$/); assert.equal(liveFor('durban')[0].id, 'ecr'); assert.equal(liveFor('durban').length, LIVE_STATIONS.length);
  assert.equal(r.maybeAutoLive(host), false); w.driving = true; assert.equal(r.maybeAutoLive(host), false); assert.equal(opened, 0);
  w.a.fx.audio.state = 'running'; assert.equal(r.maybeAutoLive(host), false); assert.equal(opened, 0); assert.equal(r.activeStation(), STATIONS[2], 'getting in never means silence');
  assert.equal(r.connectLive('uct', host), true); assert.equal(r.liveFrame.src, LIVE_STATIONS[0].url+'?layout=mini'); assert.equal(r.activeStation(), STATIONS[2], 'game radio goes on until Play is pressed');
  globalThis.document = { activeElement: null }; assert.equal(r.listenIn(), false); document.activeElement = r.liveFrame; assert.equal(r.listenIn(), true); assert.equal(r.activeStation(), null, 'one radio at a time'); delete globalThis.document;
  assert.equal(r.maybeAutoLive(host), false); assert.equal(opened, 1);
  w.shell.paused = true; r.checkLive(); assert.equal(removed, 0, 'the menu does not cut a station off'); w.shell.paused = false; w.driving = false; r.checkLive(); assert.equal(removed, 0, 'it goes with you when you get out'); r.phone = false; r.checkLive(); assert.equal(removed, 1); assert.equal(r.liveFrame, null); r.preferredLive = null;
  w.driving = true; assert.equal(r.maybeAutoLive(host), false); assert.equal(opened, 1); assert.equal(r.activeStation(), STATIONS[2], 'resume falls back to game music');
  assert.equal(r.connectLive('kaya', host), true); assert.equal(r.liveFrame.src, LIVE_STATIONS[1].url+'?layout=mini'); assert.equal(r.me.radio, 2);
  w.driving = false; r.checkLive(); assert.equal(r.liveFrame, null); w.driving = true;
  assert.equal(r.maybeAutoLive(host), true); assert.equal(r.liveFrame.src, LIVE_STATIONS[1].url+'?layout=mini');
  assert.equal(r.priority(), true, 'an open player is not proof of a stream, so game radio goes on');
  w.a.fx.audio.state = 'suspended'; r.checkLive(); assert.equal(r.liveFrame,null); w.a.fx.audio.state = 'running'; assert.equal(r.activeStation(),STATIONS[2]);
  r.stopLive(); assert.equal(r.liveFrame, null); assert.equal(r.activeStation(), null);
  w.driving = false; r.checkLive(); w.driving = true; assert.equal(r.maybeAutoLive(host), false);
  r.offlineRadio(); assert.equal(r.activeStation(), STATIONS[2]); assert.equal(r.me.radio, 2);
  assert.equal(r.connectLive('https://untrusted.invalid', host), false); assert.equal(opened, 3);
  r.dispose(); assert.equal(r.me.radio, 2); assert.equal(r.liveFrame, null);
});

test('radio picker owns arrow, activation and Escape keys, clears driving input, and hands focus back to the scene', async () => {
  const { Shell } = await import('../projects/templates/open-world/shell.js');
  const saved = globalThis.document; let selected = null, cleared = 0, focusedScene = 0;
  const doc = globalThis.document = { activeElement: null, getElementById: () => ({ focus() { focusedScene++; } }), querySelector: () => null };
  try {
    const button = station => ({ disabled: false, dataset: { station }, setAttribute() {}, focus() { doc.activeElement = this; }, closest() { return this; } });
    const cards = [button('live:uct'), button('game:0'), button('off')], close = button('close'), toggle = { setAttribute() {} };
    const radio = { me: { radio: 0 }, has: () => true, quiet: () => false, liveEligible: () => true, selectGame(i) { selected = i; } };
    const w = { active: true, ready: true, mode: 'play', radio, a: { ui: {}, input: { keys: { clear() { cleared++; } } } }, brawl: {} };
    const shell = new Shell(w); shell.$ = { radioPicker: { hidden: true, querySelectorAll: () => cards }, liveRadio: { hidden: false } };
    shell.q = sel => sel === '[data-z-live=toggle]' ? toggle : close; shell.liveRadio = () => {};
    const event = (key, extra = {}) => ({ key, target: doc.activeElement, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...extra });
    let e = event(';'); shell.el = { hidden: false }; shell.key(e); assert.equal(shell.radioPicker,true); assert.equal(cleared,1); assert.equal(doc.activeElement,cards[1]); assert.ok(e.prevented&&e.stopped);
    e = event('ArrowRight'); shell.key(e); assert.equal(doc.activeElement,cards[2]); assert.ok(e.prevented&&e.stopped);
    e = event('ArrowRight'); shell.key(e); assert.equal(doc.activeElement,cards[0]);
    e = event('ArrowRight'); shell.key(e); assert.equal(doc.activeElement,cards[1]);
    e = event('Enter'); shell.key(e); assert.equal(selected,0); assert.equal(shell.radioPicker,false); assert.equal(cleared,2); assert.equal(focusedScene,1); assert.ok(e.prevented&&e.stopped);
    shell.setRadioPicker(true); e = event('Escape'); shell.key(e); assert.equal(shell.radioPicker,false); assert.ok(e.prevented&&e.stopped);
  } finally { if (saved === undefined) delete globalThis.document; else globalThis.document = saved; }
});

test('isolated Core uses standard credentialless embed before loading, with unsupported-browser fallback', async () => {
  const {Radio,STATIONS}=await import('../projects/templates/open-world/radio.js');
  const previous=Object.getOwnPropertyDescriptor(globalThis,'crossOriginIsolated');
  Object.defineProperty(globalThis,'crossOriginIsolated',{value:true,configurable:true});
  const w={active:true,ready:true,mode:'play',driving:true,tour:{},launch:{root:{visible:false}},life:{daily:{me:{radio:0}}},play:{},shell:{},a:{ui:{},fx:{sound:true,audio:{state:'running'}}}};
  let attached=0,attrs={},src='';
  try {
    const host={ownerDocument:{createElement(){return {credentialless:false,style:{},setAttribute(k,v){attrs[k]=v;},set src(value){assert.equal(this.credentialless,true);src=value;},remove(){}};}},append(){attached++;}};
    const r=new Radio(w);assert.equal(r.connectLive('uct',host),true);
    assert.equal(attached,1);assert.equal(attrs.referrerpolicy,'origin');assert.equal(src,'https://iframe.iono.fm/s/36?layout=mini');
    host.ownerDocument.createElement=()=>({style:{},setAttribute(){}});
    assert.equal(r.connectLive('kaya',host),true);assert.equal(attached,1);assert.equal(r.liveFrame,null);assert.equal(r.liveFallback,true);assert.equal(r.activeStation(),STATIONS[0]);
  } finally {if(previous)Object.defineProperty(globalThis,'crossOriginIsolated',previous);else delete globalThis.crossOriginIsolated;}
});


test("outdoor wind remains barely audible even in extreme Cape weather", () => {
  for (const wind of [-1,0,.3,1,10]) assert.ok(ambience(13,80,wind).wind<=.003);
  assert.ok(ambience(13,80,1).wind > ambience(13,80,0).wind);
});
