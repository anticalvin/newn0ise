// Core smoke tests: land spawn, and the hike mechanics (peak challenge) in every South African place that is not the mapped Table Mountain trail.
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const PRE = `const W=ms=>new Promise(r=>setTimeout(r,ms));
const ready=async(ms=240000)=>{const g=n0.geo,t0=performance.now();await W(500);while(performance.now()-t0<ms){if(g.ready&&g.walker){const tl=g.tileAt(g.walker.x,g.walker.z);if(!g.regionKey||(tl&&tl.hf))return true}await W(250)}return false};
const goto=async(lat,lon)=>{n0.exec({cmd:'world.goto',lat,lon});await W(600);return ready()};
const pump=(n,dt=0.1)=>{const g=n0.geo;let now=performance.now();for(let i=0;i<n;i++)g.update(dt,{mx:0,mz:0,run:false,jump:false},now+=dt*1000)};`;

t('spawn: the default start, a point in Table Bay and points out at sea all put the player on dry land above sea level', '/core.html?start=world', `async()=>{${PRE}if(!(await ready()))return 'not ready';const g=n0.geo;
 const chk=(l)=>{const w=g.walker,y=g.groundAt(w.x,w.z);if(!(y>1))return l+': ground '+y.toFixed(2)+' m at '+w.x.toFixed(0)+','+w.z.toFixed(0);if(!(w.y>1))return l+': walker y '+w.y.toFixed(2);return null};
 let e=chk('default');if(e)return e;
 for(const [l,lat,lon] of [['table bay',-33.87,18.42],['atlantic off Camps Bay',-33.95,18.30],['sea off Robben',-33.80,18.33]]){if(!(await goto(lat,lon)))return l+' not ready';await W(1500);e=chk(l);if(e)return e;if(!g.spawnMoved)return l+': expected the spawn to be moved off the water'}
 return true}`);

t('peaks: Drakensberg foothills (generated country ground) get the full mechanics: plan, checkpoints in order, medal, stamina, weather, wildlife, photo', '/core.html?start=world', `async()=>{${PRE}if(!(await ready()))return 'not ready';const g=n0.geo,r=g.ranger;
 if(!(await goto(-28.85,29.35)))return 'not ready';await W(2500);if(g.summit.active)return 'hike should not be active here';if(g.regionKey)return 'expected generated ground, got '+g.regionKey;
 let p=n0.exec({cmd:'world.peak.plan'});if(!p.ok)return 'plan: '+p.msg;const st=n0.exec({cmd:'world.peak.status'});if(!st.planned||st.peak.gain<12)return 'peak '+JSON.stringify(st.peak);if(st.checkpoints.length!==4)return 'checkpoints';if(st.dassies<3||st.birds<3)return 'wildlife '+st.dassies+'/'+st.birds;
 n0.exec({cmd:'world.peak.weather',state:'rain'});pump(10);if(n0.exec({cmd:'world.peak.status'}).weather.state!=='rain')return 'weather not applied';
 n0.exec({cmd:'world.peak.stamina',value:0});pump(5);if(g.ranger.walkMul()>=0.9)return 'exhausted walker not slowed';n0.exec({cmd:'world.peak.stamina',value:100});
 const TR=r.trail,RT=r.route;const s0=n0.exec({cmd:'world.peak.start'});if(!s0.ok)return 'start '+s0.msg;n0.exec({cmd:'world.peak.goto',checkpoint:'top'});pump(5);if(n0.exec({cmd:'world.peak.status'}).checkpoints.find(c=>c.id==='top').reached)return 'top reached by teleport, skipping checkpoints';
 for(const id of ['c1','c2','c3','top']){n0.exec({cmd:'world.peak.goto',checkpoint:id});pump(3);const w=g.walker,q=TR.at(RT.stations.find(s=>s.id===id).s);for(let i=0;i<300;i++){const dx=q.x-w.x,dz=q.z-w.z,d=Math.hypot(dx,dz);if(d<8)break;w.x+=dx/d*1.5;w.z+=dz/d*1.5;w.y=g.groundAt(w.x,w.z);pump(1,0.05)}}
 pump(10);const fin=n0.exec({cmd:'world.peak.status'});if(fin.phase!=='done'||!fin.result)return 'phase '+fin.phase+' '+JSON.stringify(fin.checkpoints);
 if(!['gold','silver','bronze','finisher'].includes(fin.result.medal))return 'medal '+fin.result.medal;
 const w=g.walker,d=r.dassies[0];w.x=d.x-4;w.z=d.z-4;d.state='sun';d.hidden=false;n0.app.cam.yaw=Math.atan2(-(d.x-w.x),-(d.z-w.z));const ph=n0.exec({cmd:'world.peak.photo'});return ph.msg?true:'photo'}`);

t('peaks: Robben Island and the Cape Town flats use the same mechanics; the Table Mountain trail stays its own', '/core.html?start=world', `async()=>{${PRE}if(!(await ready()))return 'not ready';const g=n0.geo;
 if(!(await goto(-33.8068,18.3706)))return 'robben not ready';await W(2500);if(!['robben','capetown'].includes(g.regionKey))return 'region '+g.regionKey;if(!g.groundAt(g.walker.x,g.walker.z)||g.walker.y<0)return 'not standing on the island';
 if(g.regionKey==='robben'){let p=n0.exec({cmd:'world.peak.plan'});if(!p.ok)return 'robben plan: '+p.msg;let st=n0.exec({cmd:'world.peak.status'});if(!st.active||st.region!=='robben')return 'robben status '+JSON.stringify(st).slice(0,200)}else if(!g.summit.active)return 'the island is part of the Cape Town area, so its hike should be the active one';
 if(!(await goto(-33.9206,18.4233)))return 'cape town not ready';await W(2000);if(!g.summit.active)return 'hike not active in Cape Town';const s2=n0.exec({cmd:'world.peak.status'});if(s2.active)return 'ranger should defer to the hike in Cape Town';
 const hk=n0.exec({cmd:'world.summit.status'});return hk.ok?true:'hike status'}`);
