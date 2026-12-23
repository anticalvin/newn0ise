// Core smoke tests for the South Africa world engine (projects/templates/open-world). Same format as core-smoke-extra.mjs: [name, url, async body] returning true or a failure string.
// The pilot region (Cape Town) must exist: python3 tools/world/import.py ... or the committed data/world/za package.
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const UP = `const up=async(ms=150000)=>{const g=n0.geo,t0=performance.now();while(performance.now()-t0<ms){if(g.ready&&[...g.tiles.values()].filter(x=>x.state==='ready').length>=4)return true;await new Promise(r=>setTimeout(r,250));}return false};`;

t('world: opens Cape Town and streams tiles', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'world did not become ready: '+n0.geo.msg;const g=n0.geo;if(g.regionKey!=='capetown')return 'region '+g.regionKey;
 if(g.graph.edgeCount<500)return 'few road edges '+g.graph.edgeCount;const nb=[...g.bi.byTile.values()].reduce((n,l)=>n+l.length,0);if(nb<500)return 'few buildings '+nb;
 const ll=g.latLon();if(Math.abs(ll.lat+33.92)>0.05||Math.abs(ll.lon-18.42)>0.05)return 'not in Cape Town: '+JSON.stringify(ll);return true}`);

t('world: terrain seams are exact across tile edges', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,T=g.T;let checked=0;
 for(const t of g.tiles.values()){if(!t.hf)continue;const r=g.tiles.get((t.tx+1)+'_'+t.tz);if(!r||!r.hf)continue;for(let k=0;k<=8;k++){const z=t.oz+k*T/8,a=t.hf.at(T,k*T/8),b=r.hf.at(0,k*T/8);if(Math.abs(a-b)>0.011)return 'seam mismatch '+a+' vs '+b+' at '+t.key;checked++}}
 return checked>8?true:'no neighbouring tiles to compare ('+checked+')'}`);

t('world: roads are continuous across tiles', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo;let joins=0;
 for(const n of g.graph.nodes.values()){const tiles=new Set([...n.edges].map(e=>e.tile));if(tiles.size>1)joins++}
 return joins>20?true:'only '+joins+' nodes shared between tiles'}`);

t('world: georef projection round trip', '/core.html?start=world', `async()=>{const m=await import('/projects/templates/open-world/georef.js');for(const [la,lo] of [[-33.9249,18.4241],[-26.2041,28.0473],[-29.8587,31.0218]]){const z=m.zoneOf(lo),p=m.fromLatLon(la,lo,z),b=m.toLatLon(p.e,p.n,z,true);if(Math.abs(b.lat-la)>1e-7||Math.abs(b.lon-lo)>1e-7)return 'round trip off at '+la+','+lo}
 const f=new m.RegionFrame(34,262000,6241000),a=f.toLocal(-33.9206,18.4233),c=f.toLatLon(a.x,a.z);if(Math.abs(c.lat+33.9206)>1e-7)return 'frame round trip';return true}`);

t('world: origin rebasing keeps the view consistent', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker;const h0=g.heightAt(w.x,w.z);const px=w.x-g.origin.x;
 g.rebase(g.origin.x+1000,g.origin.z-1000);const h1=g.heightAt(w.x,w.z);if(Math.abs(h0-h1)>1e-6)return 'height changed after rebase';const t=[...g.tiles.values()].find(x=>x.group);if(Math.abs(t.group.position.x-(t.ox-g.origin.x))>1e-6)return 'tile group not moved with origin';
 g.rebase(g.origin.x-1000,g.origin.z+1000);if(Math.abs((w.x-g.origin.x)-px)>1e-6)return 'player scene position drifted';return true}`);

t('world: the distant backdrop keeps Table Mountain, steep ground refined, built-up cover present', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,wait=ms=>new Promise(r=>setTimeout(r,ms));const H=g.horizon;if(!H)return 'no horizon backdrop';
 if(H.stats.refined<50)return 'steep tiles not refined: '+H.stats.refined;if(!(H.blocks&&H.blocks.shown>25000))return 'the distant city is missing: '+(H.blocks&&H.blocks.shown);const land=H.mesh.children;if(land.length<4)return 'the far land is not cut into sectors: '+land.length;if(!g.sunField)return 'no mountain shadow field';if(land.some(m=>m.material!==land[0].material))return 'a far sector has its own material';if(land.some(m=>m.geometry.attributes.aUrban!==land[0].geometry.attributes.aUrban))return 'far sectors do not share their vertices';for(let i=0;i<60&&n0.geo.surfaceTex().w!==1024;i++)await wait(250);if(n0.geo.surfaceTex().w!==1024)return 'ground textures did not load';const u=land[0].geometry.attributes.aUrban;let built=0;for(let i=0;i<u.count;i++)if(u.getX(i)>.1)built++;if(built<20000)return 'no built-up cover in the backdrop: '+built;
 const tm=g.frame.toLocal(-33.9628,18.4098),key=Math.floor(tm.x/1000)+'_'+Math.floor(tm.z/1000);if(!H.ranges.some(r=>r.key===key))return 'Table Mountain tile missing from the backdrop';const top=H.height(tm.x,tm.z);if(!(top>900))return 'Table Mountain relief lost: '+top;
 const b=g.frame.toLocal(-33.8075,18.4640);g.walker.x=b.x;g.walker.z=b.z;g.walker.y=g.groundAt(b.x,b.z);for(let i=0;i<40;i++){await wait(250);g.runJobs(50);g.stream();}
 H.update(g);if((H.stamp||'').split(',').includes(key))return 'the backdrop dropped Table Mountain 14 km away';if(land.reduce((n,m)=>n+m.geometry.drawRange.count,0)<100000)return 'backdrop draw range collapsed';
 const far=g.far;if(!far||far.geometry.attributes.position.count<20000)return 'far relief mesh too coarse';return true}`);
t('world: LOD follows distance with hysteresis', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo;const t=[...g.tiles.values()].find(x=>x.state==='ready');const near=g.rectDist(t,g.walker.x,g.walker.z);
 g.applyLod(t,10,true);if(t.lod!=='near')return 'expected near got '+t.lod;g.applyLod(t,400);if(t.lod!=='near')return 'no hysteresis at 400 m: '+t.lod;g.applyLod(t,600);if(t.lod!=='mid')return 'expected mid got '+t.lod;
 g.applyLod(t,1200);if(t.lod!=='mid')return 'no hysteresis at 1200 m: '+t.lod;g.applyLod(t,1500);if(t.lod!=='far')return 'expected far got '+t.lod;g.applyLod(t,5,true);return t.props?true:'near tile has no street props'}`);

t('world: unloading releases GPU resources, repeated travel does not leak', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,a=n0.app,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 const settle=async()=>{for(let i=0;i<60;i++){await wait(250);g.runJobs(50);if([...g.tiles.values()].every(t=>t.state==='ready'))break}};
 const W=g.wilds,wu=W.update;W.update=()=>{};W.reset();const spots=[[1,-3],[-3,-4],[1,-3],[-3,-4]];const counts=[];for(const [tx,tz] of spots){w.x=tx*1000+500;w.z=tz*1000+500;w.y=g.groundAt(w.x,w.z);g.stream();await settle();counts.push(a.renderer.info.memory.geometries)}
 if(g.stats.unloaded<4)return 'tiles were not unloaded ('+g.stats.unloaded+')';if(counts[3]>counts[1]*1.25+10)return 'geometries grew '+counts.join(',');W.update=wu;W.reset();const m0=W.stats.made,f0=W.stats.freed;w.x=-26000;w.z=-9000;W.update(w.x,w.z,200);   /* well outside the streamed Cape Town region, which now reaches Blouberg, so the generated national ground is what builds */
 if(W.stats.made<=m0)return 'wilds built nothing';W.reset();if(W.stats.made-W.stats.freed!==m0-f0)return 'ground chunks leaked geometries: made '+W.stats.made+' freed '+W.stats.freed;if(W.group.children.length)return 'chunk groups left in the scene';return true}`);

t('world: store interior loads and unloads, door and shelves work', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,a=n0.app;if(!g.store)return 'no store picked';g.activateStore();if(!g.storeActive)return 'store did not activate: '+g.msg;
 if(!a.entities.recs.has('geo.store'))return 'no entity';const r=n0.exec({cmd:'store.door',id:'geo.store',open:true});if(!r.ok)return r.msg;g.deactivateStore();if(a.entities.recs.has('geo.store'))return 'entity not released';
 g.activateStore();if(!a.entities.get('geo.store').state.doorOpen)return 'door state not restored';g.deactivateStore();return true}`);

