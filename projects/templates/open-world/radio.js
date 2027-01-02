// The radio is available on foot and in vehicles. Every station is original music composed by the code below, on one clock, so a station has moved on when you tune back to it.
// score() is pure: the notes of bar n of a station are always the same, which node can test. Nothing is recorded or downloaded. Station, artist and advert names are fiction.
// Presenters are text on screen, spoken aloud only when the computer has its own offline English voice.
import { h1 } from './stalls.js';
import { RadioDirectory } from './radio-directory.js';
import { APPROVED_RADIO_SOURCES, approvedRadioSource } from './radio-sources.js';

const hz = m => 440 * 2 ** ((m - 69) / 12);
export const STATIONS = [
  { id: 'reef', name: 'Goldreef FM', kind: 'Amapiano', bpm: 113, swing: .14, host: 'Lerato', songs: [['Sgubhu ka Sunday', 'DJ Mpho Straight'], ['Log Drum Letter', 'Kabza Nkosi Jr'], ['Vosho Till Vroeg', 'Sis Dineo & Fakaza'], ['Tembisa Late Bus', 'Major Keys ZA']], root: 41, prog: [[0, 3, 7, 10, 14], [-4, 0, 3, 7, 10], [-2, 2, 5, 9, 12], [-5, -2, 2, 5, 8]] },
  { id: 'thekwini', name: 'Bass 031', kind: 'Gqom', bpm: 126, swing: 0, host: 'Sandile', songs: [['Umlazi Voltage', 'Phantom Taxi'], ['Broken Lift', 'Gqom Aunty'], ['KwaMashu 3 a.m.', 'Distruktah Lite'], ['Isgubhu Sam', 'DJ Ntando Low']], root: 38, prog: [[0, 7], [0, 7], [1, 8], [0, 7]] },
  { id: 'kasi', name: 'Kasi Gold', kind: 'Kwaito', bpm: 104, swing: .06, host: 'Bra Joe', songs: [['Spinach and Smiles', 'Boom Skwatta'], ['Phola Mfethu', 'Zola South Crew'], ['Stokvel Sunday', 'Mama Thandi Five'], ['Two-Tone Shoes', 'Skhanda Brothers']], root: 43, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]] },
  { id: 'blue', name: 'District Blue', kind: 'Cape jazz', bpm: 116, swing: .2, host: 'Aunty Gadija', songs: [['Hanover Street at Six', 'The Seven Steps Quintet'], ['Koesister Blues', 'Winston Adams Trio'], ['South-Easter Suite', 'Basil February Septet'], ['Tweede Nuwe Jaar', 'The Bo-Kaap Horns']], root: 46, prog: [[0, 4, 7, 9], [5, 9, 12, 14], [7, 12, 16, 19], [7, 11, 14, 17]] },
  { id: 'langpad', name: 'Langpad Radio', kind: 'Long-road guitar', bpm: 86, swing: .08, host: 'Hettie', songs: [['Padstal Lights', 'Riaan van der Vlei'], ['Windpump Waltz in Four', 'The Karoo Company'], ['N1 South', 'Marlize Botha'], ['Grondpad Home', 'Koppie & Klip']], root: 43, prog: [[0, 7, 12, 16, 19], [-3, 4, 9, 12, 16], [5, 12, 17, 21, 24], [7, 14, 19, 23, 26]] },
  { id: 'talk', name: 'Stoep Talk', kind: 'News and calls', bpm: 72, swing: 0, host: 'Nomfundo', talk: true, songs: [['The Morning Stoep', 'Nomfundo Dube']], root: 45, prog: [[0, 7, 12], [-4, 3, 8], [-2, 5, 10], [0, 7, 12]] }
];
// Official online players. Only explicit station selection loads the player; no synthetic fallback.
export const LIVE_STATIONS = Object.freeze([
  { id: 'uct', name: 'UCT Radio', url: 'https://iframe.iono.fm/s/36', near: 'capetown' },
  { id: 'kaya', name: 'Kaya 959', url: 'https://iframe.iono.fm/s/82', near: 'johannesburg' },
  // Official Primedia listening page; no public third-party embed/stream authorization verified.
  { id: '947', name: '947 (94.7 FM)', url: 'https://www.primediaplus.com/station/947', near: 'johannesburg', linkOnly: true },
  { id: 'ecr', name: 'East Coast Radio', url: 'https://iframe.iono.fm/s/13', near: 'durban' },
  { id: 'jacaranda', name: 'Jacaranda FM', url: 'https://iframe.iono.fm/s/17', near: 'johannesburg' },
  { id: 'hot', name: 'HOT 102.7FM', url: 'https://iframe.iono.fm/s/57', near: 'johannesburg' },
  { id: 'power', name: 'Power 98.7', url: 'https://iframe.iono.fm/s/65', near: 'johannesburg' },
  { id: 'jozi', name: 'Jozi FM', url: 'https://iframe.iono.fm/s/51', near: 'johannesburg' },
  { id: 'vow', name: 'VOW FM 88.1', url: 'https://iframe.iono.fm/s/101', near: 'johannesburg' },
  { id: 'ujfm', name: 'UJFM', url: 'https://iframe.iono.fm/s/85', near: 'johannesburg' },
  { id: 'tuks', name: 'Tuks FM', url: 'https://iframe.iono.fm/s/38', near: 'johannesburg' },
  { id: 'tshwane', name: 'Tshwane FM 93.6', url: 'https://iframe.iono.fm/s/93', near: 'johannesburg' },
  { id: 'fmr', name: 'Fine Music Radio', url: 'https://iframe.iono.fm/s/6', near: 'capetown' },
  { id: 'ccfm', name: 'CCFM 107.5', url: 'https://iframe.iono.fm/s/69', near: 'capetown' },
  { id: 'zibonele', name: 'Zibonele FM', url: 'https://iframe.iono.fm/s/74', near: 'capetown' },
  { id: 'mfm', name: 'MFM 92.6', url: 'https://iframe.iono.fm/s/46', near: 'capetown' },
  { id: 'atlantis', name: 'Radio Atlantis 107.9', url: 'https://iframe.iono.fm/s/127', near: 'capetown' },
  { id: 'paarl', name: 'Paarl FM', url: 'https://iframe.iono.fm/s/116', near: 'capetown' },
  { id: 'vuma', name: 'Vuma 103 FM', url: 'https://iframe.iono.fm/s/77', near: 'durban' },
  { id: 'hindvani', name: 'Hindvani FM', url: 'https://iframe.iono.fm/s/129', near: 'durban' },
  { id: 'ecgold', name: 'East Coast Gold', url: 'https://iframe.iono.fm/s/103', near: 'durban' },
  { id: 'algoa', name: 'Algoa FM', url: 'https://iframe.iono.fm/s/54', near: '' },
  { id: 'ofm', name: 'OFM', url: 'https://iframe.iono.fm/s/18', near: '' },
  { id: 'capricorn', name: 'Capricorn FM', url: 'https://iframe.iono.fm/s/67', near: '' },
  { id: 'rise', name: 'RISE fm', url: 'https://iframe.iono.fm/s/73', near: '' },
  { id: 'kovsie', name: 'KovsieX', url: 'https://iframe.iono.fm/s/87', near: '' },
  { id: 'rmr', name: 'Rhodes Music Radio', url: 'https://iframe.iono.fm/s/70', near: '' },
  { id: 'vukani', name: 'Vukani Community Radio', url: 'https://iframe.iono.fm/s/108', near: '' },
  { id: 'rosestad', name: 'Radio Rosestad', url: 'https://iframe.iono.fm/s/122', near: '' }
].map(Object.freeze));
/* Original n0ise dial tiles, not publisher artwork or claims of official branding.
   Distinct abbreviations remain legible without colour or remote logos. */
