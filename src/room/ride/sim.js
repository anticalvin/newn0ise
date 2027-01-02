// Skateboarding, simulated on the surface itself. The board carries a position, a real velocity and a real orientation; the ground is
// whatever the wheels' rays touch, at any angle, so vert walls, bowls and a loop need no special cases. No three.js, no page: tools/ride-test.mjs
// runs it for hours of skating in a second. Units: rider metres and seconds.
const PI=Math.PI,clamp=(x,a,b)=>x<a?a:x>b?b:x,ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),wrap=a=>a-2*PI*Math.round(a/(2*PI));
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]);
export const mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],norm=(a,f=[0,1,0])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[...f]},flat=(a,n)=>mad(a,n,-dot(a,n));
/* turn v about unit axis k */
export const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),x=cross(k,v),d=dot(k,v)*(1-c);return [v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d]};
export const G=21,CRUISE=9.5,MAXV=27,POP=[6.4,9.4],AXLE=.42;
/* flips: turns about the board's length, turns about its up axis, time, points */
export const FLIPS={none:['kickflip',1,0,.44,250],left:['kickflip',1,0,.44,250],right:['heelflip',-1,0,.45,270],down:['pop shuvit',0,.5,.4,200],up:['tre flip',1,1,.56,520],
  upleft:['varial kickflip',1,.5,.48,380],upright:['varial heelflip',-1,-.5,.5,400],downleft:['360 shuvit',0,1,.52,360],downright:['laser flip',-1,-1,.6,620]};