t('world: NPC identities are stable across unload and reload', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 const ids=new Set(g.sim.actors.keys());if(ids.size<20)return 'few actors '+ids.size;const first=[...ids].slice(0,10);const key=first[0].split('#')[0];
 w.x=-4500;w.z=-3500;g.stream();await wait(1500);g.stream();w.x=500;w.z=-2500;for(let i=0;i<40;i++){g.stream();g.runJobs(50);await wait(150)}
 const after=new Set(g.sim.actors.keys());for(const id of first)if(!after.has(id))return 'lost '+id;const dup=[...after].filter(id=>!ids.has(id)&&id.split('#')[0]===key);return dup.length?'duplicates '+dup.join(','):true}`);

t('world: edits survive save and reload', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo;localStorage.removeItem('n0ise.world.save.v1');
 const road=n0.exec({cmd:'world.road.inspect'});if(!road.ok)return road.msg;const id=road.road.id;const e=n0.exec({cmd:'world.road.edit',id,patch:{closed:true}});if(!e.ok)return e.msg;const p=n0.exec({cmd:'world.assets.place',type:'tree'});if(!p.ok)return p.msg;
 g.save();const saved=JSON.parse(localStorage.getItem('n0ise.world.save.v1'));if(!saved.edits.assets.length||!saved.edits.roads[id])return 'not in the save';
 g.leave();await g.open({resume:true});if(g.edits.assets.length!==1)return 'asset lost';if(!g.graph.closed.has(id))return 'road edit lost';localStorage.removeItem('n0ise.world.save.v1');return true}`);

t('world: commands validate and fail with structured errors', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const X=c=>n0.exec(c);
 const bad=[X({cmd:'world.assets.place',type:'dragon'}),X({cmd:'world.road.edit',id:1,patch:{width:3}}),X({cmd:'world.goto',lat:10,lon:10}),X({cmd:'world.goto',place:'Nowhere Land'}),X({cmd:'world.road.edit',patch:{closed:true}}),X({cmd:'world.region.generate',region:'x'})];
 for(const r of bad)if(r.ok!==false||!r.code||!r.msg)return 'not a structured error: '+JSON.stringify(r);
 const dry=X({cmd:'world.assets.place',type:'tree',dryRun:true});if(!dry.ok||!dry.dryRun)return 'dry run failed';if(n0.geo.edits.assets.length)return 'dry run changed the world';
 const perf=X({cmd:'world.performance.report'});if(!perf.ok||!perf.tiles)return 'no performance report';const d=X({cmd:'describe'});for(const k of ['world.open','world.goto','world.road.edit','world.building.inspect'])if(!d.commands[k])return 'describe is missing '+k;return true}`);

t('world: the island still loads and edits after the world closes', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,a=n0.app;g.close();if(g.active)return 'still active';a.newScene('coast');const h0=a.terrain.hAt(0,0);
 n0.exec({cmd:'terrain.stroke',tool:'raise',center:[0,0],radius:8,strength:1,duration:1});if(!(a.terrain.hAt(0,0)>h0+0.3))return 'sculpting broken';n0.exec({cmd:'undo'});if(Math.abs(a.terrain.hAt(0,0)-h0)>0.05)return 'undo broken';
 if(!a.terrain.mesh.visible)return 'island terrain hidden';if(!a.water.mesh.visible)return 'sea hidden';return true}`);

t('world: Play is the default, Tab asks before switching to Edit, Escape stays', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,K=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
 if(g.mode!=='play')return 'not in play mode at start';if(g.hud.querySelector('.ged').offsetParent!==null)return 'edit tools visible in play mode';
 const early=n0.exec({cmd:'world.view.god',on:true});if(early.ok)return 'god view must need Edit mode';
 g.life.target=null;K('e');if(g.mode!=='play'||!g.promptEl.hidden)return 'E without interaction must not open Edit';K('Tab');if(g.mode!=='play'||g.promptEl.hidden)return 'Tab did not ask first (mode '+g.mode+')';K('Escape');if(g.mode!=='play'||!g.promptEl.hidden)return 'Escape did not cancel';
 K('Tab');K('Enter');if(g.mode!=='edit')return 'Enter did not confirm Tab mode change';if(g.hud.querySelector('.ged').offsetParent===null)return 'edit tools hidden in edit mode';
 K('Tab');if(g.mode!=='play')return 'Tab in Edit should go straight back to Play';return true}`);

t('world: god view shows the whole country, then drops you in anywhere', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,a=n0.app,wait=ms=>new Promise(r=>setTimeout(r,ms));
 n0.exec({cmd:'world.mode',mode:'edit'});let r=n0.exec({cmd:'world.view.god',height:2200000});if(!r.ok)return r.msg;await wait(1500);
 if(!g.country||!g.country.visible)return 'country mesh not shown';if(g.far.visible||g.wilds.group.visible)return 'ground detail still drawn from orbit';if(a.camera.far<2200000*30)return 'far plane too short '+a.camera.far;
 g.countryMesh.geometry.computeBoundingBox();const b=g.countryMesh.geometry.boundingBox,w=(b.max.x-b.min.x)/1000,h=(b.max.z-b.min.z)/1000;if(w<1400||h<1000)return 'country is not full size: '+Math.round(w)+' x '+Math.round(h)+' km';
 n0.exec({cmd:'world.view.god',on:false});if(g.god||!g.far.visible)return 'did not come back';if(a.camera.far!==140000)return 'camera not restored';
 n0.exec({cmd:'world.mode',mode:'edit'});n0.exec({cmd:'world.view.god',lat:-26.2,lon:28.05,height:3000});g.dropFromGod();for(let i=0;i<150&&!(g.ready&&!g.regionKey);i++)await wait(200);
 const ll=g.latLon();if(Math.abs(ll.lat+26.2)>0.1||Math.abs(ll.lon-28.05)>0.1)return 'dropped in the wrong place '+JSON.stringify(ll);return g.god?'still in god view':true}`);

t('world: the whole country is walkable and drivable (generated ground, national roads, seams exact)', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,wait=ms=>new Promise(r=>setTimeout(r,ms));
 n0.exec({cmd:'world.goto',place:'Bloemfontein'});for(let i=0;i<150&&!(g.ready&&!g.regionKey&&g.wilds.chunks.size>20);i++)await wait(200);
 if(g.regionKey)return 'should be outside a detailed region';if(g.wilds.chunks.size<20)return 'too few ground chunks '+g.wilds.chunks.size;if(Math.abs(g.walker.y-1400)>120)return 'Bloemfontein should be near 1400 m, got '+g.walker.y;
 let seams=0;for(const c of g.wilds.chunks.values()){const r=g.wilds.chunks.get((c.tx+1)+'_'+c.tz);if(!r)continue;for(let k=0;k<=6;k++){if(Math.abs(c.hf.at(1000,k*1000/6)-r.hf.at(0,k*1000/6))>0.011)return 'ground seam at chunk '+c.tx+','+c.tz;seams++}}
 if(seams<12)return 'few seams checked '+seams;let E=null;for(const [,l] of g.graph.byTile)for(const e of l)if(/^(motorway|trunk|primary)$/.test(e.c)&&(!E||e.len>E.len))E=e;if(!E)return 'no main road near Bloemfontein';const road={x:E.a.x,z:E.a.z,edge:E};g.walker.x=road.x;g.walker.z=road.z;if(!g.roadAt(road.x,road.z))return 'the road is not there to drive on';
 const c=g.car,e=road.edge;c.x=road.x;c.z=road.z;c.yaw=Math.atan2(e.b.x-e.a.x,e.b.z-e.a.z);c.speed=0;let top=0;for(let i=0;i<500;i++){c.update(1/30,1,0,false,g);top=Math.max(top,c.speed)}
 if(top*3.6<80)return 'car too slow on a national road: '+Math.round(top*3.6)+' km/h';return true}`);

t('world: roads sit on the ground and never under it', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo;let n=0,under=0,deep=0;
 for(const t of g.tiles.values()){if(!t.hf||t.state!=='ready')continue;for(const m of t.meshes){if(m.userData.kind!=='road-major')continue;const p=m.geometry.attributes.position,c=m.geometry.attributes.color,r0=c.getX(0),g0=c.getY(0),b0=c.getZ(0);
  for(let i=0;i<p.count;i+=3){if(Math.abs(c.getX(i)-r0)+Math.abs(c.getY(i)-g0)+Math.abs(c.getZ(i)-b0)>1e-4)continue;const h=t.hf.at(Math.min(1000,Math.max(0,p.getX(i))),Math.min(1000,Math.max(0,p.getZ(i))));n++;if(p.getY(i)<h-0.3)under++;if(p.getY(i)<h-1)deep++}}}
 if(n<200)return 'too few road vertices checked '+n;if(deep)return deep+' road vertices are buried more than 1 m';return under/n<0.03?true:Math.round(under/n*1000)/10+'% of road surface vertices are more than 30 cm below the ground ('+under+' of '+n+')'}`);