const STATION_BADGES = {
  uct:['UCT','#247291'],kaya:['959','#7c427f'],'947':['947','#ab4932'],ecr:['ECR','#267050'],jacaranda:['JAC','#976139'],hot:['HOT','#a63d44'],power:['98.7','#53438e'],jozi:['JOZI','#26658e'],vow:['VOW','#327f7d'],ujfm:['UJ','#a85f2e'],tuks:['TUKS','#3b6199'],tshwane:['93.6','#655ba4'],fmr:['FMR','#9a615a'],ccfm:['107.5','#8b552d'],zibonele:['ZIB','#306547'],mfm:['92.6','#4c7998'],atlantis:['ATL','#476f93'],paarl:['PFL','#86548b'],vuma:['VUMA','#7e5b28'],hindvani:['HIN','#8b4558'],ecgold:['GOLD','#8d721f'],algoa:['ALGO','#367075'],ofm:['OFM','#426d48'],capricorn:['CAP','#883e78'],rise:['RISE','#ae5735'],kovsie:['KX','#6c4a92'],rmr:['RMR','#33706c'],vukani:['VUK','#92704a'],rosestad:['ROSE','#94486b']
};
export function stationBadge(id) { const [mark, color] = STATION_BADGES[id] || ['FM','#52606e']; return {mark,color}; }
/* the stations you would pick up from here first, then the rest of the country */
export const officialPlayerURL = station => station?.linkOnly ? station.url : station ? station.url+'?layout=mini' : '';
export const liveFor = region => [...LIVE_STATIONS].sort((a, b) => (b.near === region) - (a.near === region));
/* the invented stations on the dial: real ones matter more, so only three */
export const DIAL = [0, 3, 5];
// Keep the original game stations and score implementation intact, but disabled.
export const GAME_RADIO_ENABLED = false;
const SONG = 40, BREAK = 5;   // bars of music, then bars of talk
export const barLen = s => 240 / s.bpm;
/* what is on at clock time t: the song, how far in, or the break between two songs */
export function onAir(s, t) { const L = barLen(s), all = (SONG + BREAK) * L, n = Math.floor(t / all), bar = Math.floor(t / L), into = bar - n * (SONG + BREAK), g = s.songs[n % s.songs.length]; return { song: n, bar, into, talk: !!s.talk || into >= SONG, title: g[0], artist: g[1], next: s.songs[(n + 1) % s.songs.length] }; }

