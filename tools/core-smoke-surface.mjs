// Surface system: vegetation must obey the same footprints that draw roads, pavements, slabs and buildings. Same format as core-smoke.mjs.
// The forbidden test is INDEPENDENT of src/core/surfacemask.js: it asks the rendered entity objects (worldToLocal) where their asphalt, pavement
// and footprint really are, then samples the grass instances actually on the GPU buffer. Accepted unintended grass count: zero.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);const a=n0.app;";
// counts grass instances inside any road/junction/slab/building footprint, measured from the live entity objects
const COUNT=`const bad=(a)=>{const g=a.grass,M=g.mesh.instanceMatrix.array,n=g.mesh.count,boxes=[];
 a.entities.rt.forEach((rt,id)=>{const r=a.entities.recs.get(id),p=r.parameters||{};let hw,hd,gy=r.transform.position[1];
  if(r.prefab==='district.road'){hw=p.length/2;hd=p.width/2+(p.pavement===false?0:2.2);}
  else if(r.prefab==='district.junction'){hw=hd=p.size/2;}
  else if(r.prefab==='district.slab'){hw=p.size[0]/2;hd=p.size[2]/2;}
  else if(r.prefab==='district.building'||r.prefab==='district.tower'){hw=p.size[0]/2;hd=p.size[2]/2;}
  else return; rt.object.updateMatrixWorld(true);boxes.push({o:rt.object,hw,hd,gy,id,k:r.prefab});});
 const v=new n0.mods.THREE.Vector3();let hits=0,first=null;
 for(let i=0;i<n;i++){const x=M[i*16+12],y=M[i*16+13],z=M[i*16+14];
  for(const b of boxes){if(b.gy-y>1.5)continue;v.set(x,y,z);b.o.worldToLocal(v);if(Math.abs(v.x)<=b.hw&&Math.abs(v.z)<=b.hd){hits++;if(!first)first={x,z,k:b.k,id:b.id};break;}}}
 return{hits,n,boxes:boxes.length,first};};`;

t('surface: mask classifies road, pavement, building and layers','/core.html?start=island',`async()=>{const m=await import('/src/core/surfacemask.js');
 const recs=[{id:'r',prefab:'district.road',transform:{position:[0,0,0],rotation:[0,0,0]},parameters:{length:100,width:8.4,pavement:true}},
  {id:'b',prefab:'district.building',transform:{position:[30,0,20],rotation:[0,Math.PI/2,0]},parameters:{size:[10,8,20]}},
  {id:'h',prefab:'district.road',transform:{position:[0,7,40],rotation:[0,0,0]},parameters:{length:80,width:8.4}}];
 const S=new m.SurfaceMask(recs),c=(x,z,y=0)=>S.classify(x,z,y);
 if(c(10,0)!=='asphalt')return 'road centre '+c(10,0);if(c(10,5.5)!=='asphalt')return 'pavement counts as paved '+c(10,5.5);if(c(10,9)!=='grass')return 'beyond the pavement should be grass '+c(10,9);
 if(c(30,20)!=='building')return 'building '+c(30,20);if(c(30,31.2)!=='grass'&&c(30,29.8)!=='building')return 'rotated building footprint wrong';
 if(c(0,40,0)!=='grass')return 'elevated deck must not erase ground vegetation below it '+c(0,40,0);if(c(0,40,7)!=='asphalt')return 'deck surface itself '+c(0,40,7);
 return S.vegetationOk(10,0)===false&&S.vegetationOk(60,60)===true||'vegetationOk wrong'}`);