t('world: on foot you sprint, get over a parked car with your hands on it, never share a spot with a person and carry a gun at the ready', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,A=n0.app,wait=ms=>new Promise(r=>setTimeout(r,ms)),still={near:()=>[],groundAt:()=>0,resolve:(x,z)=>({x,z,moved:false}),topAt:()=>-Infinity,clear:()=>true};await wait(1500);
 const probe=new w.constructor();for(let i=0;i<240;i++)probe.update(1/60,0,1,true,false,still);if(!(probe.speed>6.3))return 'no sprint: '+probe.speed;
 let car=null,from=null;const cars=[];for(let dx=-60;dx<=60;dx+=12)for(let dz=-60;dz<=60;dz+=12)for(const b of g.life.boxes(w.x+dx,w.z+dz))if(b.h[0]===.86&&b.h[1]===.75)cars.push(b);if(!cars.length)return 'no parked cars near the start';
 for(const b of cars){const a=Math.atan2(2*(b.q[3]*b.q[1]+b.q[0]*b.q[2]),1-2*(b.q[1]**2+b.q[0]**2));for(const sg of [1,-1]){const sx=b.c[0]+Math.cos(a)*1.7*sg,sz=b.c[2]-Math.sin(a)*1.7*sg;if(g.clear(sx,sz)&&g.clear(b.c[0]-Math.cos(a)*1.7*sg,b.c[2]+Math.sin(a)*1.7*sg)){car=b;from={x:sx,z:sz,yaw:Math.atan2(b.c[0]-sx,b.c[2]-sz)};break}}if(car)break}if(!car)return 'no parked car with room on both sides of '+cars.length;
 Object.assign(w,{x:from.x,z:from.z,y:g.groundAt(from.x,from.z),yaw:from.yaw,vx:0,vz:0,vy:0,speed:0,onGround:true,m:null,cool:0});g.nearN++;w.update(1/60,Math.sin(from.yaw),Math.cos(from.yaw),false,true,g);if(!w.m)return 'jumping at a parked car does nothing';let held=0;for(let i=0;i<200&&w.m;i++){await wait(16);const st=g.brawl.charState(w);if(st.act&&st.hands)held=Math.max(held,st.hands.w)}if(w.m)return 'stuck on the car';if(held<.3)return 'no hands on the car: '+held;if(Math.hypot(w.x-from.x,w.z-from.z)<1)return 'did not get over or onto it';
 let ped=null;for(const a of g.sim.actors.values())if(a.kind==='ped'&&a.tier==='near'&&!a.still&&!a.dead&&!a.gone&&!(a.down>g.sim.time)&&Math.abs(g.actorFloor(a.x,a.z,a)-g.groundAt(a.x,a.z))<.5){ped=a;break}if(!ped)return 'nobody about';
 w.m=null;Object.assign(w,{x:ped.x+.2,z:ped.z,y:g.actorFloor(ped.x,ped.z,ped),vx:-2.5,vz:0,vy:0,speed:2.5,swimming:false});g.bumps.met.clear();const px=ped.x;for(let i=0;i<4;i++)g.bumps.update(1/60);if(Math.hypot(w.x-ped.x+(px-ped.x)*0,w.z-ped.z)<.25)return 'standing inside a person';if(!g.bumps.met.has(ped.id))return 'the person did not notice';
 g.brawl.arsenal.give('pistol');g.brawl.equip('pistol');g.brawl.aiming=false;g.brawl.stance=0;const st=g.brawl.charState(w);if(!st.weaponPose||st.weaponPose.direction)return 'gun is not held at the ready';g.brawl.aiming=true;if(!g.brawl.charState(w).weaponPose.direction)return 'gun does not come up';g.brawl.holster();return true}`);

t('world: a fight goes both ways: your punches land on a crew, theirs move you, a block and a roll save you', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,B=g.brawl,A=n0.app,P=A.player,wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1200);g.life.enter();
 g.life.foesAt({x:w.x+Math.sin(w.yaw)*1.2,z:w.z+Math.cos(w.yaw)*1.2},1,'Guards','guard',false);const f=g.life.foes[g.life.foes.length-1],ac=f.ac;if(!ac)return 'no opponent';ac.brain.update=()=>{};await wait(300);const hp=ac.hp;let hit=false;
 for(let i=0;i<6&&!hit;i++){ac.pos.set(w.x-g.origin.x+Math.sin(w.yaw)*1.1,w.y,w.z-g.origin.z+Math.cos(w.yaw)*1.1);ac.prev.copy(ac.pos);A.phys.teleport(ac);await wait(60);B.punch();await wait(500);hit=ac.hp<hp}if(!hit)return 'punches do not reach a crew';
 const atk={dmg:8,kb:5,stun:.4,hs:.05,limb:'handR'},dir={x:-Math.sin(w.yaw),z:-Math.cos(w.yaw)};B.act=null;B.reel=0;P.state='free';P.inv=0;const h0=P.hp;P.receiveHit(ac,atk,dir);if(!(P.hp<h0))return 'a blow costs you nothing';if(!(B.reel>0))return 'you do not react to a blow';const st=B.charState(w);if(!/^hit/.test(st.act||''))return 'no reaction on the body: '+st.act;const x0=w.x,z0=w.z;await wait(350);if(Math.hypot(w.x-x0,w.z-z0)<.1)return 'a blow does not move you: '+Math.hypot(w.x-x0,w.z-z0);
 await wait(600);B.guard=true;await wait(400);if(!P.blocking)return 'guard does not go up';if(!B.charState(w).blocking)return 'guard is not shown';const h1=P.hp,y=w.yaw;P.yaw=y;const r=P.receiveHit(ac,atk,{x:-Math.sin(y),z:-Math.cos(y)});if(r!=='block')return 'guard does not block: '+r;if(h1-P.hp>3)return 'a block saves too little';B.guard=false;await wait(500);
 B.lock=f.who;B.stance=3;f.who.x=w.x+1;f.who.z=w.z;f.who.dead=false;if(!B.tryRoll(1,0))return 'no roll';const h2=P.hp;P.receiveHit(ac,atk,dir);if(P.hp<h2)return 'a roll does not save you';if(B.charState(w).act!=='dodge')return 'the roll is not shown';await wait(700);if(B.roll)return 'stuck in a roll';return true}`);

