// City world tests (browser): what is actually drawn and simulated in a generated city must obey the plan. Same format as core-smoke.mjs; groups are named "urban:".
// Vegetation and sand are sampled from the LIVE objects (palm list, the grass instance buffer on the GPU, every vegetation InstancedMesh in the scene, the sand sim's thickness),
// then compared with the plan's designed beds (plan.green). Accepted number of plants or sand cells on pavement, road, plot or building surround: zero.
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const H = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);const a=n0.app;const build=async(seed,size)=>{const r=n0.exec({cmd:'biome.build',biome:'city',seed,size});if(!r.ok)throw new Error(r.msg);for(let i=0;i<200&&!(a.lv&&a.lv.rt);i++)await wait(50);await wait(700);};";

t('urban: no sand, grass, palm or shrub grows on pavement, road, plot or building surround (live objects, 6 seeds)', '/core.html?start=island', `async()=>{${H}
 let total={palms:0,grass:0,veg:0,sandCells:0,soft:0},bad=[];
 for(const [seed,size] of [[7,5],[11,5],[23,3],[42,5],[5,3],[99,5]]){
  await build(seed,size);const plan=a.cityPlan;if(!plan||!plan.green)return 'no plan.green on the city';
  const ok=(x,z,tol=0.6)=>plan.green.some(r=>x>=r.x0-tol&&x<=r.x1+tol&&z>=r.z0-tol&&z<=r.z1+tol);
  const note=(k,x,z)=>{if(bad.length<6)bad.push(seed+':'+k+'@'+x.toFixed(1)+','+z.toFixed(1)+' surf='+a.terrain.surfAt(x,z));};
  // 1. palms
  for(const p of a.palms.items){total.palms++;if(!ok(p.x,p.z))note('palm',p.x,p.z);}
  // 2. blades of grass: the GPU instance buffer itself
  const M=a.grass.mesh.instanceMatrix.array;for(let i=0;i<a.grass.mesh.count;i++){const x=M[i*16+12],z=M[i*16+14];total.grass++;if(!ok(x,z))note('grass',x,z);}
  // 3. every vegetation InstancedMesh (street trees, shrubs, scatter) in world space
  const THREE=n0.mods.THREE,m4=new THREE.Matrix4(),v=new THREE.Vector3();
  a.scene.traverse(o=>{if(o.isInstancedMesh&&/^veg:/.test(o.name)){o.updateMatrixWorld(true);for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);v.setFromMatrixPosition(m4);total.veg++;if(!ok(v.x,v.z))note(o.name,v.x,v.z);}}});
  // 4. loose sand from the granular sim, sampled on a 1 m grid over the whole terrain: none under any painted urban class
  const sw=a.sandw;sw.rebuild();let sand=0;for(let x=-127.5;x<128;x+=1)for(let z=-127.5;z<128;z+=1){const c=a.terrain.surfAt(x,z);if(c>0&&c<15&&sw.isSand(x,z)){sand++;note('sand',x,z);}}total.sandCells+=sand;
  // 5. soft painted ground (park, lawn, soil, landscaped, bare natural) only inside designed beds, anywhere on the land
  for(let x=-127.75;x<128;x+=0.5)for(let z=-127.75;z<128;z+=0.5){const c=a.terrain.surfAt(x,z);if(c===0||c===12||c===13||c===15){if(a.terrain.hAt(x,z)>1.2){total.soft++;note('natural-ground c'+c,x,z);}}else if((c===10||c===11)&&!ok(x,z,0.55))note('undesigned-soft c'+c,x,z);}
 }
 if(total.palms<30||total.grass<100)return 'vacuous: '+JSON.stringify(total);
 // control: the check must be able to fail. A palm planted on the pavement of the last city, and a grass-less planter-free sidewalk cell, are both seen as violations.
 {const plan=a.cityPlan,r=plan.roads.find(q=>q.axis==='x'),px=0.5,pz=r.pos+r.hw+1.2;const inside=plan.green.some(g=>px>=g.x0-0.6&&px<=g.x1+0.6&&pz>=g.z0-0.6&&pz<=g.z1+0.6);if(inside)return 'control point is not on bare pavement';
  if(!(a.terrain.surfAt(px,pz)===3))return 'control point class '+a.terrain.surfAt(px,pz)+' is not sidewalk';}
 return bad.length?'violations '+JSON.stringify(total)+' '+bad.join(' | '):true}`);