export const GRABS={none:['indy',100],right:['indy',100],left:['melon',110],up:['nosegrab',130],down:['tailgrab',130],upleft:['method',190],upright:['stalefish',170],downleft:['crail',160],downright:['roastbeef',170]};
const GRIND=(al,dir)=>al<.8?({up:'nosegrind',down:'5-0',left:'crooked grind',right:'smith grind',upleft:'overcrook',upright:'feeble grind'}[dir]||'50-50'):({up:'noseslide',down:'tailslide',left:'lipslide'}[dir]||'boardslide');
export function createSim(park,hull,{on={}}={}){
  const P={p:[0,0,0],v:[0,0,0],up:[0,1,0],f:[1,0,0],air:false,airT:0,crouch:0,charge:0,hold:false,lean:0,push:0,kick:0,flip:null,grab:null,spin:0,spinV:0,grind:null,manual:null,bal:0,bail:0,fakie:false,vert:false,slide:0,landT:9,landF:0,popT:9,safe:null,mode:'park',from:null,buf:0,coyote:0,curve:0,g:1,takeoff:null,steer:0,pump:0,air0:0,time:0};
  const combo={list:[],base:0,mult:0,open:false,end:0},st={score:0,best:0,special:0,hot:0,letters:[],gaps:{},longest:0};let prevJump=false,queued=null,prevFlip=false,hit=null;const done=new Set();
  const say=(k,...a)=>on[k]&&on[k](...a);
  function add(name,pts){combo.open=true;combo.end=0;const l=combo.list[combo.list.length-1],seen=combo.list.reduce((n,t)=>n+(t.n===name?t.k:0),0);if(l&&l.n===name)l.k++;else combo.list.push({n:name,k:1});pts=Math.round(pts*Math.max(.25,1-.3*seen)*(st.hot>0?2:1));combo.base+=pts;combo.mult++;if(!(st.hot>0)&&(st.special=Math.min(1,st.special+pts/4200))>=1){st.hot=12;say('hot')}say('trick',name,Math.round(pts));push()}
  const text=()=>combo.list.map(t=>t.n+(t.k>1?' ×'+t.k:'')).join(' + '),push=()=>say('combo',{text:text(),base:Math.round(combo.base),mult:combo.mult,bal:P.grind||P.manual?P.bal:null});
  const wipe=()=>{combo.list=[];combo.base=combo.mult=combo.end=0;combo.open=false;say('combo',{text:'',base:0,mult:0,bal:null})};
  function bank(){if(!combo.open)return;const pts=Math.round(combo.base*Math.max(1,combo.mult));st.score+=pts;const best=pts>st.best;if(best)st.best=pts;say('bank',text(),pts,best);wipe()}
  /* ---- the ground under a point, seen from the board ---- */
  const probe=(p,up,h,d)=>hull.cast(p[0]+up[0]*h,p[1]+up[1]*h,p[2]+up[2]*h,-up[0],-up[1],-up[2],h+d);
  function stand(p,up,f,d){ // two trucks and two rails: position and tilt from four short rays, so faceted curves ride smooth
    if(hull.boardSupport)return hull.boardSupport(p,up,f,d);const c=probe(p,up,.8,d);if(!c)return null;const s=cross(f,up),q=[];for(const [a,b] of [[AXLE,0],[-AXLE,0],[0,.16],[0,-.16]]){const o=mad(mad(p,f,a),s,b),h=probe(o,up,.8,d+.25);q.push(h&&Math.abs(h.t-c.t)<.45&&h.nx*c.nx+h.ny*c.ny+h.nz*c.nz>.6?[h.x,h.y,h.z]:null)}
    const n0=[c.nx,c.ny,c.nz];let n=n0;const along=q[0]&&q[1]?[0,1,2].map(i=>q[0][i]-q[1][i]):null,side=q[2]&&q[3]?[0,1,2].map(i=>q[2][i]-q[3][i]):null;
    if(along&&side){n=norm(cross(side,along),n0);if(dot(n,n0)<0)n=n.map(x=>-x);if(dot(n,n0)<.6)n=n0}else if(along){n=norm(flat(n0,norm(along)),n0)}
    return {p:[c.x,c.y,c.z],n,edge:!along}}
  const align=(n,f)=>{P.up=n;P.f=norm(flat(f,n),flat([1,0,.01],n))};
  function reset(mode){if(mode)P.mode=mode;const s=park.spawn[P.mode];wipe();queued=null;prevJump=false;done.clear();Object.assign(P,{p:[...s.p],v:s.f.map(x=>x*(s.v||0)),air:false,airT:0,crouch:0,charge:0,hold:false,lean:0,push:0,kick:0,flip:null,grab:null,spin:0,spinV:0,grind:null,manual:null,bal:0,bail:0,fakie:false,vert:false,slide:0,landT:9,popT:9,buf:0,coyote:0,curve:0,takeoff:null,time:0});align([0,1,0],norm(s.f));const g=stand(P.p,P.up,P.f,1.5);if(g){P.p=g.p;align(g.n,P.f)}P.safe={p:[...P.p],f:[...P.f],up:[...P.up]};say('reset')}
  function bail(why){if(P.bail>0)return;if(hull.pushForce){P.pushFoot=P.streetStroke=null;P.push=P.kick=0;}P.bail=1e-4;say('bail',why,[...P.v]);P.flip=P.grab=P.grind=P.manual=null;P.hold=false;queued=null;st.special=Math.max(0,st.special-.35);wipe()}
  /* after a fall: back on the board where it was last calm */
  function rise(){const s=P.safe;Object.assign(P,{p:[...s.p],v:[0,0,0],air:false,bail:0,crouch:.6,fakie:false,vert:false,spin:0,landT:0,landF:3,lean:0});align(s.up,s.f);say('rise')}
  function launch(vy){ // leave the ground: along what is under the feet and what is up, half each
    const n=P.up,k=clamp(n[1],0,1),d=norm([n[0]*.45,n[1]*.45+.55,n[2]*.45]),style=hull.trickStyle?.(P);P.v=mad(P.v,d,vy*(.62+.38*k)*(style?.popScale??1));takeoff(true,style)}
  function takeoff(pop,style){if(hull.pushForce){P.pushFoot=P.streetStroke=null;P.push=P.kick=0;}P.air=true;P.airT=0;P.spin=0;P.spinV=0;P.flip=P.grab=null;P.vert=P.up[1]<.42;P.takeoff={p:[...P.p],n:[...P.up],f:[...P.f],y:P.p[1],pop};if(hull.trickStyle)P.takeoff.style=style||hull.trickStyle(P);P.air0=P.p[1];P.manual=null;P.popT=pop?0:9;P.high=P.p[1];
    if(P.vert){/* straight up a wall: stay just off it, so the way down is the way up */const n=[...P.up];n[1]=0;const w=norm(n);P.wall=w;const o=dot(P.v,w);P.v=mad(P.v,w,.28-o)}say('air',pop)}
  function gaps(){for(const g of park.gaps){const a=P.takeoff.p,b=P.p,inn=(q,r)=>q[0]>=r[0]&&q[0]<=r[3]&&q[1]>=r[1]&&q[1]<=r[4]&&q[2]>=r[2]&&q[2]<=r[5];if(inn(a,g.a)&&inn(b,g.b)&&(Math.abs(a[1]-b[1])>.8||Math.hypot(a[0]-b[0],a[2]-b[2])>9)){add(g.name,g.pts||650);if(!st.gaps[g.name]){st.gaps[g.name]=1;say('gap',g.name)}}}}
  function touch(h,i){ // the ground comes back
    const n=[h.nx,h.ny,h.nz],vn=dot(P.v,n),fall=Math.max(0,-vn),t=flat(P.v,n),sp=len(t),upk=dot(P.up,n);
    let f=norm(flat(P.f,n),P.takeoff.f),dir=sp>.8?mad([0,0,0],t,1/sp):f,off=Math.acos(clamp(Math.abs(dot(f,dir)),-1,1));
    if(P.flip&&P.flip.t<.8){P.p=[h.x,h.y,h.z];return bail('board not under you')}
    if(upk<.25){P.p=[h.x,h.y,h.z];return bail('upside down')}
    if(sp>2.2&&off>.98){P.p=[h.x,h.y,h.z];return bail('sideways')}
    if(fall>25){P.p=[h.x,h.y,h.z];return bail('too much air')}
    if(P.flip&&!P.flip.done)caught();
    if(P.grab){add(P.grab.name,P.grab.pts*(1+P.grab.t*2));P.grab=null}
    const half=Math.round(Math.abs(P.spin)/PI),rel=dot(f,dir);
    if(P.vert){const w=Math.max(0,P.high-P.takeoff.y),tw=half*180;if(P.airT>.35)add((tw>=360?tw+' ':'')+(w>2.2?'big ':'')+'vert air',Math.round(90+w*150+(tw>=360?tw:0)))}
    else if(half)add((P.fakie?'fakie ':'')+half*180+(P.spin>0?' bs':' fs'),half*130);
    else if(P.airT>.9&&!P.takeoff.pop)add('air',Math.round(P.airT*120));
    P.fakie=sp>.8?rel<0:P.fakie;if(off>.12){const w=norm(cross(f,mad([0,0,0],dir,Math.sign(rel)||1)),n);f=turn(f,w,off*.92)}
    const clean=off<.17&&fall>4;P.p=[h.x,h.y,h.z];align(n,f);
    /* a slope that matches the fall gives the speed back; flat ground takes some */
    P.v=mad([0,0,0],norm(t,dir),Math.min(MAXV,sp*(off>.45?.72:1)));P.air=false;P.vert=false;P.landT=0;P.landF=fall;P.bal=0;if(i.manual&&sp>2)P.manual={t:0,nose:/up/.test(i.dir)};
    say('land',fall,clean);if(clean&&(half||hit==='flip'))add('clean',60);hit=null;gaps();if(P.takeoff.y-P.p[1]>4&&fall>9)add('big drop',Math.round((P.takeoff.y-P.p[1])*45));P.spin=0;
    if(P.buf>0){P.buf=0;launch(POP[0]);say('pop',.4);add(P.fakie?'nollie':'ollie',40)}
  }
  function caught(){const f=P.flip;f.done=true;f.t=1;hit='flip';add((P.fakie?'fakie ':'')+(f.n>1?['','','double ','triple '][Math.min(3,f.n)]:'')+f.name,f.pts*f.n);say('catch')}
  /* ---- rails ---- */
  function nearRail(i,reach){let best=null;for(const r of park.rails){const n=r.pts.length,m=r.closed?n:n-1;if(r.lo===undefined){r.lo=[1e9,1e9,1e9];r.hi=[-1e9,-1e9,-1e9];for(const q of r.pts){const a=[q.x,q.y,q.z];for(let k=0;k<3;k++){r.lo[k]=Math.min(r.lo[k],a[k]-1);r.hi[k]=Math.max(r.hi[k],a[k]+1)}}}
      if(P.p[0]<r.lo[0]||P.p[0]>r.hi[0]||P.p[1]<r.lo[1]||P.p[1]>r.hi[1]||P.p[2]<r.lo[2]||P.p[2]>r.hi[2])continue;
      for(let k=0;k<m;k++){const a=r.pts[k],b=r.pts[(k+1)%n],d=[b.x-a.x,b.y-a.y,b.z-a.z],l=len(d),u=mad([0,0,0],d,1/l),q=[P.p[0]-a.x,P.p[1]-a.y,P.p[2]-a.z],t=dot(q,u);if(t<-.1||t>l+.1)continue;const e=flat(q,u),dist=Math.hypot(e[0],e[1]*.8,e[2]);if(dist<reach&&(!best||dist<best.dist))best={r,k,t:clamp(t,.01,l-.01),l,u,dist}}}return best}
  function tryGrind(i){const sp=len(P.v);if(sp<1.6)return false;const b=nearRail(i,.62);if(!b)return false;const along=dot(P.v,b.u);
    if(b.r.coping&&(Math.abs(along)<sp*.6||P.airT<.12))return false;if(Math.abs(along)<sp*.25||P.v[1]>(b.r.coping?1.5:2.2))return false;
    const dir=Math.sign(along)||1,t=mad([0,0,0],b.u,dir),al=Math.acos(clamp(Math.abs(dot(norm(flat(P.f,[0,1,0])),norm(flat(t,[0,1,0])))),0,1));if(P.flip&&!P.flip.done){if(P.flip.t<.72)return false;caught()}
    const type=GRIND(al,i.dir),half=Math.round(Math.abs(P.spin)/PI);if(half&&!P.vert)add(half*180+(P.spin>0?' bs':' fs'),half*110);gaps();
    P.grind={...b,dir,type,slide:al>=.8,time:0,from:[...P.p],s:0,sp:Math.min(MAXV,Math.abs(along)*(al>=.8?.9:.98)+.4)};P.air=false;P.vert=false;P.grab=P.flip=null;P.bal=(Math.sin(P.time*37)>0?1:-1)*.06;P.landT=0;P.landF=3;say('grind',type,b.r.name);return true}
  function grindStep(dt,i,pop){const g=P.grind,r=g.r,n=r.pts.length,m=r.closed?n:n-1;g.time+=dt;g.sp+=-G*g.u[1]*g.dir*dt*.9-Math.sign(g.sp)*(g.slide?1.5:.7)*dt;g.t+=g.dir*g.sp*dt;
    while(g.t>g.l||g.t<0){const nx=g.k+(g.t>g.l?1:-1);if(!r.closed&&(nx<0||nx>=m))return off(false);const over=g.t>g.l?g.t-g.l:-g.t,fw=g.t>g.l;g.k=(nx+m)%m;const a=r.pts[g.k],b=r.pts[(g.k+1)%n],d=[b.x-a.x,b.y-a.y,b.z-a.z];g.l=len(d);g.u=mad([0,0,0],d,1/g.l);g.t=fw?over:g.l-over}
    const a=r.pts[g.k],q=[a.x+g.u[0]*g.t,a.y+g.u[1]*g.t,a.z+g.u[2]*g.t],t=mad([0,0,0],g.u,g.dir);g.s=Math.min(1,g.s+dt*11);const k=1-(1-g.s)**3;
    P.p=[0,1,2].map(j=>g.s<1?g.from[j]+(q[j]-g.from[j])*k+(P.grind?0:0):q[j]);if(g.s<1)g.from=mad(g.from,t,g.sp*dt);P.v=mad([0,0,0],t,g.sp);
    const side=norm(cross(t,[0,1,0])),up=norm(cross(side,t)),yaw={'crooked grind':.42,'smith grind':-.3,'feeble grind':.3,overcrook:-.42}[g.type]||0,want=g.slide?mad([0,0,0],side,Math.sign(dot(P.f,side))||1):turn(mad([0,0,0],t,Math.sign(dot(P.f,t))||1),up,yaw);
    const c=[0,1,2].map(j=>P.f[j]+(want[j]-P.f[j])*(1-Math.exp(-22*dt)));align(up,c);
    P.bal+=(P.bal*(1.5+g.time*.32)+Math.sin(g.time*5.3+P.time*.2)*.42)*dt+(i.steer||0)*2.6*dt;P.crouch=ease(P.crouch,.5,9,dt);combo.end=0;push();say('grinding',P.p,g.sp);
    if(Math.abs(P.bal)>1){const s=Math.sign(P.bal);off(false,true);P.v=mad(P.v,side,s*2.2);return bail('lost balance')}if(g.sp<1.0)return off(false);if(pop)off(true)}
  function off(pop,fell){const g=P.grind,cop=g.r.coping;P.grind=null;add((cop?'coping ':'')+g.type,Math.round(110+g.time*260));say('grindEnd',g.r.name,g.time);st.longest=Math.max(st.longest,g.time);P.up=[0,1,0];align([0,1,0],P.f);P.v[1]=(fell?0:P.v[1])+(pop?POP[0]+.8:1.6);
    if(cop){/* roll off the lip on the open side */const s=norm(cross(g.u,[0,1,0]));for(const k of [1,-1]){const q=mad(P.p,s,k*.7);if(!hull.cast(q[0],q[1]+.3,q[2],0,-1,0,1.1)){P.v=mad(P.v,s,k*1.5);break}}}
    takeoff(pop);P.vert=false;P.railT=.32;if(!g.slide)P.fakie=dot(P.f,P.v)<0;if(pop)say('pop',.5)}
  /* ---- one tick ---- */
  function step(dt,i){
    P.time+=dt;if(st.hot>0){st.hot-=dt;st.special=Math.max(0,st.hot/12)}if(P.landT<9)P.landT+=dt;if(P.popT<9)P.popT+=dt;P.railT=Math.max(0,(P.railT||0)-dt);P.steer=clamp(i.steer||0,-1,1);
    if(P.bail>0){P.bail+=dt;P.v=mad([0,0,0],P.v,Math.exp(-1.5*dt));if(P.bail>1.9)rise();prevJump=!!i.jump;return}
    const jump=!!i.jump;if(jump&&!prevJump){P.hold=true;P.charge=0}if(P.hold)P.charge=Math.min(1,P.charge+dt/.42);let pop=prevJump&&!jump&&P.hold;if(pop)P.hold=false;prevJump=jump;
    P.buf=Math.max(0,P.buf-dt);P.coyote=Math.max(0,P.coyote-dt);if(i.flip&&!prevFlip)queued={dir:i.dir||'none',t:.3};prevFlip=!!i.flip;if(queued&&(queued.t-=dt)<0)queued=null;
    if(P.grind)return grindStep(dt,i,pop);if(P.air)airStep(dt,i,pop);else groundStep(dt,i,pop);
    if(combo.open&&!P.air&&!P.grind&&!P.manual&&!P.bail){combo.end+=dt;if(combo.end>.75)bank()}
    st.letters.length<5&&park.letters.forEach(([c,x,y,z],k)=>{if(!done.has(k)&&!st.letters.includes(c)&&Math.hypot(P.p[0]-x,P.p[1]+1-y,P.p[2]-z)<2.1){done.add(k);st.letters.push(c);say('letter',c,st.letters.length)}});
  }
  function groundStep(dt,i,pop){
    const n=P.up,grav=flat([0,-G,0],n);let v=mad(P.v,grav,dt);
    const s=cross(P.f,n),vf=dot(v,P.f);let dir=vf<-.05?-1:vf>.05?1:P.fakie?-1:1;if(Math.abs(vf)>.6)P.fakie=dir<0;
    /* lean, then turn. Tight when slow, long arcs when fast; braking hard while turning throws the board sideways */
    const steer=P.steer,k=clamp(Math.abs(vf)/16,0,1),sliding=i.push<0&&Math.abs(steer)>.4&&Math.abs(vf)>4&&!P.manual;P.slide=ease(P.slide,sliding?steer:0,sliding?9:7,dt);P.lean=ease(P.lean,steer*(P.hold?.7:1),9,dt);
    const rate=P.lean*(3.5-2.2*k)*(P.manual?.55:1)*clamp(Math.abs(vf)/1.2,.35,1);P.f=turn(P.f,n,-rate*dt);
    /* the wheels only roll one way. What points across the board is scrubbed off, most of it handed to the new direction */
    const f=P.f,side=cross(f,n),a=dot(v,f),b=dot(v,side),grip=sliding?2.4:P.slide*P.slide>.1?6:26,keep=Math.exp(-grip*dt),lost=b*b*(1-keep*keep);let fwd=Math.sign(a||dir)*Math.sqrt(a*a+lost*(sliding?.2:.86));
    const roll=(.10+.012*Math.abs(fwd))*n[1]+.16*Math.abs(P.lean)*k;fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),roll*dt*3);
    dir=fwd<0?-1:fwd>0?1:dir;const slope=-dot(grav,f)*dir/G;
    if(hull.pushForce){const enabled=i.push>0&&!P.hold&&!P.manual&&Math.abs(fwd)<CRUISE&&n[1]>.75&&!pop;fwd+=dir*hull.pushForce(P,dt,f,dir,Math.abs(fwd),enabled)*dt*(1+Math.max(0,slope));if(i.push<0&&!sliding)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),11*dt);if(sliding)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),5.5*dt)}
    else if(i.push>0&&!P.hold&&!P.manual&&Math.abs(fwd)<CRUISE&&n[1]>.75){P.push=(P.push+dt*(1.5+.03*Math.abs(fwd)))%1;const d=P.push>.12&&P.push<.6?Math.sin((P.push-.12)/.48*PI):0;P.kick=ease(P.kick,d>0?1:0,14,dt);fwd+=dir*d*(15-1.05*Math.abs(fwd))*dt*(1+Math.max(0,slope))}
    else{P.kick=ease(P.kick,0,12,dt);if(P.push>0&&P.push<.6&&i.push>0)P.push=(P.push+dt*1.5)%1;else P.push=0;if(i.push<0&&!sliding)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),11*dt);if(sliding)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),5.5*dt)}
    /* pumping: legs shorten going in, push out as the wall bends you up. The gain follows the curve, so flat ground gives nothing */
    const bend=clamp(P.curve,0,1.2);if(bend>.05&&(i.pump||P.hold===false&&i.push>0)&&Math.abs(fwd)>1.5&&Math.abs(fwd)<17)fwd+=dir*bend*(i.pump?9:5.5)*dt;P.pump=ease(P.pump,i.pump?1:0,12,dt);
    fwd=clamp(fwd,-MAXV,MAXV);v=mad(mad([0,0,0],f,fwd),side,b*keep);
    P.crouch=ease(P.crouch,P.hold?.55+.45*P.charge:clamp(.18+bend*.5+P.pump*.45+k*.12,0,.9),P.hold?13:8,dt);
    if(pop){const pw=POP[0]+(POP[1]-POP[0])*P.charge;P.v=v;if(P.manual&&P.manual.t>.3)add(P.manual.nose?'nose manual':'manual',Math.round(P.manual.t*160));P.manual=null;launch(pw);P.charge=0;say('pop',.4+.6*(pw-POP[0])/3);add(P.fakie?'nollie':'ollie',40);return}
    if(i.manual&&!P.manual&&Math.abs(fwd)>2&&n[1]>.8){P.manual={t:0,nose:/up/.test(i.dir)};P.bal=.05}
    if(P.manual){const m=P.manual;m.t+=dt;P.bal+=(P.bal*(1.5+m.t*.2)+Math.sin(m.t*4.7)*.4)*dt+(i.balance??steer)*2.4*dt;combo.end=0;push();if(!i.manual||Math.abs(fwd)<1){if(m.t>.3)add(m.nose?'nose manual':'manual',Math.round(m.t*160));P.manual=null}else if(Math.abs(P.bal)>1){P.manual=null;P.v=v;return bail('looped out')}}
    const sp=len(v),go=sp>1e-6?mad([0,0,0],v,1/sp):f,mv=sp*dt;
    /* anything standing in the way that is not a curve */
    const w=hull.cast(P.p[0]+n[0]*.3,P.p[1]+n[1]*.3,P.p[2]+n[2]*.3,...go,mv+.5);if(w){const wn=[w.nx,w.ny,w.nz];if(dot(wn,n)<.42&&w.t<mv+.48){const into=-dot(v,wn);if(into>0){if(into>8.5){P.v=mad(v,wn,into*1.25);return bail('slam')}say('bump',into);v=mad(v,wn,into*1.25);const l=len(v);if(l>.5){const d=norm(flat(v,n));if(Math.abs(dot(d,f))<.9){align(n,mad(P.f,mad([0,0,0],d,Math.sign(dot(d,f))||1),.6))}}P.v=v;return}}}
    /* up a wall with the lip ahead: past it there is only air, so take off straight instead of folding over the edge */
    if(n[1]<.4&&v[1]>2.4){const o=mad(P.p,go,.3+mv);const h=probe(o,n,.3,.22);if(!h||h.nx*n[0]+h.ny*n[1]+h.nz*n[2]<.6){P.p=mad(P.p,v,dt);P.v=v;return takeoff(false)}}
    const q=mad(P.p,v,dt),near=stand(q,n,f,.16+mv*.55);
    if(!near){P.v=v;P.p=q;P.coyote=.12;P.up=n;return takeoff(false)}
    /* rolled over a sharp lip: only stick if gravity and the bend agree */
    const nn=near.n,cosb=dot(n,nn),away=dot(go,nn);if(cosb<.985&&away>0&&sp*sp*Math.max(0,away)>G*Math.max(.05,nn[1])*.55*Math.max(.3,mv*3)&&sp>2.5&&cosb<.93){P.v=v;P.p=q;return takeoff(false)}
    const bendNow=mv>1e-4?-away/mv:0;P.curve=ease(P.curve,clamp(bendNow,-1,1.4),12,dt);
    /* held on a wall or upside down only by speed */
    if(nn[1]<-.15&&sp*sp*Math.max(0,P.curve)+G*nn[1]<-1){P.v=v;P.p=q;return takeoff(false)}
    const t=norm(flat(v,nn),go);P.v=mad([0,0,0],t,Math.min(sp,MAXV));P.p=near.p;align(nn,P.f);
    /* the toy track has lips: they keep you in it, and lead you across as the loop comes down beside where it went up */
    if(park.path){let b=null,bd=5;for(const q of park.path){if(q.p.x>park.table.x-park.table.w/2-.4)continue;const d=(q.p.x-P.p[0])**2+(q.p.y-P.p[1])**2;if(d<bd&&Math.abs(q.p.z-P.p[2])<2.4&&dot([q.u.x,q.u.y,q.u.z],nn)>.8){bd=d;b=q}}
      if(b&&bd<1){const e=b.p.z-P.p[2],m=Math.abs(e);P.p[2]+=e*(1-Math.exp(-(nn[1]<.8?14:m>1?9:2.5)*dt));if(m>.9||nn[1]<.8){P.v[2]*=Math.exp(-9*dt);const x=norm(flat([P.f[0],P.f[1],0],nn),P.f);P.f=norm([0,1,2].map(k=>P.f[k]+(x[k]-P.f[k])*(1-Math.exp(-7*dt))))}}}
    if(nn[1]>.96&&!P.manual&&sp<12&&!near.edge&&P.time-(P.safeT||0)>.4){P.safeT=P.time;const b=mad(P.p,v,-.35),s2=stand(b,nn,f,.3);if(s2&&s2.n[1]>.96)P.safe={p:s2.p,f:mad([0,0,0],P.f,dir),up:s2.n}}
  }
  function airStep(dt,i,pop){
    P.airT+=dt;P.high=Math.max(P.high,P.p[1]);if(pop){if(P.coyote>0&&!P.flip){P.air=false;P.up=P.takeoff.n;launch(POP[0]+(POP[1]-POP[0])*P.charge);say('pop',.6);add('ollie',40);P.coyote=0;return}P.buf=.16}
    if(queued&&!P.grab){if(!P.flip||P.flip.done){const q=FLIPS[queued.dir]||FLIPS.none,style=P.takeoff?.style,scale=style?clamp(style.flipScale+.06*clamp((P.airT-.15)/.4,0,1),.88,1.12):1;P.flip={name:q[0],roll:q[1],yaw:q[2],dur:q[3]*scale,pts:q[4],t:0,n:1,done:false,ph:0};say('flip',q[0]);queued=null}else if(P.flip.t>.3&&P.flip.n<3){P.flip.n++;P.flip.t*=(P.flip.n-1)/P.flip.n;queued=null}}
    if(P.flip&&!P.flip.done){P.flip.t+=dt/(P.flip.dur*(1+(P.flip.n-1)*.72));if(P.flip.t>=1)caught()}
    if(i.grab&&(!P.flip||P.flip.done)&&!P.grab&&P.airT>.06){const q=GRABS[i.dir]||GRABS.none;P.flip=null;P.grab={name:q[0],pts:q[1],t:0}}if(P.grab){P.grab.t+=dt;if(!i.grab){if(P.grab.t>.14)add(P.grab.name,P.grab.pts*(1+P.grab.t*2.4));P.grab=null}}
    const want=(P.steer*.85+(i.spin||0))*(P.grab?6.6:7.6);P.spinV=ease(P.spinV,want,want?9:4,dt);
    /* where this is going to land, and which way is up there */
    let n=[0,1,0],eta=1;{let p=P.p,v=P.v;for(let k=0;k<16;k++){const h=.075,q=[p[0]+v[0]*h,p[1]+v[1]*h-.5*G*h*h,p[2]+v[2]*h],d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=len(d);if(l>1e-6){const c=hull.cast(...p,d[0]/l,d[1]/l,d[2]/l,l);if(c&&c.t>1e-3){n=[c.nx,c.ny,c.nz];eta=(k+c.t/l)*h;break}}p=q;v=[v[0],v[1]-G*h,v[2]]}}
    if(P.vert&&eta>=1&&P.wall)n=P.takeoff.n;const r=clamp(dt*(3+4.5/Math.max(.12,eta)),0,.35),u=norm([0,1,2].map(k=>P.up[k]+(n[k]-P.up[k])*r));P.f=norm(flat(P.f,u),P.f);P.up=u;
    let yaw=P.spinV*dt;if(P.vert&&Math.abs(want)<.5){/* nobody steering: come round and point back down the wall */const d=norm(flat(P.v[1]>0?[-P.v[0],-1,-P.v[2]]:P.v,u)),f=P.fakie?P.f.map(x=>-x):P.f,sgn=P.turn||(P.turn=Math.sin(P.time*7)>0?1:-1),off=Math.atan2(dot(cross(f,d),u),dot(f,d));if(Math.abs(off)>.02&&P.airT>.08)yaw-=clamp(Math.abs(off)>2.9?sgn*3:off,-3,3)*Math.min(1,dt*(2.2/Math.max(.25,eta)))*1.0}else P.turn=0;
    P.f=turn(P.f,u,-yaw);P.spin+=yaw;P.v[1]-=G*dt;P.crouch=ease(P.crouch,P.grab?.95:clamp(.62-Math.abs(P.v[1])*.03,.22,.62),10,dt);P.lean=ease(P.lean,P.steer*.4,6,dt);
    if(P.railT<=0&&P.airT>.09&&tryGrind(i))return;
    const l=len(P.v),d=mad([0,0,0],P.v,1/Math.max(l,1e-6)),mv=l*dt,away=P.airT<.12?mad(P.p,P.takeoff.n,.04):P.p,h=hull.cast(...away,...d,mv+.02);
    if(h){const hn=[h.nx,h.ny,h.nz],into=-dot(P.v,hn),ok=hn[1]>.32||P.vert&&dot(hn,P.takeoff.n)>.3||dot(hn,P.up)>.72;
      if(ok)return touch(h,i);
      if(into>9){P.v=mad(P.v,hn,into*1.3);return bail('into the wall')}say('bump',into);P.v=mad(P.v,hn,into*1.2);P.p=mad([h.x,h.y,h.z],hn,.06);return}
    P.p=mad(P.p,P.v,dt);
    /* wheels close enough to touch, even when the path only grazes a wall */
    if(P.airT>.16){const c=probe(P.p,P.up,.35,.02);if(c&&dot([c.nx,c.ny,c.nz],P.v)<.1&&dot([c.nx,c.ny,c.nz],P.up)>.6)return touch(c,i)}
    if(P.p[1]<-4){P.p[1]=2;rise()}
  }
  let acc=0;const H=1/240;
  /* fixed steps, so a slow machine skates the same line as a fast one */
  function update(dt,i){acc+=Math.min(dt,.1);while(acc>=H){acc-=H;step(H,i)}return P}
  reset('park');
  return {P,st,combo,update,reset,bank,bail,rise,get speed(){return len(P.v)},heading(){const v=P.vert&&P.takeoff?P.takeoff.f:P.v;return norm(len(v)>.6?v:P.fakie?P.f.map(x=>-x):P.f)}};
}