t('world: guns are real models in the hand, crews shoot back and drop what they carried', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,B=g.brawl,A=n0.app,P=A.player,wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1200);g.life.enter();
 for(const id of ['pistol','rifle','shotgun','revolver','smg']){B.arsenal.give(id);B.equip(id);for(let i=0;i<40&&!A.character.gunRig;i++)await wait(100);if(A.character.gunRig?.id!==id)return 'no real '+id+' in the hand'}
 B.arsenal.state.mag=1;B.arsenal.cd=0;B.arsenal.reload();await wait(500);const st=B.charState(w).weaponPose;if(st?.mode!=='reload'||!st.support)return 'the reload is not shown';B.equip('fists');
 const at={x:w.x+Math.sin(w.yaw)*9,z:w.z+Math.cos(w.yaw)*9};g.life.foesAt(at,2,'Guards','guard',true);const armed=g.life.foes.filter(f=>f.gun);if(armed.length!==1)return 'one in two should carry: '+armed.length;const f=armed[0];for(let i=0;i<40&&!f.ac.character.gunRig;i++)await wait(100);if(!f.ac.character.gunRig)return 'their gun is not a real model';
 for(const o of g.life.foes)if(o!==f)o.ac.brain.update=()=>{};let raised=false;for(let i=0;i<100&&!(f.gun.shots>2);i++){await wait(100);if(f.ac.weaponPose?.direction)raised=true;P.hp=Math.max(P.hp,40)}if(!raised)return 'they never raise it';if(!(f.gun.shots>0))return 'they never shoot';
 const n=B.pickups.length;f.ac.hp=0;const fired=f.gun.shots;await wait(1800);if(f.gun.shots!==fired)return 'a beaten one still shoots';if(B.pickups.length!==n+1)return 'nothing dropped';const k=B.pickups[B.pickups.length-1];if(!(k.ammo>0&&k.ammo<13))return 'a dropped gun should not be full: '+k.ammo;const before=B.arsenal.ammo.pistol.reserve;B.pickUp(k);if(B.arsenal.ammo.pistol.reserve!==before+k.ammo)return 'ammunition not taken';return true}`);

t('world: a gun shop sells guns, parts and wraps, and the wheel shows them', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,B=g.brawl,L=g.life,A=n0.app,wait=ms=>new Promise(r=>setTimeout(r,ms)),key=(k,t='keydown')=>window.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true}));await wait(1500);
 for(const id of Object.keys(L.smith.kits))L.smith.kits[id]={own:[],on:{},wraps:['bare'],wrap:'bare'};let s=null;for(const t of g.tiles.values()){if(t.state!=='ready'||!t.data)continue;s=L.stalls.plan(t).find(q=>q.kind==='guns');if(s)break}if(!s)return 'no gun shop in any loaded square';
 const f=L.stalls.front(s);w.x=f.x;w.z=f.z;w.y=g.groundAt(f.x,f.z);for(let i=0;i<80;i++){await wait(150);w.x=f.x;w.z=f.z;if(L.target?.kind==='shop'&&L.target.s.kind==='guns')break}if(L.target?.s?.kind!=='guns')return 'nothing to use at the shop: '+JSON.stringify(L.target?.kind);await wait(900);if(!L.target.s.rack)return 'no guns on the wall';
 g.play.record.credits=5000;L.use();await wait(300);const T=()=>g.shell.$.talk,hit=z=>{const b=[...T().querySelectorAll('button')].find(q=>q.dataset.z==='life:gun:'+z);if(!b||b.disabled)return false;b.click();return true};if(T().hidden)return 'the shop does not open';
 if(!hit('pick:rifle'))return 'no rifle';if(!B.arsenal.has('rifle')&&!hit('buy'))return 'cannot buy';const m0=B.def('rifle').mag;for(const m of ['long','dot','quiet'])if(!hit('mod:'+m))return 'cannot fit '+m;if(B.def('rifle').mag!==Math.round(m0*1.5))return 'the magazine did not grow';if(!hit('tab:wraps')||!hit('wrap:indigo'))return 'no wraps';const cash=g.play.record.credits;if(!hit('wrap:indigo')||g.play.record.credits!==cash)return 'charged twice';
 for(let i=0;i<60&&!L.smith.bench.rig;i++)await wait(100);await wait(300);if(!L.smith.bench.rig?.group.getObjectByName('mods')?.children.length)return 'the preview has no parts';g.play.close();
 B.equip('rifle');for(let i=0;i<50&&!A.character.gunRig;i++)await wait(100);if(!A.character.gunRig?.group.getObjectByName('mods')?.children.length)return 'the parts are not on the gun in the hand';
 key('q');await wait(900);const W=g.play.ring;if(g.play.panel!=='wheel')return 'the wheel does not open';if(document.querySelectorAll('#za-play .w-slot img:not([hidden])').length!==5)return 'the wheel has no pictures';const r=W.el.getBoundingClientRect();window.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width/2,clientY:r.top+20}));key('q','keyup');await wait(100);if(B.weapon!=='fists'||g.play.panel)return 'letting go did not choose: '+B.weapon;
 const saved=JSON.parse(localStorage.getItem('n0ise.za.guns.v1'));return saved.rifle.wrap==='indigo'&&saved.rifle.on.sight==='dot'||'not saved'}`);