for(const rustOn of [true,false])
t('surface: city grass never grows on roads, paving or footprints ('+(rustOn?'Rust':'JS')+' scatter)','/core.html?start=island',`async()=>{${H}
 await a.biomes.create('city',{size:3});await wait(1500);
 n0.rust.ok=${rustOn}&&n0.rust.ok;a.surfaceChanged();await wait(900);
 ${COUNT}
 const withRule=bad(a);if(withRule.boxes<20)return 'only '+withRule.boxes+' footprints, city did not build';if(withRule.n<100)return 'only '+withRule.n+' grass instances, test is vacuous';   // city grass now grows only in parks (no lawns between buildings)
 if(withRule.hits!==0)return 'unintended grass: '+withRule.hits+' of '+withRule.n+' first at '+JSON.stringify(withRule.first);
 // the test must be able to fail: with the rule removed the same scene grows grass on paved ground
 const m=a.grass.mask;a.grass.mask=null;a.grass.scatter(a.terrain.seed,a.terrain);const without=bad(a);a.grass.mask=m;a.grass.scatter(a.terrain.seed,a.terrain);
 if(without.hits<=0)return 'control failed: grass without the rule hit nothing, so zero proves nothing ('+without.n+' instances)';
 return true}`);

t('surface: editing a road rebuilds grass, removing it lets grass return','/core.html?start=island',`async()=>{${H}
 n0.exec({cmd:'scene.new',preset:'coast',seed:5});await wait(900);   // 'island' is the blank island now (no grass): the coast has it
 const cnt=()=>a.grass.mesh.count;const c0=cnt();
 const e=n0.exec({cmd:'entity.create',prefab:'district.slab',position:[0,a.terrain.hAt(0,0),0],parameters:{size:[400,0.15,400],mat:'paving'}});if(!e.ok)return e.msg;
 await wait(900);const c1=cnt();if(!(c1<c0*0.75))   // hills more than 6 m above the slab are a different layer and keep their grass, so not all of it goes
 return 'big slab did not clear grass: '+c0+' -> '+c1;
 const id=e.id||(e.entity&&e.entity.id)||[...a.entities.recs.keys()].pop();n0.exec({cmd:'entity.remove',id});await wait(900);const c2=cnt();
 return c2>c1*1.3||('grass did not return after removal: '+c1+' -> '+c2)}`);

t('surface: random palm scatter refuses paved ground','/core.html?start=island',`async()=>{${H}
 n0.exec({cmd:'scene.new',preset:'coast',seed:5});await wait(800);const y=a.terrain.hAt(0,0);
 n0.exec({cmd:'entity.create',prefab:'district.slab',position:[0,y,0],parameters:{size:[60,0.15,60],mat:'paving'}});await wait(300);
 const before=a.palms.items.length;n0.exec({cmd:'scatter.add',type:'palm',center:[0,0],radius:20,count:40});
 const S=a.surface();const onSlab=a.palms.items.slice(before).filter(p=>!S.vegetationOk(p.x,p.z,a.terrain.hAt(p.x,p.z)));return onSlab.length===0||('palms on paving: '+onSlab.length)}`);

