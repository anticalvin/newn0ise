import * as T from 'three';
import {RegionFrame} from './georef.js';
import {routeFor} from './dispatch.js';

const palettes={'Nightjars':0x794293,'Glass Tide':0x247884,Kestrels:0xb64629};
export const title=site=>site.type==='stash'?'Stash house':'Jewellery shop';
export function objective(site,side){
  const offset=site.offset;
  return {x:site.x+offset*Math.cos(site.yaw)+side*Math.sin(site.yaw),
    z:site.z-offset*Math.sin(site.yaw)+side*Math.cos(site.yaw)};
}
export function raidState(job,dt,player,interact,mounted){
  job.elapsed+=dt;
  if(job.elapsed>=job.limit)return 'timeout';
  const g=job.gates[job.gate],d=Math.hypot(player.x-g.x,player.z-g.z);
  if(job.gate>=job.cases){
    if(d>16)return 'escape';
    if(++job.gate===job.gates.length)return 'finish';
    return 'gate';
  }
  if(mounted||d>4.5){job.hold=0;return 'approach';}
  if(!interact){job.hold=0;return 'ready';}
  job.hold+=dt;
  if(job.hold<(job.cases===1?2.4:1.3))return 'taking';
  job.hold=0;job.gate++;return 'alarm';
}
function kiosk(site){
  const root=new T.Group(),gold=0xf2bc62,dim=0x17252b,isShop=site.type==='jewels';
  const box=(x,y,z,a,b,c,color)=>{
    const m=new T.Mesh(new T.BoxGeometry(a,b,c),new T.MeshStandardMaterial({color,roughness:.45}));
    m.position.set(x,y,z);m.castShadow=true;root.add(m);return m;
  };
  box(1,1.4,0,1.45,4.8,8.4,isShop?dim:0x643d32);
  box(.2,3.3,0,2.4,.24,8.7,isShop?gold:palettes[site.crew]);
  root.userData.loot=[];
  for(const z of isShop?[-2,2]:[0]){
    box(.15,1.5,z,.34,2.8,3.5,isShop?0x305769:0x222425);
    box(-.18,.52,z,.82,1.2,3.2,dim);
    const items=[];root.userData.loot.push(items);
    if(isShop)for(const off of [-1,0,1]){
      box(-.15,1.22,z+off,.65,.15,.75,gold);
      const gem=new T.Mesh(new T.OctahedronGeometry(.31),new T.MeshStandardMaterial({color:0x94e4ef,emissive:0x356577}));
      gem.position.set(-.22,1.6,z+off);root.add(gem);items.push(gem);
    }
    else for(const off of [-1,0,1])items.push(box(-.2,1.32,z+off,.55,.52,.9,0xa78355));
  }
  const c=document.createElement('canvas');c.width=768;c.height=96;
  const ctx=c.getContext('2d');ctx.fillStyle='#07161e';ctx.fillRect(0,0,768,96);
  ctx.fillStyle='#f2c884';ctx.font='bold 54px system-ui';ctx.textAlign='center';
  ctx.fillText(isShop?'ORBIT  /  JEWELS':site.crew.toUpperCase()+'  /  UNIT 09',384,67);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(7.8,.98),new T.MeshBasicMaterial({map}));
  sign.position.set(-.06,2.77,0);sign.rotation.y=-Math.PI/2;root.add(sign);
  root.rotation.y=site.yaw;
  return root;
}
export class Contracts{
  constructor(play){this.play=play;this.w=play.w;this.crew=[];}
  board(){
    const play=this.play,w=this.w;
    play.panel='contracts';
    play.modal.innerHTML='<section class="za-board"><header><small>Cape Town · contracts</small><button data-do="jobs">Back to dispatch</button></header><h1>After hours</h1><p>Choose a district to travel there. Approach on foot, hold E to collect, then follow the escape route. The crew will defend its turf. These are fictional locations.</p><div class="za-cols"></div></section>';
    const list=play.modal.querySelector('.za-cols');
    list.style.gap='4px 12px';
    w.provider.cape.sites.forEach((site,i)=>{
      const button=document.createElement('button');
      button.dataset.do='raid-'+i;
      const b=document.createElement('b');b.textContent=site.district+' · '+title(site);
      button.append(b,site.crew+'  /  R'+(site.type==='stash'?580:920)+(play.record.best['raid/'+i]?'  /  ✓':''));
      list.append(button);
    });
  }
  async start(i){
    const play=this.play,w=this.w,site=w.provider.cape.sites[i];
    if(!w.ready||!site||play.job)return;
    play.close();w.exitGod(true);w.ready=false;w.driving=false;
    try{
      const ll=w.manifest.regions.capetown;
      const frame=new RegionFrame(ll.zone,ll.e0,ll.n0),q=frame.toLatLon(site.x,site.z);
      await w.setFrame(q.lat,q.lon,'capetown');
      if(!w.active)return;
      // The centre tile can be playable before neighbouring junctions arrive.
      let exit=routeFor(w.graph,site,'courier',i);
      const until=performance.now()+5000;
      while(!exit && performance.now()<until){
        await new Promise(resolve=>setTimeout(resolve,150));
        if(!w.active)return;
        w.stream(false);
        w.runJobs(15);
        for(let turn=0;turn<4&&!exit;turn++)
          exit=routeFor(w.graph,site,'courier',i+turn*2);
        if(![...w.tiles.values()].some(t=>t.state==='loading'))break;
      }
      if(!exit){w.say('No connected escape route. Choose another district.');return;}
      const cases=site.type==='stash'?1:2;
      const targets=(cases===1?[0]:[-2,2]).map(s=>({...objective(site,s),index:0}));
      const j=play.job={...exit,kind:site.type,id:'raid/'+i,site,cases,hold:0,
        gates:[...targets,...exit.gates],limit:exit.limit+75,pay:cases===1?580:920};
      const point=objective(site,0);
      this.shop=kiosk(site);w.group.add(this.shop);
      this.base={...point,y:w.groundAt(point.x,point.z)};
      const centre=objective({...site,offset:site.offset+.58},0);
      this.collider={c:[centre.x,this.base.y+1.4,centre.z],h:[1.18,2.4,4.2],
        q:[0,Math.sin(site.yaw/2),0,Math.cos(site.yaw/2)]};
      const start=exit.path.find(p=>Math.hypot(p.x-site.x,p.z-site.z)>44)||exit.path[0];
      const yaw=Math.atan2(point.x-start.x,point.z-start.z);
      Object.assign(w.walker,start,{yaw,y:w.groundAt(start.x,start.z),onGround:true});
      w.a.cam.yaw=yaw+Math.PI;
      this.spawn(site);
      play.mount(j);
      w.say(title(site)+' · '+site.district+' · '+site.crew,3500);
    }catch(err){play.cancel();console.warn(err);w.say('Unable to start contract');}
    finally{w.ready=true;}
  }
  spawn(site){
    const w=this.w;
    for(const off of [-6,6]){
      const p=objective({...site,offset:site.offset-1.7},off);
      const ac=w.a.combat.add('brawler',p.x-w.origin.x,p.z-w.origin.z,site.yaw,{y:w.groundAt(p.x,p.z),palette:{jacket:palettes[site.crew],pants:0x262528,trim:0xdfc78f}});
      ac.name=site.crew;ac.noRespawn=true;
      if(ac.brain)ac.brain.aggro=false;
      this.crew.push({rig:ac,kind:'ped',tier:'near',...p});
    }
  }
  update(j,dt){
    const w=this.w,p=w.walker,at=this.base;
    if(w.knocked&&j.gate>0)return 'lost';
    this.shop.position.set(at.x-w.origin.x,at.y,at.z-w.origin.z);
    for(const a of this.crew){
      const ac=a.rig;
      a.x=ac.pos.x+w.origin.x;a.z=ac.pos.z+w.origin.z;a.dead=ac.hp<=0||ac.state==='dead';
      if(ac.brain&&!a.dead&&Math.hypot(a.x-p.x,a.z-p.z)<(j.gate?65:17)){
        ac.brain.aggro=true;ac.target=w.a.player;
      }
    }
    const state=raidState(j,dt,p,this.held&&!w.knocked,w.driving||w.tour.mode);
    if(state==='alarm'){
      for(const obj of this.shop.userData.loot[j.gate-1])obj.visible=false;
      w.brawl.report('theft',p.x,p.z,1,48,20);w.brawl.panic(p.x,p.z,48);
      w.say(j.gate<j.cases?'Collect the other case':'Alarm raised · reach the drop',2400);
      this.held=false;
    }
    if(state==='timeout'||state==='finish')return state;
    this.play.nextDraw=(this.play.nextDraw||0)-dt;
    if(this.play.nextDraw<=0||state==='alarm'||state==='gate'){
      this.play.draw(state);this.play.nextDraw=.1;
      const text=this.play.goal.querySelector('span');
      if(j.gate<j.cases)text.textContent=state==='taking'?'Collecting · '+j.hold.toFixed(1)+' s':state==='ready'?'Hold E · collect '+(j.gate+1)+'/'+j.cases:'Reach the marker on foot';
      else text.textContent='Escape · '+text.textContent;
    }
    return state;
  }
  clear(){
    this.held=false;
    for(const a of this.crew)this.w.a.combat.remove(a.rig);
    this.crew.length=0;this.collider=null;
    if(!this.shop)return;
    this.shop.removeFromParent();
    this.shop.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
    this.shop=null;
  }
}
