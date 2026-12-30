// A real paired activity on the admitted database line. No local/simulated
// participants; failed mutations are reconciled by the next authoritative poll.
export const SURVEY = Object.freeze([
  Object.freeze({name:'Arrival plaza',x:-1.2,z:27}),
  Object.freeze({name:'Telephone pavement',x:-5.4,z:15}),
  Object.freeze({name:"Charlie's entrance",x:6.4,z:3}),
]);
const PHASES=['invited','lobby','running','complete','cancelled'], OPS=['list','invite','accept','decline','ready','start','check','leave'];
export function activityURL(net) {
  try { const u=new URL(net.url); if(!/\/neural_beat\/?$/.test(u.pathname))return null; u.pathname=u.pathname.replace(/\/neural_beat\/?$/,'/neural_activity');u.search='';u.hash='';return u.href; }catch{return null;}
}
export function validActivity(v) {
  if(v===null)return null;
  if(!v || !/^[1-9][0-9]{0,15}$/.test(v.id) || v.kind!=='sulphur-survey-v1'||!PHASES.includes(v.phase)||!(/^[0-9a-f]{12}$/.test(v.peer))||typeof v.peerName!=='string'||!['mine','ready','peerReady'].every(k=>typeof v[k]==='boolean')||!['steps','peerSteps'].every(k=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<=3))return undefined;
  return {...v,peerName:v.peerName.slice(0,40)};
}
export class Activities {
  constructor(line,o={}) { Object.assign(this,{line,url:activityURL(line.net),fetch:o.fetch||((...a)=>fetch(...a)),clock:o.clock||(()=>performance.now()),record:null,state:'waiting',note:'',listeners:new Set(),next:0,dead:false}); }
  get ready(){return this.state==='ready'&&this.line.live&&!this.dead;}
  subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
  emit(){for(const fn of this.listeners)fn(this);}
  watch(v){this.watching=!!v;if(v){this.next=0;this.tick();}}
  tick(){if(this.url&&this.line.live&&!this.dead&&!this.control&&this.clock()>=this.next&&!globalThis.document?.hidden)void this.call('list');}
  disconnect(){if(this.dead)return;this.control?.abort();this.control=null;this.busy=false;this.state='offline';this.record=null;this.next=0;this.emit();}
  close(){this.disconnect();this.dead=true;this.listeners.clear();}
  async call(op,extra={}) {
    if(this.dead||!this.url||!this.line.live||!OPS.includes(op)||this.busy||op!=='list'&&!this.ready)return false;
    if(this.control){if(op==='list')return false;this.control.abort();}
    const c=this.control=new AbortController(),timeout=setTimeout(()=>c.abort(),7000),live=()=>this.control===c&&!this.dead&&this.line.live;
    this.busy=op!=='list';this.next=this.clock()+(this.watching?3500:9000);if(this.busy)this.emit();
    try {
      const args=op==='invite'?{peer:extra.peer}:op==='list'?{}:{run:this.record?.id,...(op==='check'?{step:this.record.steps+1}:{})};
      const r=await this.fetch(this.url,{method:'POST',headers:this.line.requestHeaders?await this.line.requestHeaders():{'content-type':'application/json',apikey:this.line.net.key},body:JSON.stringify({p:{...(this.line.principal?this.line.principal():{key:this.line.me.key}),tab:this.line.me.tab,op,...args}}),signal:c.signal});
      if(!live())return false;
      if(r.status===404){this.state='unavailable';this.record=null;this.next=this.clock()+60000;return false;}
      if(!r.ok)throw Error('Activity network');
      const d=await r.json();if(!live())return false;
      if(d.wait){this.note='Please wait a moment.';this.next=this.clock()+Math.max(2000,Math.min(15000,+d.wait||2000));return false;}
      const rec=validActivity(d.activity);
      if(d.available!==true||rec===undefined){this.state='offline';this.record=null;return false;}
      if(rec?.phase==='invited'&&!rec.mine&&this.record?.id!==rec.id)this.line.q.push({k:'note',text:'A cooperative survey invitation arrived. Open Dial → Survey.'});
      this.record=rec;this.state='ready';this.note=typeof d.note==='string'?d.note.slice(0,150):'';return true;
    }catch{if(live()){this.state='offline';this.record=null;this.note='The line did not confirm the request. Check again when reconnected.';}return false;}
    finally{clearTimeout(timeout);if(this.control===c){this.control=null;this.busy=false;this.emit();}}
  }
}
export function mountSurvey(hud,host) {
  const g=hud.g,A=g.net.activities;
  const el=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
  const button=(label,fn,disabled=false)=>{const b=el('button',label);b.type='button';b.disabled=!!disabled;b.onclick=fn;return b;};
  const title=el('h2','Sulphur Street · Survey for two'),desc=el('p','Walk three familiar landmarks with a partner. Both of you record each stop. No combat, no currency, no timer pressure other than a one-hour session.');const area=el('div');area.setAttribute('role','status');host.append(title,desc,area);
  function draw(){
    const rec=A?.record;area.replaceChildren();
    if(!A||!A.ready){area.append(el('p',A?.state==='unavailable'?'Survey has not been enabled on this line.':A?.note||'Survey requires the admitted shared line. No offline partner is simulated.'));return;}
    if(A.note)area.append(el('p',A.note));
    const action=(label,op,disabled=false)=>area.append(button(label,()=>A.call(op),A.busy||disabled));
    if(!rec||['complete','cancelled'].includes(rec.phase)){
      if(rec?.phase==='complete')area.append(el('p','Complete: you and '+rec.peerName+' each recorded all three landmarks.'));
      if(g.sector!=='street') {area.append(el('p','Meet in Sulphur Street to begin.'));return;}
      const peers=g.roster.filter(p=>p.id!==g.id&&p.sector==='street'&&/^[0-9a-f]{12}$/.test(p.id));
      if(!peers.length)area.append(el('p','No other visitors on Sulphur Street currently visible.'));
      for(const p of peers)area.append(button('Invite '+p.name,()=>A.call('invite',{peer:p.id}),A.busy));
      return;
    }
    area.append(el('p','Partner: '+rec.peerName+' · '+rec.phase));
    if(rec.phase==='invited'){if(rec.mine)area.append(el('p','Waiting for your partner to accept.'));else{action('Accept survey','accept');action('Decline','decline');}}
    if(rec.phase==='lobby'){area.append(el('p',(rec.ready?'You are ready':'Not ready')+' · '+(rec.peerReady?'Partner ready':'Partner not ready')));action('Ready','ready',rec.ready||g.sector!=='street');if(rec.mine)action('Start survey','start',!rec.ready||!rec.peerReady||g.sector!=='street');}
    if(rec.phase==='running'){
      area.append(el('p',rec.steps+'/3 recorded · partner '+rec.peerSteps+'/3'));
      if(rec.steps===3)area.append(el('p','Your route is complete. Meet your partner or wait for them to finish.'));
      else{const p=SURVEY[rec.steps],distance=g.sector==='street'?Math.hypot(g.pos.x-p.x,g.pos.z-p.z):Infinity;
        area.append(el('p','Next: '+p.name+(Number.isFinite(distance)?' · '+Math.round(distance)+'m away':' · Sulphur Street')));
        action('Record this landmark','check',distance>3);
        area.append(button('Return to walking',()=>hud.dial(false)));
      }
    }
    action('Leave survey','leave');
  }
  draw(); const off=A?.subscribe(draw);A?.watch(true);
  return()=>{off?.();A?.watch(false);};
}