/* The notes of one bar: [step 0..15, voice, midi or 0, velocity, length in steps]. */
export function score(s, bar) {
  const a = onAir(s, bar * barLen(s) + 1e-4), i = a.into, key = a.song, out = [], put = (st, v, n, vel, len = 1) => out.push([st, v, n, vel, len]), r = (k, m = 0) => h1(key * 7 + 3, k, m), chord = s.prog[(bar + (key % 2)) % 4], root = s.root + [0, 2, -2, 3][key % 4], up = a.talk ? 0 : 1, build = i < 4 ? 0 : i < 8 ? 1 : i >= 24 && i < 28 ? 1 : 2, fill = i % 8 === 7;
  if (a.talk) { put(0, 'pad', root + 12 + chord[0], .3, 16); put(0, 'pad', root + 12 + chord[1], .24, 16); if (s.talk && bar % 2 === 0) put(0, 'keys', root + 24 + chord[2 % chord.length], .16, 6); return out; }
  if (s.id === 'reef') {
    for (let k = 0; k < 16; k++) put(k, 'shaker', 0, [.34, .14, .5, .16][k % 4] * (build ? 1 : .5)); if (build) for (const k of [0, 4, 8, 12]) put(k, 'kick', 0, .62); if (build > 1) for (const k of fill ? [4, 12, 14, 15] : [4, 12]) put(k, 'rim', 0, .4);
    for (const k of bar % 2 ? [0, 6, 11] : [0, 3, 10]) chord.forEach((n, j) => put(k, 'keys', root + 12 + n, .26 - j * .02, k ? 3 : 5));
    if (build > 1) { const P = [[0, 3, 6, 7, 10, 14], [2, 3, 6, 10, 11, 13, 14], [0, 3, 4, 7, 10, 11, 14], [3, 6, 7, 10, 12, 13, 14, 15]][(bar + Math.floor(r(1) * 4)) % 4]; P.forEach((k, j) => put(k, 'log', root - 5 + chord[0] + [0, 0, 12, 7, 0, -2, 3, 0][(j + Math.floor(r(2) * 3)) % 8], .95 - (j % 3) * .12, 2.4)); }
    if (i > 11 && bar % 4 > 1) for (let j = 0; j < 4; j++) if (r(bar % 8, j) > .35) put([2, 5, 9, 13][j], 'keys', root + 24 + [0, 3, 5, 7, 10, 12][Math.floor(r(bar % 8, j + 9) * 6)], .34, 2);
  } else if (s.id === 'thekwini') {
    for (const k of build > 1 ? (bar % 2 ? [0, 3, 7, 10, 13] : [0, 3, 6, 10, 12]) : [0, 6, 10]) put(k, 'kick', 1, .95); for (const k of [2, 5, 8, 11, 14]) if (r(k, bar % 4) > .3) put(k, 'tom', root + 12 + [0, 3, -5][k % 3], .5, 1); if (build) for (const k of [4, 12]) put(k, 'clap', 0, .5); for (let k = 0; k < 16; k += 2) put(k + 1, 'hat', 0, build ? .2 : .1);
    put(0, 'pad', root + 12 + chord[0], .5, 16); put(0, 'pad', root + 13 + chord[1], .28, 16); if (build > 1) for (const k of [3, 6, 11]) if (r(k + 40, bar % 2) > .4) put(k, 'stab', root + 24 + chord[0] + [0, 1, -2][k % 3], .4, 1);
  } else if (s.id === 'kasi') {
    if (build) for (const k of [0, 4, 8, 12]) put(k, 'kick', 0, .8); for (const k of [4, 12]) put(k, 'clap', 0, .55); for (const k of [2, 6, 10, 14]) put(k, 'hat', 0, .34); chord.forEach(n => { for (const k of [2, 6, 10, 14]) put(k, 'organ', root + 12 + n, .2, 1.2); });
    [[0, 0], [3, 0], [6, 7], [8, 12], [11, 7], [14, 5]].forEach(([k, n]) => { if (r(k, 5) > .18) put(k, 'bass', root - 12 + chord[0] + n, .8, 1.8); }); if (i > 7) for (const k of [0, 3, 6, 10]) if (r(bar % 4, k) > .42) put(k, 'whistle', root + 36 + [0, 2, 4, 7, 9][Math.floor(r(bar % 4, k + 20) * 5)], .26, 2.4);
  } else if (s.id === 'blue') {
    for (const k of [0, 3, 6, 8, 11, 14]) put(k, 'shaker', 0, k % 8 ? .3 : .5); put(0, 'kick', 0, .45); put(8, 'kick', 0, .35); for (const k of [4, 12]) put(k, 'rim', 0, .28); [chord[0], chord[2] - 12, chord[1], chord[0] + 7].forEach((n, k) => put(k * 4, 'upright', root - 12 + n, .8, 3.4)); for (const k of bar % 2 ? [3, 6, 11] : [0, 6, 14]) chord.forEach(n => put(k, 'keys', root + 12 + n, .22, 2));
    if (build > 1) { let n = Math.floor(r(bar % 16, 3) * 5); for (const k of [0, 2, 3, 6, 8, 10, 11, 14]) { if (r(bar % 16, k + 30) < .42) continue; n = Math.max(0, Math.min(9, n + Math.floor(r(bar % 16, k + 60) * 5) - 2)); put(k, 'sax', root + 12 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n], .42, 1.6 + r(k, bar) * 2.5); } }
  } else {
    const pick = [0, 2, 3, 1, 4, 2, 3, 1]; pick.forEach((c, k) => put(k * 2, 'guitar', root + chord[c], k % 4 ? .5 : .72, 5)); if (build) { put(0, 'bass', root - 12 + chord[0], .5, 6); put(10, 'bass', root - 5 + chord[0], .36, 4); for (const k of [4, 12]) put(k, 'brush', 0, .34); put(0, 'kick', 0, .4); }
    if (build > 1 && bar % 4 !== 3) for (const k of [0, 6, 10]) if (r(bar % 8, k) > .4) put(k, 'slide', root + 24 + [0, 2, 4, 7, 9][Math.floor(r(bar % 8, k + 5) * 5)], .3, 6);
  } void up; return out;
}

