import {MZ_DAY_RATE,MZ_DAY_SECONDS} from './day-clock.js';
import {chapterBrief,chapterDispatchBrief,chapterDispatchMenu} from './chapter-one.js';
// What you see while you play South Africa: the minimap, money, stars, the job in hand, the one thing E does right now, title cards, conversations, shops and the pause screen.
// Black, white and glass. It draws state that life.js, police.js and streetplay.js own and never decides anything itself.
import { move, ARROW } from '../../../src/core/spatial.mjs';
import { pursuit } from './action.js';
import { CSS as GUN_CSS } from './gunsmith.js';
import { CSS as GYM_CSS } from './gym.js';
import { CSS as LOCK_CSS } from './theft.js';
import { CSS as SPRAY_CSS } from './garage.js';
import { CSS as AIR_CSS } from './afloat.js';
import { SPRINTS } from './stride.js';
import { padHelp } from '../../../src/core/geo-pad.mjs';
import { clock } from './venues.js';
import { gist } from './daily-rules.js';
import { HUBS, STORY, SIDE, TOWNS, progress, nextStory } from './quests.js';
import { nearestCar } from './law.js';
import { LIVE_STATIONS, liveFor, stationBadge, officialPlayerURL } from './radio.js';
import { HomeComputer } from './home-computer.js';
import { HomeTV } from './home-tv.js';
import { icon } from './hud.js';
import { Score, VOLUME } from './score.js';
import { FOLK_CSS } from './folk.js';
import { THREAT_CSS } from './threat.js';
import { media, CALM } from '../../../src/core/media.js';

// Same-origin, original arrival artwork; an absent/unloaded image never blocks a card.
const sticker=(slug,width,height)=>Object.freeze({src:'assets/core/city-arrival/stickers/'+slug+'.webp',width,height});
export const CITY_ARRIVAL_HOLD=4; // one extra second for the original city decal to be read
export const CITY_ARRIVAL_ART=Object.freeze({capetown:sticker('cape-town',2172,724),johannesburg:sticker('johannesburg',1920,819),durban:sticker('durban',2172,724)});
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
#za-shell .z-acct{margin-top:5px;font:600 13px/1.1 var(--f-ui,system-ui);opacity:.78}#za-shell .z-bank{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:16px 0 4px}#za-shell .z-bank small{display:block;opacity:.66;font-size:13px}#za-shell .z-bank b{font:700 24px/1.2 var(--f-ui,system-ui);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
#za-shell .z-gain{height:18px;margin-top:4px;font-weight:600;opacity:0;transition:opacity .3s}
#za-shell .z-gain.on{opacity:1}
#za-shell .z-stars{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-top:6px}#za-shell .z-stars i svg{display:block;width:24px;height:24px;filter:drop-shadow(0 1px 4px #000a)}
#za-shell .z-stars i{opacity:.28}#za-shell .z-stars i.on{opacity:1}#za-shell .z-stars em{flex-basis:100%;height:0}#za-shell .z-stars b{display:flex;align-items:center;gap:7px;margin:4px 48px 0 0;padding:5px 11px 5px 7px;border-radius:99px;background:rgba(12,13,14,.62);box-shadow:inset 0 0 0 1px #ffffff2e;font:650 12px/1 var(--f-ui,system-ui);text-shadow:none}#za-shell .z-stars b svg{width:16px;height:16px}
body.za-calm .za-left,body.za-calm .z-cash,body.za-calm .z-help{opacity:.28}.za-left,#za-shell .z-cash,#za-shell .z-help{transition:opacity 1.4s}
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
#za-shell .z-seg{display:inline-flex;gap:4px;padding:4px;margin:0 0 14px;border-radius:99px;background:#ffffff14;box-shadow:inset 0 0 0 1px #ffffff1f}#za-shell .z-seg button{min-height:44px;padding:0 22px;border:0;border-radius:99px;background:none;color:#fff;font:600 15px/1 var(--f-ui,system-ui);cursor:pointer}#za-shell .z-seg button[aria-pressed=true]{background:#fff;color:#0c0d0e}
#za-shell .z-vol{display:flex;align-items:center;gap:12px}#za-shell .z-vol button{width:44px;height:44px;border-radius:50%;border:1px solid var(--l);background:#ffffff1a;color:#fff;font:500 20px/1 var(--f-ui,system-ui);cursor:pointer}#za-shell .z-vol button:disabled{opacity:.35;cursor:default}#za-shell .z-vol u{width:min(180px,18vw);height:12px;border-radius:99px;background:#ffffff24;overflow:hidden}#za-shell .z-vol s{display:block;height:100%;border-radius:99px;background:#fff;transition:width .3s var(--e)}#za-shell .z-vol b{min-width:22px;text-align:right;font-variant-numeric:tabular-nums}
#za-shell .z-sw{flex:none;position:relative;width:50px;height:30px;border-radius:99px;background:#ffffff2e;transition:background .25s}#za-shell .z-sw::after{content:'';position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .35s var(--e),background .25s}#za-shell [aria-checked=true] .z-sw{background:#fff}#za-shell [aria-checked=true] .z-sw::after{transform:translateX(20px);background:#0c0d0e}
#za-shell .z-rings{display:flex;flex-wrap:wrap;gap:18px 26px;margin:6px 0 26px}#za-shell .z-ring{position:relative;width:96px;text-align:center}#za-shell .z-ring svg{display:block;width:96px;height:96px;transform:rotate(-90deg)}#za-shell .z-ring circle{fill:none;stroke:#ffffff24;stroke-width:8;stroke-linecap:round}#za-shell .z-ring .v{stroke:#fff}#za-shell .z-ring b{position:absolute;left:0;right:0;top:36px;font:700 23px/1 var(--f-ui,system-ui);font-variant-numeric:tabular-nums}#za-shell .z-ring span{font-size:13px;opacity:.75}
#za-shell .z-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:18px 26px}#za-shell .z-nums b{display:block;font:700 26px/1.1 var(--f-ui,system-ui);letter-spacing:-.03em;font-variant-numeric:tabular-nums}#za-shell .z-nums span{font-size:13px;opacity:.7}
#za-shell .z-stations{position:absolute;top:calc(28px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(980px,94vw);pointer-events:auto;padding:18px 0 14px;border-radius:30px;text-align:center;animation:z-drop .45s var(--e)}@keyframes z-drop{from{opacity:0;transform:translate(-50%,-26px) scale(.97)}}
#za-shell .z-stations>strong{font:700 20px/1.1 var(--f-ui,system-ui);letter-spacing:-.02em}#za-shell .z-stations .z-live-help{font-size:13px;opacity:.72;margin:2px 24px 12px}
#za-shell .z-stations .z-station-grid{display:flex;gap:10px;margin:12px 0 10px;padding:6px 22px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;scroll-padding:0 40%}
#za-shell .z-stations .z-station-grid button{flex:0 0 128px;height:128px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;text-align:left;scroll-snap-align:center;border-radius:20px;padding:13px 14px;font-size:15px;transition:transform .35s var(--e),background .2s}
#za-shell .z-stations button{appearance:none;min-height:46px;padding:8px 22px;border-radius:99px;border:1px solid #ffffff29;background:#ffffff14;color:#fff;font:650 14px/1.15 var(--f-ui,system-ui);cursor:pointer}
#za-shell .z-stations button span{display:block;font-size:12px;font-weight:500;opacity:.7;margin-top:4px}
#za-shell .z-stations button[aria-pressed=true]{background:#ffffff38;border-color:#ffffff80}#za-shell .z-stations button:is(:focus-visible,:hover:not(:disabled)){background:#fff;color:#0c0d0e;outline:0}#za-shell .z-stations .z-station-grid button:focus-visible{transform:scale(1.06)}
#za-shell .z-station-mark{display:grid;place-items:center;flex:none;min-width:38px;height:38px;padding:0 6px;border-radius:10px;color:white;background:linear-gradient(140deg,#ffffff25,transparent 60%),var(--station-color,#52606e);border:1px solid #ffffff30;font:800 12px/1 var(--f-ui,system-ui);letter-spacing:.03em;box-shadow:inset 0 1px 0 #ffffff22}
#za-shell .z-station-grid .z-station-mark{margin-bottom:auto}
#za-shell .z-live .z-live-now{display:flex;gap:8px;align-items:center}#za-shell .z-live .z-live-now .z-station-mark{height:27px;min-width:30px;font-size:10px;border-radius:6px}#za-shell .z-live .z-live-copy{min-width:0;flex:1}
#za-shell .z-station-status:empty{display:none}
#za-shell .z-stations button:disabled{opacity:.35;cursor:not-allowed}
#za-shell .z-live .z-live-player{margin:6px 0}#za-shell .z-live .z-live-tools{display:flex;gap:5px;flex-wrap:wrap}
#za-shell .z-haze{position:absolute;inset:0;pointer-events:none;opacity:0}#za-shell.filming>:not(.z-bars,.z-talk,.z-tr,.z-haze,.z-fade,style){opacity:0!important;transition:opacity .3s}#za-shell .z-bars{position:absolute;inset:0;pointer-events:none}#za-shell .z-bars:before,#za-shell .z-bars:after{content:'';position:absolute;left:0;right:0;height:9vh;background:#000;transform:scaleY(0);transition:transform .45s var(--e)}#za-shell .z-bars:before{top:0;transform-origin:top}#za-shell .z-bars:after{bottom:0;transform-origin:bottom}#za-shell .z-bars.on:before,#za-shell .z-bars.on:after{transform:none}@media (prefers-reduced-motion:reduce){#za-shell .z-bars:before,#za-shell .z-bars:after{transition:none}}#za-shell .z-say{font-size:19px;line-height:1.42;text-wrap:pretty}
#za-shell .z-gun{position:absolute;right:calc(26px + env(safe-area-inset-right));bottom:calc(58px + env(safe-area-inset-bottom));display:flex;align-items:baseline;gap:7px;color:#fff;font-variant-numeric:tabular-nums;text-shadow:0 1px 8px #0008;pointer-events:none;opacity:0;transition:opacity .25s}#za-shell .z-gun.on{opacity:1}#za-shell .z-gun b{font-size:34px;font-weight:300;line-height:1;letter-spacing:-.03em;transition:opacity .2s}#za-shell .z-gun span{font-size:14px;font-weight:500;opacity:.55}#za-shell .z-gun.low b{color:#ff8a7a}#za-shell .z-gun.load b{opacity:.35}#za-shell .z-gun i{position:absolute;right:0;bottom:-9px;width:100%;height:1.5px;background:#fff;transform-origin:left;transform:scaleX(var(--k,0));opacity:0}#za-shell .z-gun.load i{opacity:.9}@media (pointer:coarse){#za-shell .z-gun{bottom:auto;top:calc(var(--hud,70px) + 8px)}}
#za-shell .away i.on{animation:z-blink 1s steps(2,jump-none) infinite}@keyframes z-blink{from{opacity:1}to{opacity:.28}}
#za-shell .z-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .6s}#za-shell .z-fade.on{opacity:1}
#za-shell .z-menu{max-height:42vh;overflow:auto;overscroll-behavior:contain;margin:0 -8px;padding:0 8px}
#za-shell .z-card{position:absolute;left:0;right:0;top:34%;text-align:center;text-shadow:0 2px 30px #000a;opacity:0;transform:translateY(12px);transition:opacity .5s,transform .8s var(--e)}
#za-shell .z-card.on{opacity:1;transform:none}
#za-shell .z-card b{display:block;font:700 clamp(38px,6vw,84px)/1 var(--f-ui,system-ui);letter-spacing:-.045em}
#za-shell .z-card span{display:inline-block;margin-top:12px;font-size:18px;max-width:min(620px,86vw)}
/* Transparent bumper stickers float above play; the source alpha and natural
   aspect ratio are preserved. Shadows follow the actual silhouette, not a box. */
