// Actual private friend conversations on the admitted database line.
// No local fake inbox, public directory, party channel, or stored auth token.
const ID=/^[0-9a-f]{12}$/;
const MSG_ID=/^[1-9][0-9]{0,15}$/;
function endpoint(net){try{const u=new URL(net.url);if(!/\/neural_beat\/?$/.test(u.pathname))return null;u.pathname=u.pathname.replace(/\/neural_beat\/?$/,'/neural_friend_messages');u.search='';u.hash='';return u.href;}catch{return null;}}
function records(list){
 if(!Array.isArray(list)||list.length>50)return null;
 const rows=[];
 for(const r of list){
  if(!r||!MSG_ID.test(r.id)||typeof r.mine!=='boolean'||typeof r.text!=='string'||r.text.length>560||typeof r.sent!=='string'||!Number.isFinite(Date.parse(r.sent)))return null;
  rows.push({id:r.id,mine:r.mine,text:r.text,sent:r.sent});
 }
 return rows;
}
export class FriendMessages {
 constructor(line,o={}){
  Object.assign(this,{line,url:endpoint(line.net),peer:null,rows:[],state:'waiting',note:'',busy:false,next:0,listeners:new Set(),dead:false,fetch:o.fetch||((...a)=>fetch(...a)),clock:o.clock||(()=>performance.now())});
 }
 get ready(){return this.state==='ready'&&this.line.live&&!this.dead&&this.isFriend(this.peer);}
 isFriend(id){return ID.test(id||'')&&this.line.contacts?.ready&&this.line.contacts.records.some(x=>x.id===id&&x.state==='friend');}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 emit(){for(const fn of this.listeners)fn(this);}
 watch(on){this.watching=!!on;if(on){this.next=0;this.tick();}else this.clear();}
 select(id){if(!this.isFriend(id))return false;if(this.peer===id)return true;this.clear();this.peer=id;this.state='waiting';this.next=0;this.emit();this.tick();return true;}
 clear(){this.control?.abort();this.control=null;this.peer=null;this.rows=[];this.state='waiting';this.note='';this.busy=false;this.next=0;this.emit();}
 disconnect(){this.clear();}
 close(){this.dead=true;this.clear();this.listeners.clear();}
 tick(){
  if(this.dead||!this.watching)return;
  if(!this.line.live||this.peer&&!this.isFriend(this.peer)){if(this.peer||this.rows.length)this.clear();return;}
  if(this.url&&this.peer&&!this.control&&!globalThis.document?.hidden&&this.clock()>=this.next)void this.call('list');
 }
 async call(op,extra={}){
  if(this.dead||!this.watching||!this.url||!this.line.live||!this.isFriend(this.peer)||this.busy||op==='list'&&this.control||op!=='list'&&!this.ready)return false;
  if(!['list','send','delete'].includes(op))return false;
  this.control?.abort();const peer=this.peer,c=this.control=new AbortController(),live=()=>!this.dead&&this.control===c&&this.peer===peer&&this.line.live&&this.isFriend(peer);
  const timeout=setTimeout(()=>c.abort(),7000);this.busy=op!=='list';this.next=this.clock()+2500;this.note=op==='list'?this.note:'';if(this.busy)this.emit();
  try{
   const args=op==='send'?{text:Array.from(String(extra.text||'').trim()).slice(0,280).join(''),nonce:crypto.randomUUID().replaceAll('-','')}:op==='delete'?{message:extra.message}:{};
   if(op==='send'&&!args.text||op==='delete'&&!MSG_ID.test(args.message||''))return false;
   const r=await this.fetch(this.url,{method:'POST',headers:await this.line.requestHeaders(),body:JSON.stringify({p:{...this.line.principal(),tab:this.line.me.tab,id:peer,op,...args}}),signal:c.signal});
   if(!live())return false;
   if(r.status===404){this.state='unavailable';this.rows=[];this.next=this.clock()+60000;this.note='Friend messages have not been enabled on this server.';return false;}
   if(!r.ok)throw Error('Message service');
   const d=await r.json();if(!live())return false;
   if(d.wait){this.next=this.clock()+Math.max(2000,Math.min(15000,+d.wait||2000));this.note='Please wait and try again.';return false;}
   const rows=records(d.messages);
   if(d.available!==true||d.peer!==peer||!rows){this.state='unavailable';this.rows=[];this.note='This conversation is no longer available.';this.next=this.clock()+10000;return false;}
   this.rows=rows;this.state='ready';this.note=typeof d.note==='string'?d.note.slice(0,100):op==='list'?this.note:'';
   if(op==='send')return ['Message saved.','Message already saved.'].includes(this.note);
   if(op==='delete')return this.note==='Your message was removed.';
   return true;
  }catch{
   if(!live())return false;this.state='offline';this.rows=[];this.note=op==='list'?'Message service unavailable.':'The request was not confirmed. Check the conversation before trying again.';this.next=this.clock()+5000;return false;
  }finally{clearTimeout(timeout);if(this.control===c){this.control=null;this.busy=false;this.emit();}}
 }
 send(text){return this.call('send',{text});}
 remove(id){return this.call('delete',{message:id});}
}