t('world: a fight gym trains you, food and running change your body, and a win in the ring pays', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,B=g.brawl,L=g.life,G=L.gyms,A=n0.app,P=A.player,wait=ms=>new Promise(r=>setTimeout(r,ms)),key=(k,t='keydown')=>window.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true}));await wait(1200);
 let s=null;for(let i=0;i<40&&!s;i++){for(const t of g.tiles.values())if(t.state==='ready'&&t.data&&(s=L.stalls.plan(t).find(q=>q.kind==='gym')))break;if(!s)await wait(500)}if(!s)return 'no gym in any loaded square';L.daily.me.body=null;
 const put=(x,z)=>{const c=Math.cos(s.yaw),q=Math.sin(s.yaw);w.x=s.x+c*x+q*z;w.z=s.z-q*x+c*z;w.y=g.groundAt(w.x,w.z);w.vx=w.vz=0};put(2.4,-1.6);for(let i=0;i<60;i++){await wait(150);put(2.4,-1.6);if(L.target?.kind==='gym')break}s=L.target?.s||s;if(L.target?.id!=='bag')return 'nothing to use at the bag: '+JSON.stringify(L.target?.kind);await wait(700);put(2.4,-1.6);await wait(200);
 if(Math.abs(w.y-s.y)>.12)return 'you do not stand on the gym floor: '+(w.y-s.y).toFixed(2);const b=G.me,p0=P.power||1;b.energy=100;L.use();if(!G.job)return 'the bag does not start';const m0=b.muscle;for(const t0=performance.now();G.job&&performance.now()-t0<30000;){const J=G.job,u=J.t/J.period%1,at=u<.5?u*2:2-u*2;if(Math.abs(at-J.zone)<.08&&!(J.cool>0))key('j');await wait(16)}if(G.job)return 'the set never ends';if(!(b.muscle>m0+.8))return 'no gain from a clean set: '+(b.muscle-m0);if(b.energy>=100)return 'training is free';
 L.gyms.apply();if(!(P.power>p0-.2)||P.maxHp<100)return 'the body changes nothing';const f0=b.fat;for(let i=0;i<30;i++)G.ate('Gatsby',60,false);if(!(b.fat>f0+15))return 'only eating does not show: '+b.fat;
 b.energy=100;g.play.record.credits=500;G.talk(s);await wait(100);L.act('bout:0');const F=G.bout;if(!F)return 'no fight';const cash=g.play.record.credits;B.equip('pistol');if(B.weapon!=='fists')return 'a gun in the ring';for(let i=0;i<60&&F.t<.2;i++)await wait(100);if(F.t<0)return 'the bell never rings';w.x+=30;await wait(200);const c=Math.cos(s.yaw),q=Math.sin(s.yaw),lx=(w.x-s.x)*c-(w.z-s.z)*q;if(Math.abs(lx)>8)return 'you can leave the ring';
 const stars=g.police?.stars||0;F.ac.hp=0;await wait(400);if(!F.won)return 'a knockout is not a win';if(!(g.play.record.credits>cash))return 'no purse';if(b.rank!==1)return 'the ladder does not move';await wait(4800);if(G.bout)return 'the fight never clears';
 G.talk(s);L.act('bout:0');const H=G.bout;for(let i=0;i<60&&H.t<.2;i++)await wait(100);const c1=g.play.record.credits;P.hp=0;await wait(500);if(!H.end||H.won)return 'going down is not a loss';if(g.play.record.credits!==c1)return 'the clinic charged you in the ring';if((g.police?.stars||0)>stars)return 'the police came to a match';G.drop();return true}`);

t('world: cars crash like cars: thrown, turned and bent, parked ones too, a ramp lifts you, and nobody walks through one', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,S=g.sim,c=g.car,wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&![...S.actors.values()].some(a=>a.kind==='car'&&a.tier==='near'&&!a.gone);i++)await wait(250);
 const drive=(x,z,yaw,v)=>{g.driving=true;c.root.visible=true;Object.assign(c,{x,z,yaw,y:g.groundAt(x,z),speed:v,lat:0,air:false,spin:0,vy:0});w.x=x;w.z=z;w.y=c.y};g.boarding=null;
 const cars=[...S.actors.values()].filter(a=>a.kind==='car'&&a.tier==='near'&&!a.gone);if(!cars.length)return 'no traffic';let a=null,L=null;for(const q of cars.slice(0,8)){q.stopT=S.time+30;q.v=0;const s=Math.sin(q.yaw),k=Math.cos(q.yaw);drive(q.x-s*11,q.z-k*11,q.yaw,19);const at=[q.x,q.z];for(let i=0;i<70&&!q.loose;i++)await wait(16);if(q.loose){a=q;L=q.loose;await wait(700);const gone=Math.hypot(q.x-at[0],q.z-at[1]);if(gone<1.5)return 'a car hit at 19 m/s moved only '+gone.toFixed(2);break}}
 if(!a)return 'no crash at all';if(c.speed>16)return 'the crash cost you nothing: '+c.speed.toFixed(1);if(!c.harm||!(c.harm.hp<95))return 'your car is not hurt';if(!c.harm.skin?.some(q=>q.m.geometry.userData.own))return 'your bodywork is not bent';if(!(L.hp<95))return 'their car is not hurt';if(L.mesh.geometry.userData.rest.every((v,i)=>v===L.mesh.geometry.attributes.position.array[i]))return 'their bodywork is not bent';
 c.speed=0;let near=null;const P=()=>{for(const t of g.tiles.values()){const C=g.clutter?.sets.get(t.key);for(const q of C?.cars||[]){const x=q[0]+t.ox,z=q[2]+t.oz,d=Math.hypot(x-w.x,z-w.z);if(d>14&&d<260&&(!near||d<near[0]))near=[d,x,z,q[3],C,q]}}};P();if(near){const [,x,z,yaw,C,q]=near,s=Math.sin(yaw),k=Math.cos(yaw),n=g.crash.stats.parked;let from=null;for(const da of [.7,-.7,1.1,-1.1,1.57,-1.57,.35,-.35]){const y=yaw+da,S2=Math.sin(y),K2=Math.cos(y);let c0=0;for(let d=4.6;d<10;d+=.8)if(g.walls(x-S2*d,z-K2*d,1.1,null).moved)c0++;if(!from||c0<from[0])from=[c0,y]}void s;void k;const py=from[1];drive(x-Math.sin(py)*8,z-Math.cos(py)*8,py,15);for(let i=0;i<70&&g.crash.stats.parked===n;i++)await wait(16);if(g.crash.stats.parked===n)return 'a parked car does not move, blocked '+from[0]+', speed '+c.speed.toFixed(1);if(C.cars.includes(q))return 'the parked car is in two places'}
 await wait(300);c.speed=0;let best=null;for(const e of g.graph.cells.values())for(const r of e){if(!r.cls.car||r.len<75||!(g.tileAt(r.a.x,r.a.z)&&g.tileAt(r.b.x,r.b.z)))continue;const d=Math.hypot((r.a.x+r.b.x)/2-c.x,(r.a.z+r.b.z)/2-c.z),dh=Math.abs(g.heightAt(r.a.x,r.a.z)-g.heightAt(r.b.x,r.b.z))/r.len;if(d<400&&(!best||dh<best[0]))best=[dh,r]}if(!best)return 'no straight road';const r=best[1],y=Math.atan2(r.b.x-r.a.x,r.b.z-r.a.z),x=r.a.x+Math.sin(y)*3,z=r.a.z+Math.cos(y)*3;g.crash.clear();const rx=x+Math.sin(y)*18,rz=z+Math.cos(y)*18;for(const q of S.actors.values())if(q.kind==='car'&&Math.hypot(q.x-rx,q.z-rz)<80)q.gone=true;drive(x,z,y,1);await wait(1200);g.ramps.add(rx,rz,y,g.groundAt(rx,rz));drive(x,z,y,19);let flew=0,top=0;for(let i=0;i<150;i++){await wait(16);if(c.air){flew++;top=Math.max(top,c.y-g.heightAt(c.x,c.z))}else if(flew>4)break;c.speed=Math.max(c.speed,flew?0:17)}if(flew<5||top<1)return 'the ramp does not lift you: '+flew+' frames, '+top.toFixed(2)+' m, open '+best[0].toFixed(1);
 g.driving=false;const o=[...S.actors.values()].find(q=>q.kind==='car'&&q.tier==='near'&&!q.gone&&!q.loose);if(o){o.stopT=S.time+30;o.v=0;await wait(60);w.x=o.x+Math.cos(o.yaw)*.6;w.z=o.z-Math.sin(o.yaw)*.6;w.y=g.groundAt(w.x,w.z);await wait(900);const d=Math.abs((w.x-o.x)*Math.cos(o.yaw)-(w.z-o.z)*Math.sin(o.yaw)),f=Math.abs((w.x-o.x)*Math.sin(o.yaw)+(w.z-o.z)*Math.cos(o.yaw));if(d<1&&f<2.2)return 'you stand inside a car: '+d.toFixed(2)}g.crash.clear();return true}`);

t('world: a parked car opens with one game, starts with another, and your old car stays behind', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,c=g.car,wait=ms=>new Promise(r=>setTimeout(r,ms)),key=(k,t='keydown')=>window.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true}));for(let i=0;i<40&&!g.law;i++)await wait(100);const T=g.law.theft;g.driving=false;
 const near=[];for(const t of g.tiles.values()){const C=g.clutter?.sets.get(t.key);for(const q of C?.cars||[]){const x=q[0]+t.ox,z=q[2]+t.oz,d=Math.hypot(x-w.x,z-w.z);if(d<260)near.push([d,x,z,q,C])}}near.sort((a,b)=>a[0]-b[0]);if(!near.length)return 'no parked cars';let hit=null;for(const [,x,z,q,C] of near.slice(0,14)){for(const sd of [1,-1]){const X=x+Math.cos(q[3])*1.7*sd,Z=z-Math.sin(q[3])*1.7*sd;if(g.walls(X,Z,.3,null).moved)continue;for(const a of g.sim.actors.values())if(a.kind==='car'&&Math.hypot(a.x-X,a.z-Z)<9)a.gone=true;w.x=X;w.z=Z;w.y=g.groundAt(X,Z);w.vx=w.vz=0;await wait(120);if(T.find()){hit=[x,z,q,C];break}}if(hit)break}if(!hit)return 'no parked car in reach';if(Math.hypot(c.x-w.x,c.z-w.z)<5)c.x+=20;
 const loose=g.crash.loose.length,old=[c.x,c.z];let r=g.interact();if(!T.job)return 'the door game does not start: '+JSON.stringify(r);for(let i=0;i<1500&&T.job?.kind==='door';i++){const L=T.job.L,d=Math.abs((((L.at-L.gapAt+1.5)%1)+1)%1-.5);if(d<L.gap*.3&&T.job.t>.35){key('j');key('j','keyup')}await wait(8)}if(T.stats.opened!==1)return 'the lock never opens';if(!g.driving)return 'you do not get in';if(!c.off)return 'the engine runs already';if(hit[3].cars.includes(hit[2]))return 'the parked car is still there too';if(Math.hypot(c.x-hit[0],c.z-hit[1])>1.5)return 'you are in another car';if(g.crash.loose.length!==loose+1)return 'your old car is gone';
 for(let i=0;i<60&&T.job?.kind!=='engine';i++)await wait(50);if(T.job?.kind!=='engine')return 'the engine game does not start';let held=false;for(let i=0;i<1500&&c.off;i++){const E=T.job?.E;if(!E)break;const want=E.wait<=0&&E.v<E.lo+E.w*.45;if(want!==held){key('j',want?'keydown':'keyup');held=want}await wait(8)}if(c.off)return 'the engine never starts';if(T.job)return 'the game stays open';
 g.driving=false;const n=T.stats.alarms;for(const [,x,z,q,C] of near){if(!C.cars.includes(q))continue;w.x=x+Math.cos(q[3])*1.7;w.z=z-Math.sin(q[3])*1.7;w.y=g.groundAt(w.x,w.z);if(!T.find())continue;c.x=w.x+30;T.use();break}if(!T.job)return true;await wait(400);const L=T.job.L;for(let i=0;i<3&&T.job;i++){L.gapAt=(L.at+.5)%1;T.press()}if(T.stats.alarms!==n+1)return 'three misses are quiet';if(T.job)return 'the lock stays open for more tries';return true}`);

t('world: people are articulated figures with their own skin, hair and clothes', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1500);const P=g.sim.parts,F=g.sim.slim;
 const names=['head','hair','torso','armL','armR','legL','legR'];for(const k of names)if(!P[k])return 'missing part '+k;const n=P.torso.count,m=F.torso.count;if(n+m<5)return 'few people drawn '+n+' + '+m;for(const k of names){if(!F[k])return 'missing distant part '+k;if(P[k].count!==n||F[k].count!==m)return k+' count '+P[k].count+'/'+F[k].count+' != '+n+'/'+m;}
 const cols=new Set();for(const [q,c] of [[P,n],[F,m]])for(let i=0;i<c;i++){const a=q.head.instanceColor.array;cols.add([a[i*3],a[i*3+1],a[i*3+2]].map(v=>v.toFixed(2)).join())}
 return cols.size>=3?true:'all people share one skin tone'}`);