const ADS = ['Voltlekker inverters. The lights have plans. So do you.', 'Tannie Bets se Beskuit. Dunk it like you mean it.', 'Bra Vusi’s Tyres, Jabulani. We only sell round ones.', 'Slaghuis Sigma. Your boerewors has a strategy.', 'KoolKat Cooldrink. Technically a flavour.', 'Skyf Cellular. One bar, but it is a loyal bar.', 'Mzansi Mutual. We insure everything except your cousin’s driving.', 'Oom Piet’s Padstal. Turn left at the windpump. The other left.'];
/* What the presenter says. facts: {hour, place, wanted, laps, helped, towns, wind, cash}. Only things that are true in your game are read as news. */
export function say(s, n, facts = {}) {
  const f = facts, a = s.songs[n % s.songs.length], b = s.songs[(n + 1) % s.songs.length], day = f.hour < 11 ? 'Morning' : f.hour < 17 ? 'Afternoon' : 'Evening';
  if (!s.talk) return n % 2 ? ADS[(n * 3 + s.name.length) % ADS.length] : `That was ${a[0]} by ${a[1]}. I am ${s.host}, this is ${s.name}. Next up, ${b[0]}.`;
  const news = [`${day}, you are on the stoep with ${s.host}. It is ${Math.floor(f.hour ?? 12)} o’clock${f.place ? ' in ' + f.place : ''}.`];
  if (f.wanted) news.push('Police say they are looking for a driver in the area. If you are that driver, maybe turn this down.'); if (f.laps) news.push(`A new lap record at ${f.laps}. Nobody knows who the rider was. They did not stop for a photo.`); if (f.helped) news.push(`Someone has been doing favours around the country, ${f.helped} by our count. If that is you, my geyser is broken.`); if (f.towns) news.push(`A traveller has now seen ${f.towns} of our small towns. Most of us have not seen the next suburb.`);
  news.push((f.wind ?? .4) > .6 ? 'The wind is up. Hold on to your bins.' : 'The wind is behaving, for now.', ADS[n % ADS.length], 'Caller on line two says his neighbour’s rooster is a public broadcaster. We will take that under advice.', 'Traffic: it is there. Drive like the car behind you is your mother.');
  return news[n % news.length];
}

