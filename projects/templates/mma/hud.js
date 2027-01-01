// MMA HUD: DOM over the canvas. Health and stamina bars, round clock, state banner, floating contact tags, results with instant rematch, pause with remappable controls,
// and the touch layer (floating stick left, four strike buttons in the pad's diamond, guard and modifier). Every target is at least 44 px; safe areas respected.
import { ACTION_LABEL } from './input.js';
import { DRILLS, normaliseCamp, campRank } from './training.js';

const CSS = `.m-root{position:fixed;inset:0;z-index:30;pointer-events:none;font:600 13px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;color:#f2f2f0;user-select:none;-webkit-user-select:none;touch-action:none}
.m-opening{position:absolute;top:calc(70px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);pointer-events:auto;min-height:44px;padding:0 16px;border:1px solid #989898;background:#16171c;color:#fff;border-radius:22px}.m-root:has(.m-pausep.on) .m-opening{display:none}
.m-root *{box-sizing:border-box}
.m-top{position:absolute;left:0;right:0;top:calc(10px + env(safe-area-inset-top));display:grid;grid-template-columns:1fr auto 1fr;gap:10px;padding:0 max(12px,env(safe-area-inset-left)) 0 max(12px,env(safe-area-inset-right));align-items:start}
.m-who{display:flex;flex-direction:column;gap:5px;min-width:0}.m-who.r{align-items:flex-end}.m-name{font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
.m-bar{height:9px;width:100%;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden;border:1px solid rgba(255,255,255,.18)}.m-bar i{display:block;height:100%;width:100%;background:#e9e6df;transform-origin:left;transition:transform .08s linear}
.m-who.r .m-bar i{transform-origin:right}.m-bar.s{height:5px}.m-bar.s i{background:#9fb0c4}.m-bar.low i{background:#c98a6a}
.m-clock{padding:6px 14px;border-radius:999px;background:rgba(18,18,20,.62);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.25);font-variant-numeric:tabular-nums;font-size:17px;min-width:76px;text-align:center}
.m-banner{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:clamp(28px,8vw,64px);font-weight:800;letter-spacing:.06em;text-transform:uppercase;text-shadow:0 2px 24px rgba(0,0,0,.7);opacity:0;transition:opacity .18s}.m-banner.on{opacity:1}.m-banner small{display:block;font-size:14px;letter-spacing:.14em;font-weight:600;opacity:.8;margin-top:6px}
.m-tag{position:absolute;transform:translate(-50%,-50%);font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;padding:2px 8px;border-radius:999px;background:rgba(18,18,20,.7);border:1px solid rgba(255,255,255,.25);animation:mtag .7s ease-out forwards;white-space:nowrap}
.m-tag.clean{color:#fff;border-color:#e6cdb5}.m-tag.guard{color:#b9c8da;border-color:#6d7f94}.m-tag.miss{color:#8a8f96;opacity:.8}
@keyframes mtag{0%{transform:translate(-50%,-30%) scale(.8);opacity:0}15%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{transform:translate(-50%,-140%) scale(1);opacity:0}}
.m-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,420px);max-height:86dvh;overflow:auto;padding:20px;border-radius:22px;background:rgba(18,18,20,.72);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 20px 60px rgba(0,0,0,.5);pointer-events:auto;display:none}.m-panel.on{display:block}
.m-panel h2{margin:0 0 4px;font-size:26px;letter-spacing:.02em}.m-panel p{margin:0 0 14px;opacity:.75}.m-row{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.1);font-weight:500}.m-row b{font-weight:700;font-variant-numeric:tabular-nums}
.m-btns{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}.m-btn{pointer-events:auto;min-height:48px;min-width:48px;padding:0 18px;border-radius:24px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:15px;cursor:pointer;flex:1}.m-btn.p{background:#f2f0ea;color:#111;border-color:#fff}.m-btn:focus-visible{outline:3px solid #9fb8d8;outline-offset:2px}
.m-key{min-height:44px;min-width:92px;padding:0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font:inherit;pointer-events:auto;cursor:pointer}.m-key.wait{background:#f2f0ea;color:#111}
.m-touch{position:absolute;inset:0;pointer-events:none;display:none}.m-touch.on{display:block}
.m-stickzone{position:absolute;left:0;bottom:0;width:48%;height:58%;pointer-events:auto;touch-action:none}.m-stickbase{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(18,18,20,.35);backdrop-filter:blur(8px);display:none}.m-stickbase.on{display:block}
.m-stickhint{position:absolute;left:calc(18px + env(safe-area-inset-left));bottom:calc(26px + env(safe-area-inset-bottom));width:104px;height:104px;border-radius:50%;border:2px dashed rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;opacity:.55;font-size:11px;letter-spacing:.12em}
.m-thumb{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(240,238,232,.8)}
.m-pad{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));width:208px;height:208px;pointer-events:none}
.m-tb{position:absolute;pointer-events:auto;width:70px;height:70px;border-radius:50%;border:1.5px solid rgba(255,255,255,.4);background:rgba(18,18,20,.5);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:700 24px/1 system-ui;display:flex;align-items:center;justify-content:center;touch-action:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
.m-tb.down{background:rgba(240,238,232,.85);color:#111}.m-tb small{position:absolute;bottom:-14px;font-size:9px;letter-spacing:.1em;font-weight:600;opacity:.7}
.m-tb.SQ{left:0;top:69px}.m-tb.TR{left:69px;top:0}.m-tb.CI{left:138px;top:69px}.m-tb.CR{left:69px;top:138px}
.m-tb.GUARD{right:calc(228px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));position:fixed;width:64px;height:64px;font-size:12px;letter-spacing:.06em}.m-tb.MOD{right:calc(228px + env(safe-area-inset-right));bottom:calc(98px + env(safe-area-inset-bottom));position:fixed;width:64px;height:64px;font-size:12px;letter-spacing:.06em}
.m-pause{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(54px + env(safe-area-inset-top));pointer-events:auto;min-width:44px;min-height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.55);backdrop-filter:blur(10px);color:#fff;font:inherit}
.m-toast{position:absolute;left:50%;bottom:calc(250px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(18,18,20,.7);border:1px solid rgba(255,255,255,.2);opacity:0;transition:opacity .2s;white-space:nowrap}.m-toast.on{opacity:1}
.m-camp-toggle{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(58px + env(safe-area-inset-top));pointer-events:auto;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid #b89c61;background:#292319;color:#ffdf9a;font:inherit;cursor:pointer;letter-spacing:.06em}
.m-camp-toggle[hidden]{display:none}
.m-camp{width:min(94vw,460px);max-height:min(85dvh,640px);background:#191c1ded;border-color:#b89c61}
.m-camp h2{font-weight:800;letter-spacing:.04em}.m-camp .m-camp-meta{color:#e9bf72;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;margin-bottom:15px}
.m-drill{display:flex;width:100%;text-align:left;align-items:center;gap:14px;border:1px solid #626057;border-radius:10px;background:#292c2e;color:inherit;padding:12px;min-height:76px;margin:6px 0;font:inherit;cursor:pointer}.m-drill:hover,.m-drill:focus-visible{border-color:#e8c176;background:#363630}.m-drill small{display:block;font-weight:500;color:#c1c2bc;margin-top:4px}.m-drill strong{font-size:15px}.m-drill .m-record{margin-left:auto;text-align:right;color:#e8c176;font-variant-numeric:tabular-nums;min-width:68px;font-size:12px}.m-drill .m-num{color:#e8c176;font-size:18px;font-weight:800}
.m-training{position:absolute;top:calc(68px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(62vw,320px);background:#202322eb;padding:10px;border:1px solid #73746a;border-radius:10px;text-align:center;display:none;font-size:12px;letter-spacing:.03em}.m-training.on{display:block}.m-training.cue{border-color:#fbc56f;box-shadow:0 0 12px #e8c17655}.m-training b{display:block;font-size:13px}.m-training small{display:block;color:#ded0b2;margin-top:4px}.m-training progress{display:block;width:100%;height:7px;accent-color:#d9bc74;margin-top:6px}
.m-root:has(.m-camp.on) .m-camp-toggle,.m-root:has(.m-camp.on) .m-banner,.m-root:has(.m-camp.on) .m-opening,.m-root:has(.m-camp.on) .m-touch,.m-root:has(.m-camp.on) .m-result,.m-root:has(.m-camp.on) .m-pause{display:none!important}
@media(max-width:640px){.m-camp-toggle{top:calc(110px + env(safe-area-inset-top));font-size:11px}.m-training{top:calc(55px + env(safe-area-inset-top));width:min(65vw,270px)}}
@media (min-width:900px) and (pointer:fine){.m-touch{display:none!important}}
@media (prefers-reduced-motion:reduce){.m-tag{animation-duration:.01s}.m-bar i{transition:none}}`;

