// Friends are real reciprocal relationships on the shared database line. No
// local friendship list, simulated visitors, global position or unlocked door.
import { world } from './data.js';
import { mountAdmission } from './admission.js';
const ID = /^[0-9a-f]{12}$/;
const OPS = new Set(['list', 'request', 'accept', 'decline', 'cancel', 'remove']);
export function contactURL(net) {
  try {
    const u = new URL(net.url);
    if (!/\/neural_beat\/?$/.test(u.pathname)) return null;
    u.pathname = u.pathname.replace(/\/neural_beat\/?$/, '/neural_contacts');
    u.search = ''; u.hash = '';
    return u.href;
  } catch { return null; }
}
const rows = list => !Array.isArray(list) ? null : list.slice(0, 64).filter(x => x && ID.test(x.id) && ['friend','incoming','outgoing'].includes(x.state) && typeof x.name === 'string').map(x => ({
  id: x.id, name: Array.from(x.name).slice(0,20).join('') || 'Visitor', avatar: typeof x.avatar === 'string' ? x.avatar.slice(0,40) : 'casual',
  tint: /^#[0-9a-f]{6}$/i.test(x.tint) ? x.tint : '#c8342c', state: x.state, ...(x.state==='friend' ? { online: x.online===true } : {}),
}));
export class Contacts {
  constructor(line, options={}) {
    this.line=line; this.url=contactURL(line.net); this.status=this.url?'waiting':'unsupported'; this.records=[]; this.note=''; this.rev=0; this.next=0; this.dead=false; this.listeners=new Set();
    this.clock=options.clock || (()=>performance.now()); this.fetch=options.fetch || ((u,o)=>fetch(u,o)); this.incoming=new Set();
  }
  get ready(){ return this.status==='ready' && this.line.live && !this.dead; }
  subscribe(fn){ this.listeners.add(fn); return ()=>this.listeners.delete(fn); }
  change(status, records=this.records, note=this.note, busy=this.busy) {
    const sig=JSON.stringify([status,records,note,!!busy]); if (this.sig===sig) return;
    this.sig=sig; this.status=status; this.records=records; this.note=note; this.busy=!!busy; this.rev++;
    for(const f of this.listeners) f(this);
  }
  watch(on){ this.watching=!!on; if(on){ if(this.ready)this.next=Math.min(this.next,this.clock()); this.tick(); } }
  tick(){ if(this.url&&!this.dead&&this.line.live&&!this.controller&&!document.hidden&&this.clock()>=this.next) void this.call('list'); }
  disconnect(){
    if(this.dead)return; this.controller?.abort(); this.controller=null; this.next=0;
    this.change(this.url?'offline':'unsupported',[],'',false);
  }
  close(){this.dead=true; this.controller?.abort(); this.controller=null; this.listeners.clear();}
  async call(op,id) {
    if(this.dead || !OPS.has(op) || (op!=='list'&&!ID.test(id||''))) return false;
    if(!this.url || !this.line.live || !this.line.id) return false;
    if(this.busy || (op==='list'&&this.controller) || (op!=='list'&&!this.ready))return false;
    // A user click wins over a passive list poll, which can safely be cancelled.
    this.controller?.abort();
    const c=this.controller=new AbortController(), timeout=setTimeout(()=>c.abort(),7000), current=()=>!this.dead&&this.controller===c&&this.line.live;
    this.change(this.status,this.records,op==='list'?this.note:'',op!=='list');
    this.next=this.clock()+(this.watching?4000:14000);
    try{
      const r=await this.fetch(this.url,{method:'POST',headers:await this.line.requestHeaders(),
        body:JSON.stringify({p:{...this.line.principal(),tab:this.line.me.tab,op,...(id?{id}:{})}}),signal:c.signal});
      if(!current())return false;
      if(r.status===404){this.next=this.clock()+60000; this.change('unavailable',[],'This network has not enabled friends yet.',false);return false;}
      if(!r.ok)throw Error('network');
      const d=await r.json(); if(!current())return false;
      if(d.wait){this.next=this.clock()+Math.max(3000,Math.min(15000,+d.wait||3000));this.change(this.status,this.records,op==='list'?this.note:'Please wait a moment and try again.',false);return false;}
      const list=rows(d.contacts);
      if(d.available!==true||!list){this.next=this.clock()+10000;this.change('offline',[],'Sign back into the shared line to see your contacts.',false);return false;}
      const pending=new Set(list.filter(x=>x.state==='incoming').map(x=>x.id));
      const added=[...pending].filter(id=>!this.incoming.has(id)).length; this.incoming=pending;
      if(added)this.line.q.push({k:'note',text:added===1?'A friend request arrived. Open Dial → People.':added+' friend requests arrived. Open Dial → People.'});
      this.change('ready',list,typeof d.note==='string'?d.note:(op==='list'?this.note:''),false);
      return true;
    }catch{
      if(!current())return false;
      // A timed-out mutation is not automatically repeated: the next successful
      // list is the authority, so a lost response cannot invent a friendship.
      this.next=this.clock()+10000;this.change('offline',[],op==='list'?'Contacts could not reach the network.':'The request could not be confirmed. Check your contacts when the line returns.',false);return false;
    }finally{
      clearTimeout(timeout);
      if(this.controller===c){this.controller=null;if(this.busy)this.change(this.status,this.records,this.note,false);}
    }
  }
}
const make=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,disabled=false)=>{const b=make('button',text);b.type='button';b.disabled=!!disabled;b.addEventListener('click',e=>{e.stopPropagation();fn();});return b;};
const labels={friend:'Friend',incoming:'Request received',outgoing:'Awaiting reply'};
export function nearbyContact(line, id){
  const own=line?.here,peer=line?.people?.get(id),last=peer?.buf?.at(-1);
  return !!(own&&last&&peer.sector===own.sector&&Math.hypot(last.x-own.x,last.z-own.z)<=12&&Math.abs(last.y-own.y)<=4);
}
export function friendAction(hud, person){
  const C=hud.g.net.contacts;
  if(!C?.ready||person.sector!==hud.g.sector||person.id===hud.g.id||!ID.test(person.id))return null;
  const rel=C.records.find(x=>x.id===person.id);
  if(rel)return make('small',labels[rel.state]);
  if(!nearbyContact(C.line,person.id))return null;
  const b=btn('Add friend',()=>C.call('request',person.id),C.busy);
  b.setAttribute('aria-label','Add '+person.name+' as a friend');
  b.dataset.contact='add:'+person.id;
  return b;
}
export function mountContacts(hud, host){
  const g=hud.g, C=g.net.contacts, status=make('p','','nn-contact-status'), list=make('ul','','nn-contact-list');
  status.setAttribute('role','status');host.append(status,list);
  const unmountAdmission=C?.line?.activate?mountAdmission(C.line,host,()=>draw()):null;
  const describe=()=>{
    if(!C)return 'Friends require the shared database line. No contact is simulated in this room.';
    if(C.line.admission==='invite')return 'The shared line is invitation-only. You are exploring alone.';
    if(C.status==='unsupported'||C.status==='unavailable')return 'Friend requests are not available on this line yet.';
    if(C.status==='offline'||!C.line.live)return 'The contact line is offline. No changes are saved locally.';
    if(!C.ready)return 'Checking the shared line for your contacts…';
    return C.note||'Meet in the same place, then ask to be friends. Both people must agree. Friends see online status, not private locations. Travel still requires an invitation.';
  };
  let lastList='';
  const draw=()=>{
    const message=describe();if(status.textContent!==message)status.textContent=message;
    const records=C?.ready?C.records:[], sig=JSON.stringify([records,C?.ready,!!C?.busy,g.sector,g.meRow?.party,g.roster]);
    if(lastList!==sig){
      lastList=sig;const focus=document.activeElement?.dataset?.contact;list.replaceChildren();
      if(C?.ready&&!records.length)list.append(make('li','No contacts yet. Say hello to someone sharing your place.'));
      for(const r of records){
        const li=make('li','','nn-contact-row'), details=make('span','','nn-contact-title'); details.append(make('b',r.name),make('small',r.state==='friend'?(r.online?'Online':'Offline'):labels[r.state]));
        const actions=make('div','','nn-contact-actions'), action=(text,op)=>{const b=btn(text,()=>C.call(op,r.id),C.busy);b.dataset.contact=op+':'+r.id;b.setAttribute('aria-label',text+' '+r.name);actions.append(b);};
        if(r.state==='incoming'){action('Accept','accept');action('Decline','decline');}
        if(r.state==='outgoing')action('Cancel request','cancel');
        if(r.state==='friend'){
          const peer=g.roster.find(p=>p.id===r.id),mate=peer?.party;
          const travelling=mate&&mate===g.meRow?.party;
          // Uses the existing real party handshake; seeing a friend is not a
          // location reveal or permission to enter their closed rooms.
          if(r.online){const b=btn(travelling?'Travelling together':'Ask to travel together',()=>{g.net.send({k:'party',op:'ask',id:r.id});hud.note('Asked '+r.name+' to travel together.');},!!travelling);b.dataset.contact='travel:'+r.id;b.setAttribute('aria-label','Ask '+r.name+' to travel together');actions.append(b);}
          // Existing public roster location (or a mutually agreed party) is
          // the only source of travel hints. The contacts RPC has no location.
          const destination=peer?.sector!==g.sector&&peer?.sector&&(!/^(home:|~)/.test(peer.sector)||travelling)?world(peer.sector):null;
          if(r.online&&destination){const b=btn('Meet in '+destination.name,()=>{g.net.send({k:'dial',to:peer.sector});hud.dial(false);});b.dataset.contact='meet:'+r.id;actions.append(b);}
          action('Remove friend','remove');
        }
        li.append(details,actions);list.append(li);
      }
      if(focus)[...list.querySelectorAll('button')].find(b=>b.dataset.contact===focus&&!b.disabled)?.focus({preventScroll:true});
    }
  };
  hud.contactsDraw=draw;draw();const unsub=C?.subscribe(()=>{draw();hud.peopleList();});C?.watch(true);
  return ()=>{unmountAdmission?.();unsub?.();C?.watch(false);if(hud.contactsDraw===draw)hud.contactsDraw=null;};
}
