// Core smoke tests for the Table Mountain hike (projects/templates/open-world/summit.js) in the real page. Rules are unit-tested in node: tools/summit-test.mjs.
// The walk test drives the real walker along the whole mapped route with the world's own update loop (no teleporting between stations).
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const UP = `const up=async(ms=240000)=>{const g=n0.geo,t0=performance.now();while(performance.now()-t0<ms){if(g.ready&&g.summit&&g.summit.active&&(()=>{const t=g.tileAt(g.walker.x,g.walker.z);return t&&t.hf})())return true;await new Promise(r=>setTimeout(r,250))}return false};
const W=ms=>new Promise(r=>setTimeout(r,ms));const S=c=>n0.exec(Object.assign({cmd:'world.summit.status'},c));
const settle=async()=>{const g=n0.geo,w=g.walker;for(let i=0;i<120;i++){const t=g.tileAt(w.x,w.z);if(t&&t.hf&&![...g.tiles.values()].some(x=>x.state!=='ready'))break;await W(250)}w.y=g.groundAt(w.x,w.z);let now=performance.now();for(let i=0;i<6;i++)g.update(0.3,{mx:0,mz:0,run:false,jump:false},now+=300)};`;
const go = st => `n0.exec({cmd:'world.summit.goto',station:'${st}'})`;

t('summit: Cape Town loads the mapped trail and builds the tread', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit;
 const st=S();if(Math.abs(st.trailLength-2054.2)>1)return 'length '+st.trailLength;${go('lower')};for(let i=0;i<60&&S().tread<2;i++)await W(250);await W(1500);
 if(S().tread<1)return 'no tread chunks built: '+JSON.stringify({ready:g.ready,active:s.active,tiles:[...g.tiles.values()].map(t=>t.state).join(),walker:[g.walker.x|0,g.walker.z|0]});let steps=0;for(const c of s.chunks.values())steps+=c.userData.steps;if(steps<20)return 'few steps '+steps;return true}`);

t('summit: mountain detail is applied, stays near the surveyed ground and keeps tile seams exact', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo;${go('gorge')};await settle();
 const tiles=[...g.tiles.values()].filter(x=>x.hf&&x.hf.detailed);if(tiles.length<3)return 'detail on '+tiles.length+' tiles';let maxd=0,n=0;for(const t of tiles)for(let i=0;i<200;i++){const x=40+Math.random()*920,z=40+Math.random()*920,a=t.hf.at(x,z),b=t.hf.baseAt(x,z);maxd=Math.max(maxd,Math.abs(a-b));n++}
 if(maxd>9)return 'detail too large '+maxd.toFixed(1)+' m';if(maxd<0.4)return 'detail not visible '+maxd.toFixed(2);
 let seams=0;for(const t of tiles){const r=g.tiles.get((t.tx+1)+'_'+t.tz);if(!r||!r.hf)continue;for(let k=0;k<=8;k++){const z=k*125,a=t.hf.at(1000,z),b=r.hf.at(0,z);if(Math.abs(a-b)>0.011)return 'seam '+a+' vs '+b;seams++}}
 const c=g.tileAt(-300,-2200);if(c&&c.hf&&c.hf.detailed)return 'the flat city tile must not be detailed';return true}`);

