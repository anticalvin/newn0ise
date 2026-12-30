// Party text travels solely over its gated, membership-checked RPC. It never
// reaches public room speech, NPCs, speech bubbles or a local simulated inbox.
export class PartyChat {
 constructor(line){this.line=line;this.next=0;this.cursor=null;this.party=null;this.rows=[];this.seen=new Set();this.pending=[];this.listeners=new Set();this.ready=false;try{const u=new URL(line.net.url);if(/\/neural_beat\/?$/.test(u.pathname)){u.pathname=u.pathname.replace(/\/neural_beat\/?$/,'/neural_party_messages');u.search='';u.hash='';this.url=u.href;}}catch{}}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn)}
 draw(){for(const fn of this.listeners)fn()}
 clear(){this.controller?.abort();this.controller=null;this.rows=[];this.seen.clear();this.pending=[];this.cursor=null;this.party=null;this.ready=false;this.next=0;this.draw()}
 tick(){const party=this.line.live?this.line.party:null;if(party!==this.party){this.clear();this.party=party;}if(this.url&&party&&!this.controller&&!this.dead&&performance.now()>=this.next&&!document.hidden)void this.call()}
 send(text){if(!this.ready||!this.party||this.line.party!==this.party||!text.trim()||this.pending.length>=3)return false;this.pending.push({message:text.trim().slice(0,140),nonce:crypto.randomUUID().replaceAll('-','')});this.next=0;this.tick();return true}
 async call(){const party=this.party, c=this.controller=new AbortController(), t=setTimeout(()=>c.abort(),7000);this.next=performance.now()+1800;const msg=this.pending.shift();try{
  const r=await fetch(this.url,{method:'POST',headers:await this.line.requestHeaders(),body:JSON.stringify({p:{...this.line.principal(),tab:this.line.me.tab,party,cursor:this.cursor,...msg}}),signal:c.signal});
  if(this.controller!==c||this.party!==party||this.dead)return;
  if(r.status===404){this.ready=false;this.next=performance.now()+60000;this.draw();return}
  const d=r.ok?await r.json():null;
  if(d?.wait){this.next=performance.now()+Math.max(1500,d.wait);if(msg)this.pending.unshift(msg);return;}
  if(d?.available!==true||d.party!==party){this.ready=false;this.rows=[];this.draw();return}
  this.cursor=d.cursor;this.ready=true;
  for(const m of d.messages||[]){if(!this.seen.has(m.n)){this.seen.add(m.n);this.rows.push({...m,until:performance.now()+12000});if(this.rows.length>5)this.rows.shift();}}
  if(d.note)this.line.q.push({k:'note',text:d.note});this.draw();
 }catch{if(this.controller===c){this.ready=false;if(msg)this.line.q.push({k:'note',text:'Party message not confirmed. It was not sent again.'});this.draw()}}
 finally{clearTimeout(t);if(this.controller===c)this.controller=null}}
 close(){this.dead=true;this.clear();this.listeners.clear()}
}
export function mountPartyCorner(hud){
 const root=document.createElement('section'), title=document.createElement('strong'), list=document.createElement('div');root.className='nn-party-corner';root.hidden=true;root.setAttribute('aria-label','Private party messages');list.setAttribute('role','log');title.textContent='PARTY · PRIVATE';root.append(title,list);hud.root.append(root);
 let current=null,off=null,last='';
 const draw=()=>{const p=hud.g.net?.partyChat, active=p?.ready&&p.party&&p.line.live&&!hud.g.privateWorld;root.hidden=!active||!p.rows.some(m=>m.until>performance.now());const rows=active?p.rows.filter(m=>m.until>performance.now()):[],sig=JSON.stringify(rows.map(m=>m.n));if(last===sig)return;last=sig;list.replaceChildren(...rows.map(m=>{const node=document.createElement('p'),name=document.createElement('b');name.textContent=m.name+' ';node.append(name,document.createTextNode(m.text));return node;}));};
 const bind=()=>{const p=hud.g.net?.partyChat;if(p!==current){off?.();current=p;off=p?.subscribe(draw);last='';}draw()};const timer=setInterval(bind,500);bind();return()=>{clearInterval(timer);off?.();root.remove()};
}