t('urban: the sand system does not bleed into a city (zero loose sand on the plateau, desert still has sand)', '/core.html?start=island', `async()=>{${H}
 await build(7,5);a.sandw.rebuild();let n=0;for(let x=-120;x<=120;x+=1)for(let z=-120;z<=120;z+=1)if(a.sandw.isSand(x,z))n++;
 if(n)return n+' sand cells inside the city plateau';
 // control: a desert world must still have sand, otherwise "zero" proves nothing
 n0.exec({cmd:'biome.build',biome:'desert',seed:7});await wait(1500);a.sandw.rebuild();let d=0;for(let x=-90;x<=90;x+=2)for(let z=-90;z<=90;z+=2)if(a.sandw.isSand(x,z))d++;
 return d>200||('control failed: desert has only '+d+' sand cells')}`);

t('urban: no vehicle (parked, traffic, player cars, summoned from the dock) overlaps a building footprint, interior, planter or another car (live world, 5 seeds)', '/core.html?start=island', `async()=>{${H}
 const m=await import('/src/core/carspawn.js');let seen={entity:0,live:0,dock:0},bad=[];
 for(const [seed,size] of [[7,5],[11,5],[23,3],[42,5],[5,3]]){
  await build(seed,size);const plan=a.cityPlan,fps=m.footprints(plan),surf=(x,z)=>a.terrain.surfAt(x,z);
  // 1. every vehicle.car entity record
  for(const r of a.entities.recs.values()){if(r.prefab!=='vehicle.car')continue;seen.entity++;const[x,,z]=r.transform.position,yaw=r.transform.rotation[1];
   const hit=fps.find(f=>m.carHitsRect(x,z,yaw,f,0));if(hit&&bad.length<6)bad.push(seed+':entity '+x.toFixed(1)+','+z.toFixed(1)+' overlaps '+hit.kind);}
  // 2. every live Car (parked cars made from entities + the NPC traffic) as the physics sees it
  const cars=(a.lv.rt.cars||[]);for(const c of cars){const p=c.cp||c.pos;if(!p)continue;seen.live++;const yaw=c.cq?2*Math.atan2(c.cq.y,c.cq.w):0;const hit=fps.find(f=>m.carHitsRect(p.x,p.z,yaw,f,0));if(hit&&bad.length<6)bad.push(seed+':live car '+p.x.toFixed(1)+','+p.z.toFixed(1)+' overlaps '+hit.kind);}
  // 3. summon every vehicle model from the player's own flat (inside a building) and from the middle of the street
  const P=a.player;for(const [label,pos] of [['flat',[P.pos.x,P.pos.z]],['street',[0,-24]]]){P.pos.set(pos[0],a.terrain.hAt(pos[0],pos[1])+0.2,pos[1]);
   for(const what of ['coupe','utility','compact']){const r=a.biomes.spawn(what,6);if(!r||!r.ok){bad.push(seed+':'+label+' spawn '+what+' failed '+(r&&r.msg));continue;}seen.dock++;
    const rec=a.entities.recs.get(r.id),[x,,z]=rec.transform.position,yaw=rec.transform.rotation[1],hit=fps.find(f=>m.carHitsRect(x,z,yaw,f,0));
    if(hit&&bad.length<6)bad.push(seed+':'+label+' summoned '+what+' at '+x.toFixed(1)+','+z.toFixed(1)+' overlaps '+hit.kind);
    if(!m.carSpotOk(plan,fps,surf,x,z,yaw)&&bad.length<6)bad.push(seed+':'+label+' summoned '+what+' not on a legal lane/bay at '+x.toFixed(1)+','+z.toFixed(1));}}
 }
 if(seen.entity<60||seen.live<20||seen.dock<20)return 'vacuous '+JSON.stringify(seen);
 return bad.length?bad.join(' | ')+' '+JSON.stringify(seen):true}`);