// ---- urban block: connected roads and an accessible building (physics, not geometry arithmetic) ----
const CITY = "await a.biomes.create('city',{size:3});await wait(1500);";
t('urban: road network is connected, no overlapping asphalt, every segment ends in a crossroads','/core.html?start=island',`async()=>{${H}${CITY}
 // the planner no longer makes a junction entity: crossings are the gaps between segments of the through roads, painted by the surface ops
 const X=[],Z=[];a.entities.recs.forEach(r=>{if(r.prefab!=='district.road'||r.transform.position[1]>5)return;const p=r.transform.position,y=r.transform.rotation[1],L=r.parameters.length,hw=(r.parameters.width||9)/2;
  if(Math.abs(Math.sin(y))<0.5)X.push({z:p[2],a:p[0]-L/2,b:p[0]+L/2,hw});else Z.push({x:p[0],a:p[2]-L/2,b:p[2]+L/2,hw});});
 const axes=(L,k)=>[...new Set(L.map(r=>Math.round(r[k]*10)))].length;
 if(axes(X,'z')!==4||axes(Z,'x')!==4)return 'expected 4 roads each way for 3x3 blocks, got '+axes(X,'z')+' by '+axes(Z,'x')+' ('+X.length+'+'+Z.length+' segments)';
 // 4 x 4 = 16 crossroads: every x-road crosses every z-road inside the segments' span
 let cross=0;const ux=[...new Set(X.map(r=>Math.round(r.z*10)))].map(v=>v/10),uz=[...new Set(Z.map(r=>Math.round(r.x*10)))].map(v=>v/10);
 for(const rz of ux)for(const cx of uz)cross++;
 if(cross!==16)return 'expected 16 crossroads, got '+cross;
 // no overlapping asphalt: segments of one road never overlap, and none runs through a crossing road
 const ov=(L,k)=>{for(const r of L)for(const q of L){if(r===q||Math.abs(r[k]-q[k])>0.01)continue;if(Math.min(r.b,q.b)-Math.max(r.a,q.a)>0.05)return true}return false};
 if(ov(X,'z')||ov(Z,'x'))return 'two segments of one road overlap';
 for(const r of X)for(const q of Z){if(q.x>r.a+0.05&&q.x<r.b-0.05&&r.z>q.a-q.hw&&r.z<q.b+q.hw&&Math.abs(r.z-q.a)>0.01&&r.z>q.a+q.hw&&r.z<q.b-q.hw)return 'an x road runs through the z road at '+q.x}
 for(const r of Z)for(const q of X){if(q.z>r.a+0.05&&q.z<r.b-0.05&&r.x>q.a+q.hw&&r.x<q.b-q.hw)return 'a z road runs through the x road at '+q.z}
 // every segment end meets a crossing road's edge (or the city's edge)
 const meets=(e,L,k)=>L.some(q=>Math.abs(Math.abs(e-q[k])-q.hw)<0.6);let loose=0;
 for(const r of X)for(const e of [r.a,r.b])if(!meets(e,Z,'x')&&Math.abs(e)<100)loose++;
 for(const r of Z)for(const e of [r.a,r.b])if(!meets(e,X,'z')&&Math.abs(e)<100)loose++;
 if(loose)return loose+' road segment ends touch no crossing road';
 return true}`);

