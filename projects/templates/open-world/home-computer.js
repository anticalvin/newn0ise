// A game-only desktop on the apartment's physical desk. This is an alternate
// view of existing player systems, never a web browser or separate save/economy.
import { OUTFITS } from './daily-rules.js';
import {MZ_DESKTOP_APPS,MZ_DESKTOP_IDS} from '../../../src/desktop/mzanzi-apps.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rand = n => 'R ' + Math.round(n || 0).toLocaleString('en-ZA');
export const DESKTOP_APPS=MZ_DESKTOP_APPS;
const css = `
.za-computer{position:absolute;inset:0;display:grid;place-items:center;pointer-events:auto;z-index:45;background:#020408a8;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:12px;text-align:left}
.za-computer[hidden]{display:none!important}
.za-computer .zc-screen{display:grid;grid-template-rows:44px minmax(0,1fr) 54px;width:min(1000px,94vw);height:min(650px,90vh);color:#f7f7f1;border:7px solid #11151a;border-radius:16px;background:linear-gradient(135deg,#203337,#344552 45%,#1b242a);box-shadow:0 20px 100px #000b,inset 0 0 50px #0b18235e;overflow:hidden}
.za-computer .zc-brand,.za-computer .zc-dock{display:flex;align-items:center;gap:8px;padding:6px 14px;background:#101c21d9;border-bottom:1px solid #ffffff23;color:#fff}
.za-computer .zc-brand strong{letter-spacing:.15em;font-size:12px}.za-computer .zc-brand small{opacity:.7;margin-left:auto}
.za-computer .zc-dock{border-top:1px solid #ffffff23;border-bottom:0;justify-content:center;overflow:auto}
.za-computer .zc-body{display:grid;grid-template-columns:180px minmax(0,1fr);min-height:0;padding:10px;gap:10px}
.za-computer .zc-nav,.za-computer .zc-window{background:#0e171cd9;border:1px solid #ffffff26;border-radius:12px;overflow:auto;min-height:0;padding:12px}
.za-computer .zc-desktop-host{min-height:0;min-width:0;overflow:hidden;background:#392e28}.za-computer .zc-desktop-host[hidden],.za-computer .zc-body[hidden]{display:none!important}.za-computer .zc-desktop-host iframe{display:block;border:0;width:100%;height:100%}.za-computer textarea{box-sizing:border-box;width:100%;padding:10px;min-height:78px;font:inherit;color:inherit;background:#071217;border:1px solid #ffffff46;border-radius:8px;resize:vertical}.za-computer .zc-window{padding:22px 25px;overflow-wrap:anywhere}
.za-computer button{font:inherit;color:inherit;border:1px solid #ffffff32;border-radius:8px;background:#ffffff12;cursor:pointer;min-height:44px}
.za-computer .zc-app{display:block;width:100%;text-align:left;margin-bottom:7px;padding:8px 10px}.za-computer .zc-app small{display:block;opacity:.65;font-size:11px;margin-top:3px}
.za-computer .zc-app[aria-pressed=true]{background:#d9e9e8;color:#142327;border-color:#fff}
.za-computer .zc-dock button,.za-computer .zc-brand button{padding:4px 14px;min-height:36px}.za-computer button:focus-visible{outline:2px solid #caffee!important;outline-offset:2px}
.za-computer h2{font-size:clamp(24px,4vw,40px);letter-spacing:-.03em;line-height:1.07;margin:0 0 14px}.za-computer h3{margin:0 0 10px;font-size:24px}.za-computer h4{margin:18px 0 7px;font-size:13px;opacity:.7}
.za-computer .zc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:18px 0}.za-computer .zc-card{padding:13px;border-radius:10px;border:1px solid #ffffff25;background:#ffffff0e}.za-computer .zc-card b{display:block;font-size:22px}.za-computer .zc-card small{opacity:.7}
.za-computer .zc-action{padding:9px 15px;margin:5px 4px 4px 0}.za-computer .zc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #ffffff22}.za-computer .zc-row button{padding:6px 12px}
.za-computer .zc-status{margin-left:auto;font-size:12px;color:#caffe0}
@media(max-width:670px){.za-computer .zc-screen{height:94vh;grid-template-rows:44px minmax(0,1fr) 52px}.za-computer .zc-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.za-computer .zc-nav{display:flex;gap:6px;overflow:auto;padding:6px}.za-computer .zc-app{min-width:90px;margin:0}.za-computer .zc-app small{display:none}.za-computer .zc-window{padding:13px}.za-computer .zc-brand small{display:none}}
`;