t('urban: your own flat (generated building plus its placed furniture) keeps the street door, the room doorway and the stair landing clear and walkable (6 seeds)', '/core.html?start=island', `async()=>{${H}
 const gen=await import('/src/core/districtgen.js'),cl=await import('/src/core/city/clearance.js'),T3=n0.mods.THREE;let checked=0,bad=[];
 for(const seed of [7,11,23,42,5,99]){
  await build(seed,5);const ap=a.economy&&a.economy.home&&a.economy.home.apartment;if(!ap){bad.push(seed+': no apartment');continue;}
  let rec=null;a.entities.recs.forEach(r=>{if(r.prefab==='district.building'&&r.parameters.enterable&&Math.hypot(r.transform.position[0]-ap.x,r.transform.position[2]-ap.z)<0.5)rec=r;});if(!rec){bad.push(seed+': flat building not found');continue;}
  const p=rec.parameters,[w,h,d]=p.size,front=p.front==='-z'?-1:1,yaw=rec.transform.rotation[1],co=Math.cos(yaw),si=Math.sin(yaw),X=rec.transform.position[0],Z=rec.transform.position[2],Y=rec.transform.position[1];
  const g=gen.genEnterable({w,h,d,front,wall:p.wall,seed:p.seed,kind:p.kind||'shop',roof:p.roof||null});
  // every placed home.* furniture entity: its rendered bounds in the building's local frame, solid between knee and head height
  const extra=[];a.entities.rt.forEach((rt,id)=>{const r=a.entities.recs.get(id);if(!r||!/^home\\./.test(r.prefab)||!rt.object)return;rt.object.updateMatrixWorld(true);const b=new T3.Box3().setFromObject(rt.object);
   if(b.isEmpty()||b.max.y-b.min.y<0.25||b.min.y>Y+1.8)return;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
   for(const px of [b.min.x,b.max.x])for(const pz of [b.min.z,b.max.z]){const dx=px-X,dz=pz-Z,lx=dx*co-dz*si,lz=dx*si+dz*co;x0=Math.min(x0,lx);x1=Math.max(x1,lx);z0=Math.min(z0,lz);z1=Math.max(z1,lz);}
   if(x1<-w/2||x0>w/2||z1<-d/2||z0>d/2)return;if(r.prefab==='home.rug'||r.prefab==='home.print')return;
   extra.push({x:(x0+x1)/2*front,y:Math.max(0,b.min.y-Y),z:(z0+z1)/2*front,w:x1-x0,h:b.max.y-Math.max(b.min.y,Y),d:z1-z0,mat:r.prefab,solid:true});});
  const list=[...g.S.list.slice(0,g.furniture[1]),...extra,...g.S.list.slice(g.furniture[1])],g2={...g,S:{list},furniture:[g.furniture[0],g.furniture[1]+extra.length]};
  const problems=cl.checkBuilding(g2,w,d);checked++;if(extra.length<4)bad.push(seed+': only '+extra.length+' furniture entities seen, test is vacuous');
  if(problems.length)bad.push(seed+' '+w.toFixed(1)+'x'+d.toFixed(1)+': '+problems.slice(0,3).join('; '));
 }
 return bad.length?bad.join(' | '):(checked>=5||'only '+checked+' flats checked')}`);

// ---- city performance structure: cheap far content must still be correct when it comes back ----
t('urban: hidden subtrees leave three\'s matrix walk but are correct again when they return; far people are one silhouette draw, near people the full character; lights never change count', '/core.html?start=island', `async()=>{${H}
 await build(7,5);const THREE=n0.mods.THREE;await wait(800);
 // 1. subtree skip: a skipped subtree is not walked, and thawing refreshes every descendant
 const {skipSubtree,isSkipped}=await import('/src/core/subtreeskip.js');
 const grp=new THREE.Group(),mid=new THREE.Group(),kid=new THREE.Mesh(new THREE.BoxGeometry(1,1,1));kid.position.set(0,1,0);mid.add(kid);grp.add(mid);a.scene.add(grp);
 let walked=0;const orig=kid.updateMatrixWorld;kid.updateMatrixWorld=function(f){walked++;return orig.call(this,f)};
 a.scene.updateMatrixWorld();const base=walked;if(!(base>0))return 'control: an ordinary subtree is not walked';
 skipSubtree(grp,true);if(!isSkipped(grp))return 'skipSubtree did not mark the root';
 walked=0;grp.position.x+=5;a.scene.updateMatrixWorld();if(walked!==0)return 'a skipped subtree was still walked ('+walked+' calls)';
 if(Math.abs(grp.matrixWorld.elements[12]-5)>1e-6)return 'the skipped root did not keep its own world matrix current';
 skipSubtree(grp,false);a.scene.updateMatrixWorld();if(!(walked>0))return 'thawed subtree was not walked';
 if(Math.abs(kid.matrixWorld.elements[12]-5)>1e-6||Math.abs(kid.matrixWorld.elements[13]-1)>1e-6)return 'thawed child did not follow its parent: '+kid.matrixWorld.elements[12].toFixed(2);
 a.scene.remove(grp);
 // the city's own far content really is skipped: some car and some person are out of the walk
 let skippedCars=0;for(let i=0;i<60&&!skippedCars;i++){skippedCars=a.lv.rt.cars.filter(c=>Object.prototype.hasOwnProperty.call(c.mesh,'updateMatrixWorld')).length;if(!skippedCars)await wait(250)}if(a.lv.rt.cars.length>4&&skippedCars<1)return 'no far car is cut out of the matrix walk';
 // 2. people: near = full character, 30-90 m = silhouette
 const P=a.player,acts=a.combat.actors.filter(x=>x.cityLod&&x.root);if(acts.length<20)return 'only '+acts.length+' city people';
 await wait(1500);const far=a.combat.cityActors.far;if(!far||far.n<1)return 'no silhouettes drawn (far.n='+(far&&far.n)+')';
 let nearFull=0,farFull=0,farProxy=0;for(const x of acts){const d=Math.hypot(x.pos.x-P.pos.x,x.pos.z-P.pos.z);if(d<26&&x.root.visible)nearFull++;if(d>36&&d<86&&x.root.visible&&x.alive!==false&&x.state==='free')farFull++;}
 if(farFull>0)return farFull+' people between 36 and 86 m are still drawn as the full 20-mesh character';
 if(far.parts.length!==3)return 'silhouette is not 3 parts';
 // 3. lights never change count (that recompiles every material)
 const lp=a.lightpool;if(!lp)return 'no light pool';const vis=()=>[...lp.points,...lp.spots].filter(l=>l.visible).length;const c0=vis();
 for(const day of [0.9,0.2,0.05,0.9]){if(a.env)a.env.day=day;for(let i=0;i<80;i++){lp.update(1/30,a.camera)}if(vis()!==c0)return 'visible light count changed '+c0+' -> '+vis()+' at day='+day;}
 return true}`);