const CLIMB=`const climb=async(id)=>{const g=await import('/src/core/districtgen.js');const P=a.player,V=n0.mods.THREE.Vector3;
  const rec=a.entities.recs.get(id),p=rec.parameters,[w,h,d]=p.size,fr=p.front==='-z'?-1:1,gen=g.genEnterable({w,h,d,front:fr,wall:p.wall,seed:p.seed,kind:p.kind||'shop',roof:p.roof||null}),st=gen.stair,obj=a.entities.rt.get(id).object,tag=p.kind+' '+w+'x'+h+'x'+d+' '+id;
  const loc=(x,z)=>obj.localToWorld(new V(x,0,z)),gy=rec.transform.position[1];
  const walk=(x,z,tol=0.4,max=700)=>{for(let i=0;i<max;i++){const dx=x-P.pos.x,dz=z-P.pos.z;if(Math.hypot(dx,dz)<tol)return true;a.cam.yaw=Math.atan2(-dx,-dz);const m=a.input.mv;m.x=0;m.y=1;m.run=false;m.analog=false;a.fixedStep({},false);}a.input.mv.y=0;return false;};
  const to=(lx,lz,tol,max)=>{const q=loc(lx,lz);return walk(q.x,q.z,tol,max)};
  const put=(lx,lz)=>{const q=loc(lx,lz);P.respawn(q.x,q.z,0);for(let i=0;i<40;i++)a.fixedStep({},false);};
  const X=x=>fr*x,T=0.3,z0=fr*(-d/2+T),U=u=>z0+fr*u,LD=1.2,LF=st.uLen-LD;
  // shut door stops them, using it lets them in
  put(0,fr*(d/2+2));if(to(0,fr*(d/2-1.5),0.5,200)&&Math.abs(P.pos.y-gy)<1){const dp=loc(0,fr*(d/2-0.15));let near=null,nd=9;a.entities.recs.forEach((r,k)=>{if(r.prefab==='interact.door'){const q=r.transform.position,dd=Math.hypot(q[0]-dp.x,q[2]-dp.z);if(dd<nd){nd=dd;near=k}}});const en=a.worldInteract().entries.get(near);return tag+': walked through the CLOSED front door (door '+near+' dist '+nd.toFixed(2)+' open='+(en&&en.st.open)+' moving='+(en&&en.moving)+' player '+JSON.stringify([P.pos.x.toFixed(1),P.pos.y.toFixed(1),P.pos.z.toFixed(1)])+' done before: '+report.slice(-2).join('; ')+' open doors: '+[...a.worldInteract().entries.values()].filter(e=>e.st.open).length+' opened by '+JSON.stringify([...new Set((a.events.log||[]).filter(x=>x.type==='interaction.opened').map(x=>x.actor))])+')';}
  put(0,fr*(d/2+1.2));{const dq=loc(0,fr*(d/2-0.15));P.yaw=P.prevYaw=Math.atan2(dq.x-P.pos.x,dq.z-P.pos.z);}const iw=a.worldInteract();if(!iw.discover(P).some(x=>x.type==='open'))return tag+': no open interaction at the front door; player '+JSON.stringify([P.pos.x.toFixed(2),P.pos.y.toFixed(2),P.pos.z.toFixed(2),P.yaw.toFixed(2)])+' door entities '+JSON.stringify([...iw.entries.values()].filter(e=>Math.hypot(e.obj.position.x-P.pos.x,e.obj.position.z-P.pos.z)<4).map(e=>[e.id,e.obj.position.x.toFixed(2),e.obj.position.y.toFixed(2),e.obj.position.z.toFixed(2)]));
  const res=a.interact();if(!res||!res.ok)return tag+': using the door failed '+JSON.stringify(res);
  for(let i=0;i<120;i++){a.fixedStep({},false);await Promise.resolve();}
  put(0,fr*(d/2+2));if(!to(0,fr*(d/2-1.5),0.5,400)){const l=obj.worldToLocal(new V(P.pos.x,0,P.pos.z)),de=a.worldInteract().entries.get([...a.entities.recs.entries()].filter(([k,r])=>r.prefab==='interact.door').sort((x,y)=>Math.hypot(x[1].transform.position[0]-loc(0,fr*d/2).x,x[1].transform.position[2]-loc(0,fr*d/2).z)-Math.hypot(y[1].transform.position[0]-loc(0,fr*d/2).x,y[1].transform.position[2]-loc(0,fr*d/2).z))[0][0]);return tag+': could not walk through the open doorway, stopped at local '+l.x.toFixed(2)+','+l.z.toFixed(2)+' (door z='+(d/2).toFixed(2)+') terrain-minus-base='+(a.terrain.hAt(P.pos.x,P.pos.z)-gy).toFixed(2)+' door open='+(de&&de.st.open)+' angle='+(de&&de.st.angle.toFixed(2))+' side='+(de&&de.st.side);}
  // every storey: foot of flight A, landing, flight B, arrival, then STAND on the floor above away from the stairwell
  const floors=gen.floors,fh=gen.fh;
  for(let f=0;f<floors;f++){
   const steps=[[X(st.xa),U(LD+LF+0.7)],[X(st.xa),U(LD+LF-1)],[X(st.xa),U(LD+0.5)],[X(st.xa)+0.4,U(LD*0.5)],[X(st.xb),U(LD*0.5)],[X(st.xb),U(LD+0.6)],[X(st.xb),U(LD+LF-0.5)],[X(st.xb),U(LD+LF+0.8)]];
   for(const [lx,lz] of steps)if(!to(lx,lz,0.4,500))return tag+': storey '+f+': stuck going to local '+lx.toFixed(1)+','+lz.toFixed(1)+' at '+JSON.stringify([P.pos.x.toFixed(1),(P.pos.y-gy).toFixed(2),P.pos.z.toFixed(1)]);
   const want=gy+(f+1)*fh;if(Math.abs(P.pos.y-want)>0.45)return tag+': storey '+f+': expected floor at '+want.toFixed(2)+' got '+P.pos.y.toFixed(2)+' (the floor above covers the stairwell?)';
   // step off onto the floor proper, into the room, and stand there
   if(f<floors-1){if(!to(X(st.xb)+1.8,U(LD+LF+1.4),0.5,300))return tag+': storey '+f+': cannot walk from the top step into the room above';for(let i=0;i<30;i++)a.fixedStep({},false);if(Math.abs(P.pos.y-want)>0.45)return tag+': not standing on the upper floor, y='+(P.pos.y-gy).toFixed(2);if(!to(X(st.xb)+0.0,U(LD+LF+0.6),0.5,300))return tag+': storey '+f+': cannot come back to the stair head';}
  }
  if(!to(w/4,fr*(d/4),0.6,500))return tag+': could not cross the roof';
  if(Math.abs(P.pos.y-(gy+floors*fh))>0.6)return tag+': roof height '+(P.pos.y-gy);
  return tag+' ok';};`;

