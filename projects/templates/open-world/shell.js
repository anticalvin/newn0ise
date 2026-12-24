// What you see while you play South Africa: the minimap, money, stars, the job in hand, the one thing E does right now, title cards, conversations, shops and the pause screen.
// Black, white and glass. It draws state that life.js, police.js and streetplay.js own and never decides anything itself.
import { CSS as GUN_CSS } from './gunsmith.js';
import { CSS as GYM_CSS } from './gym.js';
import { CSS as LOCK_CSS } from './theft.js';
import { CSS as SPRAY_CSS } from './garage.js';
import { CSS as AIR_CSS } from './afloat.js';
import { clock } from './venues.js';
import { HUBS, STORY, SIDE, TOWNS, progress, nextStory } from './quests.js';
import { nearestCar } from './law.js';
import { LIVE_STATIONS, STATIONS } from './radio.js';
import { HomeComputer } from './home-computer.js';
import { HomeTV } from './home-tv.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => Math.round(n).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ');
const CSS = `
#geohud[data-mode=play]:not([data-god]){display:none!important}
body:has(#za-shell:not([hidden])) #dh-wallet{display:none!important}
body:has(.z-pause.on) #za-play{visibility:hidden}
#za-shell{position:fixed;inset:0;z-index:30;pointer-events:none;color:#fff;font:500 14px/1.4 var(--f-ui,system-ui);--e:cubic-bezier(.22,1.2,.36,1);--g:rgba(12,13,14,.58);--l:rgba(255,255,255,.16)}
#za-shell [hidden]{display:none!important}
#za-shell .z-glass{background:var(--g);border:1px solid var(--l);box-shadow:0 12px 40px #0006,inset 0 1px 0 #ffffff26;backdrop-filter:blur(20px) saturate(1.2);-webkit-backdrop-filter:blur(20px) saturate(1.2)}
#za-shell .z-tr{position:absolute;top:calc(20px + env(safe-area-inset-top));right:calc(24px + env(safe-area-inset-right));text-align:right;text-shadow:0 1px 10px #0009;font-variant-numeric:tabular-nums}
#za-shell .z-cash{font:700 26px/1 var(--f-ui,system-ui);letter-spacing:-.6px}
#za-shell .z-vit{display:flex;justify-content:flex-end;gap:10px;margin-top:9px}#za-shell .z-vit i{display:flex;align-items:center;gap:6px;width:92px}#za-shell .z-vit svg{width:13px;height:13px;flex:none;fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 3px #000a)}#za-shell .z-vit u{flex:1;height:5px;border-radius:5px;background:#0006;box-shadow:0 0 0 1px #ffffff2e;overflow:hidden}#za-shell .z-vit s{display:block;height:100%;border-radius:5px;background:#fff;transform-origin:0 50%;transition:transform .35s}#za-shell .z-vit .low{animation:z-low 1.6s ease-in-out infinite}@keyframes z-low{50%{opacity:.4}}@media(prefers-reduced-motion:reduce){#za-shell .z-vit .low{animation:none;opacity:.7}}
#za-shell .z-gain{height:18px;margin-top:4px;font-weight:600;opacity:0;transition:opacity .3s}
#za-shell .z-gain.on{opacity:1}
#za-shell .z-stars{font-size:20px;letter-spacing:4px;margin-right:-4px}
#za-shell .z-stars i{font-style:normal;opacity:.28}#za-shell .z-stars i.on{opacity:1}
#za-shell .z-stars.hot i.on{animation:z-hot 1s steps(2) infinite}
#za-shell .z-job{position:absolute;top:calc(70px + env(safe-area-inset-top));left:calc(24px + env(safe-area-inset-left));max-width:min(360px,60vw);padding:14px 18px;border-radius:18px;transition:transform .5s var(--e),opacity .3s}
#za-shell .z-job b{display:block;font-size:12px;font-weight:600;opacity:.66}
#za-shell .z-job span{display:block;font-size:17px;font-weight:600;line-height:1.25;margin-top:2px}
#za-shell .z-job em{display:block;font-style:normal;opacity:.75;margin-top:4px;font-variant-numeric:tabular-nums}
#za-shell .z-key{position:absolute;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:8px 18px 8px 8px;border-radius:999px;font-weight:600;white-space:nowrap}
#za-shell .z-key kbd{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:conic-gradient(#fff calc(var(--p,1)*360deg),#ffffff40 0);font:700 15px/1 var(--f-ui,system-ui)}
#za-shell .z-key kbd::before{content:attr(data-k);display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:#fff;color:#0c0d0e}
#za-shell .z-speed{position:absolute;right:calc(24px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));text-align:right;text-shadow:0 1px 10px #0009;font-variant-numeric:tabular-nums}
#za-shell .z-speed b{font:700 52px/.9 var(--f-ui,system-ui);letter-spacing:-2.5px}#za-shell .z-speed span{display:block;opacity:.75}#za-shell .z-speed em{display:block;margin-top:10px;font-style:normal;font-size:13px;opacity:.75}#za-shell .z-speed em:empty{display:none}
/* Dashboard strip is independent of the much wider official player.
   Only an intentional expand opens the player, never automatic cabin entry. */
#za-shell .z-live{position:absolute;right:calc(24px + env(safe-area-inset-right));bottom:calc(178px + env(safe-area-inset-bottom));width:min(184px,calc(100vw - 48px));pointer-events:auto;text-align:right}
#za-shell .z-live button{font:600 12px/1.2 var(--f-ui,system-ui);color:#fff;background:#18191c;border:1px solid #ffffff4d;border-radius:9px;min-height:44px;padding:6px 10px;cursor:pointer}
#za-shell .z-live .z-live-strip{display:flex;gap:4px;align-items:stretch}
#za-shell .z-live .z-live-now{flex:1;min-width:0;text-align:left;overflow:hidden;padding:5px 8px}
#za-shell .z-live .z-live-now strong,#za-shell .z-live .z-live-now small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#za-shell .z-live .z-live-now strong{font-size:12px;line-height:1.3}
#za-shell .z-live .z-live-now small{font-size:10px;opacity:.7;margin-top:2px}
#za-shell .z-live [data-z-live=toggle]{flex:0 0 44px;padding:0;text-align:center;font-size:17px}
#za-shell .z-live .z-live-panel{position:absolute;bottom:calc(100% + 6px);right:0;padding:10px;border-radius:12px;text-align:left;width:min(300px,calc(100vw - 48px));max-height:54vh;overflow:auto;overscroll-behavior:contain}
#za-shell .z-live .z-live-external{font-size:12px;color:#fff;text-decoration:underline;align-self:center;padding:6px} #za-shell .z-live .z-live-help{font-size:12px;opacity:.8;margin:5px 0}
#za-shell .z-stations{position:absolute;top:calc(58px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(820px,92vw);max-height:58vh;overflow:auto;pointer-events:auto;padding:16px;border-radius:18px;text-align:center}
#za-shell .z-stations .z-station-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0}
#za-shell .z-stations button{appearance:none;min-height:56px;min-width:96px;padding:8px 10px;border-radius:10px;border:1px solid #ffffff3a;background:#ffffff15;color:#fff;font:600 12px/1.15 inherit;cursor:pointer}
#za-shell .z-stations button span{display:block;font-size:11px;opacity:.75;margin-top:3px}
#za-shell .z-stations button[aria-pressed=true],#za-shell .z-stations button:focus-visible{border-color:#fff;background:#fff;color:#121314;outline:2px solid #fff8}
#za-shell .z-stations button:disabled{opacity:.35;cursor:not-allowed}
#za-shell .z-live .z-live-player{margin:6px 0}#za-shell .z-live .z-live-tools{display:flex;gap:5px;flex-wrap:wrap}
#za-shell .z-fuel{display:block;width:132px;height:6px;margin:10px 0 0 auto;border-radius:3px;background:#ffffff38;overflow:hidden}#za-shell .z-fuel s{display:block;height:100%;width:100%;background:#fff;transform-origin:left;transition:transform .3s}#za-shell .z-fuel.low{animation:z-hot 1.2s steps(2) infinite}
#za-shell .z-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .6s}#za-shell .z-fade.on{opacity:1}
#za-shell .z-menu{max-height:42vh;overflow:auto;overscroll-behavior:contain;margin:0 -8px;padding:0 8px}
#za-shell .z-card{position:absolute;left:0;right:0;top:34%;text-align:center;text-shadow:0 2px 30px #000a;opacity:0;transform:translateY(12px);transition:opacity .5s,transform .8s var(--e)}
#za-shell .z-card.on{opacity:1;transform:none}
#za-shell .z-card b{display:block;font:700 clamp(38px,6vw,84px)/1 var(--f-ui,system-ui);letter-spacing:-.045em}
#za-shell .z-card span{display:inline-block;margin-top:12px;font-size:18px;max-width:min(620px,86vw)}
#za-shell .z-hurt{position:absolute;inset:0;box-shadow:inset 0 0 160px #000;opacity:0;transition:opacity .25s}
#za-shell .z-pause{position:absolute;inset:0;pointer-events:auto;display:grid;grid-template-columns:minmax(260px,34%) 1fr;background:rgba(6,7,8,.62);backdrop-filter:blur(26px) saturate(.7);-webkit-backdrop-filter:blur(26px) saturate(.7);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
#za-shell .z-pause.on{opacity:1;visibility:visible}
#za-shell .z-nav{display:flex;flex-direction:column;justify-content:center;gap:2px;padding:40px 0 40px clamp(28px,6vw,96px)}
#za-shell .z-nav h2{font:600 15px/1.3 var(--f-ui,system-ui);margin:0 0 22px;opacity:.7}
#za-shell .z-nav button{appearance:none;background:none;border:0;color:#fff;text-align:left;min-height:52px;padding:0;font:700 clamp(28px,3.1vw,44px)/1.12 var(--f-ui,system-ui);letter-spacing:-.035em;opacity:.42;cursor:pointer;transform-origin:left;transition:opacity .2s,transform .4s var(--e)}
#za-shell .z-nav button:is(:hover,:focus-visible,.on){opacity:1;transform:translateX(10px)}
#za-shell .z-page{overflow:auto;padding:clamp(40px,9vh,110px) clamp(24px,5vw,80px) 48px;overscroll-behavior:contain}
#za-shell .z-page h3{font:700 30px/1.1 var(--f-ui,system-ui);letter-spacing:-.03em;margin:0 0 18px}
#za-shell .z-page h4{text-transform:none;letter-spacing:0;font:600 14px/1.2 var(--f-ui,system-ui);opacity:.66;margin:30px 0 6px}
#za-shell .z-row{display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;min-height:56px;padding:10px 0;border:0;border-bottom:1px solid #ffffff1f;background:none;color:#fff;font:500 16px/1.35 var(--f-ui,system-ui);text-align:left}
button.z-row{cursor:pointer;transition:padding .35s var(--e)}#za-shell button.z-row:is(:hover,:focus-visible){padding-left:12px}#za-shell button.z-row:disabled{opacity:.4;cursor:default;padding-left:0}
#za-shell .z-row small{display:block;font-size:13.5px;opacity:.66;font-weight:500}#za-shell .z-row>span:last-child{flex:none;opacity:.8;font-variant-numeric:tabular-nums}
#za-shell .z-cities{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
#za-shell .z-city{position:relative;aspect-ratio:3/4;min-height:220px;max-height:46vh;width:100%;border-radius:22px;overflow:hidden;border:1px solid var(--l);background:#17191b;color:#fff;padding:0;cursor:pointer;text-align:left;font:inherit;transition:transform .5s var(--e)}
#za-shell .z-city:is(:hover,:focus-visible){transform:translateY(-6px)}
#za-shell .z-city svg{position:absolute;inset:0;width:100%;height:100%}
#za-shell .z-city div{position:absolute;left:18px;right:18px;bottom:16px}#za-shell .z-city b{display:block;font:700 23px/1.1 var(--f-ui,system-ui);letter-spacing:-.03em}#za-shell .z-city small{opacity:.8;font-size:13px}
#za-shell .z-keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 48px}
#za-shell .z-keys kbd{font:600 13px/1 var(--f-ui,system-ui);border:1px solid #ffffff4d;border-radius:8px;padding:6px 9px;background:#ffffff14}
#za-shell :is(button):focus-visible{outline:2px solid #fff;outline-offset:4px;border-radius:8px}
#za-shell .z-talk{position:absolute;left:50%;bottom:calc(40px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(620px,92vw);pointer-events:auto;border-radius:26px;padding:24px 26px;animation:z-in .5s var(--e)}
#za-shell .z-talk.side{left:auto;right:calc(28px + env(safe-area-inset-right));bottom:auto;top:50%;transform:translateY(-50%);width:min(460px,46vw);max-height:84vh;overflow:auto;animation:none}
#za-shell .z-talk header{display:flex;justify-content:space-between;gap:16px;align-items:baseline}#za-shell .z-talk header b{font:700 24px/1.1 var(--f-ui,system-ui);letter-spacing:-.03em}#za-shell .z-talk header span{opacity:.66}
#za-shell .z-talk p{font-size:17px;line-height:1.45;margin:10px 0 18px}
#za-shell .z-talk footer{display:flex;flex-wrap:wrap;gap:10px}
#za-shell .z-chips{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 10px}#za-shell .z-chips .z-btn{background:#ffffff1a;color:#fff}#za-shell .z-chips .z-btn.on{background:#fff;color:#0c0d0e}#za-shell .z-step{display:flex;align-items:center;gap:12px}#za-shell .z-step .z-btn{width:46px;padding:0;background:#ffffff1a;color:#fff;font-size:20px}#za-shell .z-step .z-btn:disabled{opacity:.35}#za-shell .z-step b{min-width:76px;text-align:center;font-variant-numeric:tabular-nums}
#za-shell .z-btn{min-height:46px;border-radius:999px;border:1px solid var(--l);background:#ffffff1a;color:#fff;font:600 15px/1 var(--f-ui,system-ui);padding:0 20px;cursor:pointer}#za-shell .z-btn:first-child{background:#fff;color:#0c0d0e}#za-shell .z-btn i{font-style:normal;opacity:.65;margin-left:8px}#za-shell .z-btn:hover{filter:brightness(1.15)}
#za-shell .z-talk .z-row{min-height:50px;padding:4px 0}
@keyframes z-in{from{opacity:0;transform:translate(-50%,40px) scale(.97)}}@keyframes z-hot{50%{opacity:.35}}
@media (max-width:900px){#za-shell .z-pause{grid-template-columns:1fr;align-content:start;overflow:auto}#za-shell .z-nav{padding:40px 24px 0}#za-shell .z-page{overflow:visible}#za-shell .z-cities{grid-template-columns:1fr}#za-shell .z-city{aspect-ratio:16/8}}
@media (prefers-reduced-motion:reduce){#za-shell *{animation:none!important;transition-duration:.01s!important}}
`;
/* one line drawing per city: the mountain and the bay, the towers over the mine dumps, the pier and the stadium arch */
const ART = {
  capetown: '<path d="M0 205L36 196 58 168 74 124 82 112 206 110 214 122 226 160 250 178 268 150 280 172 300 196V400H0Z" fill="#fff" fill-opacity=".14"/><path d="M0 205L36 196 58 168 74 124 82 112 206 110 214 122 226 160 250 178 268 150 280 172 300 196" fill="none" stroke="#fff" stroke-width="2"/><path d="M0 238H300M20 252H210M80 266H290" stroke="#fff" stroke-opacity=".4"/>',
  johannesburg: '<path d="M0 230H28V176H52V206H70V120H96V230H112V150H126V96H131V40H133V96H138V150H150V230H168V136C168 124 214 124 214 136V230H232V188H262V230H300V400H0Z" fill="#fff" fill-opacity=".14"/><path d="M0 230H28V176H52V206H70V120H96V230H112V150H126V96H131V40H133V96H138V150H150V230H168V136C168 124 214 124 214 136V230H232V188H262V230H300" fill="none" stroke="#fff" stroke-width="2"/>',
  durban: '<path d="M40 210C70 60 230 60 260 210" fill="none" stroke="#fff" stroke-width="3"/><path d="M30 210C40 170 90 160 150 160S260 170 270 210Z" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-width="2"/><path d="M0 236C25 224 50 224 75 236S125 248 150 236 200 224 225 236 275 248 300 236M0 262C25 250 50 250 75 262S125 274 150 262 200 250 225 262 275 274 300 262" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>'
};
const KEYS = [['On foot', [['W A S D', 'Move'], ['Shift', 'Run'], ['Space', 'Jump'], ['J or click', 'Punch or fire'], ['Right drag', 'Aim'], ['R', 'Reload'], ['E', 'Interact'], ['Tab', 'Switch to Edit or Play'], ['H', 'Food out of the bag, or away'], ['X', 'Drop what you hold'], ['F', 'Get in, swim out, open doors']]], ['Driving', [['W S', 'Throttle and brake'], ['A D', 'Steer'], ['Space', 'Handbrake'], ['V', 'Change vehicle'], ['; / ← → Enter', 'Radio station picker'], [', .', 'Game radio station'], ['E', 'Petrol, stopped at the pumps'], ['F', 'Get out']]], ['Flying', [['Shift', 'More power, or climb in a helicopter'], ['Space', 'Less power and brakes, or descend'], ['W S', 'Nose up and down, or fly forward'], ['A D', 'Turn'], ['F', 'Get out, on the ground']]], ['On the water', [['W S', 'Ahead and astern'], ['A D', 'Steer'], ['C', 'Dive, while you swim'], ['Space', 'Come up'], ['F', 'Step ashore, or swim']]], ['Anywhere', [['Esc', 'Pause'], ['M', 'Map'], ['Q', 'Equipment'], ['L', 'Dispatch'], ['O', 'Phone'], ['K', 'Trail bike'], ['Y', 'Floatplane']]]];