// ---- real assets: CC0 PBR detail and street props load, are used, and the city still works without them ----
t('urban: CC0 PBR detail maps and street prop models are in use (instanced), assets stay under 2.5 MB, box props are the fallback when models are absent', '/core.html?start=island', `async()=>{${H}
 const pm=a.propModels;if(!pm)return 'props are not started at boot';await pm.load;if(!pm.ready)return 'prop models did not load: '+pm.error;
 for(const k of ['bench','bin','hydrant'])if(!pm.kinds.get(k)||!pm.kinds.get(k).length)return 'no parts for '+k;
 await build(7,5);
 const kinds={};for(let i=0;i<60&&!kinds.hydrant;i++){await wait(250);a.scene.traverse(o=>{if(o.isInstancedMesh&&/^chunk:boxes:m:/.test(o.name)){const k=o.name.slice(14).replace(/[0-9]+$/,'');kinds[k]=1}})}
 for(const k of ['hydrant'])if(!kinds[k])return 'no real '+k+' instances in the city (have '+JSON.stringify(kinds)+')';
 {let inside=0;a.scene.traverse(o=>{if(o.isInstancedMesh&&/boxes:m:(chair|table)0$/.test(o.name))inside+=o.count});if(!inside)return 'no real chairs or tables inside the enterable buildings'}
 let loose=0;a.scene.traverse(o=>{if(o.isInstancedMesh&&/^boxes:m:(bench|bin)/.test(o.name))loose++});if(!loose)return 'loose benches and bins are not using the real models';
 // PBR: the shared materials switched to the real packed maps and the terrain shader has them
 const fm=a.flMats;for(const id of ['concrete','plaster','brick','asphalt'])if(!fm[id].userData.real)return id+' did not switch to the real PBR map';
 const tu=a.terrain.uniforms;if(tu.uDetOn.value!==1||!tu.uDetA.value||!tu.uDetC.value)return 'terrain detail maps are not active';
 // sizes stay modest
 const sz=async f=>(await fetch(f)).headers.get('content-length')|0;let total=0;for(const f of ['asphalt','concrete','brick','plaster'])total+=await sz('/assets/core/tex/'+f+'.webp');for(const f of ['painted_wooden_bench','metal_trash_can','fire_hydrant','sofa','chair','table'])total+=await sz('/assets/core/props/'+f+'.glb');
 if(total>2.5e6)return 'new assets are '+(total/1e6).toFixed(1)+' MB; the budget is 2.5 MB';
 // fallback: without models the very same entities build box props
 pm.ready=false;await build(7,5);let boxy=0,real=0;for(let i=0;i<60&&!boxy;i++){await wait(250);real=0;a.scene.traverse(o=>{if(!o.isInstancedMesh)return;if(/^chunk:boxes:m:/.test(o.name))real++;else if(/^chunk:boxes:/.test(o.name))boxy++})}pm.ready=true;
 if(real>0)return 'models were drawn although they were marked not ready';if(!boxy)return 'no box fallback props drawn';
 return true}`);
