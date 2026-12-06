/* Imported models in the 3D page: textures, real-geometry collision (no invisible walls) and cars.
   Run: node studio-app/test/serve.cjs 8792 &   BASE=http://127.0.0.1:8792/ node studio-app/test/import-models.cjs
   Uses generated GLB files (studio-app/test/glb-fixtures.cjs): a hollow 12 x 4 x 10 m hall with a door in the south wall and a four-wheel car. Software GL. */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const fx=require('./glb-fixtures.cjs');
const base=process.env.BASE||'http://127.0.0.1:8792/';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0imp-'));
const W=(n,b)=>{const f=path.join(tmp,n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);return f;};
const hall=W('hall.glb',fx.hollowBuilding()),car=W('car.glb',fx.car()),sg=W('sg.glb',fx.hollowBuildingWith({specGloss:true}));
const sp=fx.hollowBuildingWith({split:true});const gltf=W('wh.gltf',sp.gltf),bin=W('hall data.bin',sp.bin),png=W('textures/tex one.PNG',sp.png);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const p=await(await b.newContext({viewport:{width:1100,height:800}})).newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio,null,{timeout:120000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const t of document.querySelectorAll('button,a'))if(/Skip, go to the editor/.test(t.textContent))t.click();});await p.waitForTimeout(600);
  /* pixel check of a loaded texture image: is it the checker (red and blue), not white */
  const texInfo=()=>p.evaluate(async()=>{const o=window.__studio.S.objs.at(-1);const out=[];o.holder.traverse(n=>{if(n.isMesh)out.push(n.material);});
    const m=out.find(x=>x.map);if(!m)return {maps:0,mats:out.length};
    const im=m.map.image,c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(im,0,0,32,32);const d=g.getImageData(4,4,1,1).data,e=g.getImageData(12,4,1,1).data;
    return {maps:out.filter(x=>x.map).length,mats:out.length,cs:m.map.colorSpace,type:m.type,px:[...d].slice(0,3),px2:[...e].slice(0,3)};});
  const isChecker=t=>t.px&&((t.px[0]>150&&t.px[2]<100)||(t.px[2]>150&&t.px[0]<100))&&((t.px2[0]>150&&t.px2[2]<100)||(t.px2[2]>150&&t.px2[0]<100));

  // ---- 1. textures ----
  await p.setInputFiles('#file',hall);await p.waitForTimeout(2500);
  let t=await texInfo();ok(t.maps>=8&&t.cs==='srgb'&&isChecker(t),'glb: every material has its texture, sRGB, real pixels '+JSON.stringify(t));
  await p.setInputFiles('#file',sg);await p.waitForTimeout(2500);
  t=await texInfo();ok(t.maps>=1&&t.cs==='srgb'&&t.type==='MeshStandardMaterial'&&isChecker(t),'legacy spec/gloss glb keeps its diffuse texture (was plain white) '+JSON.stringify(t));
  await p.setInputFiles('#file',[gltf,bin,png]);await p.waitForTimeout(3000);
  t=await texInfo();ok(t.maps>=1&&isChecker(t),'.gltf + .bin + textures in a folder with spaces and upper-case extension resolve '+JSON.stringify(t));
  await p.screenshot({path:path.join(tmp,'textures.png')});

  // ---- 2. collision from real geometry ----
  await p.reload();await p.waitForFunction(()=>window.n0&&window.__studio);await p.waitForTimeout(1200);
  await p.evaluate(()=>{for(const t of document.querySelectorAll('button,a'))if(/Skip, go to the editor/.test(t.textContent))t.click();});await p.waitForTimeout(500);
  await p.setInputFiles('#file',hall);await p.waitForTimeout(2500);
  const setHall=sc=>p.evaluate(s=>{const o=window.__studio.S.objs.find(x=>x.name==='hall');o.holder.scale.setScalar(s);o.holder.position.set(0,0,0);o.holder.rotation.set(0,0,0);o.holder.updateMatrixWorld(true);return o.meta.collide;},sc);
  ok(await setHall(1)==='mesh','imported model collides with its real geometry by default');
  const walkTo=async(start,key,cond,ms=25000)=>{
    await p.evaluate(s=>{window.n0.walk.exit&&window.n0.walk.on&&window.n0.walk.exit();window.n0.walk.enter({pos:s,yaw:0,noJump:true});},start);
    await p.keyboard.down(key);const t0=Date.now();let pos;
    while(Date.now()-t0<ms){pos=await p.evaluate(()=>{const q=window.n0.walk.pos;return {x:q.x,y:q.y,z:q.z};});if(cond(pos))break;await p.waitForTimeout(250);}
    await p.keyboard.up(key);await p.waitForTimeout(150);return await p.evaluate(()=>{const q=window.n0.walk.pos;return {x:q.x,y:q.y,z:q.z};});
  };
  // outside the south wall, lined up with the door (door is x -1..1, z = +5): W takes you through it and inside
  let r=await walkTo([0,0,8],'KeyW',q=>q.z<1);
  ok(r.z<1&&Math.abs(r.x)<1.2,'walks in through the door and into the hall (z='+r.z.toFixed(2)+', x='+r.x.toFixed(2)+')');
  ok(Math.abs(r.y-.04)<.04,'stays on the real floor (y='+r.y.toFixed(2)+', the slab top is 0.04)');
  // keep going: the north wall (z = -5) is real and stops you
  r=await walkTo([0,0,2],'KeyW',q=>q.z<-4.2,9000);
  ok(r.z<-3.5&&r.z>-5.05,'the far wall stops you inside it (z='+r.z.toFixed(2)+')');
  // inside, walk east and west: a free room, no invisible box in the middle
  r=await walkTo([0,0,0],'KeyD',q=>q.x>4.5,12000);
  ok(r.x>4.5,'walks freely across the inside of the hall (x='+r.x.toFixed(2)+')');
  // beside the door: the wall is solid
  r=await walkTo([4,0,8],'KeyW',q=>q.z<4,6000);
  ok(r.z>5.2,'a solid wall beside the door blocks you (z='+r.z.toFixed(2)+')');
  // the same at 2x scale and turned 90 degrees: the collider follows scale and rotation
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='hall');o.holder.scale.setScalar(2);o.holder.rotation.y=Math.PI/2;o.holder.updateMatrixWorld(true);});
  // turned 90 deg (about +Y): local +Z maps to world +X, so the door is on the +X side at x = 10, z -2..2
  r=await walkTo([16,0,0],'KeyA',q=>q.x<1,25000);
  ok(r.x<4,'scaled 2x and turned 90 degrees, the door is where the model puts it, and you walk in (x='+r.x.toFixed(2)+')');
  r=await walkTo([16,0,6],'KeyA',q=>q.x<8,6000);
  ok(r.x>10.2,'and the wall beside that door is still solid (x='+r.x.toFixed(2)+')');
  // debug view
  const dbg=await p.evaluate(()=>{window.n0.walk.showColliders(true);let n=0,v=0;window.__studio.scene.traverse(o=>{if(o.userData&&o.userData.debugCollider){n++;v+=o.geometry.attributes.position.count;}});return {on:window.n0.walk.debug,n,v};});
  ok(dbg.on&&dbg.n>=1&&dbg.v>100,'debug view draws the collision triangles ('+dbg.n+' layer, '+dbg.v+' line points)');
  await p.screenshot({path:path.join(tmp,'debug.png')});
  await p.evaluate(()=>window.n0.walk.showColliders(false));
  ok(await p.evaluate(()=>{let n=0;window.__studio.scene.traverse(o=>{if(o.userData&&o.userData.debugCollider)n++;});return n===0;}),'and removes them when turned off');
  if(await p.evaluate(()=>window.n0.walk.on))await p.evaluate(()=>window.n0.walk.exit());

  // ---- 3. a car ----
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='hall');o.holder.rotation.set(0,0,0);o.holder.scale.setScalar(2);o.holder.updateMatrixWorld(true);});
  await p.setInputFiles('#file',car);await p.waitForTimeout(2500);
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');window.__selectObj&&0;});
  const carId=await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').id);
  await p.evaluate(id=>{window.__sheet&&window.__sheet.setIdx&&0;},carId);
  // mark as car through the inspector UI
  await p.evaluate(()=>{window.__setTab&&window.__setTab('scene');});
  await p.evaluate(id=>window.__studio.selectObj?window.__studio.selectObj(id):0,carId);
  const clicked=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Car'&&x.closest('section,div'));if(b){b.click();return true;}return false;});
  ok(clicked,'the inspector has a Role > Car button for an imported model');
  await p.waitForTimeout(400);
  let cinfo=await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car'),v=o.meta.vehicle;return v?{wheels:v.wheels.length,front:v.wheels.filter(w=>w.front).length,len:+v.len.toFixed(2),wid:+v.wid.toFixed(2),how:v.how,speed:v.speed,rx:v.wheels.map(w=>+w.rl.toFixed(2))}:null;});
  ok(cinfo&&cinfo.wheels===4&&cinfo.front===2,'4 wheels found by name, 2 of them front '+JSON.stringify(cinfo));
  ok(cinfo&&Math.abs(cinfo.len-4.2*(await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').holder.scale.z)))<.2,'length is fitted from the model, in metres');
  // front wheels are at the -Z end after conversion (that is the way mechanics.js drives)
  const fz=await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');o.holder.updateMatrixWorld(true);return o.meta.vehicle.wheels.map(w=>({f:w.front,z:w.pv.position.z}));});
  ok(fz.filter(w=>w.f).every(w=>w.z<0)&&fz.filter(w=>!w.f).every(w=>w.z>0),'front wheels at -Z, rear at +Z '+JSON.stringify(fz.map(w=>+w.z.toFixed(2))));
  // park it outside the south wall, lined up with the door, facing the hall
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');o.holder.scale.setScalar(1);o.holder.updateMatrixWorld(true);}); // real size: 4.2 m; the fit is redone when you get in
  const place=(x,z,ry=0)=>p.evaluate(([x,z,ry])=>{const o=window.__studio.S.objs.find(x=>x.name==='car');o.holder.position.set(x,0,z);o.holder.rotation.set(0,ry,0);o.holder.updateMatrixWorld(true);window.__studio.S.start=[x+3,0,z];},[x,z,ry]);
  await place(0,17);
  await p.evaluate(()=>window.__playWorld());await p.waitForFunction(()=>window.n0.walk.on,null,{timeout:60000});await p.waitForTimeout(800);
  const near=await p.evaluate(()=>!!window.__studio.MECH().near);
  ok(near,'walking up to the car offers Drive');
  await p.keyboard.press('KeyE');await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!!window.__studio.MECH().driving),'E gets in');
  ok(await p.evaluate(()=>{const b=window.__studio.MECH().btnDrive;return !b.hidden&&/Get out/.test(b.textContent);}),'a Get out button is on screen while driving');
  const z0=await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').holder.position.z);
  await p.keyboard.down('KeyW');
  let z1=z0,t0=Date.now();while(Date.now()-t0<30000){z1=await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').holder.position.z);if(z1<-6)break;await p.waitForTimeout(300);}
  await p.keyboard.up('KeyW');
  const st=await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car'),v=o.meta.vehicle;return {x:o.holder.position.x,z:o.holder.position.z,spin:v.wheels.map(w=>w.w.rotation.x)};});
  ok(z1<z0-10,'drives forward (-Z) through the hall door (z '+z0.toFixed(1)+' -> '+st.z.toFixed(1)+')');
  ok(st.z>-10.1&&st.z<-6,'and the far wall of the hall stops the car (z='+st.z.toFixed(2)+')');
  ok(st.spin.every(a=>Math.abs(a)>.5),'wheels roll '+st.spin.map(a=>a.toFixed(1)));
  await p.keyboard.down('KeyA');await p.waitForTimeout(500);
  const steer=await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').meta.vehicle.wheels.filter(w=>w.front).map(w=>w.pv.rotation.y));
  await p.keyboard.up('KeyA');
  ok(steer.every(a=>Math.abs(a)>.1),'front wheels steer '+steer.map(a=>a.toFixed(2)));
  await p.keyboard.down('Space');await p.waitForTimeout(1500);await p.keyboard.up('Space');
  await p.keyboard.press('KeyE');await p.waitForTimeout(600);
  const out=await p.evaluate(()=>{const M=window.__studio.MECH(),o=window.__studio.S.objs.find(x=>x.name==='car'),q=window.n0.walk.pos,pl=window.n0.walk.player;return {driving:!!M.driving,vis:pl.holder.visible,d:Math.hypot(q.x-o.holder.position.x,q.z-o.holder.position.z),y:q.y};});
  ok(!out.driving&&out.vis&&out.d>.8&&out.d<4.5,'E gets out beside the car and the character is back '+JSON.stringify(out));
  // the walk is still real: walk away
  await p.keyboard.down('KeyW');await p.waitForTimeout(1200);await p.keyboard.up('KeyW');
  ok(await p.evaluate(()=>window.n0.walk.on),'still walking after getting out');
  await p.screenshot({path:path.join(tmp,'car.png')});
  await p.evaluate(()=>window.n0.walk.exit());
  // flip front, then undo
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');window.__studio.CAR().apply(o,{...o.meta.car,turn:2});});
  const fl=()=>p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');return o.meta.vehicle.wheels.filter(w=>w.front).map(w=>w.w.children[0].name).sort();});
  ok(JSON.stringify(await fl())==='["wheel_rl","wheel_rr"]','Flip front: the other end of the model becomes the front '+JSON.stringify(await fl()));
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');const j=JSON.parse(JSON.stringify(o.meta.car));window.__studio.CAR().apply(o,j);});
  ok((await fl()).length===2&&await p.evaluate(()=>window.__studio.S.objs.find(x=>x.name==='car').meta.vehicle.wheels.length)===4,'the saved setup (plain JSON) rebuilds the same 4 wheels');
  await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');window.__studio.CAR().remove(o);});
  const back=await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.name==='car');let w=0;o.root.traverse(n=>{if(/^wheel_/.test(n.name))w++;});return {w,veh:!!o.meta.vehicle,pivots:o.holder.children.length};});
  ok(back.w===4&&!back.veh&&back.pivots===1,'back to Prop: wheels return to the model, no vehicle '+JSON.stringify(back));
  // ---- 4. physics: a ball dropped inside the fixed hall lands on its floor, not on a box or hull that fills the room ----
  await p.evaluate(()=>{const S=window.__studio.S;S.objs.filter(o=>o.name==='car').forEach(o=>{o.vis=false;o.holder.visible=false;});const h=S.objs.find(o=>o.name==='hall');h.holder.scale.setScalar(2);h.holder.position.set(0,0,0);h.holder.rotation.set(0,0,0);h.holder.updateMatrixWorld(true);h.meta.phys={type:'static'};
    const ball=window.__studio.addPrimitive('Sphere');ball.name='Ball';ball.holder.scale.setScalar(.3);ball.holder.position.set(0,5,0);ball.holder.updateMatrixWorld(true);ball.meta.phys={type:'dynamic',shape:'sphere',mass:5,bounce:.1};});
  await p.evaluate(()=>window.n0.sim.drop());await p.waitForTimeout(6000);
  const by=await p.evaluate(()=>window.__studio.S.objs.find(o=>o.name==='Ball').holder.position.y);
  ok(by<1.5,'a ball dropped inside the fixed hall falls to its floor (y='+by.toFixed(2)+'; a box or hull would hold it near the roof at 8)');
  await p.evaluate(()=>window.n0.sim.reset());
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200));
  console.log('shots in',tmp);
  await b.close();process.exit(fail?1:0);
})();
