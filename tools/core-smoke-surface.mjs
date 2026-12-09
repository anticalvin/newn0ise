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
