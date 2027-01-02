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

test('synthetic radio is disabled even for existing saved station choices and restores world mix', async () => {
  const { Radio, GAME_RADIO_ENABLED, STATIONS, DIAL } = await import('../projects/templates/open-world/radio.js');
  const { cabinMix } = await import('../src/core/city/audiomap.js');
  const C = { state: 'running', currentTime: 10, createGain() { throw Error('disabled synth must never allocate a bus'); } };
  const w = { active: true, ready: true, mode: 'play', driving: true, life: { daily: { me: { radio: 0 } } }, play: {}, shell: {}, a: { ui: {}, fx: { sound: true, audio: C } } };
  const r = new Radio(w); let scheduled = 0; r.voice = () => { scheduled++; };
  assert.equal(GAME_RADIO_ENABLED, false); assert.equal(STATIONS.length, 6); assert.equal(DIAL.length, 3);
  for (const driving of [true,false]) for (const home of [null,{visit:true}]) {
    w.driving=driving;w.home=home;
    assert.equal(r.has(),true);assert.equal(r.activeStation(),null);r.update(.02);
    assert.equal(r.priority(),false);assert.equal(r.bus,undefined);
    assert.equal(r.selectGame(0),false);assert.equal(r.tune(1),false);
  }
  assert.equal(scheduled,0);assert.deepEqual(cabinMix(r.priority()),{street:1,engine:1,tyres:1});
  // Stale synthetic bus from an earlier state must be faded, never scheduled.
  r.bus={gain:{value:1,setTargetAtTime(v){this.value=v;}},context:C};r.next=100;r.update(.02);
  assert.equal(r.bus.gain.value,0);assert.equal(r.next,-1);assert.equal(scheduled,0);
  assert.equal(r.me.radio,0,'legacy saved station choice remains untouched');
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

test('real stations work on foot and stay selected across vehicles; disconnect never plays generic music', async () => {
  const { Radio, LIVE_STATIONS, STATIONS, DIAL, liveFor } = await import('../projects/templates/open-world/radio.js');
  const w = { active: true, ready: true, mode: 'play', regionKey: 'capetown', driving: false, life: { daily: { me: { radio: 2 } } }, play: {}, shell: {}, a: { ui: {}, fx: { sound: true, audio: { state: 'running' } } } };
  let opened=0,removed=0,listener;
  const host={ownerDocument:{createElement(kind){assert.equal(kind,'iframe');opened++;return {style:{},setAttribute(){},addEventListener(event,fn){if(event==='error')listener=fn;},remove(){removed++;}};}},append(){}};
  const r=new Radio(w);
  assert.equal(STATIONS.length,6);assert.equal(DIAL.length,3);
  assert.ok(LIVE_STATIONS.length>=25&&new Set(LIVE_STATIONS.map(x=>x.url)).size===LIVE_STATIONS.length);
  for(const x of LIVE_STATIONS) {
    if(x.linkOnly){assert.equal(x.id,'947');assert.equal(x.url,'https://www.primediaplus.com/station/947');}
    else assert.match(x.url,/^https:\/\/iframe\.iono\.fm\/s\/\d+$/);
  }
  assert.equal(liveFor('durban')[0].id,'ecr');
  assert.equal(r.has(),true);assert.equal(r.maybeAutoLive(host),false);assert.equal(opened,0);assert.equal(r.activeStation(),null);
  assert.equal(r.connectLive('uct',host),true);assert.equal(r.liveFrame.src,LIVE_STATIONS[0].url+'?layout=mini');
  assert.equal(r.activeStation(),null,'waiting for Play stays silent');
  globalThis.document={activeElement:r.liveFrame};assert.equal(r.listenIn(),true);delete globalThis.document;
  assert.equal(r.activeStation(),null,'listening never schedules game music');
  for(const driving of [true,false]){w.driving=driving;r.checkLive();assert.ok(r.liveFrame);}
  w.home={visit:true};r.checkLive();assert.ok(r.liveFrame,'inside a home stays available');w.home=null;
  w.shell.paused=true;r.checkLive();assert.ok(r.liveFrame,'pause does not cut provider off');w.shell.paused=false;
  listener();assert.equal(removed,1);assert.equal(r.liveFrame,null);assert.equal(r.liveFallback,true);assert.match(r.label(),/disconnected/);
  assert.equal(r.activeStation(),null);assert.equal(r.maybeAutoLive(host),false);assert.equal(opened,1);
  assert.equal(r.connectLive('kaya',host),true);assert.equal(r.liveFrame.src,LIVE_STATIONS[1].url+'?layout=mini');
  w.a.fx.audio.state='suspended';r.checkLive();assert.ok(r.liveFrame,'provider independent of local FX context');w.a.fx.sound=false;r.checkLive();assert.equal(r.liveFrame,null);w.a.fx.sound=true;w.a.fx.audio.state='running';
  assert.equal(r.activeStation(),null);assert.equal(r.maybeAutoLive(host),false);
  r.offlineRadio();assert.equal(r.activeStation(),null);assert.equal(r.liveMode,'off');
  assert.equal(r.connectLive('https://untrusted.invalid',host),false);
  assert.equal(r.connectLive('uct',host),true);r.stopLive();assert.equal(r.liveFrame,null);assert.equal(r.liveChoice,null);
  assert.equal(r.me.radio,2);r.dispose();assert.equal(r.me.radio,2);assert.equal(r.liveFrame,null);
});

test('radio picker owns arrow, activation and Escape keys, clears driving input, and hands focus back to the scene', async () => {
  const { Shell } = await import('../projects/templates/open-world/shell.js');
  const saved = globalThis.document; let selected = null, cleared = 0, focusedScene = 0;
  const doc = globalThis.document = { activeElement: null, getElementById: () => ({ focus() { focusedScene++; } }), querySelector: () => null };
  try {
    const button = station => ({ disabled: false, dataset: { station }, setAttribute() {}, focus() { doc.activeElement = this; }, closest() { return this; } });
    const cards = [button('live:uct'), button('live:kaya'), button('off')], close = button('close'), toggle = { setAttribute() {} };
    const radio = { me: { radio: 0 }, has: () => true, quiet: () => false, liveEligible: () => true, connectLive(id) { selected = id; this.liveChoice = {id}; return true; }, stopLive() { selected = 'off'; } };
    const w = { active: true, ready: true, mode: 'play', radio, a: { ui: {}, input: { keys: { clear() { cleared++; } } } }, brawl: {} };
    const shell = new Shell(w); shell.$ = { radioPicker: { hidden: true, querySelectorAll: () => cards }, liveRadio: { hidden: false } };
    shell.q = sel => sel === '[data-z-live=toggle]' ? toggle : close; shell.liveRadio = () => {};
    const event = (key, extra = {}) => ({ key, target: doc.activeElement, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...extra });
    let e = event(';'); shell.el = { hidden: false }; shell.key(e); assert.equal(shell.radioPicker,true); assert.equal(cleared,1); assert.equal(doc.activeElement,cards[0]); assert.ok(e.prevented&&e.stopped);
    e = event('ArrowLeft'); shell.key(e); assert.equal(doc.activeElement,cards[2]); assert.ok(e.prevented&&e.stopped);
    e = event('ArrowRight'); shell.key(e); assert.equal(doc.activeElement,cards[0]);
    e = event('ArrowRight'); shell.key(e); assert.equal(doc.activeElement,cards[1]);
    e = event('Enter'); shell.key(e); assert.equal(selected,'kaya'); assert.equal(shell.radioPicker,false); assert.equal(cleared,2); assert.equal(focusedScene,1); assert.ok(e.prevented&&e.stopped);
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
    assert.equal(r.connectLive('kaya',host),true);assert.equal(attached,1);assert.equal(r.liveFrame,null);assert.equal(r.liveFallback,true);assert.equal(r.activeStation(),null);
  } finally {if(previous)Object.defineProperty(globalThis,'crossOriginIsolated',previous);else delete globalThis.crossOriginIsolated;}
});


test("outdoor wind remains barely audible even in extreme Cape weather", () => {
  for (const wind of [-1,0,.3,1,10]) assert.ok(ambience(13,80,wind).wind<=.003);
  assert.ok(ambience(13,80,1).wind > ambience(13,80,0).wind);
});

test('recorded loop loads only an audible user-enabled bus, fades the fallback only after decode, and mutes/drops cleanly', async () => {
  const { RecordedLoop } = await import('../src/core/city/recorded-loop.js');
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
  let starts = 0, stops = 0, disconnects = 0, fetches = 0, decode;
  const node = () => ({ connect() {}, disconnect() { disconnects++; }, gain: param(), playbackRate: param(), start() { starts++; }, stop() { stops++; } });
  const c = { state: 'suspended', currentTime: 1, decodeAudioData: () => new Promise(resolve => { decode = resolve; }), createBufferSource: node, createGain: node };
  const out = node(), L = new RecordedLoop('test.mp3', 1.5, { fetcher: async () => { fetches++; return { ok: true, arrayBuffer: async () => new ArrayBuffer(20) }; } });
  assert.equal(L.mix(c, out, .3), .3);
  assert.equal(fetches, 0); c.state = 'running';
  assert.equal(L.mix(c, out, 0), 0); assert.equal(L.state, 'idle');
  assert.equal(L.mix(c, out, .3), .3); assert.equal(L.state, 'loading');
  L.mix(c, out, .3); await new Promise(r => setImmediate(r));
  assert.equal(fetches, 1); decode({ duration: 20 }); await L.pending;
  assert.equal(L.state, 'ready'); assert.equal(starts, 1); assert.equal(L.gain.gain.value, 0);
  assert.equal(L.mix(c, out, .3, 1.25), 0); assert.ok(Math.abs(L.gain.gain.value - .45) < 1e-9);
  assert.equal(L.source.playbackRate.value, 1.25); assert.equal(L.source.loop, true);
  L.mute(); assert.equal(L.gain.gain.value, 0); L.drop(); assert.equal(stops, 1);
  assert.equal(disconnects, 2); assert.equal(L.state, 'idle'); assert.equal(L.source, null);
});

test('unavailable or stale recording never silences procedural fallback, or starts after leaving', async () => {
  const { RecordedLoop } = await import('../src/core/city/recorded-loop.js');
  const c = { state: 'running', decodeAudioData() { throw Error('decode'); },
    createBufferSource() { throw Error('must not start'); }, currentTime: 0 }, out = {};
  let calls = 0; const L = new RecordedLoop('/missing', 1, { fetcher: async () => { calls++; return { ok: false }; } });
  assert.equal(L.mix(c, out, .2), .2); await L.pending;
  assert.equal(L.state, 'unavailable'); assert.equal(L.mix(c, out, .2), .2); assert.equal(calls, 1);
  let finish;
  const stale = new RecordedLoop('/stale', 1, { fetcher: () => new Promise(resolve => { finish = resolve; }) });
  stale.mix(c, out, .3); const loading = stale.pending; await Promise.resolve();
  stale.drop(); finish({ ok: true, arrayBuffer: async () => new ArrayBuffer(9) }); await loading;
  assert.equal(stale.state, 'idle'); assert.equal(stale.source, null);
});

test('eight packaged recordings have exact verified bytes, documented provenance and bounded cabin mix', async () => {
  const { RECORDING_FILES, cabinRecording, cabinWeather } = await import('../src/core/city/recorded-loop.js');
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const credits = readFileSync('assets/core/recordings/README.md', 'utf8');
  let total = 0;
  for (const file of RECORDING_FILES) {
    const data = readFileSync(file); total += data.length; assert(data.length > (file.includes('/accel-')?10000:30000));
    assert(credits.includes(createHash('sha256').update(data).digest('hex')), file + ' provenance hash');
  }
  assert.equal(RECORDING_FILES.length, 8); assert.ok(total < 1.35e6);
  assert(cabinRecording(0).level > cabinRecording(1).level);
  assert(cabinRecording(0).rate < cabinRecording(1).rate); assert.equal(cabinRecording(.3, 0).level, 0);
  assert.equal(cabinWeather(false), 1); assert(cabinWeather(true) < 1);
});

test('official live station availability is independent of the local FX audio context, but respects explicit master mute and offline', async () => {
  const {Radio}=await import('../projects/templates/open-world/radio.js');
  const fx={sound:true,audio:null}, w={active:true,ready:true,mode:'play',play:{},shell:{score:{vol:{master:.9}}},a:{fx,ui:{modalOpen:()=>false}}};
  const r=new Radio(w);
  for(const context of [null,{state:'suspended'},{state:'interrupted'},{state:'closed'},{state:'running'}]){
    fx.audio=context;assert.equal(r.liveEligible(),true);assert.equal(r.canStay(),true);
  }
  fx.sound=false;assert.equal(r.liveEligible(),false);assert.match(r.liveBlock(),/muted/);fx.sound=true;
  w.shell.score.vol.master=0;assert.equal(r.canStay(),false);w.shell.score.vol.master=.9;
  w.shell.paused=true;assert.equal(r.liveEligible(),false);assert.equal(r.canStay(),true);w.shell.paused=false;
  w.ready=false;assert.equal(r.canStay(),false);
});