// Native Orchard app mount. The host supplies its real Game, and its own
// document (same-origin iframe is supported). Always returns a teardown.
export function mountFriendMessages(g,host){
 const doc=host.ownerDocument||document,el=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;},b=(text,fn)=>{const x=el('button',text);x.type='button';x.onclick=fn;return x;};
 const root=el('section',null,'nn-friend-mail'),head=el('h2','Messages'),sub=el('p','Private messages with mutual friends. The server keeps up to 50 messages per conversation for seven days. Removing or blocking a friend clears that conversation.'),status=el('p',null,'fm-status'),select=el('select'),history=el('div',null,'fm-history'),form=el('form'),input=el('textarea'),send=el('button','Send message');
 root.setAttribute('aria-label','Friend messages');status.setAttribute('role','status');status.setAttribute('aria-live','polite');select.setAttribute('aria-label','Choose a friend');history.setAttribute('role','log');history.setAttribute('aria-label','Conversation');history.setAttribute('aria-live','polite');input.maxLength=280;input.rows=2;input.placeholder='Write to your friend…';input.setAttribute('aria-label','Message');send.type='submit';form.append(input,send);root.append(head,sub,status,select,history,form);host.append(root);
 const style=el('style');style.textContent='.nn-friend-mail{display:grid;gap:10px;min-width:0;max-height:100%;color:inherit}.nn-friend-mail h2,.nn-friend-mail p{margin:0;line-height:1.45}.nn-friend-mail>p{font-size:12px;opacity:.83}.nn-friend-mail .fm-status{min-height:1.4em;color:inherit}.nn-friend-mail select,.nn-friend-mail textarea{box-sizing:border-box;width:100%;min-height:44px;font:inherit;color:#e9eeee;background:#151c24;border:1px solid #8aa7b654;border-radius:8px;padding:9px;resize:vertical}.nn-friend-mail .fm-history{display:flex;flex-direction:column;gap:8px;min-height:130px;max-height:42vh;overflow-y:auto;padding:8px;border:1px solid #8aa7b635;border-radius:10px;background:#1118207d}.nn-friend-mail .fm-message{align-self:flex-start;max-width:86%;padding:8px 10px;border-radius:10px;background:#253341;color:#e8f0ef;overflow-wrap:anywhere;white-space:pre-wrap}.nn-friend-mail .fm-message.mine{align-self:flex-end;background:#223d39}.nn-friend-mail .fm-message small{display:block;font-size:10px;opacity:.76;margin-top:4px}.nn-friend-mail button{min-height:44px;min-width:44px;font:inherit;cursor:pointer}.nn-friend-mail .fm-message button{font-size:11px;min-height:44px;margin-top:3px;padding:6px 8px}.nn-friend-mail form{display:grid;gap:6px}.nn-friend-mail [disabled]{opacity:.5;cursor:default}';root.prepend(style);
 let current=null,C=null,M=null,offC,offM,closed=false,lastFriends='',lastRows='',lastPeer=null;
 const draw=()=>{
  if(closed)return;const ready=!!C?.ready&&!!M?.url&&!!g.net?.live;
  const friends=ready?C.records.filter(x=>x.state==='friend'):[],sig=JSON.stringify(friends.map(x=>[x.id,x.name,x.online]));
  if(sig!==lastFriends){lastFriends=sig;select.replaceChildren();const first=el('option',friends.length?'Choose a friend':'No mutual friends available');first.value='';select.append(first);for(const x of friends){const option=el('option',x.name+(x.online?' · online':' · offline'));option.value=x.id;select.append(option);}select.value=M?.peer||'';}
  if(!ready||M?.peer&&!friends.some(x=>x.id===M.peer)){if(M?.peer)M.clear();}
  select.disabled=!ready||!friends.length;select.value=M?.peer||'';
  const peer=M?.peer,can=!!M?.ready&&!M.busy;
  if(lastPeer!==peer){lastPeer=peer;input.value='';lastRows='';}
  input.disabled=!can;send.disabled=!can||!input.value.trim();
  const text=!g.net?.friendMessages?'Friend messages require the shared database line.':!ready?'Connect to the shared line and add a mutual friend.':!friends.length?'No mutual friends yet. Meet someone and add them first.':!peer?'Choose a friend to start a private conversation.':M.note||(!M.ready?'Checking conversation…':'Private conversation · messages are stored only after server confirmation.');
  if(status.textContent!==text)status.textContent=text;
  const rows=M?.ready?M.rows:[],key=JSON.stringify([rows,can]);if(key!==lastRows){const bottom=history.scrollHeight-history.scrollTop-history.clientHeight<48;lastRows=key;history.replaceChildren();if(M?.ready&&!rows.length)history.append(el('p','No messages in this conversation yet.'));for(const r of rows){const item=el('div',null,'fm-message'+(r.mine?' mine':''));item.append(el('p',r.text),el('small',(r.mine?'You':'Friend')+' · '+new Date(r.sent).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})));if(r.mine)item.append(b('Remove',async()=>{await M.remove(r.id);draw();}));history.append(item);}if(bottom)history.scrollTop=history.scrollHeight;}
 };
 const bind=()=>{const n=g.net;if(n!==current){offC?.();offM?.();C?.watch(false);M?.watch(false);current=n;C=n?.contacts;M=n?.friendMessages;lastFriends=lastRows='';lastPeer=null;input.value='';offC=C?.subscribe(draw);offM=M?.subscribe(draw);C?.watch(true);M?.watch(true);}draw();};
 select.onchange=()=>{if(select.value)M?.select(select.value);else M?.clear();draw();};input.oninput=draw;
 form.addEventListener('submit',async e=>{e.preventDefault();const text=input.value.trim(),thread=M,peer=thread?.peer;if(!thread?.ready||!text)return;const ok=await thread.send(text);if(!closed&&M===thread&&M.peer===peer&&ok)input.value='';draw();});
 const timer=setInterval(()=>{bind();M?.tick();},500);bind();
 return()=>{closed=true;clearInterval(timer);offC?.();offM?.();C?.watch(false);M?.watch(false);input.value='';root.remove();};
}