export class Radio {
  constructor(w, {sources=APPROVED_RADIO_SOURCES,directory=null}={}) { this.w = w; this.sources=sources; this.directory=directory||new RadioDirectory(LIVE_STATIONS); this.liveAudio=null; this.directState='off'; this.directFailed=false; this.on = false; this.t0 = 7919; this.next = -1; this.line = ''; this.liveChoice = null; this.liveFrame = null; this.liveMode = 'off'; this.preferredLive = null; this.cabinSeen = false; this.liveFallback = false; this.heard = false; }
  get me() { return this.w.life.daily.me; }
  get station() { return GAME_RADIO_ENABLED ? STATIONS[this.me.radio ?? -1] || null : null; }
  /* The player has a radio in every normal gameplay location, including on foot. */
  has() { const w = this.w; return !!(w.active && w.ready && w.mode === "play" && !w.god && !w.profile); }
  dash() { const w = this.w; return w.driving || (w.tour.item && w.tour.item.c.kind !== 'bike') || (w.launch.root.visible && !w.launch.c.paddle && !w.launch.c.sail && !w.launch.c.hop); }
  now() { return this.t0 + performance.now() / 1000; }
  activeStation() { const w = this.w; return GAME_RADIO_ENABLED && this.liveMode === 'game' && this.has() && !w.a.ui.modalOpen?.() ? this.station : null; }
  quiet() { const w = this.w; return !!(w.play.panel || w.shell.paused || w.a.map?.el?.classList.contains('on')); }
  /* The official iframe owns its playback and browser permissions. It does not
     use the game's WebAudio context, which can be absent, suspended or interrupted. */
  liveBlock(staying = false) {
    const w = this.w;
    if (!this.has()) return 'Radio is available during play.';
    if (w.a.fx?.sound === false || w.shell?.score?.vol?.master === 0) return 'Sound is muted. Raise Everything in Settings → Sound.';
    if (globalThis.navigator?.onLine === false) return 'You are offline. Reconnect to choose a live station.';
    if (!staying && (w.a.ui.modalOpen?.() || this.quiet())) return 'Close the current menu to choose a station.';
    return '';
  }
  liveEligible() { return !this.liveBlock(); }
  /* Opening a phone, map or menu and suspending local effects do not cut off the
     provider. Explicit master mute or going offline still disconnects. */
  canStay() { return !this.liveBlock(true); }
  /* Interaction with the official frame changes the UI hint, not proof of actual playback. Keep silent until the user starts the provider. */
  listenIn() { if (this.liveFrame && !this.heard && document.activeElement === this.liveFrame) { this.heard = true; this.phone = true; this.hush(); return true; }   /* it goes with you when you get out */ return false; }
  // No automatic load or fallback on vehicle/region transitions, mute or disconnect.
  maybeAutoLive() { return false; }
  get liveConnected() { return !!(this.liveFrame||this.liveAudio); }
  refreshDirectory() { return this.directory.refresh(); }
  directoryLabel(id) { return this.directory.describe(id); }
  connectLive(id, host, automatic = false) {
    const s = LIVE_STATIONS.find(x => x.id === id);
    if (automatic || !s || !host?.ownerDocument || !this.liveEligible()) return false;
    this.refreshDirectory(); // metadata only, never awaited before a user gesture
    if (this.liveConnected && this.liveChoice === s) { if(this.liveAudio?.paused)this.playDirect(this.liveAudio,host,s);return true; }
    this.disconnectLive(); this.liveChoice = s; this.liveMode = 'live'; this.liveFallback = false; this.directFailed=false; this.preferredLive = s.id; this.cabinSeen = true; this.heard = false; this.hush();
    const source=approvedRadioSource(this.sources,id);
    if(source&&this.connectDirect(source,host,s))return true;
    this.directFailed=!!source;return this.connectEmbed(host,s);
  }
  openOfflineGuard() { this._onOffline = () => { this.disconnectLive(); this.liveFallback = true; }; globalThis.window?.addEventListener('offline', this._onOffline, { once: true }); }
  connectDirect(source,host,s) {
    const audio=host.ownerDocument.createElement('audio');
    if(!audio.canPlayType?.(source.mime))return false;
    audio.controls=true;audio.preload='none';audio.crossOrigin='anonymous';audio.setAttribute('controlslist','nodownload noplaybackrate');audio.disableRemotePlayback=true;audio.setAttribute('aria-label',s.name+' · direct radio playback');audio.style.cssText='display:block;width:100%;height:54px;border-radius:8px';
    this.liveAudio=audio;this.directState='connecting';this.directGain=null;this.syncDirectVolume();
    const current=()=>this.liveAudio===audio;
    audio.addEventListener('focus',()=>this.w.a.input?.keys?.clear());
    audio.addEventListener('playing',()=>{if(current()){this.directState='playing';this.heard=true;this.hush();}});
    audio.addEventListener('waiting',()=>{if(current()&&!audio.paused){this.directState='buffering';this.heard=false;}});
    audio.addEventListener('pause',()=>{if(current()){this.directState='paused';this.heard=false;}});
    audio.addEventListener('ended',()=>{if(current()){this.directState='paused';this.heard=false;}});
    audio.addEventListener('error',()=>this.directFailure(audio,host,s));
    host.append(audio);audio.src=source.url;this.openOfflineGuard();this.playDirect(audio,host,s);return true;
  }
  playDirect(audio,host,s) {
    if(audio!==this.liveAudio)return;this.directState='connecting';
    const fail=e=>{if(audio!==this.liveAudio)return;if(e?.name==='NotAllowedError'){this.directState='needs-play';this.heard=false;return;}this.directFailure(audio,host,s);};
    try{audio.play()?.catch(fail);}catch(e){fail(e);}
  }
  directFailure(audio,host,s) {
    if(this.liveAudio!==audio)return;this.disconnectLive();this.heard=false;this.directFailed=true;
    // A failed authorized source cannot launch the official provider's audio.
    // Show its existing controls only; the player must start that embed.
    if(this.canStay()&&this.liveChoice===s)this.connectEmbed(host,s);else this.liveFallback=true;
  }
  syncDirectVolume(){const a=this.liveAudio;if(!a)return;const v=this.w.shell?.score?.vol||{},clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:1)),gain=clamp(v.master)*clamp(v.radio);if(this.directGain!==gain){this.directGain=gain;a.volume=gain;a.muted=gain===0;}}
  connectEmbed(host,s) {
    // A link-only broadcaster is selected without requesting remote media.
    // The explicit official-site link is the only listening route.
    if(s.linkOnly)return true;
    const frame = host.ownerDocument.createElement('iframe');
    frame.title = s.name + ' · official iono.fm player';
    frame.width = '100%'; frame.height = '100';
    frame.setAttribute('allow', 'autoplay'); frame.setAttribute('referrerpolicy', 'origin');
    // The Core service worker serves COOP/COEP credentialless for WASM threads.
    // Preserve isolation while allowing the provider's official, cross-origin iframe.
    // Browsers without credentialless iframe support cannot embed in an isolated page.
    if (globalThis.crossOriginIsolated) {
      if (!('credentialless' in frame)) { this.liveFallback = true; return true; }
      frame.credentialless = true;
    }
    frame.style.cssText = 'display:block;width:100%;height:100px;border:0;border-radius:8px';
    frame.addEventListener?.('error', () => { if (this.liveFrame === frame) { this.disconnectLive(); this.liveFallback = true; } }, { once: true });
    frame.src = officialPlayerURL(s); host.append(frame); this.liveFrame = frame;
    this.openOfflineGuard();
    return true;
  }
  disconnectLive() {
    if (this.liveFrame) { this.liveFrame.remove(); this.liveFrame = null; }
    const a=this.liveAudio;this.liveAudio=null;this.directState='off';if(a){a.pause();a.removeAttribute('src');a.load();a.remove();}
    if (this._onOffline) globalThis.window?.removeEventListener('offline', this._onOffline);
    this._onOffline = null;
  }
  checkLive() { if (this.liveConnected && !this.canStay()) { this.disconnectLive(); this.liveFallback = true; } this.syncDirectVolume(); if (!this.has()) this.cabinSeen = false; }
  stopLive() { this.disconnectLive(); this.liveChoice = this.preferredLive = null; this.liveMode = 'off'; this.liveFallback = false; this.directFailed=false; this.heard = false; this.hush(); }
  offlineRadio() { if (!GAME_RADIO_ENABLED) { this.stopLive(); return false; } this.disconnectLive(); this.liveChoice = null; this.liveMode = 'game'; this.liveFallback = false; this.next = -1; this.said = null; return true; }
  priority() { const fx = this.w.a.fx; return !!(this.liveAudio&&this.directState==='playing'&&!this.liveAudio.muted||fx?.sound && fx.audio?.state === 'running' && this.activeStation() && !this.quiet()); }
  selectGame(i) { if (!this.has() || !Number.isInteger(i) || i < -1 || i >= STATIONS.length) return false; if (i === -1) { this.stopLive(); this.w.say?.('Radio off', 2200); return true; } if (!GAME_RADIO_ENABLED) return false; this.offlineRadio(); this.me.radio = i; this.hush(); const s = this.station; this.w.say(s ? `${s.name} · ${s.kind}` : 'Radio off', 2200); this.w.life.save(); this.static_(); return true; }
  tune(d) { if (!GAME_RADIO_ENABLED) return false; const L = [-1, ...DIAL], i = Math.max(0, L.indexOf(this.me.radio ?? 0)); return this.selectGame(L[(i + d + L.length) % L.length]); }
  static_() { const fx = this.w.a.fx; if (fx?.sound && fx.audio?.state === 'running') fx.noise(.22, 1800, 3400, .7, .07); }
  label() {
    if (!this.has()) return '';
    if(this.liveAudio && this.liveChoice)return this.liveChoice.name+' · '+this.directLabel().toLowerCase();
    if (this.liveFrame && this.liveChoice) return this.liveChoice.name + (this.heard ? ' · online player' : ' · press Play');
    if(this.liveChoice?.linkOnly)return this.liveChoice.name+' · official site';
    if (this.liveChoice && this.liveFallback) return this.liveChoice.name + ' · disconnected';
    const s = this.activeStation(); if (!s) return 'Radio off · press ;';
    const a = onAir(s, this.now()); return s.name + ' · ' + (a.talk ? s.host : a.title + ', ' + a.artist);
  }
  directLabel(){return ({playing:'Playing',connecting:'Connecting',buffering:'Buffering',paused:'Paused · press Play','needs-play':'Press Play'})[this.directState]||'Connecting';}
  facts() { const w = this.w, me = this.me, L = Object.values(me.laps || {}); return { hour: w.a.env.p.time, place: w.region?.name || '', wanted: w.police?.stars || 0, laps: L.length ? Math.floor(Math.min(...L) / 60) + ':' + String(Math.round(Math.min(...L) % 60)).padStart(2, '0') : 0, helped: Object.keys(w.life.D?.done || {}).length, towns: Object.keys(w.life.D?.towns || {}).length, wind: w.a.env.p.wind }; }
  hush() { if (this.spoke) { try { speechSynthesis.cancel(); } catch { /* no voices */ } this.spoke = false; } }
  speak(text) { this.line = text; this.lineT = 9; this.w.say('“' + text + '”', 6500); try { const v = speechSynthesis.getVoices().filter(v => v.localService && /^en/i.test(v.lang)), pick = v.find(q => /en.ZA/i.test(q.lang)) || v.find(q => /en.GB/i.test(q.lang)) || v[0]; if (!pick || !this.w.a.fx.sound) return; const u = new SpeechSynthesisUtterance(text); u.voice = pick; u.rate = 1.02; u.volume = .75; speechSynthesis.speak(u); this.spoke = true; } catch { /* no voices: the words are on screen */ } }
  update(dt) {
    this.checkLive();
    const w = this.w, fx = w.a.fx, s = this.activeStation(), C = fx?.sound && fx.audio?.state === 'running' ? fx.audio : null;
    if (this.lineT > 0) this.lineT -= dt; if (!s || !C || this.quiet()) { if (this.bus) { this.bus.gain.setTargetAtTime(0, this.bus.context.currentTime, .08); } this.hush(); this.next = -1; this.said = null; return; }
    if (!this.bus) { this.bus = C.createGain(); this.bus.gain.value = 0; const lo = C.createBiquadFilter(), hi = C.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 160; lo.gain.value = 3; hi.type = 'lowpass'; hi.frequency.value = 9000; this.bus.connect(lo); lo.connect(hi); hi.connect(fx.out); }
    const t = this.now(), a = onAir(s, t), L = barLen(s); this.bus.gain.setTargetAtTime((a.talk && !s.talk ? .23 : s.talk ? .20 : .72) * (w.shell?.score?.vol.radio ?? 1), C.currentTime, .15);
    if (this.next < 0) this.next = Math.ceil(t / L * 16) ; const mark = s.id + (s.talk ? Math.floor(a.bar / 6) : a.talk ? a.song : ''); if (a.talk && this.said !== mark ) { this.said = mark; this.speak(say(s, s.talk ? Math.floor(a.bar / 6) : a.song, this.facts())); }
    // hand the next quarter of a second to the audio clock
    while (this.next * L / 16 < t + .25) { const bar = Math.floor(this.next / 16), st = this.next % 16; if (this.cb !== s.id + bar) { this.cb = s.id + bar; this.cur = score(s, bar); } const at = C.currentTime + this.next * L / 16 - t + (st % 2 ? s.swing * L / 16 : 0); if (at > C.currentTime - .02) for (const [k, v, n, vel, len] of this.cur) if (k === st) this.voice(C, v, n, vel, Math.max(C.currentTime, at), len * L / 16); this.next++; }
  }
  voice(C, v, n, vel, t, len) {
    const out = this.bus, env = (g, a, peak, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + d); }, osc = (type, f, peak, a, d, to, node = out, det = 0) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + Math.min(d, .13)); o.detune.value = det; env(g, a, peak, d); o.connect(g); g.connect(node); o.start(t); o.stop(t + d + .02); return o; }, filt = (type, f, q = .7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; };
    const hiss = (type, f, q, peak, d) => { if (!this.nb) { this.nb = C.createBuffer(1, C.sampleRate * .5, C.sampleRate); const D = this.nb.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = h1(i, 11) * 2 - 1; } const b = C.createBufferSource(), g = C.createGain(); b.buffer = this.nb; env(g, .002, peak, d); b.connect(g); g.connect(filt(type, f, q)); b.start(t, h1(t * 1e3 | 0) * .2); b.stop(t + d + .02); }, f = n ? hz(n) : 0;
    switch (v) {
      case 'kick': osc('sine', n ? 170 : 125, vel, .002, n ? .3 : .24, n ? 41 : 46); break; case 'shaker': hiss('highpass', 6800, .5, vel * .3, .05); break; case 'hat': hiss('highpass', 8200, .7, vel * .42, .045); break; case 'rim': osc('triangle', 1650, vel * .24, .001, .035); hiss('bandpass', 2600, 2, vel * .3, .04); break;
      case 'clap': hiss('bandpass', 1500, 1.1, vel * .85, .15); hiss('highpass', 3500, .6, vel * .2, .09); break; case 'brush': hiss('bandpass', 3200, .5, vel * .4, .2); break; case 'tom': osc('sine', f * 1.5, vel * .6, .002, .16, f * .8); break;
      case 'log': { const b = filt('lowpass', 900, 3); osc('sine', f * 1.9, vel * .72, .003, len * 1.15, f); osc('triangle', f * 2, vel * .3, .002, len * .6, f, b); osc('square', f, vel * .07, .002, len * .3, 0, b); break; }
      case 'bass': { const b = filt('lowpass', 520, 2); osc('square', f, vel * .32, .005, len, 0, b); osc('sine', f, vel * .4, .005, len); break; } case 'upright': osc('triangle', f, vel * .5, .006, len * 1.1); osc('sine', f * 2, vel * .1, .002, len * .3); break;
      case 'keys': osc('sine', f, vel * .5, .004, len * 1.9 + .25); osc('triangle', f * 2, vel * .1, .002, len * .7 + .1); osc('sine', f * 4.01, vel * .035, .001, .12); break; case 'organ': osc('sine', f, vel * .45, .006, len); osc('sine', f * 2, vel * .3, .006, len); osc('sine', f * 3, vel * .12, .006, len); break;
      case 'pad': { const b = filt('lowpass', 700, .6); osc('sawtooth', f, vel * .12, len * .3, len * 1.1, 0, b, -7); osc('sawtooth', f, vel * .12, len * .3, len * 1.1, 0, b, 7); break; } case 'stab': { const b = filt('bandpass', 1100, 2.4); osc('sawtooth', f, vel * .4, .003, len + .08, 0, b); osc('sawtooth', f * 1.5, vel * .25, .003, len + .06, 0, b); break; }
      case 'whistle': osc('sine', f, vel * .4, .03, len); break; case 'guitar': { const b = filt('lowpass', 2300, .8); osc('triangle', f, vel * .42, .003, len + .5, 0, b); osc('sawtooth', f, vel * .07, .002, len * .5 + .15, 0, b, 4); break; }
      case 'sax': case 'slide': { const b = filt('bandpass', v === 'sax' ? 1150 : 1700, .9), o = osc('sawtooth', f * (v === 'sax' ? .97 : .94), vel * .52, .035, len + .1, f, b), l = C.createOscillator(), g = C.createGain(); l.frequency.value = 5.3; g.gain.value = f * .009; l.connect(g); g.connect(o.frequency); l.start(t + .1); l.stop(t + len + .12); break; }
    }
  }
  dispose() { this.disconnectLive(); this.directory.dispose(); this.phone = false; this.liveChoice = this.preferredLive = null; this.liveMode = 'off'; this.liveFallback = this.cabinSeen = false; this.hush(); this.bus?.disconnect(); this.bus = null; }
}