export class HomeComputer {
  constructor(shell) { this.shell = shell; this.w = shell.w; this.opened = false; this.app = 'home'; this.requests=new Set();this.desktopReady=false;this.thread=null; }
  allowed() { const w = this.w; return !!(w.active && w.ready && w.mode === 'play' && w.home && !w.god && !w.profile && !this.shell.paused && !w.play.panel && !w.a.phone?.open && !w.a.ui.modalOpen?.()); }
  mount() {
    const d = document.createElement('section'); d.className = 'za-computer'; d.hidden = true;
    d.setAttribute('role','dialog'); d.setAttribute('aria-label','Orchard OS · Mzansi computer'); d.setAttribute('aria-modal','true'); d.setAttribute('data-ui-allow','');
    d.innerHTML = `<style>${css}</style><div class="zc-screen"><header class="zc-brand"><strong>ORCHARD OS / MZANSI</strong><small>PRIVATE TERMINAL · LOCAL</small><button type="button" data-bree="app:home">Bree apps</button><button type="button" data-bree="close" aria-label="Leave computer">×</button></header><div class="zc-desktop-host" hidden></div><div class="zc-body"><nav class="zc-nav" aria-label="Desktop apps">${DESKTOP_APPS.map(([id,name,sub])=>`<button type="button" class="zc-app" data-bree="app:${id}">${esc(name)}<small>${esc(sub)}</small></button>`).join('')}</nav><main class="zc-window" tabindex="-1"></main></div><footer class="zc-dock"><button type="button" data-bree="desktop">Desktop</button><button type="button" data-bree="close">Leave · Esc</button><span class="zc-status" role="status"></span></footer></div>`;
    d.addEventListener('pointerdown', e=>e.stopPropagation());
    d.addEventListener('click', e=>{ const b=e.target.closest('button[data-bree],button[data-z]'); if(!b||b.disabled)return;e.stopPropagation();this.act(b.dataset.bree||b.dataset.z); });
    this.shell.el.append(d); this.el=d; this.window=d.querySelector('.zc-window'); this.status=d.querySelector('.zc-status');this.native=d.querySelector('.zc-body');this.desktop=d.querySelector('.zc-desktop-host');
    addEventListener('message',e=>this.desktopMessage(e));
  }
  clearInput() { const w=this.w; w.a.input.keys.clear(); w.brawl.held=w.brawl.aiming=false; if(w.walker) w.walker.vx=w.walker.vz=0; }
  open() {
    if(!this.allowed()||!this.shell.el)return false;
    if(!this.el)this.mount();
    this.opened=true; this.el.hidden=false; this.clearInput(); if(document.pointerLockElement)document.exitPointerLock();
    this.showDesktop();return true;
  }
  close(focus=true) {
    if(!this.opened)return; this.opened=false; if(this.el)this.el.hidden=true; this.clearInput();this.desktopActive(false);this.frame?.remove();this.frame=null;this.desktopReady=false;this.requests.clear();this.thread=null;
    if(focus){const c=document.getElementById('c')||document.querySelector('canvas'); c?.focus?.({preventScroll:true});}
  }
  desktopActive(active) { try{this.frame?.contentWindow?.postMessage({type:'n0.desktop.active',active},location.origin);}catch{} }
  showDesktop() {
    if(!this.opened||!this.desktop)return false;
    this.native.hidden=true;this.desktop.hidden=false;
    if(!this.frame){this.frame=document.createElement('iframe');this.frame.title='Orchard OS Mzansi edition';this.frame.src=new URL('desktop.html?mzanzi=1&windowed=1',document.baseURI).href;this.desktop.append(this.frame);}
    this.desktopActive(true);this.frame.focus({preventScroll:true});return true;
  }
  desktopMessage(e) {
    const d=e.data;
    if(!this.opened||!this.w.home||!this.frame||e.origin!==location.origin||e.source!==this.frame.contentWindow||!d||typeof d!=='object')return false;
    if(d.type==='n0.desktop.ready'){this.desktopReady=true;this.desktopActive(!this.desktop.hidden);return true;}
    if(!this.desktopReady||this.desktop.hidden)return false;
    if(d.type==='n0.desktop.exit'){this.close();return true;}
    if(d.type!=='n0.desktop.mzanzi-open'||Object.keys(d).length!==3||!Object.keys(d).every(k=>['type','app','request'].includes(k))||!MZ_DESKTOP_IDS.has(d.app)||typeof d.request!=='string'||! /^[a-f0-9-]{36}$/i.test(d.request)||this.requests.has(d.request))return false;
    this.requests.add(d.request);if(this.requests.size>128)this.requests.delete(this.requests.values().next().value);
    this.w.life.daily.own.pick=0;return this.show(d.app.slice(3));
  }
  show(app) {
    if(!this.opened||!DESKTOP_APPS.some(x=>x[0]===app))return false;
    this.app=app;this.desktopActive(false);if(this.desktop)this.desktop.hidden=true;if(this.native)this.native.hidden=false;
    for(const b of this.el.querySelectorAll('.zc-nav button')) b.setAttribute('aria-pressed',String(b.dataset.bree==='app:'+app));
    const owned=this.window.contains?.(document.activeElement), prev=owned&&(document.activeElement.dataset.z||document.activeElement.dataset.bree);
    this.window.innerHTML=this.content(app); this.window.scrollTop=0;
    if(owned){const choices=[...this.window.querySelectorAll('button:not(:disabled)')];(choices.find(x=>(x.dataset.z||x.dataset.bree)===prev)||choices[0])?.focus({preventScroll:true});}else this.window.focus({preventScroll:true});
    return true;
  }
  content(app) {
    const w=this.w,l=w.life,d=l.daily,g=d.own,me=d.me,credits=w.play.record?.credits,action=(id,label)=>`<button type="button" class="zc-action" data-bree="${id}">${esc(label)}</button>`;
    const phone=w.a.phone?.host,st=phone?.store;
    if(app==='messages'){
      if(!st)return '<h2>Messages</h2><p>Phone data is not available yet.</p>';
      const threads=st.threads();if(!threads.some(t=>t.from===this.thread))this.thread=null;
      if(this.thread){const ms=st.thread(this.thread);return '<h2>'+esc(this.thread)+'</h2><p>Same in-world conversation as your phone.</p>'+action('message:back','All conversations')+action('message:refresh','Refresh')+ms.map(m=>'<div class="zc-row"><b>'+esc(m.out?'You':m.from)+'</b><span>'+esc(m.text)+'</span></div>').join('')+'<label>Reply<textarea class="zc-message" maxlength="400" aria-label="Reply"></textarea></label>'+action('message:send','Send reply');}
      return '<h2>Messages</h2><p>Your local game conversations.</p>'+ (threads.map(t=>'<div class="zc-row"><span><b>'+esc(t.from)+'</b> · '+esc(t.last.text)+'</span>'+action('message:thread:'+encodeURIComponent(t.from),'Read'+(t.unread?' · '+t.unread+' new':''))+'</div>').join('')||'<p>No conversations yet.</p>');
    }
    if(app==='weather'){const q=phone?.weather(),e=phone?.env();return '<h2>Weather</h2>'+(q&&e?'<p>'+esc(q.label)+' · '+esc(q.sub)+'</p><div class="zc-cards"><div class="zc-card"><small>Rain</small><b>'+Math.round(q.rain*100)+'%</b></div><div class="zc-card"><small>Clouds</small><b>'+Math.round(e.cloud*100)+'%</b></div></div>':'<p>Local conditions unavailable.</p>');}
    if(app==='wallet'){const transactions=(phone?.activity?.()||[]).slice(-20).reverse();return '<h2>EishBank</h2><p>Local game balance · shared with your phone.</p><div class="zc-card"><small>Available</small><b>'+rand(phone?.money?.()??w.play.record?.credits)+'</b></div><h4>Recent activity</h4>'+(transactions.map(t=>'<div class="zc-row"><span>'+esc(t.what)+'</span><b>'+rand(t.amount)+'</b></div>').join('')||'<p>No recent activity.</p>');}
    if(app==='missions')return this.shell.page('missions',true);
    if(app==='operations'){
      const row=(a,b,c,id)=>'<div class="zc-row"><span><b>'+esc(a)+'</b><small> · '+esc(b)+'</small></span><span>'+esc(c)+(id?action(id.replace(/^life:/,''),'Select'):'')+'</span></div>';
      return '<h2>Depot dispatch</h2><p>Local game only. Register an owned property, collect a real parcel, and deliver it to a nearby shop. No online money or shared ownership.</p>'+(l.business?.rows(row)||'<p>Available in local Story and Roam.</p>');
    }
    if(app==='things')return g.page();
    if(app==='market'){
      if(g.pick)return g.page();
      const m=g.phone(), a=m.sellable(), live=m.listings(), sold=m.sold();
      return '<h2>Stoep Market</h2><p>List your own goods. Same listings and balance as your phone.</p><h4>Your listings</h4>'+
        (live.map(x=>`<div class="zc-row"><span>${esc(x.name)} · ${esc(x.price)}<small> · ${esc(x.left)}</small></span><button data-z="own:cancel:${Number(x.id)}">Cancel listing</button></div>`).join('')||'<p>No active listings.</p>')+
        '<h4>Sell from your inventory</h4>'+(a.map(x=>`<div class="zc-row"><span>${esc(x.name)} · ${esc(x.worth)}</span><button data-z="own:pick:${Number(x.id)}">View item</button></div>`).join('')||'<p>Nothing available to sell yet.</p>')+
        '<h4>Recently sold</h4>'+(sold.map(x=>`<div class="zc-row"><span>${esc(x.name)} · ${esc(x.buyer)}</span><span>${esc(x.price)}</span></div>`).join('')||'<p>No sales yet.</p>');
    }
    if(app==='wardrobe')return '<h2>Closet</h2><p>Choose a saved outfit for your actual character.</p>'+OUTFITS.map((o,i)=>action('wear:'+i,o[0]+(me.outfit===i?' · Wearing':''))).join('')+action('app:things','View purchased clothes in Vault');
    if(app==='map')return '<h2>Atlas</h2><p>Open your existing city map. It knows the same destinations and roads as the world.</p>'+action('map','Open city map');
    if(app==='music')return '<h2>Needle</h2><p>Play the apartment record player. Local sound; no downloads.</p>'+action('music',d.beat?'Lift the needle':'Play Side A');
    if(app==='save')return '<h2>Save your game</h2><p>Keep your current position, belongings and progress using the existing game save.</p>'+action('save','Save game');
    const q=l.brief(), time=w.a.env.p.time, clock=String(Math.floor(time)).padStart(2,'0')+':'+String(Math.floor(time%1*60)).padStart(2,'0');
    return `<h2>Welcome home.</h2><p>16 on Bree · Cape Town · ${clock}</p><div class="zc-cards"><div class="zc-card"><small>Balance</small><b>${rand(credits)}</b></div><div class="zc-card"><small>Health</small><b>${Math.round(w.a.player.hp??100)}</b></div><div class="zc-card"><small>Fuel</small><b>${Math.round((me.fuel??0)*100)}%</b></div></div><h4>Current mission</h4><p>${q?esc(q.name)+' · '+esc(q.text):'No active mission.'}</p>`+action('app:missions','Open Dispatch')+action('app:market','Open Stoep Market');
  }
  act(value) {
    if(!this.opened||!this.w.home)return false;
    const w=this.w,l=w.life,d=l.daily,g=d.own;
    if(value==='close'){this.close();return true;}
    if(value==='desktop')return this.showDesktop();
    if(value.startsWith('message:')){const host=w.a.phone?.host,st=host?.store;if(!st||this.app!=='messages')return false;const op=value.slice(8);if(op==='back')this.thread=null;else if(op==='refresh'){}else if(op==='send'){const msg=this.window?.querySelector('.zc-message')?.value.trim();if(!msg||!st.threads().some(t=>t.from===this.thread))return false;host.send(this.thread,msg.slice(0,400));}else{let name;if(!op.startsWith('thread:'))return false;try{name=decodeURIComponent(op.slice(7));}catch{return false;}if(!st.threads().some(t=>t.from===name))return false;this.thread=name;st.markRead(name);}return this.show('messages');}
    if(value.startsWith('app:')){g.pick=0;return this.show(value.slice(4));}
    if(value.startsWith('own:')){g.act(value.slice(4));if(!value.startsWith('own:hold:'))this.show(this.app);else this.close();return true;}
    if(value.startsWith('business:')&&this.app==='operations'){const r=l.business?.act(value.slice(9));if(value==='business:route'){this.close();return !!r;}this.show('operations');this.status.textContent=r?.msg||'Unavailable';return !!r;}
    if(value.startsWith('life:')){this.close();l.act(value.slice(5));return true;}
    if(value.startsWith('wear:')){const i=Number(value.slice(5));if(Number.isInteger(i)&&OUTFITS[i]){d.wear(i);this.show('wardrobe');}return true;}
    if(value==='map'){this.close();w.a.map?.toggle(true);return true;}
    if(value==='music'){if(d.beat||w.a.fx?.sound!==false)d.music(!d.beat);this.show('music');return true;}
    if(value==='save'){l.save();const ok=w.save();this.status.textContent=ok?'Game saved locally':'Save unavailable · try again';return true;}
    return false;
  }
  key(e) {
    if(!this.opened)return false;
    const k=e.key, eat=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(k!=='Escape'&&/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)){e.stopImmediatePropagation();return true;}
    if(k==='Escape'||k==='e'||k==='E'){eat();if(!e.repeat)this.close();return true;}
    if(k==='Enter'||k===' '){e.stopImmediatePropagation();return true;}
    const buttons=[...this.el.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
    if(k==='Tab'||/^Arrow/.test(k)){eat();const i=buttons.indexOf(document.activeElement),prev=e.shiftKey||k==='ArrowLeft'||k==='ArrowUp';buttons[(i+(prev?-1:1)+buttons.length)%buttons.length]?.focus();return true;}
    eat();return true;
  }
}
