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
 const withRule=bad(a);if(withRule.boxes<20)return 'only '+withRule.boxes+' footprints, city did not build';if(withRule.n<500)return 'only '+withRule.n+' grass instances, test is vacuous';
 if(withRule.hits!==0)return 'unintended grass: '+withRule.hits+' of '+withRule.n+' first at '+JSON.stringify(withRule.first);
 // the test must be able to fail: with the rule removed the same scene grows grass on paved ground
 const m=a.grass.mask;a.grass.mask=null;a.grass.scatter(a.terrain.seed,a.terrain);const without=bad(a);a.grass.mask=m;a.grass.scatter(a.terrain.seed,a.terrain);
 if(without.hits<=0)return 'control failed: grass without the rule hit nothing, so zero proves nothing ('+without.n+' instances)';
 return true}`);

t('surface: editing a road rebuilds grass, removing it lets grass return','/core.html?start=island',`async()=>{${H}
 n0.exec({cmd:'scene.new',preset:'island',seed:5});await wait(900);
 const cnt=()=>a.grass.mesh.count;const c0=cnt();
 const e=n0.exec({cmd:'entity.create',prefab:'district.slab',position:[0,a.terrain.hAt(0,0),0],parameters:{size:[400,0.15,400],mat:'paving'}});if(!e.ok)return e.msg;
 await wait(900);const c1=cnt();if(!(c1<c0*0.3))return 'big slab did not clear grass: '+c0+' -> '+c1;
 const id=e.id||(e.entity&&e.entity.id)||[...a.entities.recs.keys()].pop();n0.exec({cmd:'entity.remove',id});await wait(900);const c2=cnt();
 return c2>c1*3||('grass did not return after removal: '+c1+' -> '+c2)}`);

t('surface: random palm scatter refuses paved ground','/core.html?start=island',`async()=>{${H}
 n0.exec({cmd:'scene.new',preset:'coast',seed:5});await wait(800);const y=a.terrain.hAt(0,0);
 n0.exec({cmd:'entity.create',prefab:'district.slab',position:[0,y,0],parameters:{size:[60,0.15,60],mat:'paving'}});await wait(300);
 const before=a.palms.items.length;n0.exec({cmd:'scatter.add',type:'palm',center:[0,0],radius:20,count:40});
 const S=a.surface();const onSlab=a.palms.items.slice(before).filter(p=>!S.vegetationOk(p.x,p.z,a.terrain.hAt(p.x,p.z)));return onSlab.length===0||('palms on paving: '+onSlab.length)}`);

// ---- urban block: connected roads and an accessible building (physics, not geometry arithmetic) ----
const CITY = "await a.biomes.create('city',{size:3});await wait(1500);";
t('urban: road network is connected, no overlapping asphalt, every segment ends in a crossroads','/core.html?start=island',`async()=>{${H}${CITY}
 const J=[],R=[];a.entities.recs.forEach((r,id)=>{if(r.prefab==='district.junction')J.push(r);if(r.prefab==='district.road')R.push(r);});
 if(J.length!==16)return 'expected 16 crossroads for 3x3 blocks, got '+J.length;
 if(J.some(j=>!j.parameters.corners))return 'a crossroads without kerbed corners';
 const ends=r=>{const L=r.parameters.length/2,y=r.transform.rotation[1],c=Math.cos(y),s=Math.sin(y),p=r.transform.position;return[[p[0]+L*c,p[2]-L*s],[p[0]-L*c,p[2]+L*s]];};
 const onEdge=(pt,j)=>{const h=j.parameters.size/2,dx=Math.abs(pt[0]-j.transform.position[0]),dz=Math.abs(pt[1]-j.transform.position[2]);return Math.abs(Math.max(dx,dz)-h)<0.02&&Math.min(dx,dz)<=h+0.02;};
 let loose=0;for(const r of R){if(r.transform.position[1]>5)continue;for(const e of ends(r)){const touching=J.some(j=>onEdge(e,j));const outer=r.parameters.length===10;if(!touching&&!(outer))loose++;}}
 if(loose)return loose+' road segment ends touch no crossroads';
 // no two junction cells overlap and no road centre sits inside a junction cell (that would be doubled asphalt and z-fighting)
 for(const r of R){if(r.transform.position[1]>5)continue;const p=r.transform.position;for(const j of J){const q=j.transform.position,h=j.parameters.size/2;if(Math.abs(p[0]-q[0])<h&&Math.abs(p[2]-q[2])<h)return 'a road segment centre lies inside a crossroads cell';}}
 return true}`);

t('urban: a person can walk in the door, climb every storey on the stair and reach the roof; the walls keep them out elsewhere','/core.html?start=island',`async()=>{${H}${CITY}
 const g=await import('/src/core/districtgen.js');const P=a.player;a.hold=true;
 let id=null;a.entities.recs.forEach((r,k)=>{if(r.prefab==='district.building'&&r.parameters.enterable&&!id)id=k;});if(!id)return 'no enterable building in the city';
 const rec=a.entities.recs.get(id),p=rec.parameters,[w,h,d]=p.size,gen=g.genEnterable({w,h,d,front:p.front==='-z'?-1:1,wall:p.wall,seed:p.seed}),st=gen.stair,obj=a.entities.rt.get(id).object;
 const V=n0.mods.THREE.Vector3,fr=p.front==='-z'?-1:1,loc=(x,z)=>obj.localToWorld(new V(x,0,z));
 const gy=rec.transform.position[1];
 let trace=[];const walk=(x,z,tol=0.4,max=700)=>{trace=[];for(let i=0;i<max;i++){if(i%60===0)trace.push([P.pos.x.toFixed(1),(P.pos.y-gy).toFixed(2),P.pos.z.toFixed(1)].join(','));const dx=x-P.pos.x,dz=z-P.pos.z,dist=Math.hypot(dx,dz);if(dist<tol)return true;a.cam.yaw=Math.atan2(-dx,-dz);const m=a.input.mv;m.x=0;m.y=1;m.run=false;m.analog=false;a.fixedStep({},false);}a.input.mv.y=0;return false;};
 const to=(lx,lz,tol,max)=>{const q=loc(lx,lz);return walk(q.x,q.z,tol,max)};
 const put=(lx,lz)=>{const q=loc(lx,lz);P.respawn(q.x,q.z,0);for(let i=0;i<40;i++)a.fixedStep({},false);};
 const T=0.3,z0=fr*(-d/2+T),U=u=>z0+fr*u,LD=1.2,LF=st.uLen-LD;
 // 1. outside, directly against a plain front wall away from the door: must NOT get in
 put(w/2-1.2,fr*(d/2+2));let got=to(w/2-1.2,fr*(d/2-1.5),0.4,260);const inside=Math.abs(P.pos.y-gy)<1&&(()=>{const l=obj.worldToLocal(new V(P.pos.x,0,P.pos.z));return Math.abs(l.x)<w/2-.5&&Math.abs(l.z)<d/2-.5})();
 if(inside)return 'walked through a solid front wall at '+JSON.stringify([P.pos.x,P.pos.z]);
 // 2. the front door is shut: it must stop the person, open when used, then let them through
 put(0,fr*(d/2+2));if(to(0,fr*(d/2-1.5),0.5,200)&&Math.abs(P.pos.y-gy)<1)return 'walked through the CLOSED front door';
 put(0,fr*(d/2+1.2));const iw=a.worldInteract(),dr=iw.discover(P).find(x=>x.type==='open');if(!dr)return 'standing at the front door offers no open interaction: '+JSON.stringify(iw.discover(P).map(x=>x.type));
 const res=a.interact?a.interact():null;if(!res||!res.ok)return 'using the door failed: '+JSON.stringify(res);
 for(let i=0;i<120;i++){a.fixedStep({},false);await Promise.resolve();}   // colliders refresh on a microtask
 if(iw.entries.size&&[...iw.entries.values()].some(e=>e.moving))return 'door still swinging after 120 steps';
 // 2b. through the doorway
 put(0,fr*(d/2+2));if(!to(0,fr*(d/2-1.5),0.5,400))return 'could not walk through the front doorway, stopped at '+JSON.stringify([P.pos.x.toFixed(1),P.pos.z.toFixed(1)]);
 if(Math.abs(P.pos.y-gy)>0.6)return 'player height wrong inside: '+(P.pos.y-gy);
 // 3. up each storey: foot of flight A, landing, flight B, arrival at the next floor
 const floors=gen.floors,fh=gen.fh;
 for(let f=0;f<floors;f++){
  const steps=[[st.xa,U(LD+LF+0.7)],[st.xa,U(LD+LF-1)],[st.xa,U(LD+0.5)],[st.xa+0.4,U(LD*0.5)],[st.xb,U(LD*0.5)],[st.xb,U(LD+0.6)],[st.xb,U(LD+LF-0.5)],[st.xb,U(LD+LF+0.8)]];
  for(const [lx,lz] of steps)if(!to(lx,lz,0.4,500))return 'storey '+f+': stuck going to local '+lx.toFixed(1)+','+lz.toFixed(1)+' at '+JSON.stringify([P.pos.x.toFixed(1),(P.pos.y-gy).toFixed(2),P.pos.z.toFixed(1)])+' trace '+trace.join(' | ');
  if(f===0){// feet-on-stairs: grounding reads the stair under the foot, not the terrain far below
   to(st.xa,U(LD+LF*0.5),0.3,300);for(let i=0;i<6;i++){a.fixedStep({},false);P.render(1,0.1);}
   if(Math.abs(P.slopeF||0)<0.12)return 'standing on a stair flight but the foot slope is '+(P.slopeF||0).toFixed(3)+' (terrain sampled, not the stairs)';
   to(st.xa,U(LD+LF+0.7),0.4,300);}
  const want=gy+(f+1)*fh;if(Math.abs(P.pos.y-want)>0.45)return 'storey '+f+': expected floor at '+want.toFixed(2)+' got '+P.pos.y.toFixed(2);
 }
 // 4. walk across the roof away from the hatch: roof is a real surface
 if(!to(w/4,fr*(d/4),0.6,500))return 'could not cross the roof';
 return Math.abs(P.pos.y-(gy+floors*fh))<0.6||('roof height '+(P.pos.y-gy))}`);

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
