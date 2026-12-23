import {itinerary,locate} from './navigation.js';
import {Contracts} from './contracts.js';
import {INK,paintGround,roadRank} from './mapink.js';
import * as THREE from 'three';
import {renderWheel} from '../first-light/menu.js';
import {WEAPONS,PRICES,names,routeFor,advance,result,purchase} from './dispatch.js';

const SAVE='n0ise.za.dispatch.v1';
const labels={stash:'Stash house',jewels:'Jewellery shop',courier:'Courier',sprint:'Street sprint'};
const style=`
#za-play{position:fixed;inset:0;pointer-events:none;z-index:31;font:500 13px/1.35 var(--f-ui,system-ui);color:#ffffff}
#za-play [hidden]{display:none!important}
#za-play button{cursor:pointer;pointer-events:auto;color:inherit;font:inherit}
#za-play .za-modal{pointer-events:auto;position:absolute;inset:0;background:#060708b8;backdrop-filter:blur(9px);display:grid;place-items:center}
#za-play .za-board{width:min(650px,92vw);max-height:90vh;overflow:auto;padding:26px;background:#0e0f10e0;border:1px solid #ffffff29;border-radius:26px;box-shadow:0 25px 90px #0007,inset 0 1px 0 #ffffff26}
#za-play header{display:flex;justify-content:space-between;align-items:center;gap:14px}
#za-play h1{font:800 34px/1 system-ui;letter-spacing:-1.4px;margin:9px 0 20px}
#za-play .za-board button{display:block;text-align:left;width:100%;background:#ffffff12;border:1px solid #ffffff24;padding:12px 14px;margin-top:7px;border-radius:14px;min-height:46px}
#za-play .za-board button:hover,#za-play .za-board button:focus{background:#ffffff26;border-color:#ffffff}
#za-play .za-board button b{display:block;font-size:16px;margin-bottom:3px}
#za-play .za-board header button{width:auto;padding:6px 12px;margin:0}
#za-play .za-board small,#za-play .za-strip b{color:#ffffff;font-weight:650;opacity:.75}
#za-play .za-board p{color:#ffffffb0;margin:16px 0 0}
#za-play .za-strip{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));right:calc(16px + env(safe-area-inset-right));display:flex;align-items:center;gap:2px;text-shadow:0 1px 8px #000a}
#za-play .za-strip button{background:none;border:0;padding:0 9px;min-height:44px;font-weight:600;opacity:.85}#za-play .za-strip button:hover{opacity:1}
#za-play .za-strip,#za-play .za-goal small{transition:opacity .6s}#za-play.settled .za-strip:not(:hover):not(:focus-within),#za-play.settled .za-goal small{opacity:0}
#za-play .za-strip em{font-style:normal;font-weight:700;padding:3px 7px;margin-right:6px;border:1px solid #ffffff59;border-radius:7px}
#za-play .za-goal{position:absolute;bottom:calc(20px + env(safe-area-inset-bottom));left:calc(24px + env(safe-area-inset-left));width:232px;text-shadow:0 1px 8px #000a;font-variant-numeric:tabular-nums}
#za-play .za-goal strong{font-size:16px;font-weight:650;display:block;margin-top:9px;line-height:1.2}#za-play .za-goal span{opacity:.8}#za-play .za-goal small{display:block;font-size:10px;opacity:.6;margin-top:3px}#za-play .za-hp{height:5px;margin-top:8px;border-radius:9px;background:#ffffff38;overflow:hidden}#za-play .za-hp i{display:block;height:100%;background:#fff;border-radius:9px;transform-origin:left;transition:transform .3s}
#za-play canvas{display:block;width:232px;height:166px;border-radius:22px;border:1px solid #ffffff33;box-shadow:0 12px 40px #0007}
#za-play .fl-modal{background:#060708b8;backdrop-filter:blur(8px)}
#za-play .fl-slot{background:#0e0f10d9;border-color:#ffffff30;border-radius:8px;gap:5px}
#za-play .fl-slot.on,#za-play .fl-slot:hover{background:#ffffff;color:#0c0d0e;border-color:#ffffff}
#za-play .fl-centre b{font-size:24px}
#za-play .fl-centre span{font-size:12px;color:#ffffff}
#za-play .fl-tabs{display:flex;gap:14px;align-items:center}
#za-play .fl-tabs button{padding:8px 14px}
#za-play .fl-tabs button.on{color:#0c0d0e;background:#ffffff}
#za-play .za-view{position:absolute;left:50%;transform:translateX(-50%);top:92px;padding:10px 22px;background:#0c0d0e94;text-align:center;border-bottom:2px solid #ffffff}
#za-play .za-view b{display:block;font:750 22px system-ui}
#za-play .za-view span{font-size:11px;letter-spacing:1px;text-transform:uppercase}
#za-play .za-board{width:min(860px,92vw)}
#za-play .za-cols{display:grid;grid-template-columns:1.12fr 1fr;gap:32px}
#za-play .za-board .za-places button{padding:9px 12px}
#za-play .za-board button b{color:#ffffff}
@media(max-width:700px){#za-play .za-cols{display:block}}
#za-play .fl-slot svg{height:40%}
#za-play .fl-slot .za-name{font-size:12px;font-weight:650}
@media(max-width:840px){#za-play .za-goal{width:150px;left:14px}#za-play canvas{width:150px;height:107px}#za-play .za-strip em{display:none}}
`;