#za-shell .z-card.city-art{top:var(--city-top,calc(12px + env(safe-area-inset-top)));padding-inline:env(safe-area-inset-left) env(safe-area-inset-right);box-sizing:border-box;pointer-events:none}
#za-shell .z-card .z-city-art{display:block;width:var(--city-width,min(58vw,520px,85vh,calc(100vw - 36px - env(safe-area-inset-left) - env(safe-area-inset-right))));height:auto;object-fit:contain;margin:auto;position:relative;left:var(--city-shift,0px);background:transparent;border:0;border-radius:0;box-shadow:none;filter:drop-shadow(0 3px 5px #0009);pointer-events:none}
#za-shell .z-card.city-art b{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
#za-shell .z-card.city-art span{font-size:clamp(11px,1.6vw,15px);font-weight:650;margin:3px auto 0;padding:0;max-width:var(--city-width,90vw);position:relative;left:var(--city-shift,0px);background:transparent;text-shadow:0 1px 2px #000,0 0 5px #000,0 1px 8px #000;color:white}
@media (max-width:600px) and (orientation:portrait){#za-shell .z-card .z-city-art{width:var(--city-width,min(calc(100vw - 36px - env(safe-area-inset-left) - env(safe-area-inset-right)),85vh))}}
@media (prefers-reduced-motion:reduce){#za-shell .z-card{transition:none;transform:none}}
#za-shell .z-hurt{position:absolute;inset:0;box-shadow:inset 0 0 160px #000;opacity:0;transition:opacity .25s}
#za-shell .z-pause{position:absolute;inset:0;pointer-events:auto;display:grid;grid-template-columns:minmax(260px,34%) 1fr;background:rgba(6,7,8,.62);backdrop-filter:blur(26px) saturate(.7);-webkit-backdrop-filter:blur(26px) saturate(.7);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
#za-shell .z-pause.on{opacity:1;visibility:visible}
#za-shell .z-nav{display:flex;flex-direction:column;justify-content:safe center;min-height:0;overflow-y:auto;gap:2px;padding:40px 0 40px clamp(28px,6vw,96px)}
#za-shell .z-nav h2{font:600 15px/1.3 var(--f-ui,system-ui);margin:0 0 22px;opacity:.7}
#za-shell .z-nav button{appearance:none;background:none;border:0;color:#fff;text-align:left;min-height:52px;padding:0;font:700 clamp(28px,3.1vw,44px)/1.12 var(--f-ui,system-ui);letter-spacing:-.035em;opacity:.42;cursor:pointer;transform-origin:left;transition:opacity .2s,transform .4s var(--e)}
#za-shell .z-save-status{font:500 13px/1.45 var(--f-ui,system-ui);letter-spacing:0;opacity:.85;margin:4px 14px 8px 0;max-width:290px}#za-shell .z-save-status:empty{display:none}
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
#za-shell .z-keys kbd{white-space:nowrap;font:600 13px/1 var(--f-ui,system-ui);border:1px solid #ffffff4d;border-radius:8px;padding:6px 9px;background:#ffffff14}
#za-shell :is(button):focus-visible{outline:2px solid #fff!important;outline-offset:3px;border-radius:8px;box-shadow:none!important;scroll-margin:14px}#za-shell .z-row:focus-visible{outline-offset:-2px;border-radius:12px}
#za-shell .z-talk{position:absolute;left:50%;bottom:calc(40px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(620px,92vw);pointer-events:auto;border-radius:26px;padding:24px 26px;box-sizing:border-box;max-height:calc(100% - var(--hud,96px) - 54px - env(safe-area-inset-bottom));overflow:auto;animation:z-in .5s var(--e)}
body:has(#za-shell .z-talk:not([hidden])) #za-shell .z-tr{z-index:2}@media (max-width:700px){#za-shell .z-talk.side{left:4vw;right:4vw;width:auto}}
#za-shell .z-talk.side{left:auto;right:calc(28px + env(safe-area-inset-right));top:calc(var(--hud,96px) + 14px);bottom:calc(24px + env(safe-area-inset-bottom));transform:none;margin:auto 0;height:fit-content;width:min(460px,46vw);max-height:calc(100% - var(--hud,96px) - 38px - env(safe-area-inset-bottom));box-sizing:border-box;overflow:auto;animation:none}
#za-shell .z-talk header{display:flex;justify-content:space-between;gap:16px;align-items:baseline}#za-shell .z-talk header b{font:700 24px/1.1 var(--f-ui,system-ui);letter-spacing:-.03em}#za-shell .z-talk header span{opacity:.66}
#za-shell .z-talk p{font-size:17px;line-height:1.45;margin:10px 0 18px}
#za-shell .z-talk footer{display:flex;flex-wrap:wrap;gap:10px}
#za-shell .z-chips{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 10px}#za-shell .z-chips .z-btn{background:#ffffff1a;color:#fff}#za-shell .z-chips .z-btn.on{background:#fff;color:#0c0d0e}#za-shell .z-step{display:flex;align-items:center;gap:12px}#za-shell .z-step .z-btn{width:46px;padding:0;background:#ffffff1a;color:#fff;font-size:20px}#za-shell .z-step .z-btn:disabled{opacity:.35}#za-shell .z-step b{min-width:76px;text-align:center;font-variant-numeric:tabular-nums}
#za-shell .z-btn{min-height:46px;border-radius:999px;border:1px solid var(--l);background:#ffffff1a;color:#fff;font:600 15px/1 var(--f-ui,system-ui);padding:0 20px;cursor:pointer}#za-shell .z-btn:first-child{background:#fff;color:#0c0d0e}#za-shell .z-btn i{font-style:normal;opacity:.65;margin-left:8px}#za-shell .z-btn:hover{filter:brightness(1.15)}
#za-shell .z-talk .z-row{min-height:50px;padding:4px 0}
@keyframes z-in{from{opacity:0;transform:translate(-50%,40px) scale(.97)}}@keyframes z-hot{50%{opacity:.35}}
@media (max-width:900px){#za-shell .z-pause{grid-template-columns:1fr;align-content:start;overflow:auto}#za-shell .z-nav{padding:40px 24px 0;overflow:visible;justify-content:flex-start}#za-shell .z-page{overflow:visible}#za-shell .z-cities{grid-template-columns:1fr}#za-shell .z-city{aspect-ratio:16/8}}
@media (prefers-reduced-motion:reduce){#za-shell *{animation:none!important;transition-duration:.01s!important}}
`;
/* one line drawing per city: the mountain and the bay, the towers over the mine dumps, the pier and the stadium arch */
const ART = {
  capetown: '<path d="M0 205L36 196 58 168 74 124 82 112 206 110 214 122 226 160 250 178 268 150 280 172 300 196V400H0Z" fill="#fff" fill-opacity=".14"/><path d="M0 205L36 196 58 168 74 124 82 112 206 110 214 122 226 160 250 178 268 150 280 172 300 196" fill="none" stroke="#fff" stroke-width="2"/><path d="M0 238H300M20 252H210M80 266H290" stroke="#fff" stroke-opacity=".4"/>',
  johannesburg: '<path d="M0 230H28V176H52V206H70V120H96V230H112V150H126V96H131V40H133V96H138V150H150V230H168V136C168 124 214 124 214 136V230H232V188H262V230H300V400H0Z" fill="#fff" fill-opacity=".14"/><path d="M0 230H28V176H52V206H70V120H96V230H112V150H126V96H131V40H133V96H138V150H150V230H168V136C168 124 214 124 214 136V230H232V188H262V230H300" fill="none" stroke="#fff" stroke-width="2"/>',
  durban: '<path d="M40 210C70 60 230 60 260 210" fill="none" stroke="#fff" stroke-width="3"/><path d="M30 210C40 170 90 160 150 160S260 170 270 210Z" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-width="2"/><path d="M0 236C25 224 50 224 75 236S125 248 150 236 200 224 225 236 275 248 300 236M0 262C25 250 50 250 75 262S125 274 150 262 200 250 225 262 275 274 300 262" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>'
};
const KEYS = [['People', [['E', 'Say hello to whoever you look at, and goodbye'], ['1', 'Ask them something'], ['2', 'Be nice'], ['3', 'Wind them up'], ['Hold E', 'Take their money, once their hands are up']]], ['On foot', [['W A S D', 'Move'], ['Shift', 'Sprint now. Keep going and it comes by itself'], ['Z', 'Walk slowly'], ['Space', 'Jump, vault and climb. Again in the air of a leap to chain them'], ['C', 'Crouch, slide out of a run, or go over a roof edge'], ['Q', 'Weapons. ← and → there: another kind, ↑ and ↓: another slot'], ['[ and ]', 'With a gun out: the next gun you carry, two pistols included'], ['J or click', 'Punch or fire'], ['Right mouse · I', 'Aim (hold right mouse, or press I to toggle). Settings can make right click toggle too.'], ['T or middle click', 'With a gun out: look down the sights'], ['G', 'Torch indoors'], ['` (backquote)', 'Tap: first / third person. Hold: look back'], ['R', 'Reload'], ['E', 'Interact'], ['Tab', 'Switch to Edit or Play'], ['H', 'Food out of the bag, or away'], ['X', 'Drop what you hold'], ['F', 'Get in, swim out, open doors'], ['B', 'In a house you own: move the furniture. E picks up and puts down, R turns, X puts away, C buys']]], ['Driving', [['W S', 'Throttle and brake'], ['A D', 'Steer'], ['Space', 'Handbrake. Stay on the throttle to hold the slide'], ['Shift', 'Boost. Drifts, near misses and jumps fill it'], ['V', 'Change vehicle'], ['` (backquote)', 'Tap: first / third person. Hold: look back'], ['E', 'Petrol, stopped at the pumps'], ['F', 'Get out']]], ['Flying', [['Shift', 'More power, or climb in a helicopter'], ['Space', 'Less power and brakes, or descend'], ['W S', 'Nose up and down, or fly forward'], ['A D', 'Turn'], ['F', 'Get out, on the ground']]], ['On the water', [['W S', 'Ahead and astern'], ['A D', 'Steer'], ['C', 'Dive, while you swim'], ['Space', 'Come up'], ['F', 'Step ashore, or swim']]], ['Anywhere', [['Esc', 'Pause'], ['M', 'Map'], ['Q', 'Equipment'], ['L', 'Dispatch'], ['O', 'Phone'], ['; / ← → Enter', 'Real radio station picker'], [', .', 'Change live radio station'], ['K', 'Trail bike'], ['Y', 'Floatplane']]]];

export class Shell {
  constructor(world) { this.w = world; this.paused = false; this.tab = 'missions'; this.cards = []; this.cardT = 0; this.cash = null; this.slow = 0; this.score = new Score(world.a); this.prefs(); this.computer = new HomeComputer(this); this.tv = new HomeTV(this); }
  enter() {
    if (!this.el) {
      const el = this.el = document.createElement('div'); el.id = 'za-shell';
      el.innerHTML = `<style>${CSS}${GUN_CSS}${FOLK_CSS}${THREAT_CSS}${GYM_CSS}${LOCK_CSS}${SPRAY_CSS}${AIR_CSS}</style><div class="z-haze" aria-hidden="true"></div><div class="z-bars" aria-hidden="true"></div><div class="z-gun" aria-hidden="true"><b></b><span></span><i></i></div><div class="z-hurt"></div><div class="z-fade"></div><div class="z-tr"><div class="z-cash"></div><div class="z-acct" hidden></div><div class="z-gain"></div><div class="z-stars" role="status" aria-label="Wanted level"></div></div><div class="z-job z-glass" hidden aria-live="polite"><b></b><span></span><em></em></div>
<div class="z-key z-glass" hidden><kbd></kbd><span></span></div><div class="z-speed" hidden><b></b><span></span><em></em></div><div class="z-live" hidden data-ui-allow><div class="z-live-panel z-glass" id="za-live-panel" hidden role="region" aria-label="Official live radio player"><strong>Live radio · Online</strong><p class="z-live-help z-live-status" role="status"></p><div class="z-live-player"></div><div class="z-live-tools"><button type="button" data-z-live="disconnect">Disconnect</button><a class="z-live-external" target="_blank" rel="noopener noreferrer">Open official player ↗</a></div><p class="z-live-help">Authorized direct sources play on selection. Other stations use their official Play control. Uses internet data.</p></div><div class="z-live-strip"><button type="button" class="z-live-now" data-z-live="player" aria-controls="za-live-panel" aria-expanded="false"><b class="z-station-mark z-live-mark" aria-hidden="true">FM</b><div class="z-live-copy"><strong class="z-live-title">Radio</strong><small class="z-live-state">Tune station</small></div></button><button type="button" data-z-live="toggle" aria-label="Choose radio station (semicolon)" title="Choose radio station · ;" aria-controls="za-radio-picker" aria-expanded="false">;</button></div></div><div class="z-stations z-glass" hidden role="dialog" aria-modal="true" aria-label="Choose radio station" id="za-radio-picker" data-ui-allow><strong>Radio</strong><div class="z-station-grid">${LIVE_STATIONS.map(x => `<button type="button" data-station="live:${x.id}"><b class="z-station-mark" aria-hidden="true" style="--station-color:${stationBadge(x.id).color}">${stationBadge(x.id).mark}</b>${esc(x.name)}<span>${x.linkOnly?'Official site · Select':'Online · Select'}</span></button>`).join('')}<button type="button" data-station="off"><b class="z-station-mark" aria-hidden="true">OFF</b>Off<span>Silence</span></button></div><p class="z-live-help z-station-status" role="status" aria-live="polite"></p><p class="z-live-help">Real stations, live. Pick one; use Play if its player asks. Listen on foot or in a vehicle. . and , change station.</p><button type="button" data-station="close">Done</button></div><div class="z-card" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div><div class="z-talk z-glass" hidden role="dialog"></div>
<div class="z-pause" role="dialog" aria-label="Paused" aria-hidden="true"><nav class="z-nav"><h2></h2><button data-z="resume">Resume</button><button data-z="save-game">Save Game</button><p class="z-save-status" role="status" aria-live="polite"></p><button data-z="missions">Missions</button><button data-z="you">You</button><button data-z="things">Things</button><button data-z="travel">Travel</button><button data-z="map">Map</button><button data-z="controls">Controls</button><button data-z="settings">Settings</button><button data-z="exit">Leave</button></nav><div class="z-page"></div></div>`;
      document.body.append(el); this.q = s => el.querySelector(s); this.$ = { haze: this.q('.z-haze'), bars: this.q('.z-bars'), cash: this.q('.z-cash'), gain: this.q('.z-gain'), stars: this.q('.z-stars'), job: this.q('.z-job'), key: this.q('.z-key'), speed: this.q('.z-speed'), card: this.q('.z-card'), talk: this.q('.z-talk'), pause: this.q('.z-pause'), page: this.q('.z-page'), hurt: this.q('.z-hurt'), fade: this.q('.z-fade'), tr: this.q('.z-tr'), liveRadio: this.q('.z-live'), radioPicker: this.q('.z-stations') };
      if(typeof ResizeObserver==='function'){this.cityObserver=new ResizeObserver(()=>this.layoutCityArt());for(const e of [this.$.tr,this.$.job,this.q('.z-gun'),document.documentElement])this.cityObserver.observe(e);}
      addEventListener('resize',()=>this.layoutCityArt());
      el.addEventListener('click', e => { const b = e.target.closest('button[data-z]'); if (b && !b.disabled) this.act(b.dataset.z); });
      this.$.liveRadio.addEventListener('pointerdown', e => e.stopPropagation());
      this.$.liveRadio.addEventListener('click', e => { const b = e.target.closest('button[data-z-live]'); if (!b) return; e.stopPropagation(); const r = this.w.radio, x = b.dataset.zLive; this.w.a.input.keys.clear();
        if (x === 'toggle') this.setRadioPicker(!this.radioPicker);
        else if (x === 'player') { if (r.liveChoice) this.radioExpanded = !this.radioExpanded; else this.setRadioPicker(!this.radioPicker); }
        else if (x === 'disconnect') { r.stopLive(); this.radioExpanded = false; }
        this.liveRadio();
      });
      this.$.radioPicker.addEventListener('pointerdown', e => e.stopPropagation());
      this.$.radioPicker.addEventListener('click', e => { const b = e.target.closest('button[data-station]'); if (!b || b.disabled) return; e.stopPropagation(); this.pickRadio(b.dataset.station); });
      this.score.listen(el); setTimeout(() => { for (const o of [this.w.play.el, this.w.a.map?.el]) if (o && !o.dataset.cues) { o.dataset.cues = '1'; this.score.listen(o); } }); addEventListener('blur', () => { setTimeout(() => { if (this.w.radio.listenIn()) this.liveRadio(); }); });
      addEventListener('keydown', e => this.key(e), true); addEventListener('blur', () => { if (this.paused) this.w.a.input.keys.clear(); });
    }
    this.el.hidden = false;
  }
  radioAvailable() { const w = this.w; return !!(w.active && w.ready && w.mode === 'play' && !w.god && !w.profile && w.radio.has() && !w.a.ui.modalOpen?.() && !w.radio.quiet()); }
  stationAvailability() {
    const r = this.w.radio, blocked = r.liveBlock?.() || (r.liveEligible() ? '' : 'Live radio is unavailable right now.');
    const revision=r.directory?.revision??0;
    if (blocked === this.radioBlock && revision===this.radioDirectoryRevision) return;
    this.radioBlock = blocked;this.radioDirectoryRevision=revision;
    for (const b of this.$.radioPicker.querySelectorAll('[data-station]')) {
      if (b.dataset.station.startsWith('live:')) { b.disabled = !!blocked;const id=b.dataset.station.slice(5),meta=r.directoryLabel?.(id)||'';b.title=blocked||meta;const label=b.querySelector?.('span');if(label)label.textContent=LIVE_STATIONS.find(s=>s.id===id)?.linkOnly?'Official site · Select':meta?'Listed · Select':'Online · Select'; }
    }
    const status = this.$.radioPicker.querySelector?.('.z-station-status');
    if (status) status.textContent = blocked;
  }
  stationButtons() { return [...this.$.radioPicker.querySelectorAll('.z-station-grid button:not(:disabled)')]; }
  setRadioPicker(on, focus = true) {
    if (this.$ && !!on !== !!this.radioPicker) this.score?.cue(on ? 'open' : 'close');
    if (!this.$ || on && !this.radioAvailable()) return false;
    this.radioPicker = !!on; this.$.radioPicker.hidden = !on;
    const t = this.q('[data-z-live=toggle]'); t.setAttribute('aria-expanded', String(!!on));
    const w = this.w, r = w.radio; w.a.input.keys.clear(); w.brawl.held = false;
    if (on) {
      r.refreshDirectory?.();
      if (document.pointerLockElement) document.exitPointerLock();
      { const near = liveFor(w.regionKey), first = this.$.radioPicker.querySelector?.('.z-station-grid')?.firstChild; if (first && first.dataset.station !== 'live:' + near[0].id) near.forEach((s, i) => { const b = this.$.radioPicker.querySelector(`[data-station="live:${s.id}"]`); b.parentNode.insertBefore(b, b.parentNode.children[i]); }); }
      const key = r.liveChoice && !r.liveFallback && r.liveMode !== 'off' ? 'live:'+r.liveChoice.id : 'off';
      this.radioBlock = null; this.stationAvailability();
      for (const b of this.$.radioPicker.querySelectorAll('[data-station]')) b.setAttribute('aria-pressed', String(b.dataset.station === key));
      const list = this.stationButtons(); { const b = key === 'off' ? list.find(b => b.dataset.station.startsWith('live:')) || list.find(b => b.dataset.station === 'off') : list.find(b => b.dataset.station === key) || list[0]; b?.focus({ preventScroll: true }); b?.scrollIntoView?.({ inline: 'center', block: 'nearest' }); }
    } else if (focus) { const c = document.getElementById('c') || document.querySelector('canvas'); if (c?.focus) c.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
    return true;
  }
  stations() { return [...liveFor(this.w.regionKey).map(s => ({ id: 'live:' + s.id, name: s.name, sub: s.linkOnly?'Official site, browser':this.w.radio.directoryLabel?.(s.id)?'Listed, select':s.near && s.near === this.w.regionKey ? 'Local, online' : 'Online' }))]; }
  /* from the phone: works on foot too, and goes on when you get in or out of a car */
  /* the next live station, nearest first; its player opens at once */
  liveTune(d) { const r = this.w.radio, L = liveFor(this.w.regionKey), i = L.findIndex(s => s.id === (r.liveChoice?.id || r.preferredLive)); if (!r.liveEligible()) return false; const s = L[((i < 0 && d < 0 ? 0 : i) + d + L.length) % L.length]; if (!r.connectLive(s.id, this.q('.z-live-player'))) return false; this.radioExpanded = true; this.liveRadio(); this.w.say(s.name + (r.liveAudio?' · connecting':s.linkOnly?' · official site':' · press Play'), 2600); return true; }
  phoneRadio(value) { return this.pickRadio(value); }
  pickRadio(value) { const r = this.w.radio; if (value === 'close') return this.setRadioPicker(false);
    if (value.startsWith('live:')) { if (!r.connectLive(value.slice(5), this.q('.z-live-player'))) return false; this.radioExpanded = !!r.liveChoice; }
    else if (value === 'off') { r.stopLive(); this.radioExpanded = false; } else return false;
    this.setRadioPicker(false); this.liveRadio(); return true;
  }
  liveRadio(allowAuto = false) {
    const r = this.w.radio, box = this.$.liveRadio;
    r.checkLive(); // Never auto-start a provider or substitute offline music.
    box.hidden = !this.radioAvailable();
    if (box.hidden && this.radioPicker) this.setRadioPicker(false, false);
    if (this.radioPicker && this.$.radioPicker) this.stationAvailability();
    if (box.hidden || !r.liveChoice) this.radioExpanded = false;
    const panel = this.q('.z-live-panel'); panel.hidden = box.hidden || !r.liveChoice || !this.radioExpanded || !!this.radioPicker;
    const trigger = this.q('[data-z-live=player]'); trigger.setAttribute('aria-expanded', String(!panel.hidden));
    const title = r.liveChoice?.name || 'Radio off';
    const sub = r.liveAudio ? r.directLabel() : r.liveFrame && !r.heard ? 'Press Play to go online' : r.liveFrame ? 'Live player · open' : r.liveChoice?.linkOnly ? 'Open official site' : r.liveChoice && r.liveFallback ? 'Disconnected · choose station' : 'Choose station';
    const t = this.q('.z-live-title'), q = this.q('.z-live-state'), badge = stationBadge(r.liveChoice?.id), mark = this.q('.z-live-mark'); if (mark.textContent !== badge.mark) { mark.textContent = badge.mark; mark.style?.setProperty('--station-color', badge.color); }
    if (t.textContent !== title) t.textContent = title; if (q.textContent !== sub) q.textContent = sub;
    trigger.title = r.label() || sub; trigger.setAttribute('aria-label', title + ' · ' + sub);
    const link = this.q('.z-live-external'); link.hidden = !r.liveChoice; if(r.liveChoice&&link.href!==officialPlayerURL(r.liveChoice))link.href=officialPlayerURL(r.liveChoice);
    const status = this.q('.z-live-status'), meta=r.directoryLabel?.(r.liveChoice?.id)||'', info=meta?' · '+meta:'', message = r.liveAudio ? (r.liveChoice?.name || 'Live radio') + ' · '+r.directLabel()+'. Use volume in Sound settings or the player.'+info : r.liveFrame ? (r.directFailed?'Direct source unavailable. ':'')+(r.liveChoice?.name || 'Live radio') + ' · Use Play and volume in the official player.'+info : r.liveChoice?.linkOnly ? '947 is available through the official Primedia site. Open the official player in a new tab; nothing is playing inside the game.'+info : r.liveChoice ? 'Player unavailable here. Radio is silent; choose another station or open the official player in a new tab.'+info : '';
    if (status.textContent !== message) status.textContent = message;
    this.q('[data-z-live=disconnect]').disabled = !r.liveChoice;
  }
  owns() { const w = this.w; return !!(w.active && w.ready && !w.profile && this.el && !this.el.hidden); }
  leave() { this.computer.close(false); this.tv.stand(false); if (!this.el) return; this.pause(false); this.shut(); this.el.hidden = true; this.cards.length = 0; this.$.card.classList.remove('on'); this.clearCardArt(); this.cardT = 0; this.cash = null; this.$.liveRadio.hidden = true; this.radioExpanded = false; this.radioPicker = false; this.$.radioPicker.hidden = true; this.q('.z-live-panel').hidden = true; this.q('[data-z-live=toggle]').setAttribute('aria-expanded', 'false'); }
  key(e) {
    if(this.w.active&&this.w.startupPending){e.preventDefault();e.stopImmediatePropagation();return;}
    if (this.computer.key(e) || this.tv.key(e)) return;
    const w = this.w, k = e.key; if (this.radioPicker) {
      const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      eat(); if ((k === 'Escape' || k === ';' || k === 'Enter' || k === ' ') && e.repeat) return;
      if (k === 'Escape' || k === ';') return this.setRadioPicker(false);
      const list = this.stationButtons(), i = list.indexOf(document.activeElement);
      if (k === 'Tab') { const ring = [...list, this.q('[data-station=close]')], j = ring.indexOf(document.activeElement); ring[(j + (e.shiftKey ? -1 : 1) + ring.length) % ring.length]?.focus(); return; }
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k) && list.length) { const to = list[(i + (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1) + list.length) % list.length]; to?.focus(); to?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return; }
      if (k === 'Enter' || k === ' ') { const b = document.activeElement?.closest?.('[data-station]'); if (b && !b.disabled) this.pickRadio(b.dataset.station); }
      return;
    }
    if (k === ';' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && this.el && this.radioAvailable()) { e.preventDefault(); e.stopImmediatePropagation(); this.setRadioPicker(true); return; }
    // Native media controls own their keyboard input, not the walking/driving
    // world. Keep default browser media actions and normal Tab/Escape navigation.
    if(e.target?.closest?.('.z-live-player audio')&&k!=='Tab'&&k!=='Escape'){w.a.input.keys.clear();e.stopImmediatePropagation();return;}
    if (e.target?.closest?.('.z-live') && ['Enter', ' '].includes(k)) { e.stopImmediatePropagation(); return; } if (!w.active || !w.ready || this.el.hidden || w.profile || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.paused || w.play.panel === 'talk') {
      if (k === 'Tab' || ((k === 'Enter' || k === ' ') && e.target?.tagName === 'BUTTON')) { e.stopImmediatePropagation(); return; } eat(); if (e.repeat && k === 'Escape') return;
      if (k === 'Escape') { if (this.paused) this.pause(false); else w.play.close(); } else if (/^Arrow/.test(k)) { move(this.paused ? this.$.pause : this.$.talk, ARROW[k]); }
      return;
    }
    if (k !== 'Escape' || e.repeat || w.prompting || w.play.panel || w.a.ui.modalOpen() || w.a.phone?.open || w.a.map?.el?.classList.contains('on')) return; eat(); this.pause(true);
  }
  act(z) {
    const w = this.w, l = w.life; if (z === 'resume') return this.pause(false); if (z === 'save-game') return this.saveGame(); if (z === 'things') l.daily.own.pick = 0; if (['missions', 'you', 'things', 'travel', 'controls', 'settings'].includes(z)) return this.page(z); if (z.startsWith('sub:')) { this.sub = z.slice(4); return this.page('settings'); } if (z.startsWith('ui:')) return this.tweak(z.slice(3)); if (z.startsWith('own:')) { if (z === 'own:kind:Clothes' && !this.paused) { this.pause(true); this.tab = 'things'; l.daily.own.pick = 0; } return l.daily.own.act(z.slice(4)); }
    if (z === 'close') return w.play.close(); if (z.startsWith('life:')) { this.pause(false); return l.act(z.slice(5)); } this.pause(false);
    if (z === 'map') w.a.map.toggle(true); else if (z === 'exit') w.close(); else if (z === 'jobs' || z === 'wheel') w.play.show(z); else if (z === 'bike') w.tour.start('bike'); else if (z === 'plane') w.tour.start('plane'); else if (z.startsWith('hud:')) w.hud.querySelector('#g' + z.slice(4)).click(); else if (z === 'peak') { const r = w.exec({ cmd: 'world.peak.plan' }, w.a.core); w.say(r.msg); } else if (z === 'edit') w.setMode('edit');
    else if (z.startsWith('set:')) { this.set(z.slice(4)); this.pause(true); this.page('settings'); }
  }
  saveGame() {
    if (!this.paused) return false;
    if(this.w.a.online){this.q('.z-save-status').textContent='Private online progress is temporary and never changes your Story/Roam save.';return false;}
    const r = this.w.manualSave();
    const label = r.ok ? r.msg + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : r.msg;
    this.q('.z-save-status').textContent = label;
    this.score.cue(r.ok ? 'on' : 'off');
    return r.ok;
  }
  set(k) { const w = this.w, a = w.a; if (k === 'day') w.dayRate = w.dayRate ? 0 : MZ_DAY_RATE; else if (k.startsWith('sky:')) w.exec({ cmd: 'world.weather', state: k.slice(4) }, a.core); else if (k === 'grade') { this.plain = !this.plain; if (this.plain) a.post?.set({ on: false }); else w.applyGrade(); } else if (k.startsWith('t')) { a.env.set({ time: +k.slice(1) }); w.nightfall({scrub:true}); } }
  pause(on) {
    if (!this.el || this.paused === on) return; this.paused = on; this.tv.tick(); this.liveRadio(); const w = this.w, p = this.$.pause; p.classList.toggle('on', on); this.score.cue(on ? 'open' : 'close'); this.score.play(on && !((w.radio?.liveFrame||w.radio?.liveAudio) && w.radio.heard)); p.setAttribute('aria-hidden', String(!on)); w.a.input.keys.clear(); w.brawl.held = false; if (on) w.aim?.drop(); if (!on) { if (p.contains(document.activeElement)) document.activeElement.blur(); return; }
    if (document.pointerLockElement) document.exitPointerLock(); w.play.close(); const h = w.a.env.p.time, c = Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); this.q('.z-nav h2').textContent = this.place() + ' · ' + c + ' · R ' + num(w.play.record.credits); this.page(this.tab); this.q('.z-nav [data-z=resume]').focus({ preventScroll: true });
  }
  /* ---- what you set for yourself: volumes, what the screen shows and how the camera sits behind a car. Kept in this browser. ---- */
  prefs() { let p = {}; try { p = JSON.parse(localStorage.getItem('n0ise.za.ui.v1') || '{}') || {}; } catch { /* nothing saved */ } this.ui = { low: 1, ...p, aimClick: p.aimClick === 'toggle' ? 'toggle' : 'hold', vol: { ...VOLUME, ...p.vol }, show: { vitals: true, turn: true, card: true, map: true, keys: true, ...p.show } }; for (const k in VOLUME) this.score.set(k, Number(this.ui.vol[k]) >= 0 ? +this.ui.vol[k] : VOLUME[k]); }
  /* motion blur, and leaves and dust on the wind. Follows the computer's Reduce Motion until you choose here */
  get filmMotion() { return this.ui?.blur ?? !media(CALM).matches; }
  dress() { const u = this.ui, H = this.w.play?.corner; this.w.camLow = [.07, .15, .26][u.low] ?? .15; if (!H) return; Object.assign(H.show, u.show); this.w.play.el.classList.toggle('nomap', !u.show.map); this.w.play.el.classList.toggle('nokeys', !u.show.keys); }
  tweak(k) {
    const u = this.ui, [a, b, c] = k.split(':'); if (a === 'vol' && b in VOLUME) { u.vol[b] = Math.round(Math.max(0, Math.min(1, u.vol[b] + (c === 'up' ? .1 : -.1))) * 10) / 10; this.score.set(b, u.vol[b]); this.score.cue('move'); } else if (a === 'show' && b in u.show) { u.show[b] = !u.show[b]; this.score.cue(u.show[b] ? 'on' : 'off'); } else if (a === 'blur') { u.blur = !this.filmMotion; this.score.cue(u.blur ? 'on' : 'off'); } else if (a === 'low') u.low = (u.low + 1) % 3; else if (a === 'aim-click') { u.aimClick = u.aimClick === 'toggle' ? 'hold' : 'toggle'; this.w.aim?.drop(); this.score.cue('move'); } else if (a === 'sprint') { u.sprint = SPRINTS[(SPRINTS.findIndex(q => q[0] === (u.sprint || 'hold')) + 1) % SPRINTS.length][0]; this.w.stride?.rest(); this.score.cue('move'); }
    this.dress(); try { localStorage.setItem('n0ise.za.ui.v1', JSON.stringify(u)); } catch { /* private window */ } this.page('settings');
  }
  sound() { return [['master', 'Everything', 'The whole game'], ['music', 'Pause music', 'An original score, played live by your browser'], ['radio', 'Car radio', 'Online stations have their own volume. Everything at zero disconnects online radio.'], ['ui', 'Buttons and alerts', '']].map(([k, n, s]) => { const v = Math.round(this.ui.vol[k] * 10); return `<div class="z-row"><span>${n}<small>${s}</small></span><div class="z-vol" role="group" aria-label="${n}"><button data-z="ui:vol:${k}:down" aria-label="${n} down"${v ? '' : ' disabled'}>−</button><u aria-hidden="true"><s style="width:${v * 10}%"></s></u><b>${v}</b><button data-z="ui:vol:${k}:up" aria-label="${n} up"${v < 10 ? '' : ' disabled'}>+</button></div></div>`; }).join(''); }
  screen(row) { const u = this.ui; return row('Camera behind the car', 'How high it settles while you drive', ['Low', 'Middle', 'High'][u.low], 'ui:low') + '<h4>Show while you play</h4>' + [['vitals', 'Health, food and petrol'], ['map', 'Small map'], ['turn', 'Next turn'], ['card', 'Vehicle name when you get in'], ['keys', 'Button hints']].map(([k, n]) => `<button class="z-row" role="switch" aria-checked="${u.show[k]}" data-z="ui:show:${k}"><span>${n}</span><i class="z-sw"></i></button>`).join(''); }
  /* ---- the page about you ---- */
  you(row) {
    const w = this.w, l = w.life, b = l.gyms.me, D = l.data, P = w.a.player, me = l.daily.me, hp = Math.max(0, Math.min(100, (P.hp ?? 100) / (P.maxHp || 120) * 100)), ring = (n, v, k) => `<div class="z-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33"/><circle class="v" cx="40" cy="40" r="33" pathLength="100" stroke-dasharray="${Math.max(.01, Math.round(v))} 100"/></svg><b>${Math.round(v)}</b><span>${n}</span></div>`;
    const done = Object.values(HUBS).length ? Object.keys(HUBS).reduce((n, k) => { const p = progress(k, D.done); return [n[0] + p.done, n[1] + p.of]; }, [0, 0]) : [0, 0], tile = (v, n) => `<div><b>${v}</b><span>${n}</span></div>`;
    return `<h3>You</h3><div class="z-rings">${ring('Health', hp)}${ring('Food', b.food)}${ring('Strength', b.muscle)}${ring('Stamina', b.wind)}${ring('Energy', b.energy)}</div><div class="z-nums">${tile('R ' + num(w.play.record.credits), 'In your pocket')}${tile('R ' + num(w.play.record.bank || 0), 'In EishBank')}${tile(done[0] + ' / ' + done[1], 'Story jobs')}${tile(Object.keys(D.towns).length + ' / ' + Object.keys(TOWNS).length, 'Small towns')}${tile(b.wins + ' / ' + (b.wins + b.losses), 'Fights won')}${tile(me.nights || 0, 'Nights slept')}${tile(w.play.record.completed || 0, 'Dispatch runs')}</div>` + l.night.page(row) + l.mood.page(row) + l.haul.page(row) + l.gyms.page(row);
  }
  place() { const w = this.w, ll = w.latLon(); return w.regionKey ? w.region.name : w.placeName(ll.lat, ll.lon); }
  page(t, preview = false) {
    if (!preview) this.tab = t; const w = this.w, l = w.life, D = l.data, row = (a, b, c, z, off) => z ? `<button class="z-row" data-z="${z}"${off ? ' disabled' : ''}><span>${esc(a)}<small>${esc(b)}</small></span><span>${esc(c)}</span></button>` : `<div class="z-row"><span>${esc(a)}<small>${esc(b)}</small></span><span>${esc(c)}</span></div>`; let h = '';
    if (!preview) for (const b of this.el.querySelectorAll('.z-nav button')) b.classList.toggle('on', b.dataset.z === t);
    if (t === 'missions') {
      const q = l.quest, b = l.brief(); h = '<h3>Missions</h3>' + (q ? row(b.name, b.text, 'In progress') + row('Drop this job', 'You can take it again later', '', 'life:drop') : '');
      const chapter=chapterBrief(w);if(chapter)h+=row(chapter.name,chapter.text,chapter.status,!w.home&&chapter.d!=null?'life:chapter-one:route':null);const welcome=chapter?null:w.homes?.welcome?.brief(); if(welcome){const open=['Optional','In progress'].includes(welcome.status);h+=row(welcome.name,welcome.text,welcome.status,open&&!w.home?'life:welcome:route':null);if(open)h+=row('Skip welcome','Return to free play','','life:welcome:abandon');} h += chapterDispatchMenu(w,row); h += l.cases.menu(row); for (const [k, H] of Object.entries(HUBS)) { const p = progress(k, D.done), n = nextStory(k, D.done), here = w.regionKey === k; h += `<h4>${esc(H.name)} · ${p.done} of ${p.of}</h4>`; for (const s of STORY[k]) { const done = D.done[s.id], next = n === s; h += row(done || next ? s.name : 'Locked', next ? s.intro : done ? 'Passed' : 'Finish the one before it', done ? 'Done' : 'R ' + num(s.pay), next && !q ? (here ? 'life:story:' + s.id : 'life:go:' + k) : null); } }
      h += l.business?.rows(row)||''; h += l.dens.page(row) + l.hideouts.page(row); h += `<h4>Around the country</h4>` + row('People with work', 'Look for three dots above someone’s head: street corners, mountain paths and farm roads', Object.keys(D.done).filter(i => /[#_]/.test(i)).length + ' helped') + row('Small towns', 'Each one you find pays R 100', Object.keys(D.towns).length + ' of ' + Object.keys(TOWNS).length);
    } else if (t === 'you') h = this.you(row);
    else if (t === 'things') h = l.daily.own.page();
    else if (t === 'travel') {
      h = '<h3>Travel</h3><div class="z-cities">' + Object.entries(HUBS).map(([k, H]) => `<button class="z-city" data-z="life:go:${k}"><svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k]}</svg><div><b>${esc(H.name)}</b><small>${w.regionKey === k ? 'You are here' : esc(H.line)}</small></div></button>`).join('') + '</div><h4>Get out of the city</h4>'
        + (w.regionKey === 'capetown' ? row('Hike Table Mountain', 'Platteklip Gorge, from the trailhead', '', 'hud:hike') : '') + (!w.regionKey ? row('Climb the nearest peak', 'Timed ascent with checkpoints', '', 'peak') : '') + row('Trail bike', 'From where you stand', 'K', 'bike') + row('Floatplane', 'See it all from above', 'Y', 'plane') + row('Drive the N3', 'Johannesburg to Durban on the real road, in Dispatch', 'L', 'jobs') + row('Swim at Sea Point', 'And take the speedboat out', '', 'hud:sea') + row('16 on Bree', 'Your place, up the lift', '', 'hud:home') + row('Gun shop', 'The nearest one: guns, parts and wraps', '', 'life:gunshop') + row('EishBank', 'The nearest cash machine. Nobody can take what is in the account', '', 'life:bankway') + row('Cash Confusers', 'Second-hand: cash for what you carry, and shelves to look through', '', 'life:resaleway') + row('Mechanic', 'Repair, respray, or leave a car and take another', '', 'life:sprayway') + row('Fight gym', 'Train, get stronger, fight for money', '', 'life:gymway') + row('Choose on the map', 'Any town in the country', 'M', 'map');
    } else if (t === 'controls') h = '<h3>Controls</h3>' + (w.a.input.pad.active ? padHelp(w.a.input.geoLabels()) : KEYS).map(([n, l]) => `<h4>${n}</h4><div class="z-keys">${l.map(([k, v]) => `<div class="z-row"><span>${v}</span><kbd>${k}</kbd></div>`).join('')}</div>`).join('');
    else { const T = w.a.env.p.time, sub = this.sub || 'game'; h = '<h3>Settings</h3><div class="z-seg" role="group" aria-label="Settings">' + [['game', 'Game'], ['sound', 'Sound'], ['screen', 'Screen']].map(([k, n]) => `<button data-z="sub:${k}" aria-pressed="${sub === k}">${n}</button>`).join('') + '</div>' + (sub === 'sound' ? this.sound() : sub === 'screen' ? this.screen(row) : (([, n, s]) => row('Sprint', s, n, 'ui:sprint'))(SPRINTS.find(q => q[0] === (this.ui.sprint || 'hold')) || SPRINTS[0]) + row('Mouse aim', 'Hold right mouse, or click to toggle. Press I to toggle in either mode.', this.ui.aimClick === 'toggle' ? 'Toggle' : 'Hold', 'ui:aim-click') + row('Time passes', 'A day lasts '+MZ_DAY_SECONDS/60+' minutes', w.dayRate ? 'On' : 'Off', 'set:day') + [['Morning', 7.2], ['Midday', 12.5], ['Golden hour', 17.6], ['Night', 21.5]].map(([n, v]) => row(n, 'Set the time of day', Math.abs(T - v) < 0.4 ? 'Now' : '', 'set:t' + v)).join('') + '<h4>Weather</h4>' + [['auto', 'By region', 'Highveld storms, Cape wind, Durban showers'], ['fair', 'Clear', ''], ['grey', 'Overcast', ''], ['rain', 'Rain', ''], ['storm', 'Thunderstorm', '']].map(([k, n, s]) => row(n, s, (w.climate?.forced || 'auto') === k ? 'On' : '', 'set:sky:' + k)).join('') + '<h4>Look</h4>' + row('Film motion', this.ui.blur === undefined && !this.filmMotion ? 'Motion blur, leaves and dust in the air. Off because this device asks for less motion.' : 'Motion blur, leaves and dust in the air', this.filmMotion ? 'On' : 'Off', 'ui:blur') + row('City colour', 'Each city has its own light', this.plain ? 'Off' : 'On', 'set:grade') + row('Edit the world', 'Place things, close roads, fly over the country', '', 'edit') + '<h4>Credits</h4><p>Streets, buildings and places © OpenStreetMap contributors. More buildings from Overture Maps (Microsoft, Google, Esri). Terrain from AWS Terrain Tiles. People, crews, shops and stories are fiction.</p>'); }
    if (preview) return h;
    const id = t + l.daily.own.pick + (this.sub || ''), same = this.drawn === id, top = this.$.page.scrollTop, at = this.$.page.contains(document.activeElement) ? document.activeElement.dataset.z : null; this.drawn = id; this.$.page.innerHTML = h; this.$.page.scrollTop = same ? top : 0; if (at) [...this.$.page.querySelectorAll('button')].find(b => b.dataset.z === at)?.focus({ preventScroll: true });
  }
  // ---------- conversations and shops: they share streetplay's one panel slot, so only one thing is ever open ----------
  /* where the money and the stars end: nothing that opens goes over them */
  /* the rounds left in the gun and, smaller, what you carry. No name, no box. While you load the number steps back and a hair line fills */
  rounds(B) { const e = this.gunEl ||= this.q('.z-gun'), s = B.gunOut && B.canAttack() && B.arsenal.state, on = !!s, load = on && !!B.arsenal.reloading, k = on ? s.mag + '/' + s.reserve + load : ''; if (load) e.style.setProperty('--k', B.arsenal.reloadProgress.toFixed(3)); if (k === this.gunK) return; this.gunK = k; e.classList.toggle('on', on); if (!on) return; e.classList.toggle('load', load); e.classList.toggle('low', s.mag <= B.def(B.weapon).mag * .25); e.children[0].textContent = s.mag; e.children[1].textContent = s.reserve; }
  clearTop() { const r = this.q('.z-tr').getBoundingClientRect(), h = Math.ceil(r.bottom); if (h !== this.topH) { this.topH = h; this.el.style.setProperty('--hud', h + 'px'); } }
  /* money that went in or out of the bank is not money earned or spent */
  moved(text) { this.cash = this.w.play.record.credits; this.$.cash.textContent = 'R ' + num(this.cash); this.$.gain.textContent = text; this.$.gain.classList.add('on'); this.gainT = 2.6; this.account(); }
  account() { const b = this.w.play.record?.bank || 0; if (b === this.bank0) return; this.bank0 = b; const el = this.q('.z-acct'); el.hidden = !b; el.textContent = 'EishBank  R ' + num(b); this.clearTop(); }
  open(html, label, side = false, refresh = false) { const w = this.w, t = this.$.talk; this.clearTop(); if (w.play.panel && !(refresh && w.play.panel === 'talk')) w.play.close(); w.play.panel = 'talk'; this.$.key.hidden = true; w.a.input.keys.clear(); w.brawl.held = w.brawl.aiming = false; t.innerHTML = html; t.classList.toggle('side', side); t.classList.remove('film'); t.setAttribute('aria-label', label); t.hidden = false; t.querySelector('button')?.focus({ preventScroll: true }); if (document.pointerLockElement) document.exitPointerLock(); }
  shut() { this.w.life?.daily?.own?.closeFitting(); this.w.homes?.welcome?.dismiss(); this.w.talkcam?.endLobby?.(); if (this.$?.talk) { this.$.talk.hidden = true; this.$.talk.replaceChildren(); } }
  talk(name, role, text, acts, title) { this.open(`<header><b>${esc(name)}</b><span>${esc(title || role)}</span></header><p>${esc(text)}</p><footer>${acts.map(([z, t, n]) => `<button class="z-btn" data-z="${z}">${esc(t)}${n ? `<i>${esc(n)}</i>` : ''}</button>`).join('')}</footer>`, name); }
  shop(s, list, cash, got) { this.menu(s.name, s.road || 'Spaza', list, cash, got, 'life:buy:', true); }
  menu(name, role, list, cash, got, z, rob) { const at = [...this.$.talk.querySelectorAll('button')].indexOf(document.activeElement); this.open(`<header><b>${esc(name)}</b><span>R ${num(cash)}</span></header><p>${got ? esc(got) + '. It is in your hand, or your bag if your hands are full.' : esc(role) + '. What can I get you?'}</p><div class="z-menu">${list.map(([n, p, h], i) => `<button class="z-row" data-z="${z}${i}"${p > cash ? ' disabled' : ''}><span>${esc(n)}<small>${gist(n, h)}</small></span><span>R ${p}</span></button>`).join('')}</div><footer style="margin-top:18px"><button class="z-btn" data-z="close">Leave</button>${rob ? '<button class="z-btn" data-z="life:rob">Rob the till</button>' : ''}</footer>`, name); if (got && at >= 0) this.$.talk.querySelectorAll('button')[at]?.focus(); }
  /* the screen goes dark, `then` runs, and it comes back */
  fade(then) { const f = this.$.fade; f.classList.add('on'); setTimeout(() => { try { then(); } finally { setTimeout(() => f.classList.remove('on'), 500); } }, 700); }
  note(t) { this.w.say(t, 2600); }
  card(title, line, now, hold, region) { const last = this.cards.at(-1); if (last && last[0] === title) return; if (now) this.cards.length = 0; this.cards.push([title,line,Object.hasOwn(CITY_ARRIVAL_ART,region)?CITY_ARRIVAL_HOLD:hold?3.4:3,region]); if (now) this.cardT = Math.min(this.cardT, 0.3); }
  cityArrival(region,title,line) { this.card(title,line,true,false,region); }
  clearCityLayout(c){for(const k of ['--city-top','--city-width','--city-shift'])c.style.removeProperty(k);}
  clearCardArt() { const c=this.$?.card; if(!c)return; c.classList.remove('city-art'); c.querySelector('.z-city-art')?.remove(); this.clearCityLayout(c); }
  layoutCityArt() {
    const c=this.$?.card,img=c?.querySelector('.z-city-art');if(!img||img.hidden||!c.classList.contains('on')||!c.classList.contains('city-art'))return;
    // Anchor at the top safe area. If money/wanted level or mission UI is
    // occupying it, find the highest free band; portrait stays centered and
    // a wider screen can use the center of its unobstructed top corridor.
    this.clearCityLayout(c);const style=getComputedStyle(c),top=parseFloat(style.top)||12,W=innerWidth,H=innerHeight,safeL=parseFloat(style.paddingLeft)||0,safeR=parseFloat(style.paddingRight)||0,center=(safeL+W-safeR)/2,portrait=W<=600&&H>W,desired=img.getBoundingClientRect().width;
    if(!(desired>0))return;
    const hs=c.querySelector('span').getBoundingClientRect().height+6,ratio=img.naturalHeight/img.naturalWidth,gap=10;
    const blocks=[this.$.tr,this.$.job,this.q('.z-gun')].filter(e=>e&&!e.hidden&&getComputedStyle(e).visibility!=='hidden'&&Number(getComputedStyle(e).opacity)>.05).map(e=>e.getBoundingClientRect()).filter(r=>r.width>1&&r.height>1&&r.top<H*.55);
    const min=Math.min(desired,portrait?240:Math.max(210,desired*.60)),tops=[top,...blocks.map(r=>Math.max(top,r.bottom+gap))].sort((a,b)=>a-b);
    for(const y of tops){
      let intervals=[[safeL+12,W-safeR-12]];const bottom=y+desired*ratio+hs+12; // include the existing entrance easing
      for(const b of blocks){if(y>=b.bottom+gap||bottom<=b.top-gap)continue;const l=b.left-gap,r=b.right+gap;intervals=intervals.flatMap(([a,z])=>z<=l||a>=r?[[a,z]]:[...(a<l?[[a,l]]:[]),...(z>r?[[r,z]]:[])]);}
      let pick=null;for(const [a,z] of intervals){const usable=portrait?2*Math.min(center-a,z-center):z-a,width=Math.min(desired,usable);if(width<min)continue;const x=portrait?center:Math.max(a+width/2,Math.min(z-width/2,center));if(!pick||width>pick.width+.5||Math.abs(width-pick.width)<=.5&&Math.abs(x-center)<Math.abs(pick.x-center))pick={width,x};}
      if(pick){c.style.setProperty('--city-top',Math.ceil(y)+'px');c.style.setProperty('--city-width',Math.floor(pick.width)+'px');c.style.setProperty('--city-shift',(pick.x-center)+'px');return;}
    }
  }
  showCard([title,line,t,region]) {
    const c=this.$.card; this.clearCardArt(); c.querySelector('b').textContent=title; c.querySelector('span').textContent=line;
    c.classList.add('on'); this.cardT=t;
    const art=Object.hasOwn(CITY_ARRIVAL_ART,region)?CITY_ARRIVAL_ART[region]:null;
    if(!art)return;
    const img=document.createElement('img'); img.className='z-city-art'; img.alt=''; img.setAttribute('aria-hidden','true'); img.width=art.width; img.height=art.height; img.decoding='async'; img.hidden=true;
    // A late load/error from a replaced card must not show another city's art.
    img.onload=()=>{if(img.parentNode!==c||!c.classList.contains('on'))return; img.hidden=false; c.classList.add('city-art'); this.layoutCityArt();};
    img.onerror=()=>{if(img.parentNode===c)this.clearCardArt();};
    c.prepend(img); img.src=art.src;
  }
  tickCards(dt) {
    const w=this.w,c=this.$.card; this.cardT-=dt;
    if((w.a.phone?.open||w.play.panel==='talk')&&c.classList.contains('on'))this.cardT=0;
    if(this.cardT>0)return;
    if(c.classList.contains('on')){c.classList.remove('on');this.cardT=.5;}
    else if(this.cards.length&&!this.paused&&!w.play.panel&&!w.a.phone?.open)this.showCard(this.cards.shift());
    else this.clearCardArt();
  }
  update(dt) {
    const w = this.w, $ = this.$; if (!this.el) return; this.liveRadio(true); const live = w.mode === 'play' && !w.god && !w.profile; this.el.style.visibility = live || this.paused ? '' : 'hidden';
    this.tickCards(dt);
    const L=w.a.input.geoLabels(); const t = w.life.target; let key = t && (w.play.panel ? null : [L.use, t.text, t.hold]); if (!key && !w.play.panel && !w.driving && !w.home && !w.tour.mode && live && w.region && w.brawl.weapon === 'fists') { const c = this.ride; if (c) key = [L.secondary, c]; } if (w.a.phone?.open) key = null; if (w.life.daily.law.struggle) key = null;
    else if (key && w.life.haul.on) key[1] += ' · ← / Backspace to drop';
    const K = $.key; K.hidden = !key; if (w.ko.down) { key = w.ko.asking ? [L.use, w.ko.text] : null; K.hidden = !key; } else if (w.indoors.stations.on) { key = w.indoors.stations.asking ? [L.use, w.indoors.stations.text] : null; K.hidden = !key; } if (key) { const b = K.firstElementChild; b.dataset.k = key[0]; b.style.setProperty('--p', key[2] === undefined ? 1 : key[2]); if (K.lastElementChild.textContent !== key[1]) K.lastElementChild.textContent = key[1]; }
    this.gainT = (this.gainT || 0) - dt; if (this.gainT <= 0) $.gain.classList.remove('on'); if ((this.slow -= dt) > 0) return; this.slow = 0.12;
    const me = w.walker, car = !w.driving && (Math.hypot(w.car.x - me.x, w.car.z - me.z) < 3.8 && w.car.root.visible ? w.car : nearestCar(w.sim.actors.values(), me.x, me.z, 3.4)), craft = !w.driving && !w.tour.mode && !w.launch.root.visible && !(car === w.car && Math.hypot(w.car.x - me.x, w.car.z - me.z) < 2.6) && w.venues.reach(me.x, me.z); this.ride = craft ? w.venues.verb(craft) : car ? (car === w.car ? 'Drive' : car.vc === 'cashvan' ? 'Take the van' : 'Take the car') : w.law?.theft.job ? null : (q => q ? q.b?.open ? 'Drive' : 'Break in' : null)(!w.driving && w.region && w.law?.theft.find());
    this.account(); if (w.play.panel === 'talk') this.clearTop(); const c = w.play.record?.credits ?? 0; if (c !== this.cash) { if (this.cash != null) { $.gain.textContent = (c > this.cash ? '+ R ' : '\u2212 R ') + num(Math.abs(c - this.cash)); $.gain.classList.add('on'); this.gainT = 2.6; this.score.cue(c > this.cash ? 'cash' : 'spend'); } this.cash = c; $.cash.textContent = 'R ' + num(c); }
    this.rounds(w.brawl);
    const s = w.police?.stars || 0, sees = s > 0 && !!w.police?.seen, gone = s > 0 && !sees && !!w.police?.hunted, sk = s + '/' + sees + gone; if (this.stars0 !== s) { if (this.stars0 !== undefined) this.score.cue(s > this.stars0 ? 'star' : s ? 'off' : 'clear'); this.stars0 = s; } if (sk !== this.sk) { this.sk = sk; $.stars.hidden = !s; $.stars.classList.toggle('hot', s > 0); $.stars.classList.toggle('away', gone); $.stars.innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < s ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l2.400 5.100 5.600.700-4.100 3.800 1.100 5.500L12 16.400 7 19.100l1.100-5.500L4 9.800l5.600-.700z"/></svg></i>`).join('') + `<em></em><b>${icon(sees ? 'eye' : 'hidden')}<span></span></b>`; $.stars.setAttribute('aria-label', 'Wanted level ' + s); }
    if (s && (sk !== this.trackKey || (this.trackTime -= dt) <= 0)) {
      this.trackTime = .25; this.trackKey = sk;
      const label = $.stars.querySelector('b span');
      if (label) label.textContent = pursuit(w);
    }
    if (!s) this.trackKey = null;
    { const ck = w.a.drivefx?.hud?.clock, h = w.a.env.p.time, t = String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); if (ck && ck.textContent !== t) ck.textContent = t; }
    if (live && w.ko.down && !w.ko.run && w.ko.t < 3 && !w.ko.rescue.skipping) {
      if (!this.defeat || this.defeat.parentNode !== this.el) {
        this.defeat = document.createElement('div');
        this.defeat.style.cssText = 'pointer-events:none;position:absolute;inset:0;display:grid;place-content:center;text-align:center;text-shadow:0 3px 18px #000;font:900 clamp(33px,8vw,90px)/1 system-ui;letter-spacing:.07em';
        this.el.append(this.defeat);
      }
      const critical = w.ko.rescue.how === 'shot';
      const title = critical ? 'DOWN BAD' : 'OUT COLD';
      if (this.defeat.textContent !== title) {
        this.defeat.textContent = title;
        this.defeat.style.color = critical ? '#ff785e' : '#e0ecff';
        this.defeat.style.background = critical ? 'radial-gradient(transparent,#560c08ae)' : 'linear-gradient(#081222b0,transparent,#081222b0)';
      }
      this.defeat.style.opacity = Math.max(0,Math.min(1,w.ko.t*4,(3-w.ko.t)*2));
    } else if (this.defeat) { this.defeat.remove(); this.defeat = null; }
    w.threat.draw(this.el, live && !w.ko.down && !w.play.panel);
    const welcome=w.homes?.welcome?.brief(),dispatch=chapterDispatchBrief(w), b = w.life.brief() || (dispatch?.status!=='Done'?dispatch:null) || (chapterBrief(w)?.status==='In progress'?chapterBrief(w):null) || (['Optional','In progress'].includes(welcome?.status)?welcome:null); $.job.hidden = !b; if (b) { const [n, x, m] = $.job.children; n.textContent = b.name; x.textContent = b.text; m.textContent = [b.d != null && b.d > 6 ? (b.d > 950 ? (b.d / 1000).toFixed(1) + ' km' : Math.round(b.d / 5) * 5 + ' m') : '', b.left != null ? Math.floor(b.left / 60) + ':' + String(b.left % 60).padStart(2, '0') : ''].filter(Boolean).join(' · '); }
    const boat = w.launch.root.visible, air = w.tour.air, ride = w.tour.mode ? w.tour : boat ? w.launch : null, lap = w.venues.lap; $.speed.hidden = !w.driving && !ride; if (ride) { $.speed.firstElementChild.textContent = Math.round(Math.abs(ride.speed) * (boat ? 1.944 : 3.6)); $.speed.children[1].textContent = (boat ? 'knots · ' + w.launch.c.name : air ? 'km/h · ' + Math.max(0, Math.round(me.y - Math.max(0, w.heightAt(me.x, me.z)))) + ' m up' + (w.tour.item.c.kind === 'heli' ? '' : ' · power ' + Math.round(air.throttle * 100) + '%') : 'km/h · ' + (w.tour.item?.c.name || (w.tour.mode === 'bike' ? 'Trail bike' : 'Floatplane'))) + (lap && lap.L.time ? ' · ' + clock(lap.L.time) : ''); }
    { const r = $.speed.lastElementChild; if (r.textContent) r.textContent = ''; }
    if (w.driving) { $.speed.firstElementChild.textContent = Math.round(Math.abs(w.car.speed) * 3.6); $.speed.children[1].textContent = 'km/h' + (lap && lap.L.time ? ' · ' + clock(lap.L.time) : ''); }
    const hp = (w.a.player.hp ?? 100) / (w.a.player.maxHp || 120); $.hurt.style.opacity = hp < 0.4 && w.a.player.hp != null ? (0.4 - hp) * 2 : 0;
  }
}
void SIDE;
