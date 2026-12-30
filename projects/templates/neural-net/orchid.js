// The apartment now opens the *actual* Orchard OS from Enter the Room.
// Its same-origin desktop is scoped; approved app ids request native host
// windows. The parent alone owns the existing Neural-Net identity/services.
import {workshopUI} from './workshop-ui.js';
import {mountOrchidPeople,mountOrchidMessages} from './orchid-social.js';
import {mountOrchidWeb} from './orchid-web.js';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const button=(label,fn,cls)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;};
const TITLES=Object.freeze({'nn-people':'People','nn-messages':'Messages','nn-party':'Party & messages','nn-web':'Web','nn-workshop':'World notebook','nn-publish':'Creator review','nn-arrange':'Apartment'});
const CSS=`
.nn .nn-orchid{background:#080c18ba;backdrop-filter:blur(6px)}
.nn .nn-orchid .orchid-shell{width:min(1180px,100%);height:min(820px,calc(100dvh - 2 * var(--safe,12px)));max-height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr);grid-template-columns:minmax(0,1fr);padding:0;gap:0;border:1px solid #8798b4;border-radius:13px;background:#111926;color:#f4f5f8;overflow:hidden;box-shadow:0 25px 100px #000a;font-family:'Lucida Grande',Verdana,'Segoe UI',system-ui,sans-serif}
.orchid-shell *{box-sizing:border-box}
.orchid-top{min-width:0;display:flex;align-items:center;gap:10px;padding:8px 14px;background:linear-gradient(#303d54,#1c293e);border-bottom:1px solid #61708b}
.orchid-brand{min-width:0;flex:1;display:grid;gap:2px}.orchid-brand strong{font-size:14px}.orchid-brand small{font-size:10px;color:#cad6e9}
.orchid-shell .orchid-top button{min-height:40px;padding:7px 12px;border-radius:7px;border:1px solid #778ba9;color:#f4f6fa;background:#3a4a64;font:600 12px system-ui,sans-serif}
.orchid-alerts{max-height:150px;overflow:auto;background:#25364f;color:#f5f7fa;display:grid;gap:3px}.orchid-alerts:not(:empty){padding:6px 14px;border-bottom:1px solid #697b97}
.orchid-alerts>div{font-size:13px;padding:4px}.orchid-alerts button{min-height:44px;color:#0e213d;background:#e6efff;border:1px solid #8cb0db;border-radius:6px;padding:5px 12px}
.orchid-stage{position:relative;min-height:0;min-width:0;overflow:hidden}.orchid-desktop{display:block;border:0;width:100%;height:100%;background:#567ba9}.orchid-stage [hidden]{display:none!important}
.orchid-native{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);background:linear-gradient(#edf2fa,#d9e4f1);color:#252934;font:13px/1.45 system-ui,sans-serif}
.orchid-native-head{display:flex;align-items:center;gap:10px;padding:8px 12px;background:linear-gradient(#f9fbff,#c1cfdf);border-bottom:1px solid #7b90ad;box-shadow:0 1px 3px #213b5b35}
.orchid-native-head h2{margin:0;font-size:15px;flex:1;color:#172e49}
.orchid-main{overflow:auto;min-height:0;min-width:0;padding:18px;scrollbar-width:thin;scrollbar-color:#879ab5 transparent}
.orchid-main h2,.orchid-main h3,.orchid-main strong{color:#20334e}.orchid-main p{margin:4px 0;line-height:1.45;color:#33465c}.orchid-main small{color:#52647e}
.orchid-main button,.orchid-main .orchid-launch,.orchid-native-head button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border:1px solid #8296b2;border-radius:7px;padding:8px 13px;font:600 13px/1.3 system-ui,sans-serif;color:#203650;background:linear-gradient(#fff,#dce6f4);text-decoration:none;white-space:normal}
.orchid-main button:disabled{opacity:.45}.orchid-main button:focus-visible,.orchid-shell a:focus-visible,.orchid-native-head button:focus-visible{outline:2px solid #276ac1;outline-offset:2px}
.nn .nn-orchid .orchid-main input:not([type=checkbox]):not([type=range]),.nn .nn-orchid .orchid-main select,.nn .nn-orchid .orchid-main textarea{box-sizing:border-box;width:100%;min-height:44px;background:#fff;color:#20334e;border:1px solid #8296b2;border-radius:6px;padding:9px;font:14px system-ui,sans-serif}
.orchid-main label{display:grid;gap:5px;color:#20334e;font-weight:600}
.orchid-main .orchid-app,.orchid-peer,.orchid-social-list,.orchid-web-result article,.orchid-chat-log{border:1px solid #b0c0d6;border-radius:9px;padding:12px;background:#f6f8fc;display:grid;gap:8px;min-width:0;overflow-wrap:anywhere}
.orchid-social,.orchid-web{display:grid;gap:12px}.orchid-social-head h2{margin:0;font-size:23px}.orchid-social-list{display:grid;gap:9px}
.orchid-social-actions{display:flex;flex-wrap:wrap;gap:6px}.orchid-peer{grid-template-columns:minmax(0,1fr) auto;align-items:center}.orchid-peer small{display:block}
.orchid-main .nn-contact-list{list-style:none;padding:0;margin:0;display:grid;gap:8px}.orchid-main .nn-contact-row{padding:9px;border:1px solid #b0c0d6;border-radius:8px;background:#fff;display:grid;gap:7px}
.orchid-main .nn-contact-title{display:grid}.orchid-main .nn-contact-actions{display:flex;flex-wrap:wrap;gap:6px}
.orchid-chat-log{min-height:116px;max-height:320px;overflow:auto}.orchid-chat-row{padding:8px;background:#e2ebfa;border-radius:8px}.orchid-chat-form{display:grid;gap:7px}.orchid-chat-form textarea{resize:vertical;min-height:85px}.orchid-chat-note{margin:0;min-height:20px}
.orchid-web-head{display:grid;gap:2px}.orchid-web-head strong{font-size:20px;letter-spacing:.08em}.orchid-address-form{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:7px}.orchid-destination{overflow-wrap:anywhere;word-break:break-word}.orchid-web-history{display:grid;gap:5px}.orchid-web-history button{justify-content:flex-start}.orchid-web-result iframe{width:100%;aspect-ratio:16/9;border:0;background:#111926}
.orchid-main .nn-friend-mail .fm-history{background:#f7faff;border-color:#adbed5}.orchid-main .nn-friend-mail .fm-message{background:#e4edfc;color:#223750}.orchid-main .nn-friend-mail .fm-message.mine{background:#c8e2f6;color:#18344c}.orchid-main .nn-friend-mail .fm-message p,.orchid-main .nn-friend-mail .fm-message small{color:#28435e}
.orchid-main .nn-workshop,.orchid-main .nn-workshop article{background:#f7f9fc;color:#20334e;border-color:#a5b8d1}.orchid-main .nn-workshop .ws-head{background:#deebfa;color:#20334e;border-color:#4382c5}.orchid-main .nn-workshop input,.orchid-main .nn-workshop select{color:#20334e;background:#fff;border-color:#8296b2}
@media(max-width:680px){.nn .nn-orchid .orchid-shell{height:calc(100dvh - 2 * var(--safe,8px));border-radius:9px}.orchid-top{padding:7px 10px}.orchid-native-head{padding:7px 9px}.orchid-main{padding:11px}.orchid-peer{grid-template-columns:1fr}.orchid-address-form{grid-template-columns:1fr 1fr}.orchid-address-form label{grid-column:1/-1}.orchid-alerts:not(:empty){padding:5px 9px}.orchid-main .nn-workshop{display:block}}
`;
export function mountOrchid(g,overlay,{close,arrange,canArrange,creatorMount,hud,friendMount}={}) {
 const shell=el('div','nn-card orchid-shell'),style=el('style','',CSS);overlay.append(style,shell);
 const top=el('header','orchid-top'),brand=el('div','orchid-brand');brand.append(el('strong','','Orchard OS'),el('small','','Apartment computer · Neural-Net edition'));top.append(brand,button('Power off',close));shell.append(top);
 const alerts=el('div','orchid-alerts');alerts.setAttribute('aria-live','polite');shell.append(alerts);
 const stage=el('div','orchid-stage'),frame=el('iframe','orchid-desktop');frame.title='Orchard OS desktop';frame.src='/desktop.html?neural=1';frame.setAttribute('allow','fullscreen; gamepad');
 // This is the same trusted first-party desktop used by Enter the Room.
 // Its own application frames keep their existing app-specific sandboxes.
 stage.append(frame);const native=el('section','orchid-native');native.hidden=true;const bar=el('header','orchid-native-head'),title=el('h2'),main=el('div','orchid-main');bar.append(button('Back to desktop',()=>desktop()),title);native.append(bar,main);stage.append(native);shell.append(stage);
 let off=null,web=null,current=null,closed=false,ready=false;const requests=new Set();
 const active=on=>{try{frame.contentWindow?.postMessage({type:'n0.desktop.active',active:on},location.origin);}catch{}};
 function clear(){off?.();off=null;web?.close();web=null;main.replaceChildren();current=null;}
 function desktop(){clear();native.hidden=true;frame.hidden=false;active(true);frame.focus({preventScroll:true});}
 function show(app,doc){
  if(!Object.hasOwn(TITLES,app)||closed)return;
  if(app==='nn-arrange'){if(canArrange)arrange?.();else hud?.note('Only the resident can arrange this apartment.');return;}
  clear();frame.hidden=true;active(false);native.hidden=false;title.textContent=TITLES[app];current=app;
  if(app==='nn-people'&&hud)off=mountOrchidPeople(hud,main,close);
  else if(app==='nn-party'&&hud)off=mountOrchidMessages(hud,main);
  else if(app==='nn-messages'&&friendMount)off=friendMount(g,main);
  else if(app==='nn-web')web=mountOrchidWeb(main);
  else if(app==='nn-workshop'){
   const transfer=el('div','orchid-app');transfer.append(el('small','','Keep working privately, or validate the current notebook for creator review.'),button('Review this notebook',()=>{const draft=g.workshopUIState?.draft;if(!draft){transfer.querySelector('small').textContent='Create or open a notebook first.';return;}show('nn-publish',structuredClone(draft));}));main.append(transfer);workshopUI(g,main);
  }else if(app==='nn-publish'&&creatorMount)off=creatorMount(g,main,doc?{initialDoc:doc}:undefined);
  else main.append(el('p','','This service is not available in this build. No data is simulated.'));
  main.scrollTop=0;bar.querySelector('button').focus({preventScroll:true});
 }
 const onMessage=e=>{
  // Same origin is necessary but insufficient: accept messages solely from
  // the one desktop iframe itself, never from arbitrary nested app frames.
  if(closed||e.origin!==location.origin||e.source!==frame.contentWindow||!e.data||typeof e.data!=='object')return;
  const d=e.data;if(d.type==='n0.desktop.ready'){ready=true;active(!current);}else if(d.type==='n0.desktop.exit')close?.();else if(d.type==='n0.desktop.neural-open'&&ready&&Object.keys(d).length===3&&Object.keys(d).every(k=>k==='type'||k==='app'||k==='request')&&typeof d.app==='string'&&Object.hasOwn(TITLES,d.app)&&typeof d.request==='string'&&/^[a-f0-9-]{36}$/.test(d.request)&&!requests.has(d.request)){requests.add(d.request);if(requests.size>128)requests.delete(requests.values().next().value);show(d.app);}
 };
 addEventListener('message',onMessage);top.querySelector('button').focus({preventScroll:true});
 return ()=>{closed=true;removeEventListener('message',onMessage);if(hud?.notes)hud.notes.append(...alerts.children);clear();frame.removeAttribute('src');frame.remove();};
}
