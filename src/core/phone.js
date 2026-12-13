// The smartphone: one Device (device.js) with nine apps that read REAL game state, plus the progress that lives in the game save (gamesave.js), never in the project:
//   Messages  race results, rewards, a good-morning after sleep           Map      route, checkpoints, your position and every car, heading-up
//   Music     three generated tracks (WebAudio, no files), volume          Weather  rain, wet roads, wind, cloud and the clock from the world's own state
//   Wallet    balance, transactions, vehicles owned with their odometers  Camera   a full-screen viewfinder that saves a still of the world
// Persisted: wallet, vehicle ownership and odometers, messages, photo count, music track and volume, race rewards claimed. Core commands: phone.open, phone.close, phone.state, phone.message.
import { Device } from './device.js';
import { drawMap } from './minimap.js';
import { VEHICLES } from './carmodel.js';
import { stream } from './rng.js';
const RND = stream('core/phone');

const W = 512, H = 1024, fmtT = t => { const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const TRACKS = [{ name: 'Harbour lights', bpm: 92, root: 45, chord: [[0, 7, 12, 16], [5, 9, 12, 17], [3, 7, 10, 15], [7, 11, 14, 19]] }, { name: 'Wet asphalt', bpm: 110, root: 40, chord: [[0, 3, 7, 12], [8, 12, 15, 20], [5, 8, 12, 17], [10, 14, 17, 22]] }, { name: 'After hours', bpm: 78, root: 48, chord: [[0, 4, 7, 11], [2, 5, 9, 12], [7, 11, 14, 17], [4, 7, 11, 16]] }];
const PRICES = { compact: 400, utility: 900 };

class Music {
  constructor(app) { this.a = app; this.on = false; this.i = app.save.get('phone.music') || 0; this.step = 0; this.timer = null; this.next0 = 0; this.out = null; }
  ctx() { const fx = this.a.fx; if (fx && !fx.audio) fx.unlock && fx.unlock(); const c = fx && fx.audio; if (!c || c.state !== 'running') return null; if (!this.out) { this.out = c.createGain(); this.out.gain.value = this.a.save.get('phone.volume') ?? 0.6; this.out.connect(fx.out || c.destination); } return c; }
  vol(v) { v = Math.min(1, Math.max(0, v)); this.a.save.set('phone.volume', +v.toFixed(2)); if (this.out) this.out.gain.setTargetAtTime(v * 0.9, this.out.context.currentTime, 0.05); }
  play(i) { const c = this.ctx(); if (!c) { this.on = false; return false; } if (i != null) { this.i = (i + TRACKS.length) % TRACKS.length; this.a.save.set('phone.music', this.i); } this.on = true; this.step = 0; this.next0 = c.currentTime + 0.05; clearInterval(this.timer); this.timer = setInterval(() => this.sched(), 60); this.a.events.emit('music.play', { track: TRACKS[this.i].name }); return true; }
  pause() { this.on = false; clearInterval(this.timer); this.a.events.emit('music.pause', {}); }
  note(c, f, t, d, type, g) { const o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.015); e.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(e); e.connect(this.out); o.start(t); o.stop(t + d + 0.05); }
  sched() { const c = this.a.fx && this.a.fx.audio; if (!c || !this.on || !this.out) return; const T = TRACKS[this.i], dur = 60 / T.bpm / 2, hz = m => 440 * Math.pow(2, (m - 69) / 12); while (this.next0 < c.currentTime + 0.25) { const s = this.step, bar = Math.floor(s / 8) % T.chord.length, ch = T.chord[bar], t = this.next0; this.note(c, hz(T.root + 12 + ch[s % 4]), t, dur * 2.2, 'triangle', 0.12); if (s % 8 === 0) this.note(c, hz(T.root - 12 + ch[0]), t, dur * 7, 'sine', 0.22); if (s % 2 === 1) { const n = c.createBufferSource(), b = c.createBuffer(1, 2205, c.sampleRate), d = b.getChannelData(0), e = c.createGain(); for (let k = 0; k < d.length; k++) d[k] = (RND() * 2 - 1) * (1 - k / d.length); n.buffer = b; e.gain.value = 0.05; n.connect(e); e.connect(this.out); n.start(t); } this.next0 += dur; this.step++; } }
  get name() { return TRACKS[this.i].name; }
}