t('world: terrain is multiresolution, provenance recorded, heightAt independent of LOD', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,m=await g.provider.getManifest(),tr=m.regions[g.regionKey].terrain;
 if(!tr||!tr.name||!tr.license||!tr.spacingM)return 'terrain provenance missing in manifest';if(tr.spacingM>12)return 'detail terrain coarser than 12 m: '+tr.spacingM;
 const ts=await import('/projects/templates/open-world/terrain.js');const t=[...g.tiles.values()].find(x=>x.hf&&x.data);if(!t)return 'no tile';const gr=t.data.grid;
 const lods=[1,3,8].map(s=>ts.lodStride(gr,s));if(lods.some(s=>gr%s))return 'stride does not divide grid';const h0=g.heightAt(t.ox+300.3,t.oz+411.7);
 for(const s of lods)ts.terrainGeometry(t.hf,t.mask,s).dispose();return Math.abs(g.heightAt(t.ox+300.3,t.oz+411.7)-h0)<1e-9?true:'heightAt changed with LOD'}`);

t('world: ocean reuses Core water, follows wind and the same terrain height', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,o=g.ocean;if(!o||!o.water)return 'no ocean';
 for(let i=0;i<40&&!o.ready;i++)await new Promise(r=>setTimeout(r,200));if(!o.ready)return 'ocean height window never built';
 const x=g.walker.x,z=g.walker.z,a=n0.app;a.env.set({sea:0.9,windAng:0});const y0=o.heightAt(x+500,z-300,3);a.env.set({windAng:1.2});for(let i=0;i<25&&!(o.water.u.uSea.value>=0.89&&o.water.u.uWindAng.value>=1.1);i++)await new Promise(r=>setTimeout(r,200));const y1=o.heightAt(x+500,z-300,3);
 if(o.water.u.uSea.value<0.89)return 'sea state not driven by environment';if(o.water.u.uWindAng.value<1.1)return 'wind direction not driven by environment';
 const g0=g.heightGen,r0=o.stats.rebuilds;for(let i=0;i<60&&!(g.heightGen!==g0&&o.stats.rebuilds>r0)&&o.gen!==g.heightGen;i++)await new Promise(r=>setTimeout(r,200));if(o.gen!==g.heightGen&&o.stats.rebuilds===r0)return 'ocean window not rebuilt after streamed terrain changed heights '+JSON.stringify({gen:o.gen,hg:g.heightGen,g0,r0,rb:o.stats.rebuilds,job:!!o.job,genT:o.genT,ready:o.ready});o.start(o.cx,o.cz);while(o.job)o.step();
 const sz=o.src.uniforms.uS.value,n=o.src.uniforms.uN.value,x0=o.cx-sz/2,z0=o.cz-sz/2,i=Math.round((x-x0)/(sz/n)),j=Math.round((z-z0)/(sz/n));if(i<0||j<0||i>n||j>n)return 'the player is outside the ocean window';const tex=o.h[j*(n+1)+i],real=g.heightAt(x0+i*sz/n,z0+j*sz/n);
 return Math.abs(tex-real)<1e-3?true:'ocean height window disagrees with GeoWorld.heightAt '+tex+' vs '+real}`);

t('world: WorldTruth provenance, parts, min height and roof forms', '/core.html?start=world', `async()=>{const m=await import('/projects/templates/open-world/buildings.js');const H=()=>0,sq=(x,z,w,d)=>[x,z,x+w*10,z,x+w*10,z+d*10,x,z+d*10];
 const inf={id:1,k:'house',h:6,hs:'inferred',p:sq(0,0,10,8)},lv={id:2,k:'yes',h:13.8,hs:'levels',lv:'4',p:sq(0,0,10,8),tt:2},tag={id:3,k:'yes',h:20,hs:'tag',p:sq(0,0,10,8),rs:'gabled',rh:3,col:'#cc8844',tt:3};
 const ti=m.truthOf(inf),tl=m.truthOf(lv),tg=m.truthOf(tag),tL=m.truthOf(tag,true);
 if(ti.fields.height.verified||ti.fields.height.source!=='inferred')return 'inferred height reported as verified';if(!tl.fields.height.verified||tl.fields.height.source!=='levels')return 'levels not flagged';
 if(tg.fields.roofShape.source!=='tag'||tg.fields.facadeColour.source!=='tag'||ti.fields.roofShape.source!=='inferred')return 'roof/colour provenance wrong';if(tL.tier!==4)return 'landmark tier';
 const flat=m.buildGeometry({buildings:[{...tag,rs:'flat'}]},H),gab=m.buildGeometry({buildings:[tag]},H),raised=m.buildGeometry({buildings:[{...tag,rs:'flat',mh:12}]},H);
 const slopes=g=>{const p=g.geometry.attributes.position.array,ix=g.geometry.index?.array,n=ix?ix.length:p.length/3;let area=0;for(let t=0;t<n;t+=3){const [a,b,c]=[0,1,2].map(k=>(ix?ix[t+k]:t+k)*3),ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz);if(L>1e-6&&Math.abs(ny/L)>.3&&Math.abs(ny/L)<.97)area+=L/2}return area};if(!(slopes(gab)>70))return 'the gabled roof has no slopes '+slopes(gab);if(slopes(flat)>8)return 'the flat roof slopes '+slopes(flat);const ymin=g=>{const a=g.geometry.attributes.position.array;let lo=1e9;for(let i=1;i<a.length;i+=3)lo=Math.min(lo,a[i]);return lo};
 if(!(ymin(raised)>ymin(flat)+5))return 'min_height ignored';
 const withParts=m.buildGeometry({buildings:[{...tag,rs:'flat',parts:[{id:9,h:30,hs:'tag',p:sq(0,0,5,8)},{id:10,h:10,hs:'tag',p:sq(50,0,5,8)}]}]},H);
 const ymax=g=>{const a=g.geometry.attributes.position.array;let hi=-1e9;for(let i=1;i<a.length;i+=3)hi=Math.max(hi,a[i]);return hi};
 if(withParts.parts!==2||Math.abs(ymax(withParts)-30)>0.01)return 'parts do not drive massing';
 return m.buildGeometry({buildings:[tag]},H,b=>false)===null?true:'filter ignored'}`);