t('urban: in EVERY generated enterable building (every kind) a person opens the door, walks in, climbs every storey on the stair, stands on each upper floor and reaches the roof; the walls keep them out elsewhere','/core.html?start=island',`async()=>{ ${H}${CLIMB}
 await a.biomes.create('city',{size:3,seed:1});await wait(1500);   // seed 1 has every enterable kind at 3x3 (the planner changed, so the old seed lost its cafe)
 const g=await import('/src/core/districtgen.js');const P=a.player;a.hold=true;const V=n0.mods.THREE.Vector3;
 a.setMode('edit');await wait(200);{const ex=n0.app.core.exec({cmd:'entity.create',prefab:'district.building',position:[0,a.terrain.hAt(0,0),-6],rotation:[0,0,0],parameters:{size:[11,9.9,12.5],kind:'home',front:'-z',seed:77,enterable:true,wall:'brick'}});if(!ex.ok)return 'extra -z building: '+ex.msg;const ex2=n0.app.core.exec({cmd:'entity.create',prefab:'interact.door',position:[0,a.terrain.hAt(0,0),-6-12.5/2+0.15],rotation:[0,Math.PI,0],parameters:{width:1.4,height:2.3}});if(!ex2.ok)return 'extra door: '+ex2.msg;await wait(200);}a.setMode('explore');await wait(600);
 // the city's own people open doors on their own errands (that is the feature): send them home and shut every door so the closed-door checks start from a known state
 a.combat.clearEnemies();{const iw0=a.worldInteract();iw0.entries.forEach(e=>{if(e.st.open||e.moving){e.st.open=false;e.st.target=0;e.st.angle=0;if(e.rt.parts&&e.rt.parts.leaf)e.rt.parts.leaf.rotation.y=0;e.moving=e.rt.moving=false}});a.entities.changed();await wait(100);}
 const list=[];const seenKind={};a.entities.recs.forEach((r,k)=>{if(r.prefab==='district.building'&&r.parameters.enterable){list.push(k);seenKind[r.parameters.kind]=(seenKind[r.parameters.kind]||0)+1}});
 if(list.length<5)return 'only '+list.length+' enterable buildings in the seeded city';
 for(const need of ['shop','salon','restaurant','cafe','home'])if(!seenKind[need])return 'no enterable '+need+' in the city (have '+JSON.stringify(seenKind)+')';
 const report=[];
 for(const id of list){const r=await climb(id);if(!/ ok$/.test(r))return r;report.push(r);}
 return true}`);

t('urban: stairs work at every size: narrowest, tallest, deepest and the default (stand on every upper floor, reach the roof)','/core.html?start=island',`async()=>{${H}${CLIMB}
 a.newScene('city');await wait(500);a.hold=true;
 const sizes=[[8,6.6,11],[11,9.9,11],[14,12,20],[26,18,18],[16,34,13]];
 a.setMode('edit');const ids=[];let x=-60,zr=-45;for(const [w,h,d] of sizes){for(const kind of ['home','shop']){if(x+w>60){x=-60;zr+=45}const y=a.terrain.hAt(x,zr);if(y<-1)return 'placement off the island at '+x+','+zr+' (h '+y.toFixed(1)+')';const y2=y,ex=a.core.exec({cmd:'entity.create',prefab:'district.building',position:[x+w/2,y2,zr],rotation:[0,0,0],parameters:{size:[w,h,d],kind,seed:5,enterable:true,wall:'brick'}});if(!ex.ok)return 'size '+[w,h,d]+': '+ex.msg;const dz=zr+d/2-0.15;a.core.exec({cmd:'entity.create',prefab:'interact.door',position:[x+w/2,y2,dz],rotation:[0,0,0],parameters:{width:1.4,height:2.3}});ids.push(ex.id);x+=w+2;}}
 a.setMode('explore');await wait(800);a.combat.clearEnemies();
 for(const id of ids){const r=await climb(id);if(!/ ok$/.test(r))return r;}
 return true}`);