export class MmaHud {
  constructor(o = {}) {
    this.touch = !!o.touch || (matchMedia('(pointer:coarse)').matches); this.h = o;
    const r = this.root = document.createElement('div'); r.className = 'm-root';
    r.innerHTML = `<style>${CSS}</style>
<div class="m-top"><div class="m-who"><div class="m-name">${o.names ? o.names[0] : 'You'}</div><div class="m-bar hp"><i></i></div><div class="m-bar s st"><i></i></div></div><div class="m-clock">2:00</div><div class="m-who r"><div class="m-name">${o.names ? o.names[1] : 'Rival'}</div><div class="m-bar hp"><i></i></div><div class="m-bar s st"><i></i></div></div></div>
<button class="m-camp-toggle" data-do="camp">Training camp</button><div class="m-training"><b></b><small></small><progress value="0" max="100"></progress></div><button class="m-opening" data-do="opening">Watch intro</button><button class="m-pause" aria-label="Pause">II</button><div class="m-banner"></div><div class="m-tags"></div><div class="m-toast"></div>
<div class="m-panel m-camp" role="dialog" aria-label="Training camp"><div class="m-camp-meta"></div><h2>Marrow Street · Camp</h2><p>Three short circuits. Improve your personal best and earn club XP. Training never pays a fight purse.</p><div class="m-drills"></div><div class="m-btns"><button class="m-btn p" data-do="drill-fight">Normal bout</button><button class="m-btn" data-do="camp-export">Export game</button><button class="m-btn" data-do="camp-close">Back</button></div></div><div class="m-panel m-result" role="dialog" aria-label="Result"><h2></h2><p></p><div class="m-rows"></div><div class="m-btns"><button class="m-btn p" data-do="rematch">Rematch</button><button class="m-btn" data-do="replay">Watch replay</button><button class="m-btn" data-do="camp">Camp</button><button class="m-btn" data-do="door">Open the door</button><button class="m-btn" data-do="exit">Exit</button></div></div>
<div class="m-panel m-pausep" role="dialog" aria-label="Paused"><h2>Paused</h2><p>Tap a control to remap it, then press the new key.</p><div class="m-rows"></div><div class="m-btns"><button class="m-btn p" data-do="resume">Resume</button><button class="m-btn" data-do="reset-keys">Reset controls</button><button class="m-btn" data-do="exit">Exit</button></div></div>
<div class="m-touch${this.touch ? ' on' : ''}"><div class="m-stickzone"><div class="m-stickbase"><div class="m-thumb"></div></div></div><div class="m-stickhint">MOVE</div>
<div class="m-pad"><button class="m-tb SQ" data-btn="SQ" aria-label="Jab">&#9633;<small>JAB</small></button><button class="m-tb TR" data-btn="TR" aria-label="Cross">&#9651;<small>CROSS</small></button><button class="m-tb CI" data-btn="CI" aria-label="Round kick">&#9675;<small>KICK</small></button><button class="m-tb CR" data-btn="CR" aria-label="Teep">&#10005;<small>TEEP</small></button></div>
<button class="m-tb MOD" data-btn="MOD" aria-label="Modifier">MOD</button><button class="m-tb GUARD" data-btn="GUARD" aria-label="Guard">GUARD</button></div>`;
    document.body.appendChild(r); const q = s => r.querySelector(s); this.q = q;
    this.bars = { hp: [...r.querySelectorAll('.hp i')], st: [...r.querySelectorAll('.st i')], stEl: [...r.querySelectorAll('.st')] }; this.clock = q('.m-clock'); this.banner = q('.m-banner'); this.tags = q('.m-tags'); this.toastEl = q('.m-toast');
    this.result = q('.m-result'); this.pausep = q('.m-pausep'); this.bannerT = 0;
    r.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && o.onAction) o.onAction(b.dataset.do); });
    q('.m-pause').addEventListener('click', () => o.onAction && o.onAction('pause'));
  }
  campButton(on) { this.q('.m-camp-toggle').hidden = !on; }
  showCamp(raw, current) {
    const camp = normaliseCamp(raw), p = this.q('.m-camp');
    p.querySelector('.m-camp-meta').textContent = campRank(camp.xp) + ' · ' + camp.xp + ' XP';
    p.querySelector('.m-drills').innerHTML = Object.entries(DRILLS).map(([id, d], i) => '<button class="m-drill" data-do="drill-' + id + '"><span class="m-num">0' + (i+1) + '</span><span><strong>' + d.name + (id === current ? ' · current' : '') + '</strong><small>' + d.description + '</small></span><span class="m-record">' + d.seconds + ' s<br>Best ' + camp.best[id] + '</span></button>').join('');
    p.querySelector('[data-do=camp-export]').hidden = !!window.__N0_PLAYER__;
    p.classList.add('on'); p.querySelector('.m-drill')?.focus({ preventScroll:true });
  }
  hideCamp() { this.q('.m-camp').classList.remove('on'); }
  training(v) {
    const e = this.q('.m-training');
    e.classList.toggle('on', !!v); if (!v) return;
    e.classList.toggle('cue', v.cue); e.querySelector('b').textContent = v.name + (v.cue ? ' · READ THE CUE' : '');
    e.querySelector('small').textContent = Math.floor(v.value * 10) / 10 + ' / ' + v.goal + ' ' + v.unit;
    e.querySelector('progress').value = Math.min(100, v.value/v.goal*100);
  }
  trainingResult(title, sub, rows) {
    this.showResult(title, sub, rows);
    this.result.querySelector('[data-do=replay]').hidden = true;
    this.result.querySelector('[data-do=rematch]').textContent = 'Retry circuit';
  }
  openingButton(text) { const b = this.q('.m-opening'); b.hidden = !text; if (text) b.textContent = text; }
  set(a, b, time, round) {
    for (const [i, f] of [a, b].entries()) { this.bars.hp[i].style.transform = `scaleX(${Math.max(0, f.hp / f.maxHp)})`; const st = Math.max(0, f.st / f.maxSt); this.bars.st[i].style.transform = `scaleX(${st})`; this.bars.stEl[i].classList.toggle('low', st < 0.2); }
    const left = Math.max(0, round - time), m = Math.floor(left / 60), s = Math.floor(left % 60); const txt = m + ':' + String(s).padStart(2, '0'); if (this.clock.textContent !== txt) this.clock.textContent = txt;
  }
  say(text, sub = '', ms = 1200) { this.banner.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); this.banner.classList.add('on'); clearTimeout(this.bt); if (ms) this.bt = setTimeout(() => this.banner.classList.remove('on'), ms); }
  hideBanner() { this.banner.classList.remove('on'); }
  tag(kind, text, x, y) { const e = document.createElement('div'); e.className = 'm-tag ' + kind; e.textContent = text; e.style.left = x + 'px'; e.style.top = y + 'px'; this.tags.appendChild(e); setTimeout(() => e.remove(), 760); if (this.tags.children.length > 8) this.tags.firstChild.remove(); }
  toast(t, ms = 2400) { this.toastEl.textContent = t; this.toastEl.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.classList.remove('on'), ms); }
  showResult(title, sub, rows) { this.result.querySelector('[data-do=replay]').hidden = false; this.result.querySelector('[data-do=rematch]').textContent = 'Rematch'; this.result.querySelector('h2').textContent = title; this.result.querySelector('p').textContent = sub; this.result.querySelector('.m-rows').innerHTML = rows.map(([k, a, b]) => `<div class="m-row"><span>${k}</span><b>${a}${b !== undefined ? ' · ' + b : ''}</b></div>`).join(''); this.result.classList.add('on'); const b = this.result.querySelector('[data-do=rematch]'); b.focus({ preventScroll: true }); }
  hideResult() { this.result.classList.remove('on'); }
  showPause(rows, waiting) { this.pausep.querySelector('.m-rows').innerHTML = rows.map(([a, keys]) => `<div class="m-row"><span>${ACTION_LABEL[a] || a}</span><button class="m-key${waiting === a ? ' wait' : ''}" data-rebind="${a}">${waiting === a ? 'press a key' : keys}</button></div>`).join(''); this.pausep.classList.add('on'); for (const b of this.pausep.querySelectorAll('[data-rebind]')) b.onclick = () => this.h.onRebind && this.h.onRebind(b.dataset.rebind); }
  hidePause() { this.pausep.classList.remove('on'); }
  get panelOpen() { return this.q('.m-camp').classList.contains('on') || this.result.classList.contains('on') || this.pausep.classList.contains('on'); }
  dispose() { clearTimeout(this.bt); clearTimeout(this.tt); this.root.remove(); }
}