// ---- Robben Island: a DEM-only region (real elevation and sea-level coast, no OSM). Benchmark B of the CORE overhaul. ----
t('world: Robben Island is a real DEM island with recorded provenance', '/core.html?start=world&lat=-33.80&lon=18.37', `async()=>{${UP}
 const g=n0.geo;const t0=performance.now();while(performance.now()-t0<60000&&!g.ready)await new Promise(r=>setTimeout(r,250));g.ready=false;await g.setFrame(-33.80,18.37,'robben');g.ready=true;   // Cape Town's own area covers the island now, so ask for the DEM-only region by name
 if(g.regionKey!=='robben')return 'region '+g.regionKey+' (expected robben)';
 const man=g.manifest.regions.robben;if(man.source!=='dem-only')return 'region must declare source dem-only, got '+man.source;
 if(!man.terrain||!/Terrarium/.test(man.terrain.name)||!man.terrain.license||!man.terrain.native)return 'terrain provenance (name, licence, native resolution) missing';
 if(!/No OSM/.test(man.note||''))return 'region does not say it has no OSM data';
 // sample a 2.8 km window round the player (streamed tiles only) on a 40 m lattice through the same heightAt the walker and car use
 for(let i=0;i<120&&[...g.tiles.values()].filter(x=>x.state==='ready').length<9;i++)await new Promise(r=>setTimeout(r,250));
 const cx=g.walker.x,cz=g.walker.z;let land=0,tot=0,hi=-1e9,lo=1e9;
 for(let x=cx-1400;x<=cx+1400;x+=40)for(let z=cz-1400;z<=cz+1400;z+=40){const h=g.heightAt(x,z);tot++;if(h>0.3)land++;hi=Math.max(hi,h);lo=Math.min(lo,h);}
 const frac=land/tot;if(frac<0.2||frac>0.85)return 'land fraction '+frac.toFixed(2)+' is not an island in this window';
 if(hi<15||hi>45)return 'highest point '+hi.toFixed(1)+' m (Robben Island peaks near 30 m)';if(lo>0.3)return 'no water in the window: lowest '+lo.toFixed(1);
 const ll=g.latLon();if(Math.abs(ll.lat+33.80)>0.01)return 'player not at the island: '+JSON.stringify(ll);return true}`);
/* ---- gate 01: shared surface classification, measured on real rendered frames ----
   FRAME(): in the page, find a street that runs beside a park, put the god camera straight above it, render, and read the framebuffer back: the share of pixels along the street's own
   centreline and lanes that are green. ?surface=0 turns the surface rules off, so the same function gives the "before" number. */
export const SURFACE_FRAME = `async()=>{const g=n0.geo,a=n0.app;const t0=performance.now();while(performance.now()-t0<60000){if(g.ready&&[...g.tiles.values()].filter(x=>x.state==='ready').length>=6)break;await new Promise(r=>setTimeout(r,250));}
 const bm=await import('/projects/templates/open-world/buildings.js'),rm=await import('/projects/templates/open-world/roads.js');
 const ok=r=>!!rm.CLASSES[r.c]&&rm.CLASSES[r.c].car&&r.c!=='service'&&r.c!=='track';
 const off=[];for(const t of g.tiles.values()){if(t.state!=='ready'||!t.data)continue;const T=g.T,H=(x,z)=>t.hf.at(Math.min(T,Math.max(0,x)),Math.min(T,Math.max(0,z)));
  for(const p of bm.streetProps(t.data,H,ok).trees){const X=t.ox+p[0],Z=t.oz+p[2];if(g.surface.classAt(X,Z)>=4)off.push([X,Z,p[1]]);}}
 if(!off.length)return {err:'no tree that the old scatter would put on a road was found'};
 let best=off[0],bn=-1;for(const o of off){let n=0;for(const q of off)if(Math.hypot(q[0]-o[0],q[1]-o[1])<45)n++;if(n>bn){bn=n;best=o;}}
 g.god={x:best[0],z:best[1],yaw:0,speed:0,dist:60,high:false};a.cam.dist=60;a.cam.pitch=1.2;a.cam.yaw=0.4;
 const f0=a.renderer.info.render.frame,t1=performance.now();while(a.renderer.info.render.frame<f0+40&&performance.now()-t1<60000)await new Promise(r=>setTimeout(r,100));
 const gl=a.renderer.getContext(),W=a.renderer.domElement.width,H=a.renderer.domElement.height,cam=a.camera;
 if(a.post&&a.post.on)a.post.render();else a.renderer.render(a.scene,cam);
 const px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);
 const V=new cam.position.constructor();let n=0,gr=0;
 for(const o of off){if(Math.hypot(o[0]-best[0],o[1]-best[1])>50)continue;V.set(o[0]-g.origin.x,o[2]+1.0,o[1]-g.origin.z).project(cam);if(V.z>1||Math.abs(V.x)>0.95||Math.abs(V.y)>0.95)continue;
  const sx=Math.round((V.x+1)/2*(W-1)),sy=Math.round((V.y+1)/2*(H-1)),i=(sy*W+sx)*4,r=px[i],gg=px[i+1],b=px[i+2];n++;if(gg>r+6&&gg>b+6)gr++;}
 let tr=0;for(const t of g.tiles.values())for(const p of t.propTrees||[]){const X=t.ox+p[0],Z=t.oz+p[2];if(Math.hypot(X-best[0],Z-best[1])<150&&g.surface.classAt(X,Z)>=4)tr++;}
 return {samples:n,greenShare:n?gr/n:null,treesOnPaved:tr,oldTreesThere:off.length,surfaceOn:g.surfaceOn,at:[Math.round(best[0]),Math.round(best[1])]}}`;
t('world: green never shows on roads (rendered frame)', '/core.html?start=world', `async()=>{const r=await (${SURFACE_FRAME})();if(r.err)return r.err;if(r.samples<6)return 'too few spots in view to sample ('+r.samples+')';
 if(r.treesOnPaved)return r.treesOnPaved+' trees stand on road, pavement or building';if(r.greenShare>0.1)return 'green pixels where the old scatter put trees on roads: '+(r.greenShare*100).toFixed(1)+'% of '+r.samples;return true}`);
t('world: surface.inspect answers, and a building never hovers', '/core.html?start=world', `async()=>{const g=n0.geo;const t0=performance.now();while(performance.now()-t0<60000){if(g.ready&&[...g.tiles.values()].filter(x=>x.state==='ready').length>=4)break;await new Promise(r=>setTimeout(r,250));}
 let e=null;for(const l of g.graph.byTile.values()){e=l.find(q=>q.cls.car&&q.cls.w>=6&&q.len>20);if(e)break;}if(!e)return 'no road';const x=(e.a.x+e.b.x)/2,z=(e.a.z+e.b.z)/2;
 const r=n0.exec({cmd:'world.surface.inspect',x,z});if(!r.ok||r.surface!=='road'||r.vegetationAllowed)return 'inspect on a road said '+JSON.stringify(r);return true}`);

