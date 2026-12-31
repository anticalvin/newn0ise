// Where you watch from: a chase camera that keeps its distance honestly, and a replay with a crew that cannot stop filming.
import * as THREE from 'three';
import {S} from './park.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
/* in rider metres; the caller scales to the room */
export function createChase(hull){
  const pos=V(),look=V(),dir=V(1,0,0),want=V(),vel=V();let fov=60,first=true,shake=0,seed=0,roll=0;
  /* pull in when something is between the lens and the rider */
  const clear=(from,to)=>{const d=to.clone().sub(from),l=d.length();if(l<1e-3)return to;d.divideScalar(l);let m=l;for(const [a,b] of [[0,0],[.16,0],[-.16,0],[0,.16]]){const s=V(-d.z,0,d.x).multiplyScalar(a).add(V(0,b,0)),h=hull.cast(from.x+s.x,from.y+s.y,from.z+s.z,d.x,d.y,d.z,l+.35);if(h)m=Math.min(m,Math.max(.7,h.t-.3))}return from.clone().addScaledVector(d,m)};
  return {reset(){first=true},bump(k){shake=Math.max(shake,k)},get look(){return look},
    update(dt,{centre,heading,speed,P,up,aspect}){
      const h=V(...heading),flat=V(h.x,0,h.z),fl=flat.length();if(fl>.25)want.copy(flat).divideScalar(fl);/* on a wall keep the last way in: watching from below is what makes it tall */
      if(first)dir.copy(want);const turn=P.vert&&P.air?.8:P.air?1.6:P.up[1]<.5?1.1:clamp(2.2+speed*.22,2.2,5);dir.lerp(want,1-Math.exp(-turn*dt));if(dir.lengthSq()<.02)dir.set(-want.z,0,want.x);dir.normalize();
      const tall=aspect<1?1.25:1,far=(3.15+clamp(speed*.055,0,1.0)+(P.air?.55:0)+(P.vert?.9:0))*tall,high=.72+(P.air?.1:0)+(P.up[1]<.5?.5:0)+clamp(-heading[1],0,1)*1.6;
      const aim=centre.clone().add(V(0,.16,0)).addScaledVector(dir,.35+speed*.035),eye=centre.clone().addScaledVector(dir,-far).add(V(0,high,0));eye.addScaledVector(V(-dir.z,0,dir.x),.34);
      const safe=clear(centre.clone().add(V(0,.35,0)),eye),floor=hull.cast(safe.x,safe.y+1.2,safe.z,0,-1,0,1.6);if(floor)safe.y=Math.max(safe.y,floor.y+.24);
      if(first){pos.copy(safe);look.copy(aim);first=false}else{const near=safe.distanceTo(centre)<pos.distanceTo(centre)-.1,k=near?16:9;pos.x=damp(pos.x,safe.x,k,dt);pos.z=damp(pos.z,safe.z,k,dt);pos.y=damp(pos.y,safe.y,near?14:P.air?4.2:7,dt);look.lerp(aim,1-Math.exp(-13*dt))}
      const chk=clear(centre.clone().add(V(0,.35,0)),pos);if(chk.distanceToSquared(pos)>.01)pos.copy(chk);
      shake=damp(shake,0,7,dt);seed+=dt*(24+speed);const rough=(P.air||P.grind?0:clamp(speed/26,0,1)*.006)+(P.grind?.01:0)+shake*.06;fov=damp(fov,(aspect<1?66:57)+clamp(speed-4,0,18)*.95+(P.vert&&P.air?6:0),4,dt);roll=damp(roll,P.air?0:-P.lean*clamp(speed/12,0,1)*.05,5,dt);void vel;
      const j=k=>Math.sin(seed*k)*Math.cos(seed*k*.63+1.7);return {pos:pos.clone().add(V(j(1.0),j(1.31),j(.83)).multiplyScalar(rough)),look:look.clone(),fov,roll,focus:pos.distanceTo(centre)}}};
}
/* the last seconds, kept as poses. Played back through cameras chosen for each moment */
export function createReplay(hull,rider){
  const HZ=60,MAX=HZ*14,buf=[];let last=0,play=null;const P0=V(),C=V();
  const sees=(a,b)=>{const d=b.clone().sub(a),l=d.length();d.divideScalar(l);return !hull.cast(a.x,a.y,a.z,d.x,d.y,d.z,l-.6)};
  function shots(from,to){ // cut on the big moments: leaving the ground, landing, starting a grind
    const out=[];let a=from,i=0;while(a<to-20){let b=Math.min(to,a+HZ*2.1|0);for(let k=a+HZ*.9|0;k<Math.min(to,a+HZ*2.9);k++)if(buf[k]&&buf[k].mark==='land'){b=Math.min(to,k+HZ*.55|0);break}const mid=buf[Math.min(to-1,(a+b)/2|0)],end=buf[Math.min(to-1,b)],start=buf[a];let air=false,grind=false;for(let k=a;k<b;k++){air||=buf[k].air;grind||=buf[k].grind}
      const c=V(...mid.c),run=V(...end.c).sub(V(...start.c));run.y=0;if(run.lengthSq()<.5)run.set(1,0,0);run.normalize();const side=V(-run.z,0,run.x);let kind='track',at=null;
      const tries=[];for(const s of [1,-1])for(const q of [[2.6,.25],[3.4,.5],[2.2,1.3],[4.6,.9]])tries.push(c.clone().addScaledVector(side,s*q[0]).addScaledVector(run,1.4).setY(Math.min(start.c[1],end.c[1])-.55+q[1]));for(const t of tries.sort((x,y)=>((x.x*7.1+i*3.3)%1)-((y.x*7.1+i*3.3)%1))){const f=hull.cast(t.x,t.y+2.5,t.z,0,-1,0,4);if(f&&t.y<f.y+.18)t.y=f.y+.18;if(sees(t,V(...start.c))&&sees(t,c)&&sees(t,V(...end.c))){at=t;kind='tripod';break}}
      if(at&&i%3===1)kind='dolly';if(!at||i%4===3)kind=i%2?'orbit':'fish';out.push({a,b,kind,at:at||c,run,side,slow:air||grind?(i%2?.35:.5):.8});a=b;i++}
    return out}
  return {buf,get playing(){return !!play},
    record(t,info){if(play||t-last<1/HZ-.002)return;last=t;rider.centre(C);buf.push({s:rider.snap(),c:C.toArray(),...info});if(buf.length>MAX)buf.shift()},
    clear(){buf.length=0},mark(m){if(buf.length)buf[buf.length-1].mark=m},
    start(){const n=buf.length;if(n<40)return false;const from=Math.max(0,n-HZ*10);play={t:from,list:shots(from,n-1),i:0,end:n-1,from,cam:V(),look:V(...buf[from].c),fresh:true};return play.list.length>0||(play=null,false)},
    stop(){play=null},get progress(){return play?(play.t-play.from)/(play.end-play.from):0},get slow(){return play?play.list[Math.min(play.i,play.list.length-1)].slow:1},
    tick(dt){const p=play,sh=p.list[Math.min(p.i,p.list.length-1)];p.t+=dt*HZ*sh.slow;if(p.t>=p.end)return null;if(p.t>=sh.b&&p.i<p.list.length-1){p.i++;p.fresh=true}
      const a=buf[Math.floor(p.t)],b=buf[Math.min(p.end,Math.floor(p.t)+1)],k=p.t%1;if(a.s.length===b.s.length)rider.show(a.s,b.s,k);const c=V(...a.c).lerp(V(...b.c),k),q=p.list[Math.min(p.i,p.list.length-1)],u=clamp((p.t-q.a)/Math.max(1,q.b-q.a),0,1);let fov=44;
      if(q.kind==='tripod'){p.cam.copy(q.at);fov=clamp(96/Math.max(1.6,q.at.distanceTo(c))+12,22,52)}else if(q.kind==='dolly'){p.cam.copy(q.at).addScaledVector(q.run,(u-.5)*2.4);fov=46}else if(q.kind==='orbit'){const g=u*1.5+p.i;p.cam.copy(c).add(V(Math.cos(g)*2.7,.35,Math.sin(g)*2.7));fov=50}else{p.cam.copy(c).addScaledVector(q.run,-1.25).addScaledVector(q.side,.65).add(V(0,-.52,0));fov=88}
      const f=hull.cast(p.cam.x,p.cam.y+1.4,p.cam.z,0,-1,0,1.7);if(f)p.cam.y=Math.max(p.cam.y,f.y+.14);if(p.fresh){p.look.copy(c);p.fresh=false}else p.look.lerp(c,1-Math.exp(-(q.kind==='tripod'?7:16)*dt));void P0;
      return {pos:p.cam.clone(),look:p.look.clone(),fov,roll:q.kind==='fish'?.05:0,focus:p.cam.distanceTo(c),fish:q.kind==='fish',at:c,info:a}}};
}