export class StreetPlay {
  constructor(w) {this.w=w;this.contracts=new Contracts(this);this.job=null;this.panel=null;}
  enter(){
    if(!this.el){
      const el=this.el=document.createElement('div');
      el.id='za-play';
      el.innerHTML=`<style>${style}</style>
      <div class="za-view" hidden><b></b><span>Move to return to street level</span></div>
      <div class="za-strip"><button data-do="wheel"><em>Q</em>Weapons</button><button data-do="jobs"><em>L</em>Dispatch</button><button data-do="map"><em>M</em>Map</button><button data-do="pause"><em>Esc</em>Menu</button></div>
      <div class="za-goal" hidden><canvas width="464" height="332"></canvas><div class="za-hp"><i></i></div><strong></strong><span></span><small>© OpenStreetMap contributors</small></div>
      <div class="za-modal" hidden role="dialog" aria-label="Dispatch and equipment"></div>`;
      document.body.append(el);
      this.modal=el.querySelector('.za-modal');this.goal=el.querySelector('.za-goal');
      this.ctx=el.querySelector('canvas').getContext('2d');
      this.strip=el.querySelector('.za-strip');this.view=el.querySelector('.za-view');
      el.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(!b){if(e.target===this.modal)this.close();return;}
        const act=b.dataset.act||b.dataset.do;
        if(act==='contracts')this.contracts.board();
        else if(act?.startsWith('raid-'))this.contracts.start(Number(act.slice(5)));
        else if(act==='wheel'||act==='jobs')this.show(act);
        else if(act==='map')this.w.a.map.toggle(true);
        else if(act==='pause')this.w.shell.pause(true);
        else if(act?.startsWith('wheel:'))this.wheel(act.slice(6));
        else if(act?.startsWith('equip:'))this.select(act.slice(6));
        else if(act==='cancel'){this.cancel();this.close();}
        else if(act==='n3-stop'){this.route=null;this.goal.hidden=true;this.close();}
        else if(act?.startsWith('drive-'))this.drive(act.slice(6));
        else if(act==='ammo')this.refill();
        else if(Object.hasOwn(labels,act))this.start(act);
        else if(act?.startsWith('buy-'))this.buy(+act.slice(4));
        else if(act?.startsWith('city-'))this.go(+act.slice(5));
        else this.close();
      });
      addEventListener('keydown',e=>this.key(e),true);
      addEventListener('keyup',e=>{if(e.key.toLowerCase()==='e')this.contracts.held=false;},true);
      addEventListener('blur',()=>{this.contracts.held=false;});
      addEventListener('resize',()=>{if(this.panel==='wheel')this.wheel(this.tab);});
    }
    this.el.hidden=false;
    const record=this.record={credits:250,completed:0,best:{}};
    try{
      const data=JSON.parse(localStorage.getItem(SAVE));
      if(data && Number.isFinite(data.credits)&&Number.isInteger(data.completed)&&data.best){
        Object.assign(record,{credits:data.credits,completed:data.completed,best:data.best});
        if(data.inventory)this.w.brawl.arsenal.restore({ammo:data.inventory});
      }
    }catch{}
    const a=this.w.brawl.arsenal;
    if(!a.has('pistol'))a.give('pistol');
    a.equip(null);
    this.refresh();
  }
  refresh(){}   // the shell reads the record
  save(){
    if(!this.record)return;
    try{localStorage.setItem(SAVE,JSON.stringify({...this.record,inventory:this.w.brawl.arsenal.snapshot().ammo}));}catch{}
  }
  leave(){this.route=null;this.save();this.close();this.cancel();this.el.hidden=true;}
  key(e){
    const w=this.w,k=e.key.toLowerCase();
    if(!w.active||!w.ready||e.ctrlKey||e.altKey||e.metaKey||w.prompting||w.mode!=='play'||w.profile||w.a.ui.modalOpen()||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(this.scenic){this.scenic=null;this.view.hidden=true;}
    if(!this.panel&&k==='e'&&!this.job&&!w.driving&&!w.tour.mode&&!w.god&&!w.home&&w.regionKey==='capetown'){
      const stops=w.provider.cape?.places.slice(0,2)||[];
      const index=stops.findIndex(p=>Math.hypot(p.x-w.walker.x,p.z-w.walker.z)<58);
      if(index>=0){
        e.stopImmediatePropagation();e.preventDefault();
        if(!e.repeat){
          const dest=stops[1-index];
          w.exec({cmd:'world.goto',lat:dest.lat,lon:dest.lon},w.a.core);
        }
        return;
      }
    }
    if(!this.panel && k==='e' && this.job?.cases && this.job.gate<this.job.cases){
      e.stopImmediatePropagation();e.preventDefault();
      if(!e.repeat)this.contracts.held=true;
      return;
    }
    if(!this.panel && k!=='q' && k!=='l')return;
    if(k==='tab'||(e.target.tagName==='BUTTON'&&(k==='enter'||k===' ')))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(k==='escape')this.close();
    else if(k==='q'||k==='l'){
      const next=k==='q'?'wheel':'jobs';
      if(this.panel===next)this.close();else this.show(next);
    }else if(this.panel==='wheel'){
      if(k==='e')this.wheel(this.tab==='tools'?'items':'tools');
      else if(this.tab==='tools' && /^[1-9]$/.test(k))this.select(this.gear[+k-1][0]);
    }
  }
  close(){
    if(!this.modal)return;
    this.panel=null;this.modal.hidden=true;this.modal.replaceChildren();this.w.shell?.shut();
    this.w.a.input.keys.clear();
  }
  show(panel){
    const w=this.w;
    if(!w.ready||w.god||w.mode!=='play')return;
    this.contracts.held=false;w.a.input.keys.clear();w.brawl.held=w.brawl.aiming=false;w.brawl.mdown=null;
    this.scenic=null;this.view.hidden=true;this.panel=panel;this.modal.hidden=false;
    if(panel==='wheel')return this.wheel('tools');
    const r=this.record, a=w.brawl.arsenal;
    const job=this.job;
    const options=job?`<button data-do="close"><b>Continue ${labels[job.kind]}</b>Gate ${job.gate+1} of ${job.gates.length}</button><button data-do="cancel">Abandon job</button>`
      :`<button data-do="courier"><b>Courier</b>Follow the street route and stop at the final gate. Walk, ride or drive.</button>
      <button data-do="sprint"><b>Street sprint</b>Enter a car or mount a bike first. Hit every gate before time runs out.</button>`;
    this.modal.innerHTML=`<section class="za-board"><header><small>Dispatch &nbsp; / &nbsp; ${r.completed} completed</small><b>R ${r.credits}</b><button data-do="close">Resume · Esc</button></header>
      <h1></h1><div class="za-cols"><div>
      ${!job&&w.provider.cape?`<button data-do="contracts"><b>After hours · Cape Town</b>Stash houses and jewellery shops · ${w.provider.cape.sites.length} contracts</button>`:''}
      ${options}
      <p>Finish with more than 32% of the time left for a R100 bonus.</p>
      ${w.provider.n3&&!job?`<p><small>Road trips · start in a car</small></p>
      ${this.route?'<button data-do="n3-stop">End navigation</button>':''}
      <button data-do="drive-durban">N3 · Johannesburg → Durban</button>
      <button data-do="drive-johannesburg">N3 · Durban → Johannesburg</button>`:''}
      <p><small>Outfitter</small></p>
      <button data-do="ammo">One spare magazine per owned weapon · R75</button>
      ${WEAPONS.map((id,i)=>i>1&&!a.has(id)?`<button data-do="buy-${i}">${names[i]} · R${PRICES[i]}</button>`:'').join('')}
      </div><div><small>City guide · travel ends a job</small><div class="za-places"></div></div></div>
      <p>K trail bike &nbsp; / &nbsp; Y floatplane &nbsp; / &nbsp; M map &nbsp; / &nbsp; Q equipment</p></section>`;
    this.modal.querySelector('h1').textContent=w.shell.place();
    this.places=(w.provider.destinations||[]).filter(p=>p.k==='landmark');
    this.places.forEach((p,i)=>{
      const b=document.createElement('button');b.dataset.do='city-'+i;
      b.textContent=w.manifest.regions[p.region].name+'   /   '+p.n;
      this.modal.querySelector('.za-places').append(b);
    });
  }
  go(i){
    const p=this.places[i];this.close();
    this.w.exec({cmd:'world.goto',lat:p.lat,lon:p.lon},this.w.a.core);
    this.destination=p;
  }
  wheel(tab){
    this.tab=tab;
    const w=this.w,a=w.brawl.arsenal;
    this.gear=WEAPONS.map((id,i)=>[i?id:'hands',names[i],!i?'J · punch':a.has(id)?a.ammo[id].mag+' loaded · '+a.ammo[id].reserve+' spare':'Dispatch · R'+PRICES[i]]);
    this.gear.push(['spray','Spray can','Hold click at a wall'],['map','Map','South Africa'],['jobs','Dispatch','Contracts and equipment']);
    this.modal.innerHTML='<div class="fl-hud"><div class="fl-modal fl-dim"></div></div>';
    const modalEl=this.modal.querySelector('.fl-modal');
    const inventory=['R '+this.record.credits,...a.list().map(id=>names[WEAPONS.indexOf(id)]+' '+a.ammo[id].mag+'/'+a.ammo[id].reserve)];
    renderWheel({modalEl,gear:this.gear,session:{inventory,equipment:w.brawl.weapon==='fists'?'hands':w.brawl.weapon}},tab);
    for(const b of modalEl.querySelectorAll('[data-act^="equip:"]')){
      const span=document.createElement('span');span.className='za-name';span.textContent=b.dataset.name;b.append(span);
    }
  }
  select(id){
    if(id==='jobs')return this.show('jobs');
    this.close();
    if(id==='map')return this.w.a.map.toggle(true);
    const b=this.w.brawl;
    if(!b.canAttack())return this.w.say('Equip weapons on foot');
    if(id==='hands')b.equip('fists');
    else if(id==='spray')b.equip('spray');
    else if(b.arsenal.has(id))b.equipGun(id);
    else this.show('jobs');
  }
  buy(slot){
    if(!purchase(this.record,this.w.brawl.arsenal,slot))return this.notice('Insufficient credits');
    this.refresh();this.save();this.show('jobs');
  }
  refill(){
    if(this.record.credits<75)return this.notice('Insufficient credits');
    this.record.credits-=75;this.w.brawl.arsenal.addAmmo(1);this.refresh();this.save();this.show('jobs');this.notice('Ammunition restocked');
  }
  notice(msg){this.modal.querySelector('h1').textContent=msg;}
  async drive(key){
    const w=this.w,points=w.provider.n3[key];
    if(!points || !w.ready)return;
    this.close();
    w.exitGod(true);w.driving=false;w.ready=false;
    const [lon,lat]=points[0];
    try{
      await w.setFrame(lat,lon);
      if(!w.active)return;
      const a=w.frame.toLocal(lat,lon),b=w.frame.toLocal(points[1][1],points[1][0]);
      const yaw=Math.atan2(b.x-a.x,b.z-a.z);
      Object.assign(w.car,a,{yaw,y:w.groundAt(a.x,a.z)});
      Object.assign(w.walker,a,{yaw,y:w.car.y});
      w.driving=true;w.a.cam.yaw=yaw+Math.PI;
      this.route=itinerary(points,w.manifest.regions[key].name);
      this.route.towns=(w.provider.n3.towns||[]).map(p=>({
        name:p.n,remaining:locate(this.route,p.lon,p.lat).remaining
      })).sort((a,b)=>b.remaining-a.remaining);
      this.nextDraw=0;
    }catch(error){w.say('Route unavailable');console.warn(error);}
    finally{w.ready=true;}
  }
  navigate(dt){
    this.nextDraw=(this.nextDraw||0)-dt;
    if(this.nextDraw>0)return;
    this.nextDraw=.12;
    const w=this.w, route=this.route, ll=w.latLon(), fix=locate(route,ll.lon,ll.lat);
    if(fix.remaining<36 && fix.distance<32){
      w.say('Arrived · '+route.name,5000);this.route=null;this.goal.hidden=true;return;
    }
    const local=([x,y])=>w.frame.toLocal(y,x);
    const path=[local(fix.point)];
    for(let i=fix.index+1;i<route.points.length && path.length<100;i++)path.push(local(route.points[i]));
    this.goal.hidden=false;
    this.paint(path,path[1],Math.min(.68,116/Math.max(1,fix.distance)));
    this.goal.querySelector('strong').textContent='N3  /  '+route.name+' · '+(fix.remaining/1000).toFixed(1)+' km';
    const next=route.towns.find(p=>p.remaining<fix.remaining);
    const label=next?next.name+' · '+Math.ceil((fix.remaining-next.remaining)/1000)+' km':w.placeName(ll.lat,ll.lon);
    this.goal.querySelector('span').textContent=fix.distance>40?'Rejoin route · '+Math.round(fix.distance)+' m':label+'  ·  '+Math.round(Math.abs(w.car.speed)*3.6)+' km/h';
  }
  start(kind){
    const w=this.w, mounted=w.driving||w.tour.mode==='bike';
    const bad=msg=>{if(this.panel==='jobs')this.notice(msg);return {ok:false,msg};};
    if(!w.ready||w.god||w.mode!=='play'||this.job||!['sprint','courier'].includes(kind)||w.home||w.walker.swimming||w.launch.root.visible||w.tour.mode==='plane')return bad('Start outdoors on a street');
    if(kind==='sprint'&&!mounted)return bad('Mount a bike with K or enter a car with F');
    const job=routeFor(w.graph,w.walker,kind,this.record.completed);
    if(!job)return bad('Find a connected street in a detailed city');
    this.mount(job);
    return {ok:true,kind,limit:job.limit,pay:job.pay,gates:job.gates.length};
  }
  mount(job){
    const w=this.w;
    this.route=null;this.job=job;this.scenic=null;this.view.hidden=true;this.close();this.goal.hidden=false;
    const ring=new THREE.Mesh(new THREE.RingGeometry(8,8.55,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.34,.6,24,10),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.4,depthWrite:false}));
    pole.rotation.x=Math.PI/2;pole.position.z=12;ring.add(pole);
    w.group.add(ring);this.marker=ring;
    this.draw('travel');
  }
  cancel(){
    this.contracts.clear();
    this.job=null;this.scenic=null;if(this.view)this.view.hidden=true;
    if(this.goal)this.goal.hidden=true;
    if(this.marker){this.marker.removeFromParent();this.marker.traverse(o=>{o.geometry.dispose();o.material.dispose();});this.marker=null;}
  }
  update(dt){
    const w=this.w,j=this.job;
    if((this.hpT=(this.hpT||0)-dt)<0){this.hpT=.2;const P=w.a.player;this.goal.querySelector('.za-hp i').style.transform=`scaleX(${Math.max(0,Math.min(1,(P.hp??100)/(P.maxHp||120)))})`;}
    // the keys and the map credit show for 14 s after you arrive, then leave the view clear; the full map keeps its credit, and Esc lists every key
    if(this.keysFor!==w.regionKey){this.keysFor=w.regionKey;this.keysT=14;}if(w.ready&&this.keysT>0)this.keysT-=dt;this.el.classList.toggle('settled',this.keysT<=0);
    this.strip.hidden=!!w.profile||w.mode!=='play'||!!w.god||!!w.a.map?.el.classList.contains('on');
    if(this.destination && w.ready){
      const p=this.destination;this.destination=null;
      const target=w.frame.toLocal(p.lat,p.lon);
      const yaw=Math.atan2(target.x-w.walker.x,target.z-w.walker.z);
      w.a.cam.yaw=yaw+Math.PI;w.a.cam.pitch=.08;w.walker.yaw=yaw;
      const [radius,high,look,angle]=({
        288676470:[275,125,7,-2.17],288676995:[157,64,6,.5],423037334:[550,260,18,-1.47],
        422111421:[325,124,5,.38],66024072:[795,345,28,1.12],1410097629:[600,300,12,.6],
        262719335:[338,54,34,2.85],345449348:[310,66,26,2.86],1169553931:[143,72,5,2.3],
        158441581:[46,28,8,-1.8],62930800:[310,208,128,1.1],172893308:[395,222,38,1.7],
        759354705:[309,193,109,.92],25636797:[147,69,14,.28],223646718:[390,240,14,2.1],
        540452153:[308,200,100,-.7]
      })[p.way]||[108,71,7,.9];
      this.scenic={target,radius,high,look,angle,time:0};
      this.view.querySelector('b').textContent=p.n;
      this.view.hidden=false;
      w.say([288676470,288676995].includes(p.way)?p.n+' · E near the station to transfer':p.n,5000);
    }
    if(!j){
      if(this.route)this.navigate(dt);
      else if(w.mode==='play'&&!w.god&&!w.home&&!w.profile){
        this.nextDraw=(this.nextDraw||0)-dt;
        if(this.nextDraw<=0){
          this.nextDraw=.1;this.goal.hidden=false;
          const road=w.roadAt(w.walker.x,w.walker.z)?.edge?.r,L=w.life,at=L.quest?.s.at||L.nav,ll=w.latLon();
          this.goal.querySelector('strong').textContent=road?.name||road?.ref||w.placeName(ll.lat,ll.lon);
          this.goal.querySelector('span').textContent=L.turn||(road?.name||road?.ref?(w.regionKey?w.region.name:w.placeName(ll.lat,ll.lon)):'');
          this.paint(L.route||[],at,at?Math.max(.34,Math.min(w.driving?.6:.95,120/Math.max(1,Math.hypot(at.x-w.walker.x,at.z-w.walker.z)))):w.driving?.6:.95);
        }
      }else this.goal.hidden=true;
      return;
    }
    if(w.mode!=='play'||w.tour.mode==='plane'||w.god||w.home||w.launch.root.visible){this.cancel();return;}
    const mounted=w.driving||w.tour.mode==='bike';
    const state=j.cases?this.contracts.update(j,dt):advance(j,dt,w.driving?w.car:w.tour.mode==='bike'?w.tour.physics:w.walker,mounted);
    if(state==='lost'){w.say('Bag lost · L to retry',3500);this.cancel();return;}
    if(state==='finish'){
      const r=result(j,this.record);
      w.say(labels[j.kind]+' complete · R'+r.payout+' · '+j.elapsed.toFixed(1)+' s'+(r.pb?' · Personal best':''),5000);
      this.refresh();this.save();this.cancel();return;
    }
    if(state==='timeout'){w.say('Time expired · L to retry');this.cancel();return;}
    if(j.cases)return;
    this.nextDraw=(this.nextDraw||0)-dt;
    if(this.nextDraw<=0||state==='gate'){this.nextDraw=.1;this.draw(state);}
  }
  camera(cam,dt,inp) {
    const v=this.scenic,w=this.w;
    if(!v)return;
    v.time+=dt;
    if(v.time>7 || inp.mx || inp.mz || inp.jump || w.driving || w.tour.mode || w.god || w.brawl.aiming){
      this.scenic=null;this.view.hidden=true;return;
    }
    const {x,z}=v.target, y=w.groundAt(x,z);
    const a=v.angle+v.time*.079,r=v.radius*(1.09-.018*v.time);
    cam.position.set(x-w.origin.x+Math.sin(a)*r,y+v.high,z-w.origin.z+Math.cos(a)*r);
    cam.lookAt(x-w.origin.x,y+v.look,z-w.origin.z);
  }
  draw(state){
    const j=this.job,g=j.gates[j.gate],w=this.w,p=w.walker;
    const dist=Math.round(Math.hypot(g.x-p.x,g.z-p.z));
    this.marker.scale.setScalar(j.cases&&j.gate<j.cases?.42:1);
    this.marker.position.set(g.x-w.origin.x,w.groundAt(g.x,g.z)+.45,g.z-w.origin.z);
    this.goal.querySelector('strong').textContent=labels[j.kind]+'   /   '+Math.ceil(j.limit-j.elapsed)+' s';
    this.goal.querySelector('span').textContent=state==='stop'?'Stop for delivery':state==='vehicle'?'Get back in a vehicle':`Gate ${j.gate+1}/${j.gates.length} · ${dist} m · R${j.pay}`;
    this.paint(j.cases&&j.gate<j.cases?[p,g]:j.path.slice(j.gate?j.gates[j.gate-1].index:0),g,Math.min(1.15,116/Math.max(20,dist)));
  }
  paint(path,g,scale){
    const c=this.ctx,w=this.w,p=w.walker;
    c.setTransform(1,0,0,1,0,0);c.fillStyle=INK.land;c.fillRect(0,0,464,332);
    c.save();c.translate(232,166);c.rotate(w.a.cam.yaw);c.scale(scale,scale);c.translate(-p.x,-p.z);
    const centreX=Math.floor(p.x/128),centreZ=Math.floor(p.z/128),radius=Math.min(6,Math.ceil(300/scale/128));
    paintGround(c,w.tiles.values(),p.x,p.z,300/scale,w.T||1000);
    const roads=[new Path2D(),new Path2D(),new Path2D()];
    for(let x=-radius;x<=radius;x++)for(let z=-radius;z<=radius;z++){
      for(const e of w.graph.cells.get((centreX+x)+','+(centreZ+z))||[]){
        if(!e.cls.car)continue;
        const road=roads[roadRank(e.c)];road.moveTo(e.a.x,e.a.z);road.lineTo(e.b.x,e.b.z);
      }
    }
    for(const chunk of w.wilds.chunks.values()){
      if(Math.abs(chunk.ox+500-p.x)>1500||Math.abs(chunk.oz+500-p.z)>1500)continue;
      for(const [ax,az,bx,bz] of [...chunk.segs||[],...chunk.town?.lines||[]]){roads[1].moveTo(ax,az);roads[1].lineTo(bx,bz);}
    }
    c.lineCap=c.lineJoin='round';
    c.strokeStyle=INK.edge;roads.forEach((r,i)=>{c.lineWidth=(6.5+i*2)/scale;c.stroke(r);});
    roads.forEach((r,i)=>{c.strokeStyle=[INK.minor,INK.mid,INK.major][i];c.lineWidth=(3.4+i*1.8)/scale;c.stroke(r);});
    c.beginPath();
    for(const point of path)c.lineTo(point.x,point.z);
    c.strokeStyle=INK.routeEdge;c.lineWidth=13/scale;c.stroke();c.strokeStyle=INK.route;c.lineWidth=8/scale;c.stroke();
    w.life?.marks(c,scale);
    if(g){c.fillStyle='#fff';c.beginPath();c.arc(g.x,g.z,10/scale,0,Math.PI*2);c.fill();}
    for(const place of w.provider.destinations){
      if(place.k!=='landmark'||place.region!==w.regionKey)continue;
      const q=w.frame.toLocal(place.lat,place.lon);
      if(Math.hypot(q.x-p.x,q.z-p.z)*scale>180)continue;
      c.save();c.translate(q.x,q.z);c.rotate(-w.a.cam.yaw);c.scale(1/scale,1/scale);
      c.fillStyle='#fff';c.fillRect(-4,-4,8,8);c.font='600 17px system-ui';
      c.textAlign='center';c.strokeStyle='#101214d0';c.lineWidth=4;c.strokeText(place.n,0,-10);c.fillText(place.n,0,-10);c.restore();
    }
    c.translate(p.x,p.z);c.rotate(-p.yaw);c.fillStyle='#fff';c.beginPath();
    c.moveTo(0,19/scale);c.lineTo(-12/scale,-12/scale);c.lineTo(0,-6/scale);c.lineTo(12/scale,-12/scale);c.closePath();c.strokeStyle='#0c0e10';c.lineWidth=4/scale;c.stroke();c.fill();c.restore();
  }
}