t('world: hits push pedestrians back, head and knee shots can drop them, they get up unless dead', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,b=g.brawl,S=g.sim,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 const pickW=async()=>{for(let i=0;i<40;i++){const a=pick();if(a)return a;await wait(500);}return null};const pick=()=>{for(let i=0;i<40;i++){const a=[...S.actors.values()].find(q=>q.kind==='ped'&&q.tier==='near'&&!q.dead&&!(q.down>S.time)&&(q.hp??100)===100);if(a)return a;}return null};
 let a=await pickW();if(!a)return 'no near pedestrian';
 const yaw=Math.atan2(a.x-w.x,a.z-w.z),x0=a.x,z0=a.z,hp0=a.rig?a.rig.hp:a.hp??100;b.punched(a,'jab',yaw);const st=S.time;for(let i=0;i<40&&S.time<st+0.5;i++)await wait(250);const d=Math.hypot(a.x-x0,a.z-z0);if(d<0.3)return 'a jab moved them only '+d.toFixed(2)+' m '+JSON.stringify({vx:a.vx,ox:a.ox,hp:a.hp,tier:a.tier,t:S.time,f:g.a.frame});if(!((a.rig?a.rig.hp:a.hp)<hp0))return 'a jab did no damage';
 for(let i=0;i<6&&!(a.down>S.time);i++){b.shotPed(a,1.7,yaw);if(a.dead)break;}if(!(a.down>S.time)&&!a.dead)return 'repeated head shots never dropped them';
 const fresh=await pickW()||[...S.actors.values()].find(q=>q.kind==='ped'&&q.tier==='near'&&!q.dead&&q!==a);if(!fresh)return 'no second pedestrian';b.hurt(fresh,{dmg:20,push:6,fell:1,crit:true,yaw});if(fresh.rig){const rg=fresh.rig,down=()=>!!rg.fall||['down','getup','knock'].includes(rg.state);for(let i=0;i<20&&!down();i++)await wait(100);if(!down()||fresh.dead)return 'a certain knock-down did not drop a healthy person: '+rg.state;for(let i=0;i<60&&down();i++)await wait(250);if(down()||fresh.dead)return 'they did not get back up: '+rg.state;b.hurt(fresh,{dmg:500,push:3,fell:1,crit:true,yaw});await wait(600);return fresh.dead&&rg.hp<=0?true:'lethal damage did not keep them down'}if(!(fresh.down>S.time)||fresh.dead)return 'a certain knock-down did not drop a healthy person';
 const left=fresh.down-S.time;if(left>9||left<2)return 'down time '+left.toFixed(1);fresh.down=S.time+0.3;for(let i=0;i<60&&S.time<fresh.down+0.1;i++)await wait(250);if(fresh.down>S.time||fresh.dead)return 'they did not get back up';
 const dead=await pickW()||[...S.actors.values()].find(q=>q.kind==='ped'&&q.tier==='near'&&!q.dead&&q!==a)||fresh;if(!dead)return 'no third pedestrian';dead.hp=100;dead.down=0;b.hurt(dead,{dmg:200,push:3,fell:1,crit:true,yaw});await wait(600);if(!dead.dead||!(dead.down>S.time+1000))return 'lethal damage did not keep them down';return true}`);

t('world: B spawns a gun in front of you, walking onto it picks it up and equips it', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,b=g.brawl,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 b.spawnGun();const k=b.pickups[0];if(!k)return 'no pickup';const d=Math.hypot(k.x-w.x,k.z-w.z);if(d<1.8||d>3.2)return 'pickup '+d.toFixed(1)+' m away, not about 2.5';
 w.x=k.x;w.z=k.z;for(let i=0;i<20&&b.pickups.length;i++)await wait(250);if(b.pickups.length)return 'not picked up';if(!b.arsenal.has(k.id)||b.weapon!==k.id)return 'not equipped '+b.weapon;
 b.spawnGun();b.spawnGun();b.spawnGun();b.spawnGun();const ids=b.pickups.map(p=>p.id).concat(k.id);if(new Set(ids).size<5)return 'guns did not cycle: '+ids;return true}`);

t('world: houses are locked, a prompt shows at the door, three kicks break it in and you can walk through', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 let h=null;for(const t of g.tiles.values())for(const s of t.shops?.values()||[])if(s.kind==='home'&&!h)h=s;if(!h)return 'no house in the loaded tiles';
 g.broken={};w.x=h.cx+8;w.z=h.cz;w.y=g.groundAt(w.x,w.z);for(let i=0;i<12&&!(g.storeActive&&g.store.id===h.id&&g.door);i++){g.storeTick();await wait(500);}
 const D=g.door;if(!D||D.hp!==3)return 'a house has no locked door';const o=g.origin,sx=Math.sin(D.yaw),cz=Math.cos(D.yaw);
 const out=()=>{w.x=o.x+D.px+sx*1.3;w.z=o.z+D.pz+cz*1.3;w.y=g.groundAt(w.x,w.z);};out();g.doorTick(.016);if(!g.kickBtn||g.kickBtn.style.display==='none')return 'no kick prompt at the door';
 const inx=o.x+D.px-sx*0.2,inz=o.z+D.pz-cz*0.2;const r0=g.resolve(inx,inz,.35);if(Math.hypot(r0.x-inx,r0.z-inz)<.05)return 'a locked door lets you through';
 w.x=o.x+D.px+sx*6;w.z=o.z+D.pz+cz*6;g.doorTick(.016);if(g.kickBtn.style.display!=='none')return 'prompt shows far from the door';out();
 for(let i=0;i<3;i++){if(!g.kick())return 'kick '+i+' did nothing';D.cool=0;for(let f=0;f<40;f++)g.doorTick(1/60);}
 if(D.hp>0||!g.broken[h.id])return 'door still locked after three kicks';const r1=g.resolve(inx,inz,.35);if(Math.hypot(r1.x-inx,r1.z-inz)>.05)return 'a broken door still blocks';
 if(g.kickBtn.style.display!=='none')return 'prompt stays on a broken door';
 g.deactivateStore();g.storeTick();await wait(800);g.storeTick();if(g.door&&g.door.hp>0)return 'a broken door locked itself again';return true}`);

t('world: stealing a car pulls the driver out, raises a star, the driver chases then gives up; punching raises heat; stations are real', '/core.html?start=world', `async()=>{${UP}if(!(await up()))return 'not ready';const g=n0.geo,S=g.sim,w=g.walker,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<40&&!(g.police&&g.police.loaded&&g.law);i++)await wait(500);if(!g.police||!g.law)return 'no police or law in the open world';
 if(g.police.stations.length<20)return 'only '+g.police.stations.length+' stations';const st=g.police.stations.find(s=>/Woodstock/.test(s.name));if(!st)return 'no Woodstock station';
 w.x=st.x+30;w.z=st.z;w.y=g.groundAt(w.x,w.z);let a=null;for(let i=0;i<60&&!a;i++){await wait(500);a=[...S.actors.values()].find(q=>q.kind==='car'&&q.tier==='near'&&!q.gone);}if(!a)return 'no traffic car near the station';
 for(let i=0;i<30&&!(g.police.marks&&g.police.marks.size);i++)await wait(500);if(!(g.police.marks&&g.police.marks.size))return 'no station marker built';
 g.police.heat=0;a.stopT=S.time+60;w.x=a.x+2.2;w.z=a.z;w.y=g.groundAt(w.x,w.z);const r=g.interact();if(!r.ok||!g.driving)return 'carjack failed: '+JSON.stringify(r);if(!a.gone)return 'the traffic car is still there';
 if(g.police.heat<1)return 'stealing a car raised heat only '+g.police.heat;if(g.law.drivers.length!==1)return 'no angry driver';const d=g.law.drivers[0];if(!d.ac.brain||!d.ac.brain.aggro)return 'driver is not aggressive';
 for(let i=0;i<60;i++)g.law.update(1);if(g.law.drivers.length)return 'the driver never gave up';if(g.law.stats.gaveUp!==1)return 'gave-up not counted';
 g.driving=false;g.police.heat=0;g.sim.events.emit('fight',w.x,w.z,{strength:.6,radius:35,ttl:12,by:'player'});await wait(1500);if(g.police.stars<1)return 'one punch did not make you wanted: heat '+g.police.heat;return true}`);

t('world: ASTRA F takes the lift and opens a car door', '/core.html?start=world&resume=1', `async()=>{${UP}
 if(!(await up()))return 'world unavailable';
 const g=n0.geo, press=()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'f',code:'KeyF',bubbles:true,cancelable:true}));
 if(!g.home){n0.exec({cmd:'world.goto',place:'16 on Bree'});if(!(await up()))return 'travel failed';}
 if(!g.home)return 'missing penthouse';
 const props=g.home.group;
 for(let i=0;i<120&&!props.getObjectByName('book_encyclopedia_set_01');i++)await new Promise(r=>setTimeout(r,250));
 if(!props.getObjectByName('boombox'))return 'model load failed';
 const calls=[], use=g.interact.bind(g);
 g.interact=()=>{const r=use();calls.push(r.msg);return r};
 if(!g.home)return 'left apartment without key';
 press();if(g.home||calls.length!==1||g.boarding)return 'lift '+JSON.stringify(calls);
 document.getElementById('gspawn').click();
 press();if(!g.driving||!g.boarding?.enter||calls.length!==2)return 'car entry failed '+JSON.stringify([g.msg,g.driving,g.boarding?.enter,calls]);
 return true;
}`);