export class Shell {
  constructor(world) { this.w = world; this.paused = false; this.tab = 'missions'; this.cards = []; this.cardT = 0; this.cash = null; this.slow = 0; this.computer = new HomeComputer(this); this.tv = new HomeTV(this); }
  enter() {
    if (!this.el) {
      const el = this.el = document.createElement('div'); el.id = 'za-shell';
      el.innerHTML = `<style>${CSS}${GUN_CSS}${GYM_CSS}${LOCK_CSS}${SPRAY_CSS}${AIR_CSS}</style><div class="z-hurt"></div><div class="z-fade"></div><div class="z-tr"><div class="z-cash"></div><div class="z-vit"><i role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.5 14.8 3.5 8.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 1.9C20.500 14.800 12 20 12 20Z"/></svg><u><s></s></u></i><i role="meter" aria-label="Food" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 3v18M17 21V3c-2 1.500-3 4-3 7.500h3"/></svg><u><s></s></u></i></div><div class="z-gain"></div><div class="z-stars" role="status" aria-label="Wanted level"></div></div><div class="z-job z-glass" hidden aria-live="polite"><b></b><span></span><em></em></div>
<div class="z-key z-glass" hidden><kbd></kbd><span></span></div><div class="z-speed" hidden><b></b><span></span><i class="z-fuel" role="meter" aria-label="Petrol" aria-valuemin="0" aria-valuemax="100"><s></s></i><em></em></div><div class="z-live" hidden data-ui-allow><div class="z-live-panel z-glass" id="za-live-panel" hidden role="region" aria-label="Official live radio player"><strong>Live radio · Online</strong><p class="z-live-help z-live-status" role="status"></p><div class="z-live-player"></div><div class="z-live-tools"><button type="button" data-z-live="disconnect">Disconnect</button><button type="button" data-z-live="offline">Game radio</button><a class="z-live-external" target="_blank" rel="noopener noreferrer">Open official player ↗</a></div><p class="z-live-help">Internet data · official iono.fm player. Use Play if it does not start. If the player is unavailable, Game radio works offline.</p></div><div class="z-live-strip"><button type="button" class="z-live-now" data-z-live="player" aria-controls="za-live-panel" aria-expanded="false"><strong class="z-live-title">Radio</strong><small class="z-live-state">Tune station</small></button><button type="button" data-z-live="toggle" aria-label="Choose radio station (semicolon)" title="Choose radio station · ;" aria-controls="za-radio-picker" aria-expanded="false">;</button></div></div><div class="z-stations z-glass" hidden role="dialog" aria-modal="true" aria-label="Choose radio station" id="za-radio-picker" data-ui-allow><strong>RADIO · Game paused</strong><p class="z-live-help">← → Select · Enter Play · Esc Return. Online stations use official external players; game radio is offline.</p><div class="z-station-grid">${LIVE_STATIONS.map(x => `<button type="button" data-station="live:${x.id}">${esc(x.name)}<span>Live · Online</span></button>`).join('')}${STATIONS.map((x,i) => `<button type="button" data-station="game:${i}">${esc(x.name)}<span>${esc(x.kind)} · Offline</span></button>`).join('')}<button type="button" data-station="off">Radio off<span>Silence</span></button></div><button type="button" data-station="close">Back · Esc</button></div><div class="z-card" role="status"><b></b><span></span></div><div class="z-talk z-glass" hidden role="dialog"></div>
<div class="z-pause" role="dialog" aria-label="Paused" aria-hidden="true"><nav class="z-nav"><h2></h2><button data-z="resume">Resume</button><button data-z="missions">Missions</button><button data-z="things">Things</button><button data-z="travel">Travel</button><button data-z="map">Map</button><button data-z="controls">Controls</button><button data-z="settings">Settings</button><button data-z="exit">Leave</button></nav><div class="z-page"></div></div>`;
      document.body.append(el); this.q = s => el.querySelector(s); this.$ = { cash: this.q('.z-cash'), gain: this.q('.z-gain'), stars: this.q('.z-stars'), job: this.q('.z-job'), key: this.q('.z-key'), speed: this.q('.z-speed'), card: this.q('.z-card'), talk: this.q('.z-talk'), pause: this.q('.z-pause'), page: this.q('.z-page'), hurt: this.q('.z-hurt'), fade: this.q('.z-fade'), fuel: this.q('.z-fuel'), vit: [...el.querySelectorAll('.z-vit i')], tr: this.q('.z-tr'), liveRadio: this.q('.z-live'), radioPicker: this.q('.z-stations') };
      el.addEventListener('click', e => { const b = e.target.closest('button[data-z]'); if (b && !b.disabled) this.act(b.dataset.z); });
      this.$.liveRadio.addEventListener('pointerdown', e => e.stopPropagation());
      this.$.liveRadio.addEventListener('click', e => { const b = e.target.closest('button[data-z-live]'); if (!b) return; e.stopPropagation(); const r = this.w.radio, x = b.dataset.zLive; this.w.a.input.keys.clear();
        if (x === 'toggle') this.setRadioPicker(!this.radioPicker);
        else if (x === 'player') { if (r.liveChoice) this.radioExpanded = !this.radioExpanded; else this.setRadioPicker(!this.radioPicker); }
        else if (x === 'offline') { r.offlineRadio(); this.radioExpanded = false; }
        else if (x === 'disconnect') { r.stopLive(); this.radioExpanded = false; }
        this.liveRadio();
      });
      this.$.radioPicker.addEventListener('pointerdown', e => e.stopPropagation());
      this.$.radioPicker.addEventListener('click', e => { const b = e.target.closest('button[data-station]'); if (!b || b.disabled) return; e.stopPropagation(); this.pickRadio(b.dataset.station); });
      this.$.pause.addEventListener('pointerover', e => { const b = e.target.closest('.z-nav button'); if (b && e.pointerType === 'mouse' && ['missions', 'things', 'travel', 'controls', 'settings'].includes(b.dataset.z) && b.dataset.z !== this.tab) this.page(b.dataset.z); });
      addEventListener('keydown', e => this.key(e), true); addEventListener('blur', () => { if (this.paused) this.w.a.input.keys.clear(); });
    }
    this.el.hidden = false;
  }
  radioAvailable() { const w = this.w; return !!(w.active && w.ready && w.mode === 'play' && !w.god && !w.profile && !w.home && w.radio.has() && !w.a.ui.modalOpen?.() && !w.radio.quiet()); }
  stationButtons() { return [...this.$.radioPicker.querySelectorAll('.z-station-grid button:not(:disabled)')]; }
  setRadioPicker(on, focus = true) {
    if (!this.$ || on && !this.radioAvailable()) return false;
    this.radioPicker = !!on; this.$.radioPicker.hidden = !on;
    const t = this.q('[data-z-live=toggle]'); t.setAttribute('aria-expanded', String(!!on));
    const w = this.w, r = w.radio; w.a.input.keys.clear(); w.brawl.held = false;
    if (on) {
      if (document.pointerLockElement) document.exitPointerLock();
      const key = r.liveChoice && !r.liveFallback && r.liveMode !== 'off' ? 'live:'+r.liveChoice.id : r.liveMode === 'off' || r.me.radio === -1 ? 'off' : 'game:'+(r.me.radio ?? 0);
      for (const b of this.$.radioPicker.querySelectorAll('[data-station]')) { b.disabled = b.dataset.station.startsWith('live:') && !r.liveEligible(); b.setAttribute('aria-pressed', String(b.dataset.station === key)); }
      const list = this.stationButtons(); (list.find(b => b.dataset.station === key) || list[0])?.focus({ preventScroll: true });
    } else if (focus) { const c = document.getElementById('c') || document.querySelector('canvas'); if (c?.focus) c.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
    return true;
  }
  pickRadio(value) { const r = this.w.radio; if (value === 'close') return this.setRadioPicker(false);
    if (value.startsWith('live:')) { if (!r.connectLive(value.slice(5), this.q('.z-live-player'))) return false; this.radioExpanded = !!r.liveChoice; }
    else if (value === 'off') { r.selectGame(-1); this.radioExpanded = false; } else if (value.startsWith('game:')) { r.selectGame(Number(value.slice(5))); this.radioExpanded = false; }
    this.setRadioPicker(false); this.liveRadio(); return true;
  }
  liveRadio(allowAuto = false) {
    const r = this.w.radio, box = this.$.liveRadio;
    r.checkLive(); if (allowAuto && !this.radioPicker) r.maybeAutoLive(this.q('.z-live-player'));
    box.hidden = !this.radioAvailable();
    if (box.hidden && this.radioPicker) this.setRadioPicker(false, false);
    if (box.hidden || !r.liveChoice) this.radioExpanded = false;
    const panel = this.q('.z-live-panel'); panel.hidden = box.hidden || !r.liveChoice || !this.radioExpanded || !!this.radioPicker;
    const trigger = this.q('[data-z-live=player]'); trigger.setAttribute('aria-expanded', String(!panel.hidden));
    const off = r.liveMode === 'off' || !r.liveFrame && !r.station;
    const title = r.liveFrame ? r.liveChoice?.name || 'Live radio' : off ? 'Radio off' : r.station?.name || 'Game radio';
    const sub = r.liveFrame ? 'Live player · open' : off ? 'Choose station' : r.liveFallback ? 'Game fallback · tune' : 'Game radio · tune';
    const t = this.q('.z-live-title'), q = this.q('.z-live-state');
    if (t.textContent !== title) t.textContent = title; if (q.textContent !== sub) q.textContent = sub;
    trigger.title = r.label() || sub; trigger.setAttribute('aria-label', title + ' · ' + sub);
    const link = this.q('.z-live-external'); link.hidden = !r.liveChoice; if (r.liveChoice && link.href !== r.liveChoice.url + '?layout=mini') link.href = r.liveChoice.url + '?layout=mini';
    const status = this.q('.z-live-status'), message = r.liveFrame ? (r.liveChoice?.name || 'Live radio') + ' · Use Play and volume in the player; if unavailable choose Game radio.' : r.liveChoice ? 'Player unavailable here · Game radio fallback. Open the official player in a new tab if desired.' : '';
    if (status.textContent !== message) status.textContent = message;
    this.q('[data-z-live=disconnect]').disabled = !r.liveFrame;
  }
  owns() { const w = this.w; return !!(w.active && w.ready && !w.profile && this.el && !this.el.hidden); }
  leave() { this.computer.close(false); this.tv.stand(false); if (!this.el) return; this.pause(false); this.shut(); this.el.hidden = true; this.cards.length = 0; this.$.card.classList.remove('on'); this.cash = null; this.$.liveRadio.hidden = true; this.radioExpanded = false; this.radioPicker = false; this.$.radioPicker.hidden = true; this.q('.z-live-panel').hidden = true; this.q('[data-z-live=toggle]').setAttribute('aria-expanded', 'false'); }
  key(e) {
    if (this.computer.key(e) || this.tv.key(e)) return;
    const w = this.w, k = e.key; if (this.radioPicker) {
      const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      eat(); if ((k === 'Escape' || k === ';' || k === 'Enter' || k === ' ') && e.repeat) return;
      if (k === 'Escape' || k === ';') return this.setRadioPicker(false);
      const list = this.stationButtons(), i = list.indexOf(document.activeElement);
      if (k === 'Tab') { const ring = [...list, this.q('[data-station=close]')], j = ring.indexOf(document.activeElement); ring[(j + (e.shiftKey ? -1 : 1) + ring.length) % ring.length]?.focus(); return; }
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k) && list.length) { list[(i + (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1) + list.length) % list.length]?.focus(); return; }
      if (k === 'Enter' || k === ' ') { const b = document.activeElement?.closest?.('[data-station]'); if (b && !b.disabled) this.pickRadio(b.dataset.station); }
      return;
    }
    if (k === ';' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && this.el && this.radioAvailable()) { e.preventDefault(); e.stopImmediatePropagation(); this.setRadioPicker(true); return; }
    if (e.target?.closest?.('.z-live') && ['Enter', ' '].includes(k)) { e.stopImmediatePropagation(); return; } if (!w.active || !w.ready || this.el.hidden || w.profile || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.paused || w.play.panel === 'talk') {
      if (k === 'Tab' || ((k === 'Enter' || k === ' ') && e.target?.tagName === 'BUTTON')) { e.stopImmediatePropagation(); return; } eat(); if (e.repeat && k === 'Escape') return;
      if (k === 'Escape') { if (this.paused) this.pause(false); else w.play.close(); } else if (/^Arrow/.test(k)) { const box = this.paused ? (k === 'ArrowRight' ? this.$.page : k === 'ArrowLeft' || !this.$.page.contains(document.activeElement) ? this.q('.z-nav') : this.$.page) : this.$.talk, l = [...box.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); l[(i + (k === 'ArrowUp' ? -1 : 1) + l.length) % l.length || 0]?.focus(); }
      return;
    }
    if (k !== 'Escape' || e.repeat || w.prompting || w.play.panel || w.a.ui.modalOpen() || w.a.phone?.open || w.a.map?.el?.classList.contains('on')) return; eat(); this.pause(true);
  }
  act(z) {
    const w = this.w, l = w.life; if (z === 'resume') return this.pause(false); if (z === 'things') l.daily.own.pick = 0; if (['missions', 'things', 'travel', 'controls', 'settings'].includes(z)) return this.page(z); if (z.startsWith('own:')) { if (z === 'own:kind:Clothes' && !this.paused) { this.pause(true); this.tab = 'things'; l.daily.own.pick = 0; } return l.daily.own.act(z.slice(4)); }
    if (z === 'close') return w.play.close(); if (z.startsWith('life:')) { this.pause(false); return l.act(z.slice(5)); } this.pause(false);
    if (z === 'map') w.a.map.toggle(true); else if (z === 'exit') w.close(); else if (z === 'jobs' || z === 'wheel') w.play.show(z); else if (z === 'bike') w.tour.start('bike'); else if (z === 'plane') w.tour.start('plane'); else if (z.startsWith('hud:')) w.hud.querySelector('#g' + z.slice(4)).click(); else if (z === 'peak') { const r = w.exec({ cmd: 'world.peak.plan' }, w.a.core); w.say(r.msg); } else if (z === 'edit') w.setMode('edit');
    else if (z.startsWith('set:')) { this.set(z.slice(4)); this.pause(true); this.page('settings'); }
  }
  set(k) { const w = this.w, a = w.a; if (k === 'day') w.dayRate = w.dayRate ? 0 : 1 / 2880; else if (k.startsWith('sky:')) w.exec({ cmd: 'world.weather', state: k.slice(4) }, a.core); else if (k === 'grade') { this.plain = !this.plain; if (this.plain) a.post?.set({ on: false }); else w.applyGrade(); } else if (k.startsWith('t')) { a.env.set({ time: +k.slice(1) }); for (const t of w.tiles.values()) if (t.mBld) t.mBld.userData.u.uNight.value = 1 - a.env.day; } }
  pause(on) {
    if (!this.el || this.paused === on) return; this.paused = on; this.tv.tick(); this.liveRadio(); const w = this.w, p = this.$.pause; p.classList.toggle('on', on); p.setAttribute('aria-hidden', String(!on)); w.a.input.keys.clear(); w.brawl.held = false; if (!on) { if (p.contains(document.activeElement)) document.activeElement.blur(); return; }
    if (document.pointerLockElement) document.exitPointerLock(); w.play.close(); const h = w.a.env.p.time, c = Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); this.q('.z-nav h2').textContent = this.place() + ' · ' + c + ' · R ' + num(w.play.record.credits); this.page(this.tab); this.q('.z-nav [data-z=resume]').focus({ preventScroll: true });
  }
  place() { const w = this.w, ll = w.latLon(); return w.regionKey ? w.region.name : w.placeName(ll.lat, ll.lon); }
  page(t, preview = false) {
    if (!preview) this.tab = t; const w = this.w, l = w.life, D = l.data, row = (a, b, c, z, off) => z ? `<button class="z-row" data-z="${z}"${off ? ' disabled' : ''}><span>${esc(a)}<small>${esc(b)}</small></span><span>${esc(c)}</span></button>` : `<div class="z-row"><span>${esc(a)}<small>${esc(b)}</small></span><span>${esc(c)}</span></div>`; let h = '';
    if (!preview) for (const b of this.el.querySelectorAll('.z-nav button')) b.classList.toggle('on', b.dataset.z === t);
    if (t === 'missions') {
      const q = l.quest, b = l.brief(); h = '<h3>Missions</h3>' + (q ? row(b.name, b.text, 'In progress') + row('Drop this job', 'You can take it again later', '', 'life:drop') : '');
      for (const [k, H] of Object.entries(HUBS)) { const p = progress(k, D.done), n = nextStory(k, D.done), here = w.regionKey === k; h += `<h4>${esc(H.name)} · ${p.done} of ${p.of}</h4>`; for (const s of STORY[k]) { const done = D.done[s.id], next = n === s; h += row(done || next ? s.name : 'Locked', next ? s.intro : done ? 'Passed' : 'Finish the one before it', done ? 'Done' : 'R ' + num(s.pay), next && !q ? (here ? 'life:story:' + s.id : 'life:go:' + k) : null); } }
      h += `<h4>Around the country</h4>` + row('People with work', 'Look for three dots above someone’s head: street corners, mountain paths and farm roads', Object.keys(D.done).filter(i => /[#_]/.test(i)).length + ' helped') + row('Small towns', 'Each one you find pays R 100', Object.keys(D.towns).length + ' of ' + Object.keys(TOWNS).length);
    } else if (t === 'things') h = l.gyms.page(row) + l.daily.own.page();
    else if (t === 'travel') {
      h = '<h3>Travel</h3><div class="z-cities">' + Object.entries(HUBS).map(([k, H]) => `<button class="z-city" data-z="life:go:${k}"><svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k]}</svg><div><b>${esc(H.name)}</b><small>${w.regionKey === k ? 'You are here' : esc(H.line)}</small></div></button>`).join('') + '</div><h4>Get out of the city</h4>'
        + (w.regionKey === 'capetown' ? row('Hike Table Mountain', 'Platteklip Gorge, from the trailhead', '', 'hud:hike') : '') + (!w.regionKey ? row('Climb the nearest peak', 'Timed ascent with checkpoints', '', 'peak') : '') + row('Trail bike', 'From where you stand', 'K', 'bike') + row('Floatplane', 'See it all from above', 'Y', 'plane') + row('Drive the N3', 'Johannesburg to Durban on the real road, in Dispatch', 'L', 'jobs') + row('Swim at Sea Point', 'And take the speedboat out', '', 'hud:sea') + row('16 on Bree', 'Your place, up the lift', '', 'hud:home') + row('Gun shop', 'The nearest one: guns, parts and wraps', '', 'life:gunshop') + row('Spray shop', 'Respray, wraps, wheels, panel beating', '', 'life:sprayway') + row('Fight gym', 'Train, get stronger, fight for money', '', 'life:gymway') + row('Choose on the map', 'Any town in the country', 'M', 'map');
    } else if (t === 'controls') h = '<h3>Controls</h3>' + (w.a.input.pad.active ? [['Controller',[[w.a.input.geoLabels().move,'Move / steer'],['R stick','Look'],[w.a.input.geoLabels().run,'Run'],[w.a.input.geoLabels().timing,'Jump / confirm / handbrake'],[w.a.input.geoLabels().use,'Interact / hold'],[w.a.input.geoLabels().secondary,'Get in / out / lift'],[w.a.input.geoLabels().mode,'Edit / Play'],['Triggers','Drive; brake'],[w.a.input.geoLabels().cancel,'Cancel'],[w.a.input.geoLabels().pause,'Pause'],[w.a.input.geoLabels().radio,'Radio in a car'],[w.a.input.geoLabels().map,'Map'],[w.a.input.geoLabels().phone,'Phone']]]] : KEYS).map(([n, l]) => `<h4>${n}</h4><div class="z-keys">${l.map(([k, v]) => `<div class="z-row"><span>${v}</span><kbd>${k}</kbd></div>`).join('')}</div>`).join('');
    else { const T = w.a.env.p.time; h = '<h3>Settings</h3>' + row('Time passes', 'A day lasts 48 minutes', w.dayRate ? 'On' : 'Off', 'set:day') + [['Morning', 7.2], ['Midday', 12.5], ['Golden hour', 17.6], ['Night', 21.5]].map(([n, v]) => row(n, 'Set the time of day', Math.abs(T - v) < 0.4 ? 'Now' : '', 'set:t' + v)).join('') + '<h4>Weather</h4>' + [['auto', 'By region', 'Highveld storms, Cape wind, Durban showers'], ['fair', 'Clear', ''], ['grey', 'Overcast', ''], ['rain', 'Rain', ''], ['storm', 'Thunderstorm', '']].map(([k, n, s]) => row(n, s, (w.climate?.forced || 'auto') === k ? 'On' : '', 'set:sky:' + k)).join('') + '<h4>Look</h4>' + row('City colour', 'Each city has its own light', this.plain ? 'Off' : 'On', 'set:grade') + row('Edit the world', 'Place things, close roads, fly over the country', '', 'edit') + '<h4>Credits</h4><p>Streets, buildings and places © OpenStreetMap contributors. Terrain from AWS Terrain Tiles. People, crews, shops and stories are fiction.</p>'; }
    if (preview) return h;
    const same = this.drawn === t + l.daily.own.pick, top = this.$.page.scrollTop; this.drawn = t + l.daily.own.pick; this.$.page.innerHTML = h; this.$.page.scrollTop = same ? top : 0;
  }
  // ---------- conversations and shops: they share streetplay's one panel slot, so only one thing is ever open ----------
  open(html, label, side = false) { const w = this.w, t = this.$.talk; if (w.play.panel) w.play.close(); w.play.panel = 'talk'; this.$.key.hidden = true; w.a.input.keys.clear(); w.brawl.held = w.brawl.aiming = false; t.innerHTML = html; t.classList.toggle('side', side); t.setAttribute('aria-label', label); t.hidden = false; t.querySelector('button')?.focus({ preventScroll: true }); if (document.pointerLockElement) document.exitPointerLock(); }
  shut() { if (this.$?.talk) { this.$.talk.hidden = true; this.$.talk.replaceChildren(); } }
  talk(name, role, text, acts, title) { this.open(`<header><b>${esc(name)}</b><span>${esc(title || role)}</span></header><p>${esc(text)}</p><footer>${acts.map(([z, t, n]) => `<button class="z-btn" data-z="${z}">${esc(t)}${n ? `<i>${esc(n)}</i>` : ''}</button>`).join('')}</footer>`, name); }
  shop(s, list, cash, got) { this.menu(s.name, s.road || 'Spaza', list, cash, got, 'life:buy:', true); }
  menu(name, role, list, cash, got, z, rob) { const at = [...this.$.talk.querySelectorAll('button')].indexOf(document.activeElement); this.open(`<header><b>${esc(name)}</b><span>R ${num(cash)}</span></header><p>${got ? esc(got) + '. It is in your hand, or your bag if your hands are full.' : esc(role) + '. What can I get you?'}</p><div class="z-menu">${list.map(([n, p, h], i) => `<button class="z-row" data-z="${z}${i}"${p > cash ? ' disabled' : ''}><span>${esc(n)}<small>Health + ${h}</small></span><span>R ${p}</span></button>`).join('')}</div><footer style="margin-top:18px"><button class="z-btn" data-z="close">Leave</button>${rob ? '<button class="z-btn" data-z="life:rob">Rob the till</button>' : ''}</footer>`, name); if (got && at >= 0) this.$.talk.querySelectorAll('button')[at]?.focus(); }
  /* the screen goes dark, `then` runs, and it comes back */
  fade(then) { const f = this.$.fade; f.classList.add('on'); setTimeout(() => { then(); setTimeout(() => f.classList.remove('on'), 500); }, 700); }
  note(t) { this.w.say(t, 2600); }
  card(title, line, now, hold) { const last = this.cards.at(-1); if (last && last[0] === title) return; if (now) this.cards.length = 0; this.cards.push([title, line, hold ? 3.4 : 3]); if (now) this.cardT = Math.min(this.cardT, 0.3); }
  update(dt) {
    const w = this.w, $ = this.$; if (!this.el) return; this.liveRadio(true); const live = w.mode === 'play' && !w.god && !w.profile; this.el.style.visibility = live || this.paused ? '' : 'hidden';
    this.cardT -= dt; if (this.cardT <= 0) { if ($.card.classList.contains('on')) { $.card.classList.remove('on'); this.cardT = 0.5; } else if (this.cards.length && !this.paused && !w.play.panel) { const [a, b, t] = this.cards.shift(); $.card.querySelector('b').textContent = a; $.card.querySelector('span').textContent = b; $.card.classList.add('on'); this.cardT = t; } }
    const L=w.a.input.geoLabels(); const t = w.life.target; let key = t && (w.play.panel ? null : [L.use, t.text, t.hold]); if (!key && !w.play.panel && !w.driving && !w.home && !w.tour.mode && live && w.region && w.brawl.weapon === 'fists') { const c = this.ride; if (c) key = [L.secondary, c]; } const K = $.key; K.hidden = !key; if (key) { const b = K.firstElementChild; b.dataset.k = key[0]; b.style.setProperty('--p', key[2] === undefined ? 1 : key[2]); if (K.lastElementChild.textContent !== key[1]) K.lastElementChild.textContent = key[1]; }
    this.gainT = (this.gainT || 0) - dt; if (this.gainT <= 0) $.gain.classList.remove('on'); if ((this.slow -= dt) > 0) return; this.slow = 0.12;
    const me = w.walker, car = !w.driving && (Math.hypot(w.car.x - me.x, w.car.z - me.z) < 3.8 && w.car.root.visible ? w.car : nearestCar(w.sim.actors.values(), me.x, me.z, 3.4)), craft = !w.driving && !w.tour.mode && !w.launch.root.visible && !(car === w.car && Math.hypot(w.car.x - me.x, w.car.z - me.z) < 2.6) && w.venues.reach(me.x, me.z); this.ride = craft ? w.venues.verb(craft) : car ? (car === w.car ? 'Drive' : car.vc === 'cashvan' ? 'Take the van' : 'Take the car') : w.law?.theft.job ? null : (q => q ? q.b?.open ? 'Drive' : 'Break in' : null)(!w.driving && w.region && w.law?.theft.find());
    const c = w.play.record?.credits ?? 0; if (c !== this.cash) { if (this.cash != null) { $.gain.textContent = (c > this.cash ? '+ R ' : '\u2212 R ') + num(Math.abs(c - this.cash)); $.gain.classList.add('on'); this.gainT = 2.6; } this.cash = c; $.cash.textContent = 'R ' + num(c); }
    const s = w.police?.stars || 0, sk = s + '/' + (w.police?.heat > 0); if (sk !== this.sk) { this.sk = sk; $.stars.hidden = !s; $.stars.classList.toggle('hot', s > 0); $.stars.innerHTML = '<i></i>'.repeat(0) + [0, 1, 2, 3].map(i => `<i class="${i < s ? 'on' : ''}">★</i>`).join(''); $.stars.setAttribute('aria-label', 'Wanted level ' + s); }
    { const ck = w.a.drivefx?.hud?.clock, h = w.a.env.p.time, t = String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); if (ck && ck.textContent !== t) ck.textContent = t; }
    const b = w.life.brief(); $.job.hidden = !b; if (b) { const [n, x, m] = $.job.children; n.textContent = b.name; x.textContent = b.text; m.textContent = [b.d != null && b.d > 6 ? (b.d > 950 ? (b.d / 1000).toFixed(1) + ' km' : Math.round(b.d / 5) * 5 + ' m') : '', b.left != null ? Math.floor(b.left / 60) + ':' + String(b.left % 60).padStart(2, '0') : ''].filter(Boolean).join(' · '); }
    const boat = w.launch.root.visible, air = w.tour.air, ride = w.tour.mode ? w.tour : boat ? w.launch : null, lap = w.venues.lap; $.speed.hidden = !w.driving && !ride; $.fuel.style.visibility = w.driving ? '' : 'hidden'; if (ride) { $.speed.firstElementChild.textContent = Math.round(Math.abs(ride.speed) * (boat ? 1.944 : 3.6)); $.speed.children[1].textContent = (boat ? 'knots · ' + w.launch.c.name : air ? 'km/h · ' + Math.max(0, Math.round(me.y - Math.max(0, w.heightAt(me.x, me.z)))) + ' m up' + (w.tour.item.c.kind === 'heli' ? '' : ' · power ' + Math.round(air.throttle * 100) + '%') : 'km/h · ' + (w.tour.item?.c.name || (w.tour.mode === 'bike' ? 'Trail bike' : 'Floatplane'))) + (lap && lap.L.time ? ' · ' + clock(lap.L.time) : ''); }
    { const r = $.speed.lastElementChild; if (r.textContent) r.textContent = ''; }
    if (w.driving) { $.speed.firstElementChild.textContent = Math.round(Math.abs(w.car.speed) * 3.6); $.speed.children[1].textContent = 'km/h · ' + w.car.cls.name + (lap && lap.L.time ? ' · ' + clock(lap.L.time) : ''); const D = w.life.daily, v = D.me.fuel; $.fuel.firstElementChild.style.transform = `scaleX(${v.toFixed(3)})`; $.fuel.classList.toggle('low', v < 0.14); $.fuel.setAttribute('aria-valuenow', Math.round(v * 100)); }
    const hp = (w.a.player.hp ?? 100) / (w.a.player.maxHp || 120); $.hurt.style.opacity = hp < 0.4 && w.a.player.hp != null ? (0.4 - hp) * 2 : 0;
    [[hp, .3], [(w.life.gyms?.me.food ?? 80) / 100, .15]].forEach(([v, low], i) => { const o = $.vit[i], n = Math.round(Math.max(0, Math.min(1, v)) * 100); if (o.v === n) return; o.v = n; o.querySelector('s').style.transform = `scaleX(${n / 100})`; o.classList.toggle('low', n < low * 100); o.setAttribute('aria-valuenow', n); });
  }
}
void SIDE;