t('summit: no detail or plants on the trail tread; surface rules hold on roads near the mountain', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit;${go('gorge')};await settle();
 const q=s.trail.at(1000);const hd=Math.abs(g.heightAt(q.x,q.z)-(g.tileAt(q.x,q.z).hf.baseAt(q.x-g.tileAt(q.x,q.z).ox,q.z-g.tileAt(q.x,q.z).oz)));if(hd>0.35)return 'tread not calm: '+hd.toFixed(2);
 const wk0=g.walker;let now0=performance.now();for(let i=0;i<8;i++)g.update(0.6,{mx:0,mz:0,run:false,jump:false},now0+=600);const v=s.vegMeshes;if(!v||!v.shrub.count)return 'no plants built'; const M=new (await import('three')).Matrix4(),P=new (await import('three')).Vector3();let bad=0;for(const k of ['shrub','tuft','flower']){for(let i=0;i<v[k].count;i++){v[k].getMatrixAt(i,M);P.setFromMatrixPosition(M);if(s.trail.nearest(P.x,P.z).d<1.9)bad++}}
 return bad?bad+' plants on the tread':true}`);

t('summit: walk the whole trail on foot: stations in order, medal, summit', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit,a=n0.app,w=g.walker,tr=s.trail;
 n0.exec({cmd:'world.summit.reset'});n0.exec({cmd:'world.summit.weather',state:'clear'});${go('trailhead')};await W(1500);const q0=tr.at(0);w.x=q0.x;w.z=q0.z;w.y=g.groundAt(w.x,w.z);w.vx=w.vz=0;
 s.weather.force('clear');s.weather.gust=0;s.start();let resting=false,now=performance.now(),steps=0,stuck=0,lastS=0,minD=0,maxOff=0,tShort=0;const inp={mx:0,mz:1,run:false,jump:false};
 const walkTo=async(target,tmax)=>{for(let i=0;i<tmax;i++){const n=tr.nearest(w.x,w.z),ahead=tr.at(Math.min(tr.length,n.s+4));const dx=ahead.x-w.x,dz=ahead.z-w.z;a.cam.yaw=Math.atan2(-dx,-dz);if(s.stamina.v<12)resting=true;if(s.stamina.v>60)resting=false;inp.mz=resting?0:1;inp.run=false;s.weather.gust=0;g.update(0.1,inp,now+=100);steps++;maxOff=Math.max(maxOff,n.d);
   if(n.s>lastS+0.02){lastS=n.s;stuck=0}else stuck++;if(stuck>2500&&!resting)return 'stuck at s='+n.s.toFixed(0)+' stamina '+s.stamina.v.toFixed(0)+' climbing '+(s.climbing&&s.climbing.id);if(n.s>=target)return true;if(i%400===0)await W(0)}return 'timeout at s='+lastS.toFixed(0)}`+`;
 const r=await walkTo(tr.length-3,32000);if(r!==true)return r;const st=S();if(st.stations.join()!=='trailhead,lower,gorge,upper,plateau')return 'stations '+st.stations.join();if(!st.onFoot)return 'not counted as on foot';
 const d=s.data.summit;w.x=d.x-2;w.z=d.z+2;w.y=g.groundAt(w.x,w.z);for(let i=0;i<30;i++)g.update(0.1,{mx:0,mz:0,run:false,jump:false},now+=100);
 const fin=S();if(fin.phase!=='summit'||!fin.result)return 'phase '+fin.phase;return fin.result.foot&&fin.result.secs>300&&maxOff<8?true:'result '+JSON.stringify(fin.result)+' off '+maxOff.toFixed(1)}`);

t('summit: scrambles slow the climb and cost stamina; steep rock blocks, a low ledge is mantled', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit,w=g.walker;${go('gorge')};for(let i=0;i<40&&!s.scrambles.length;i++)await W(250);if(s.scrambles.length<2)return 'scrambles '+s.scrambles.length;
 const sc=s.scrambles[0],q=s.trail.at(sc.s0+6);w.x=q.x;w.z=q.z;w.y=g.groundAt(w.x,w.z);s.stamina.v=100;let now=performance.now();const a=n0.app;a.cam.yaw=Math.atan2(-Math.sin(q.yaw),-Math.cos(q.yaw));
 for(let i=0;i<40;i++)g.update(0.1,{mx:0,mz:1,run:false,jump:false},now+=100);if(!s.climbing)return 'not climbing';if(s.stamina.v>=99.5)return 'no stamina cost';
 if(!(w.speed<1.2))return 'scramble speed '+w.speed.toFixed(2);if(!s.climbAllowed(w.x,w.z))return 'climb not allowed in the zone';
 let mantled=false;w.onMantle=()=>{mantled=true};const lo0=s.trail.at(40),lo={x:lo0.x+Math.cos(lo0.yaw)*16,z:lo0.z-Math.sin(lo0.yaw)*16,yaw:lo0.yaw};w.x=lo.x;w.z=lo.z;w.y=g.groundAt(w.x,w.z);w.cliffs=true;
 const old=g.groundAt;g.groundAt=(x,z)=>old.call(g,x,z)+((x-lo.x)*Math.sin(lo.yaw)+(z-lo.z)*Math.cos(lo.yaw)>1.4?1.2:0);w.vx=Math.sin(lo.yaw)*1.9;w.vz=Math.cos(lo.yaw)*1.9;w.onGround=true;w.m=null;w.mCool=false;
 for(let i=0;i<30&&!mantled;i++){w.vx=Math.sin(lo.yaw)*1.9;w.vz=Math.cos(lo.yaw)*1.9;w.update(0.05,Math.sin(lo.yaw),Math.cos(lo.yaw),false,false,g)}g.groundAt=old;return mantled?true:'a 1.2 m ledge was not mantled'}`);

t('summit: weather, tablecloth and cableway (disqualifies the foot medal)', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit,w=g.walker;${go('beacon')};await settle();
 let r=n0.exec({cmd:'world.summit.weather',state:'tablecloth'});if(!r.ok)return r.msg;s.update(0.1,{});const e=S().weather;if(!e.inCloud||e.vis>0.5)return 'beacon should be in cloud '+JSON.stringify(e);
 ${go('trailhead')};await settle();if(S().weather.inCloud)return 'trailhead is below the tablecloth';
 const lo=s.cab.pts[0];w.x=lo.x+5;w.z=lo.z+5;w.y=g.groundAt(w.x,w.z);for(let i=0;i<40&&!s.cab.live;i++)await W(250);if(!s.cab.live)return 'cableway not built';
 if(!n0.exec({cmd:'world.summit.cable'}).ok)return 'cable did not start';const y0=w.y;let now=performance.now();for(let i=0;i<500&&s.cable;i++)g.update(0.1,{mx:0,mz:0,run:false,jump:false},now+=100);if(s.cable)return 'ride did not end';if(w.y<y0+500)return 'did not reach the top '+(w.y-y0);
 return S().onFoot===false?true:'cableway must disqualify the foot medal'}`);