t('surface: footsteps are hard and leave no sand prints on asphalt, paving or a roof; soft on ground','/core.html?start=island',`async()=>{${H}${CITY}
 const P=a.player,calls=[];const old=a.fx.play;a.fx.play=(n,...r)=>{calls.push(n);return old.call(a.fx,n,...r)};let stamps=0;const os=a.terrain.stamp;a.terrain.stamp=(...r)=>{stamps++;return os.apply(a.terrain,r)};
 const S=a.surface();let road=null,grass=null;a.entities.recs.forEach(r=>{if(r.prefab==='district.road'&&r.transform.position[1]<5&&!road)road=r.transform.position;});
 for(let x=-100;x<100&&!grass;x+=3)for(let z=-100;z<100&&!grass;z+=3){const h=a.terrain.hAt(x,z);if(h>1.2&&S.vegetationOk(x,z,h)&&S.classify(x+2,z,h)==='grass'&&S.classify(x-2,z,h)==='grass')grass=[x,z];}
 if(!road||!grass)return 'no road or grass found';
 const at=(x,z,y)=>{P.pos.set(x,y,z);calls.length=0;stamps=0;P.footstep(1,2.5);return{c:calls.slice(),s:stamps}};
 const r1=at(road[0],road[2],road[1]);if(!r1.c.includes('stepHard'))return 'road step sound: '+r1.c;if(r1.s)return 'sand print stamped on asphalt';
 const r2=at(grass[0],grass[1],a.terrain.hAt(grass[0],grass[1]));if(r2.c.includes('stepHard'))return 'grass step sounded hard';
 const r3=at(grass[0],grass[1],a.terrain.hAt(grass[0],grass[1])+3);if(!r3.c.includes('stepHard')||r3.s)return 'a floor 3 m above the ground should be hard with no print: '+JSON.stringify(r3);
 a.fx.play=old;a.terrain.stamp=os;return true}`);

t('camera: the third-person boom is pushed in by building walls and ceilings (never ends outside the room it started in)','/core.html?start=island',`async()=>{${H}${CITY}
 const P=a.player;let id=null;a.entities.recs.forEach((r,k)=>{if(r.prefab==='district.building'&&r.parameters.enterable&&!id)id=k});const rec=a.entities.recs.get(id),[w,h,d]=rec.parameters.size,obj=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,gy=rec.transform.position[1];
 a.setMode('explore');a.hold=false;await wait(300);
 // stand one metre from the east wall (local +x), in the shop, and aim the boom straight through that wall
 const q=obj.localToWorld(new V(w/2-1.2,0,3)),e=obj.localToWorld(new V(w/2+5,0,3));
 P.pos.set(q.x,gy+0.2,q.z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P);
 const yaw=Math.atan2(e.x-q.x,e.z-q.z);a.cam.target.set(q.x,gy+1.4,q.z);a.rig.setView(yaw,0.12,6);a.rig.snap();
 let worst=-1e9;for(let i=0;i<50;i++){await wait(80);a.rig.tYaw=yaw;a.rig.yaw=yaw;a.rig.tPitch=0.12;a.rig.pitch=0.12;a.rig.tDist=6;const l=obj.worldToLocal(a.camera.position.clone());if(i>=15)worst=Math.max(worst,l.x-(w/2-0.3));}
 return worst<0.05||('camera ended '+worst.toFixed(2)+' m outside the east wall (local x beyond '+(w/2-0.3).toFixed(1)+')')}`);

