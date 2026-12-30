// Orchid mounts the existing shared Contacts and PartyChat contracts. Neither
// an OS window nor a friend relationship grants membership or a new identity.
import {friendAction,mountContacts} from './contacts.js';
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,disabled=false)=>{const b=el('button',text);b.type='button';b.disabled=!!disabled;b.onclick=fn;return b;};
const connected=g=>!g.privateWorld&&!!g.together?.()&&(!g.net?.homes||g.net.live===true);
const partyOf=g=>connected(g)?g.net?.party||g.meRow?.party||null:null;
const personList=g=>g.roster.filter(p=>p.id!==g.id&&p.id!==g.net?.id);
const head=(title,info)=>{const d=el('header','','orchid-social-head');d.append(el('h2',title),el('p',info));return d;};
function peerRow(p){const row=el('article','','orchid-peer'),name=el('div');name.append(el('strong',p.name),el('small',p.sector?'On the line':'Location private'));row.append(name);const actions=el('div','','orchid-social-actions');row.append(actions);return {row,actions};}
export function mountOrchidPeople(hud,host,close) {
 const g=hud.g,root=el('section','','orchid-social'),near=el('div','','orchid-social-list'),contacts=el('div','','orchid-social-list');
 root.append(head('People','Manage your real contacts, requests and travel invitations using the existing Neural-Net account.'),el('h3','Visitors in this place'),near,el('h3','Friends and requests'),contacts);host.append(root);
 const adapter={g,root:hud.root,note:t=>hud.note(t),dial:()=>close(),peopleList:()=>draw()};
 let sig='';
 function draw(){
  if(adapter.contactsDraw)adapter.contactsDraw();
  const peers=connected(g)?personList(g).filter(p=>p.sector===g.sector):[],party=partyOf(g),s=JSON.stringify([peers,party,g.net?.contacts?.rev,connected(g)]);
  if(sig===s)return;sig=s;near.replaceChildren();
  if(!connected(g)){near.append(el('p','You are not connected to the shared line. No visitors or friends are simulated.'));return;}
  if(!peers.length)near.append(el('p','Nobody else is visible in this place. Your online friends are listed below.'));
  for(const p of peers){const {row,actions}=peerRow(p),add=friendAction(adapter,p);if(add)actions.append(add);
   actions.append(btn(party&&p.party===party?'Travelling together':'Invite to party',()=>{g.net.send({k:'party',op:'ask',id:p.id});hud.note('Travel invitation requested. Waiting for their consent.');},!!party&&p.party===party));near.append(row);}
 }
 draw();const off=mountContacts(adapter,contacts),timer=setInterval(draw,1000);return ()=>{clearInterval(timer);off?.();root.remove();};
}
export function mountOrchidMessages(hud,host) {
 const g=hud.g,root=el('section','','orchid-social'),state=el('div','','orchid-social-list'),log=el('div','','orchid-chat-log'),form=el('form','','orchid-chat-form'),draft=el('textarea'),send=el('button','Send to party'),notice=el('p','','orchid-chat-note');
 root.append(head('Party & messages','Private messages go only to your current confirmed travel party. This is recent party text, not a direct-message inbox or permanent history.'),state);
 log.setAttribute('role','log');log.setAttribute('aria-label','Confirmed recent party messages');log.setAttribute('aria-live','polite');root.append(log);
 const label=el('label','Message to your party');draft.maxLength=140;draft.rows=3;draft.placeholder='Type a private party message…';label.append(draft);send.type='submit';form.append(label,send);root.append(form,notice);host.append(root);notice.setAttribute('role','status');
 let lastParty=null,lastRows='',lastState='',sub=null,current=null;
 function draw(){
  const p=partyOf(g),chat=g.net?.partyChat;
  if(chat!==current){sub?.();current=chat;sub=chat?.subscribe(draw);}
  if(lastParty!==p){lastParty=p;draft.value='';notice.textContent='';}
  const ready=!!p&&chat?.ready===true&&chat.party===p&&chat.line?.live===true;
  const members=p?personList(g).filter(x=>x.party===p):[],stay=!!g.net?.here?.stay;
  const sig=JSON.stringify([p,ready,members,stay,connected(g)]);
  if(lastState!==sig){lastState=sig;state.replaceChildren();
   if(!p){state.append(el('strong',connected(g)?'No active party':'Shared line unavailable'),el('p','Invite a visitor or friend through People. They must agree before you can travel or message together.'));}
   else{state.append(el('strong','Active travel party'),el('small',members.length+' other visible member'+(members.length===1?'':'s')));for(const q of members)state.append(el('p',q.name));const controls=el('div','','orchid-social-actions');
    controls.append(btn(stay?'Follow party':'Stay here',()=>{g.net.send({k:'party',op:'stay',on:!stay});draw();}),btn('Leave party',()=>{g.net.send({k:'party',op:'leave'});notice.textContent='Leave requested; waiting for the shared line.';}));state.append(controls);}
  }
  draft.disabled=!ready;send.disabled=!ready||!draft.value.trim();
  const rows=ready?chat.rows.slice(-5):[],rs=JSON.stringify(rows.map(x=>x.n));
  if(lastRows!==rs){lastRows=rs;log.replaceChildren();for(const m of rows){const row=el('div','','orchid-chat-row');row.append(el('strong',m.name),el('p',m.text));log.append(row);}if(!rows.length)log.append(el('p',ready?'No confirmed recent messages.':'Party messages are not available.'));}
 }
 form.onsubmit=e=>{e.preventDefault();const c=g.net?.partyChat,p=partyOf(g),text=draft.value.trim();if(!text||!p||p!==lastParty||!c?.ready||c.party!==p){notice.textContent='Message not sent. Join a confirmed party first.';return;}if(c.send(text)){draft.value='';notice.textContent='Queued. Only confirmed messages appear above.';}else notice.textContent='Message not queued. Try again when the line is ready.';draw();};
 draft.oninput=draw;draw();const timer=setInterval(draw,500);
 return ()=>{clearInterval(timer);sub?.();draft.value='';root.remove();};
}