t('summit: photo spots and dassies are collectible, progress persists', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit,w=g.walker,a=n0.app;n0.exec({cmd:'world.summit.reset'});
 const v=s.vp[0];w.x=v.x;w.z=v.z;w.y=g.groundAt(w.x,w.z);a.cam.yaw=v.bearing-Math.PI;let r=n0.exec({cmd:'world.summit.photo'});if(!r.ok)return 'photo failed '+r.msg;
 a.cam.yaw=v.bearing;r=n0.exec({cmd:'world.summit.photo'});if(r.ok&&!/Already/.test(r.msg||''))return 'photo facing away should fail';
 const st=S();if(st.photos.length!==1)return 'photos '+st.photos.length;const saved=JSON.parse(localStorage.getItem('n0ise.summit.v1'));if(!saved||saved.viewpoints.length!==1)return 'not saved';
 const d=s.dassies[0];d.x=w.x+6;d.z=w.z;d.state='sun';d.hidden=false;a.cam.yaw=Math.atan2(d.x-w.x,d.z-w.z)-Math.PI;r=n0.exec({cmd:'world.summit.photo'});if(!r.ok||r.msg!=='dassie')return 'dassie photo '+JSON.stringify(r);
 n0.exec({cmd:'world.summit.reset'});return S().progress.viewpoints.length===0?true:'reset failed'}`);

t('summit: baboons steal a snack, stamina refills at water stations, exhaustion slows you', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,s=g.summit,w=g.walker;${go('lower')};await W(1000);s.stamina.v=100;const b=s.baboons[0];b.x=w.x+1.2;b.z=w.z;b.state='bold';b.cool=0;
 let now=performance.now();for(let i=0;i<10&&s.stamina.v>90;i++){b.state='bold';g.update(0.1,{mx:0,mz:0,run:false,jump:false},now+=100)}if(s.stamina.v>80)return 'snack not stolen '+s.stamina.v;
 n0.exec({cmd:'world.summit.stamina',value:0});if(!s.stamina.exhausted)return 'not exhausted';if(!(s.walkMul()<0.6)||s.canRun())return 'exhaustion should slow and stop running';
 n0.exec({cmd:'world.summit.stamina',value:60});return s.stamina.exhausted?'still exhausted':true}`);

t('summit: commands validate; attribution lives in the credits and docs', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';
 const bad=[n0.exec({cmd:'world.summit.goto',station:'nowhere'}),n0.exec({cmd:'world.summit.weather',state:'hail'})];for(const r of bad)if(r.ok!==false||!r.code||!r.msg)return 'unstructured '+JSON.stringify(r);
 const d=n0.exec({cmd:'describe'});for(const k of ['world.summit.status','world.summit.start','world.summit.cable'])if(!d.commands[k])return 'describe missing '+k;
 const r=await fetch('/THIRD_PARTY.md').then(x=>x.text());return /Platteklip|Table Mountain/.test(r)&&/ODbL/.test(r)?true:'THIRD_PARTY.md has no Table Mountain entry'}`);