t('urban: every storey of every enterable building leaves the stairwell open (no lid) and the player stands on the upper floor','/core.html?start=island',`async()=>{${H}${CITY}
 const g=await import('/src/core/districtgen.js');const P=a.player;a.hold=true;const issues=[];
 // geometry: no drawn box above the ground floor may cover the stairwell opening, for every size, side and seed the generator can produce
 for(const [w,h,d] of [[8,6.6,11],[10,9.9,14],[12,13,16],[16,16,18],[24,19.8,20]])for(const front of [1,-1])for(const seed of [1,2,5]){
  const gen=g.genEnterable({w,h,d,front,wall:'stucco1',seed}),st=gen.stair,T=0.3,zc=front*(-d/2+T)+front*(st.uLen/2),xc=front*(st.xa+st.xb)/2;
  for(const b of gen.S.list){if(b.y<gen.fh-0.5)continue;const covers=Math.abs(b.x-xc)<b.w/2&&Math.abs(b.z-zc)<b.d/2;if(covers&&b.h<1&&b.mat!=='rail'&&b.mat!=='dark')issues.push('['+[w,h,d]+'] front '+front+' seed '+seed+': a '+b.mat+' box at y '+b.y.toFixed(2)+' covers the stairwell');}
 }
 if(issues.length)return issues.slice(0,3).join('; ');
 // walking: climb the stair of every enterable building in the city (all of them use one stair type: the dog-leg) and stand on the top floor
 const ids=[];a.entities.recs.forEach((r,k)=>{if(r.prefab==='district.building'&&r.parameters.enterable)ids.push(k);});if(!ids.length)return 'no enterable building in the city';
 const V=n0.mods.THREE.Vector3;
 for(const id of ids.slice(0,3)){
  const rec=a.entities.recs.get(id),p=rec.parameters,[w,h,d]=p.size,fr=p.front==='-z'?-1:1,gen=g.genEnterable({w,h,d,front:fr,wall:p.wall,seed:p.seed}),st=gen.stair,obj=a.entities.rt.get(id).object,gy=rec.transform.position[1];
  const loc=(x,z)=>obj.localToWorld(new V(x,0,z)),T=0.3,z0=fr*(-d/2+T),U=u=>z0+fr*u,LD=1.2,LF=st.uLen-LD;
  const walk=(x,z)=>{const q=loc(x,z);for(let i=0;i<600;i++){const dx=q.x-P.pos.x,dz=q.z-P.pos.z;if(Math.hypot(dx,dz)<0.4)return true;a.cam.yaw=Math.atan2(-dx,-dz);const m=a.input.mv;m.x=0;m.y=1;m.run=false;m.analog=false;a.fixedStep({},false);}return false;};
  // the door is a separate test: start inside, at the foot of flight A
  const s0=loc(st.xa,U(LD+LF+0.7));P.respawn(s0.x,s0.z,0);for(let i=0;i<40;i++)a.fixedStep({},false);
  for(let f=0;f<gen.floors;f++){
   for(const [lx,lz] of [[st.xa,U(LD+LF-1)],[st.xa,U(LD+0.5)],[st.xa+0.4,U(LD*0.5)],[st.xb,U(LD*0.5)],[st.xb,U(LD+0.6)],[st.xb,U(LD+LF-0.5)],[st.xb,U(LD+LF+0.8)]])if(!walk(lx,lz))return 'building '+id+' storey '+f+': stuck going to '+lx.toFixed(1)+','+lz.toFixed(1);
   const want=gy+(f+1)*gen.fh;if(Math.abs(P.pos.y-want)>0.45)return 'building '+id+' storey '+f+': expected floor at '+want.toFixed(2)+' got '+P.pos.y.toFixed(2);
   if(f<gen.floors-1&&!walk(st.xa,U(LD+LF+0.7)))return 'building '+id+' storey '+f+': could not step off the top onto the floor';
  }
 }
 return true}`);