export function createPhone(app) {
  const S = app.save, music = new Music(app), msgs = () => S.get('phone.messages') || [];
  const say = (from, text) => { S.push('phone.messages', { from, text, t: app.env ? app.env.p.time : 0, n: Date.now() }, 40); app.events.emit('phone.message', { from, text }); };
  const tx = (what, amount) => S.push('phone.tx', { what, amount, n: Date.now() }, 40);
  if (!msgs().length) say('Ines', 'Rain is meant to ease around midnight. Race at the harbour circuit when you are ready. First prize is 600.');
  app.events.on('race.reward', e => { say('Harbour circuit', 'Payout received: ' + e.cash + '.'); tx('Race prize', e.cash); });
  app.events.on('race.results', e => say('Harbour circuit', e.total != null ? 'You finished ' + e.place + ' of ' + e.of + ' in ' + (e.total / 60 | 0) + ':' + (e.total % 60).toFixed(1).padStart(4, '0') + '.' : 'Race over.'));
  app.events.on('time.advanced', e => say('Ines', 'Good morning. You slept ' + e.hours + ' hours. It is ' + fmtT(e.time) + '.'));
  const txt = (g, s, x, y, size, col = '#f4efe6', align = 'left', weight = 500) => { g.fillStyle = col; g.font = weight + ' ' + size + 'px system-ui,sans-serif'; g.textAlign = align; g.fillText(s, x, y); };
  const title = (g, s) => txt(g, s, 32, 112, 40, '#f4efe6', 'left', 300);
  const card = (g, x, y, w, h, fill = 'rgba(255,255,255,.07)') => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, 22); g.fill(); };
  const button = (d, g, label, x, y, w, h, f, hot) => { g.fillStyle = hot ? '#e9dfc8' : 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill(); txt(g, label, x + w / 2, y + h / 2 + 8, 24, hot ? '#14110c' : '#f4efe6', 'center', 600); d.hit(x, y, w, h, f); };
  const rainWord = r => r < 0.05 ? 'Dry' : r < 0.3 ? 'Light rain' : r < 0.65 ? 'Rain' : 'Heavy rain';
  const tones = { Ripple:[523,659,784], Orbit:[880,660,440], Silent:[] };
  function ring() {
    const notes=tones[S.get('phone.tone')] || tones.Ripple;
    if (!notes.length || !app.fx.sound) return;
    const ctx=music.ctx(); if (!ctx) return;
    notes.forEach((hz,i)=>{
      const t=ctx.currentTime+i*.15, osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.frequency.value=hz; gain.gain.setValueAtTime(.08,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
      osc.connect(gain); gain.connect(music.out); osc.start(t); osc.stop(t+.34);
    });
  }
  const apps = [
    { id: 'messages', name: 'Messages', glyph: '✉', color: '#2d6b53', badge: () => Math.max(0, msgs().length - (S.get('phone.seen') || 0)),
      onOpen: () => S.set('phone.seen', msgs().length),
      draw(d, g) { title(g, 'Messages'); const list = msgs().slice().reverse(); let y = 150 - d.scroll; g.save(); g.beginPath(); g.rect(0, 130, W, H - 190); g.clip(); for (const m of list) { const lines = wrap(g, m.text, 400, 24); const h = 70 + lines.length * 32; card(g, 24, y, 464, h); txt(g, m.from, 46, y + 38, 24, '#e9dfc8', 'left', 700); txt(g, fmtT(m.t), 464, y + 38, 20, '#8f959a', 'right'); lines.forEach((l, i) => txt(g, l, 46, y + 76 + i * 32, 24, '#e8e4dc')); y += h + 14; } g.restore(); d.maxScroll = Math.max(0, y + d.scroll - (H - 90)); if (!list.length) txt(g, 'No messages yet.', W / 2, 300, 26, '#8f959a', 'center'); } },
    { id: 'map', name: 'Map', glyph: '◉', color: '#2f5f8a',
      onOpen: d => { d.zoom = d.zoom || 0.9; },
      draw(d, g) { title(g, 'Map'); const R = app.lv && app.lv.rt, race = R && R.race, car = app.driving, P = app.player, c = car ? car.cp : P.pos, yaw = car ? car.yaw() : P.ryaw; d.mc = d.mc || document.createElement('canvas'); d.mc.width = d.mc.height = 440; const dots = (R ? R.cars : []).map(v => ({ x: v.cp.x, z: v.cp.z, c: v === car ? '#fff' : v.ai ? '#f0b86a' : '#6fa9ff', r: 5 })); drawMap(d.mc.getContext('2d'), 440, { center: [c.x, c.z], heading: yaw + Math.PI, scale: d.zoom, route: race && race.gates.length ? race.gates.map(q => [q.x, q.z]) : null, closed: true, next: race && race.player ? race.player.p % race.N : 0, dots }); g.drawImage(d.mc, 36, 150); txt(g, 'x ' + c.x.toFixed(0) + '   z ' + c.z.toFixed(0), W / 2, 640, 22, '#9ea3a8', 'center'); button(d, g, '+', 120, 690, 120, 70, () => { d.zoom = Math.min(3, d.zoom * 1.4); }); button(d, g, '−', 272, 690, 120, 70, () => { d.zoom = Math.max(0.25, d.zoom / 1.4); }); txt(g, race && race.gates.length ? 'Route: ' + race.cfg.name : 'No route in this level', W / 2, 820, 24, '#e8e4dc', 'center'); } },
    { id: 'music', name: 'Music', glyph: '♪', color: '#8a4f6b',
      draw(d, g) { title(g, 'Music'); card(g, 24, 150, 464, 330); g.fillStyle = '#1a1c20'; g.beginPath(); g.roundRect(64, 180, 384, 220, 18); g.fill(); const t = d.t * 3; for (let i = 0; i < 24; i++) { const h = music.on ? 20 + Math.abs(Math.sin(t + i * 0.7)) * 110 * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.31))) : 10; g.fillStyle = '#e9dfc8'; g.fillRect(80 + i * 15.4, 390 - h, 9, h); } txt(g, music.name, W / 2, 448, 30, '#f4efe6', 'center', 600); txt(g, TRACKS.length + ' tracks · generated live', W / 2, 560, 20, '#8f959a', 'center');
        button(d, g, '◀◀', 60, 590, 110, 80, () => { music.play(music.i - 1); }); button(d, g, music.on ? 'Pause' : 'Play', 190, 590, 132, 80, () => { music.on ? music.pause() : music.play(); }, !music.on); button(d, g, '▶▶', 342, 590, 110, 80, () => { music.play(music.i + 1); });
        const v = S.get('phone.volume') ?? 0.6; txt(g, 'Volume ' + Math.round(v * 100) + '%', 40, 740, 24, '#e8e4dc'); button(d, g, '−', 300, 700, 80, 60, () => music.vol(v - 0.1)); button(d, g, '+', 400, 700, 80, 60, () => music.vol(v + 0.1)); if (!(app.fx && app.fx.audio && app.fx.audio.state === 'running')) txt(g, 'Tap Play to start audio', W / 2, 840, 22, '#f0b86a', 'center'); } },
    { id: 'weather', name: 'Weather', glyph: '☂', color: '#4a5b6e',
      draw(d, g) { title(g, 'Weather'); const W_ = app.weather, rain = W_ ? W_.rain : 0, wet = W_ ? W_.wet : 0, env = app.env ? app.env.p : { time: 12, cloud: 0, wind: 0 }; txt(g, rainWord(rain), 40, 250, 64, '#f4efe6', 'left', 300); txt(g, 'Here, ' + fmtT(env.time), 40, 296, 24, '#9ea3a8'); const rows = [['Rain', Math.round(rain * 100) + '%'], ['Road surface', wet < 0.08 ? 'Dry' : wet < 0.5 ? 'Damp' : 'Wet'], ['Wind', (env.wind * 12).toFixed(1) + ' m/s'], ['Cloud cover', Math.round(env.cloud * 100) + '%'], ['Grip', Math.round((1 - 0.3 * wet) * 100) + '%'], ['Daylight', app.lightpool && app.lightpool.night > 0.5 ? 'Night' : app.env && app.env.day > 0.6 ? 'Day' : 'Dusk or dawn']]; rows.forEach((r, i) => { card(g, 24, 340 + i * 96, 464, 82); txt(g, r[0], 46, 392 + i * 96, 26, '#cfcac0'); txt(g, r[1], 466, 392 + i * 96, 28, '#f4efe6', 'right', 600); }); } },
    { id: 'wallet', name: 'Wallet', glyph: '$', color: '#7b6a2f',
      draw(d, g) { title(g, 'Wallet'); card(g, 24, 140, 464, 150, 'rgba(233,223,200,.14)'); txt(g, 'Balance', 46, 188, 22, '#c9c3b6'); txt(g, '$ ' + Math.round(S.get('wallet')).toLocaleString('en-US'), 46, 254, 62, '#f4efe6', 'left', 300);
        let y = 320 - d.scroll; txt(g, 'Vehicles', 32, y, 24, '#9ea3a8', 'left', 600); y += 20; const owned = S.get('vehicles.owned') || []; for (const id of Object.keys(VEHICLES)) { const v = VEHICLES[id], has = owned.includes(id), odo = (S.get('vehicles.odo.' + id) || 0) / 1000; card(g, 24, y, 464, 120); txt(g, v.name, 46, y + 44, 28, '#f4efe6', 'left', 600); txt(g, has ? odo.toFixed(1) + ' km driven' : '$ ' + PRICES[id], 46, y + 84, 22, '#9ea3a8'); if (has) txt(g, 'Owned', 466, y + 52, 24, '#7fd197', 'right', 600); else button(d, g, 'Buy', 358, y + 28, 110, 64, () => buy(id), S.get('wallet') >= PRICES[id]); y += 134; }
        y += 6; txt(g, 'Recent', 32, y + 10, 24, '#9ea3a8', 'left', 600); y += 30; const list = (S.get('phone.tx') || []).slice().reverse(); for (const t of list.slice(0, 8)) { card(g, 24, y, 464, 70); txt(g, t.what, 46, y + 44, 24, '#e8e4dc'); txt(g, (t.amount >= 0 ? '+' : '−') + '$' + Math.abs(t.amount), 466, y + 44, 26, t.amount >= 0 ? '#7fd197' : '#f08a5d', 'right', 600); y += 82; } if (!list.length) txt(g, 'No transactions yet', W / 2, y + 40, 22, '#8f959a', 'center'); d.maxScroll = Math.max(0, y + d.scroll - (H - 90)); } },
    { id: 'camera', name: 'Camera', glyph: '◎', color: '#555a62', badge: () => 0,
      onOpen: d => { d.camOpen(); },
      draw(d, g) { title(g, 'Camera'); txt(g, (S.get('phone.photos') || 0) + ' photos saved', W / 2, 300, 28, '#e8e4dc', 'center'); txt(g, 'Opening the viewfinder…', W / 2, 360, 22, '#8f959a', 'center'); } },
    { id:'calls', name:'Calls',glyph:'☎',color:'#298461',
      onOpen(d){ d.call=null; },
      draw(d,g){
        title(g,'Calls');
        if(d.call){
          const {person,start}=d.call;
          const seconds=Math.floor(d.t-start);
          txt(g,person.name,256,315,42,'white','center');
          txt(g,!person.alive?'Unavailable':seconds<2?'Calling…':'Connected · '+(seconds-2)+' s',256,388,26,'#95dac4','center');
          if(person.alive && seconds>=2 && !d.call.answered){
            d.call.answered=true;
            const metres=Math.round(person.pos.distanceTo(app.player.pos));
            say(person.name,'I’m '+metres+' m away. '+(person.fall?'Give me a second.':'See you here.'));
            app.events.emit('phone.call',{actor:person.id,distance:metres});
          }
          button(d,g,'End call',116,760,280,90,()=>{d.call=null;},true);
          return;
        }
        const people=app.combat.actors.filter(p=>p!==app.player && p.alive).slice(0,7);
        if(!people.length) txt(g,'No other characters in play',32,210,26);
        people.forEach((p,i)=>button(d,g,p.name+'  ·  '+Math.round(p.pos.distanceTo(app.player.pos))+' m',32,160+i*108,448,90,()=>{
          d.call={person:p,start:d.t};ring();
        }));
      }},
    { id:'gallery',name:'Gallery',glyph:'▧',color:'#a74f60',
      onOpen(d){ d.photoIndex=d.photos.length-1; },
      draw(d,g){
        title(g,'Gallery');
        const url=d.photos[d.photoIndex];
        if(!url){ txt(g,'Take a photo with Camera',32,210,26); return; }
        if(d.preview?.src!==url){
          const image=d.preview=new Image(); image.onload=()=>{d.dirty=true;}; image.src=url;
        }
        const im=d.preview;
        if(im.naturalWidth){
          const scale=Math.min(464/im.naturalWidth,640/im.naturalHeight);
          const w=im.naturalWidth*scale,h=im.naturalHeight*scale;
          g.drawImage(im,(W-w)/2,470-h/2,w,h);
        }
        for(const sign of [-1,1]) button(d,g,sign<0?'‹':'›',sign<0?30:368,835,114,88,()=>{
          d.photoIndex=(d.photoIndex+sign+d.photos.length)%d.photos.length;
        });
        txt(g,(d.photoIndex+1)+' / '+d.photos.length,256,886,28,'white','center');
      }},
    { id:'settings',name:'Settings',glyph:'⚙',color:'#536787',
      draw(d,g){
        if(app.player?.soma) {
          const ch=app.player.character;
          button(d,g,ch.restoreSurface?'Restore outfit':'Mannequin',32,580,448,70,()=>{
            if(ch.model) ch.setInspection(!ch.restoreSurface);
            else app.ui.toast('Character is still loading.');
          },!!ch.restoreSurface);
        }
        if(app.player?.soma) button(d,g,app.player.board?'Skateboard · On':'Skateboard · Off',32,844,448,84,
          ()=>app.core.exec({cmd:'soma.skate',enabled:!app.player.board}),!!app.player.board);
        title(g,'Settings');txt(g,'Ringtone',32,204,28);
        Object.keys(tones).forEach((name,i)=>button(d,g,name,32,244+112*i,448,90,()=>{
          S.set('phone.tone',name);ring();
        },name===(S.get('phone.tone')||'Ripple')));
        txt(g,'Music and ringtone volume',32,682,26);
        for(const sign of [-1,1]) button(d,g,sign<0?'−':'+',sign<0?32:366,725,114,88,()=>music.vol((S.get('phone.volume')??.5)+sign*.1));
        txt(g,Math.round((S.get('phone.volume')??.5)*100)+'%',256,780,26,'white','center');
      }},
  ];
  function wrap(g, text, maxW, size) { g.font = '500 ' + size + 'px system-ui,sans-serif'; const out = []; let line = ''; for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
  function buy(id) { const owned = S.get('vehicles.owned') || [], price = PRICES[id]; if (owned.includes(id)) return; if (S.get('wallet') < price) { app.ui && app.ui.toast('Not enough money for ' + VEHICLES[id].name); return; } S.add('wallet', -price); S.push('vehicles.owned', id, 20); tx(VEHICLES[id].name, -price); say('Dealer', 'Your ' + VEHICLES[id].name + ' is registered to you.'); app.events.emit('vehicle.bought', { model: id, price }); }
  const d = new Device(app, { name: 'n0ise', apps, statusLeft: dv => (S.get('wallet') != null ? '$' + Math.round(S.get('wallet')) : '') });
  const endFull0 = d.endFull.bind(d); d.endFull = () => { if (app.capture && app.capture.recording) app.capture.stop(); endFull0(); };   // closing the camera any way saves a running take
  d.music = music; d.photos = []; d.say = say; d.buy = buy;
  // the camera app is full screen: the phone steps aside, the normal camera returns, a shutter saves a still of the world
  d.camOpen = () => {
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:48;pointer-events:none;display:grid;font:600 13px system-ui'; el.innerHTML = '<div style="position:absolute;inset:max(14px,env(safe-area-inset-top)) 14px 14px 14px;border:2px solid rgba(255,255,255,.55);border-radius:22px"></div><div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:1px solid rgba(255,255,255,.6)"></div><button id="cam-shot" aria-label="Take photo" style="pointer-events:auto;position:absolute;left:50%;bottom:calc(36px + env(safe-area-inset-bottom));width:72px;height:72px;margin-left:-36px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.85);cursor:pointer"></button><button id="cam-done" style="pointer-events:auto;position:absolute;right:20px;bottom:calc(52px + env(safe-area-inset-bottom));min-width:64px;min-height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.6);color:#f4efe6;font:600 14px system-ui;cursor:pointer">Done</button><button id="cam-flip" aria-label="Switch camera" style="pointer-events:auto;position:absolute;left:20px;bottom:calc(52px + env(safe-area-inset-bottom));min-width:64px;min-height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.6);color:#f4efe6;font:600 14px system-ui;cursor:pointer">Selfie</button><div id="cam-zoom" style="pointer-events:auto;position:absolute;left:50%;bottom:calc(124px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px">' + [1, 2, 4].map(z => '<button data-z="' + z + '" style="min-width:44px;min-height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.55);color:#f4efe6;font:600 13px system-ui;cursor:pointer">' + z + '×</button>').join('') + '</div><div id="cam-flash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s"></div>';
    d.beginFull(el); el.querySelector('#cam-shot').onclick = () => { d.want = true; app.capture.still(); }; const done = () => { if (app.capture.recording) app.capture.stop(); app.capture.release(row); removeEventListener('keydown', esc, true); d.selfie = false; d.zoom = 1; d.endFull(); d.go('home'); }, row = app.capture.controls(el), esc = e => { if (d.full !== el) { removeEventListener('keydown', esc, true); return; } if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(); } };   // Rec and Mark sit above the shutter; Escape closes the viewfinder, not Play
    addEventListener('keydown', esc, true); el.querySelector('#cam-done').onclick = done; d.camDone = done; d.camEl = el; d.selfie = false; d.zoom = 1;
    const flip = el.querySelector('#cam-flip'); flip.onclick = () => { d.selfie = !d.selfie; flip.textContent = d.selfie ? 'Back' : 'Selfie'; };
    const zs = [...el.querySelectorAll('[data-z]')], mark = () => zs.forEach(b => { b.style.background = +b.dataset.z === d.zoom ? 'rgba(244,239,230,.9)' : 'rgba(18,18,20,.55)'; b.style.color = +b.dataset.z === d.zoom ? '#111' : '#f4efe6'; }); zs.forEach(b => { b.onclick = () => { d.zoom = +b.dataset.z; mark(); }; }); mark();
  };
  d.afterRender = () => { if (!d.want) return; d.want = false; try { const url = app.renderer.domElement.toDataURL('image/jpeg', 0.7); d.photos.push(url); if (d.photos.length > 8) d.photos.shift(); S.add('phone.photos', 1); app.events.emit('phone.photo', { count: S.get('phone.photos') }); const f = d.camEl && d.camEl.querySelector('#cam-flash'); if (f) { f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; }); } app.fx && app.fx.play('pickup', 0.5); } catch (e) { app.ui && app.ui.toast('Could not save the photo: ' + (e.message || e)); } };
  // a button for touch screens (the O key does the same on a keyboard; Tab stays lock-on)
  const b = document.createElement('button'); b.id = 'phone-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Phone'); b.textContent = '▯'; b.style.cssText = 'position:fixed;z-index:24;right:max(14px,env(safe-area-inset-right));top:calc(104px + env(safe-area-inset-top));width:48px;height:48px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(18,18,20,.5);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#f4efe6;font:600 22px system-ui;box-shadow:inset 0 1px 0 rgba(255,255,255,.22);cursor:pointer;display:none'; b.onclick = () => { const r = d.toggle(); if (!r.ok) app.ui && app.ui.toast(r.msg); }; (document.getElementById('ui') || document.body).appendChild(b); d.btnEl = b;
  const key = e => { if ((e.key === 'o' || e.key === 'O') && !e.ctrlKey && !e.metaKey && app.mode === 'explore' && !e.repeat && (app.session.owner() === 'play' || app.session.owner() === 'phone')) { e.preventDefault(); const r = d.toggle(); if (!r.ok) app.ui && app.ui.toast(r.msg); } }; addEventListener('keydown', key);
  const upd = d.update.bind(d); d.update = dt => { upd(dt); b.style.display = app.mode === 'explore' && !(app.ui && app.ui.startOpen) && !app.cinematic && !(app.shooter && app.shooter.active) ? 'block' : 'none'; };
  const disp = d.dispose.bind(d); d.dispose = () => { removeEventListener('keydown', key); b.remove(); music.pause(); disp(); };
  return d;
}
