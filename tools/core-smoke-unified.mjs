export const tests = [];
const test = (name, body, start = 'island') => tests.push(['unified: ' + name, '/core.html?start=' + start, body]);
const city = `
  const a = n0.app, exec = cmd => n0.exec(cmd), assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const r = exec({cmd:'biome.build', biome:'city', seed:7});
  assert(r.ok, r.msg);
  a.hold = true;
  const step = count => { for (let i = 0; i < count; i++) a.fixedStep({}, false); };
  await new Promise(r => setTimeout(r,120));
  step(20);
  const rt = a.lv.rt, P = a.player;
`;

test('generated City carries low, aims with both hands and preserves the pistol across perspectives', `async () => {
  ${city}
  a.guns.give('pistol');
  assert(!P.aim, 'equipping raised the weapon');
  a.aimv.setHandedness('right');
  a.cam.target.set(P.pos.x,P.pos.y+1.5,P.pos.z);
  a.rig.setView(0,.12,5);
  a.rig.snap();
  const v = () => new n0.mods.THREE.Vector3();
  const update = () => {
    a.aimv.update(1/60);
    a.rig.update(1/60,{explore:true,player:P.pos,vel:P.vel,speed:0,lock:null,combat:false,dodge:false});
    P.render(1,1/60);
  };
  const pose = count => { for (let i=0;i<count;i++) { step(1); update(); } };
  pose(45);
  const wrist = P.character.limb('handR',v());
  assert(wrist.y-P.pos.y < 1.15, 'relaxed hand is too high ' + wrist.y);
  const side = a.rig.shoulderOffset;
  a.aimv.press(true);
  pose(55);
  const right = P.character.limb('handR',v()), left = P.character.limb('handL',v());
  assert(P.aim && right.y-P.pos.y>1.2 && left.y-P.pos.y>1.2, 'aim did not raise both hands');
  assert(left.distanceTo(right)<.2, 'support hand missed the pistol: '+left.distanceTo(right));
  const solution = a.aimv.solve(220,true);
  const muzzle = P.character.muzzleWorld(v());
  assert(muzzle.sub(right).normalize().dot(solution.d)>.85, 'weapon axis diverged from its aim ray');
  assert(side>.12 && a.rig.shoulderOffset>side, 'carry and aim did not use right shoulder');
  const screen = v().set(P.pos.x,P.pos.y+1.2,P.pos.z).project(a.camera);
  assert(Math.abs(screen.x)<.72,'shoulder framing crops the character on a narrow screen: '+screen.x);
  const swap = exec({cmd:'view.shoulder',swap:true});
  pose(50);
  assert(swap.shoulder==='left' && a.rig.shoulderOffset<-.22, 'shoulder did not move left');
  a.aimv.setHandedness('left');
  assert(P.character.gun.parent===P.character.armL.end, 'weapon did not mirror to the left hand');
  a.aimv.press(false);
  const mag = a.guns.inv.pistol.mag;
  await a.shooter.enter({});
  assert(a.shooter.wid==='pistol', 'first person lost the pistol');
  a.shooter.exit();
  assert(a.guns.cur==='pistol' && a.guns.inv.pistol.mag===mag, 'returning to third person changed inventory');
  a.aimv.setHandedness('right');
  return true;
}`);

test('city contact knocks a person down once and a save in Play keeps the authored prop and the HUD', `async () => {
  ${city}
  const near = (list, at) => list.sort((x,y) => at(x).distanceTo(P.pos)-at(y).distanceTo(P.pos))[0];
  const ped = near(rt.actors.filter(actor => actor.social?.role==='civilian'), x => x.pos);
  const car = near(rt.cars.filter(car => car.profile==='compact'), x => x.pos);
  const prop = near([...a.dyn.live.values()].filter(p => p.b.material==='plastic'), x => x.pivot.position)?.b;
  assert(ped && car && prop,'missing a central district participant');
  const position = (x,y,z) => ({x,y,z});
  // Place the actual live city participants in a clear, deterministic lane.
  ped.social.update = () => {};
  ped.intent.mx = ped.intent.mz = 0;
  const ground = a.terrain.hAt(-5,-7);
  // Only people near the player have full physics, so the player watches from the pavement.
  P.pos.set(3,a.terrain.hAt(3,-9)+.2,-9); P.prev.copy(P.pos); a.phys.teleport(P);
  ped.pos.set(-5,ground+.13,-7);
  ped.prev.copy(ped.pos);
  a.phys.teleport(ped);
  step(30);
  ped.pos.set(-5,ground+.13,-7); ped.prev.copy(ped.pos); a.phys.teleport(ped);
  car.reset(-5,ground+.11,-3.5,Math.PI);
  car.body.setLinvel(position(0,0,-21),true);
  a.phys.refreshQueries();
  let fall = false, contacts = 0, arms = false, recovered = false;
  const off = a.phys.impacts.on(({a,b}) => {
    const objects = [a.userData,b.userData];
    if (objects.some(o=>o?.actor===ped) && objects.some(o=>o?.car===car)) contacts++;
  });
  for (let i=0;i<250;i++) {
    step(1);
    if (ped.fall) { fall = true; arms ||= !!ped.fall.rig.parts.forearmR; }
    if (fall && ped.state==='getup') recovered = true;
  }
  off();
  assert(contacts>0, 'car never contacted pedestrian');
  assert(fall && arms && recovered, 'missing physical fall, arms or get-up '+JSON.stringify({fall,arms,recovered,state:ped.state,react:ped.cm.last.react}));
  assert(ped.cm.events.filter(e=>e.type==='react'&&e.source==='vehicle').length===1,'duplicate vehicle reaction');
  assert(!ped.fall,'pedestrian still has a SOMA rig after recovery');
  ped.pos.set(5,ground+.13,-7);
  ped.prev.copy(ped.pos);
  a.phys.teleport(ped);
  prop.body.setTranslation(position(-5,ground+.64,-4),true);
  prop.body.setLinvel(position(0,0,0),true);
  car.reset(-5,ground+.11,-.1,Math.PI);
  car.body.setLinvel(position(0,0,-15),true);
  a.phys.refreshQueries();
  step(75);
  const t = prop.body.translation();
  assert(Math.hypot(t.x+5,t.z+4)>.35,'car did not displace bin');
  const config = exec({cmd:'hud.configure',config:{scale:.9,widgets:{minimap:{visible:false}}}});
  assert(config.ok,'HUD config rejected');
  const doc = await n0.core.serialize(), rec = doc.entities.find(e=>e.id===prop.entityId);
  assert(rec?.components.collider.material==='plastic','material was lost on save');
  await n0.core.load(doc);
  const saved = a.dyn.live.get(rec.id)?.b?.body?.translation();
  // A save made during Play keeps the scene as it was authored: playing never rewrites a level.
  const home = rec.transform.position;
  assert(saved && Math.hypot(saved.x-home[0],saved.z-home[2])<.04 && Math.hypot(t.x-home[0],t.z-home[2])>1,'saving in Play changed the authored bin');
  assert(exec({cmd:'hud.state'}).config.widgets.minimap.visible===false,'HUD config reset');
  const handlers = a.phys.impacts.listeners.size, settled = a.dyn.count + 1;
  for (let cycle=0;cycle<2;cycle++) {
    exec({cmd:'level.stop'});
    assert(a.phys.falls.size===0,'stopping Play left a SOMA rig');
    assert(a.phys.world.bodies.len()===settled,'stopping Play left bodies: '+a.phys.world.bodies.len()+' expected '+settled);
    assert(a.phys.impacts.listeners.size<=handlers,'stopping Play left a breakable subscription');
    exec({cmd:'level.play'});
    step(20);
    assert(a.phys.impacts.listeners.size===handlers,'starting Play added a duplicate subscription');
  }
  return true;
}`);

test('proving-ground: production proving ground carries a walking actor on its moving platform', `async () => {
  const a = n0.app;
  const wait = () => new Promise(resolve => setTimeout(resolve, 35));
  for (let i=0;i<100&&!a.lv.rt?.platforms.length;i++) await wait();
  a.hold = true;
  const platform = a.lv.rt?.platforms[0], P = a.player;
  if (!platform) return 'moving platform is missing';
  const t = platform.body.translation();
  P.respawn(t.x,t.z,0,t.y+.16);
  a.phys.refreshQueries();
  for(let i=0;i<110;i++) a.fixedStep({},false);
  const current=platform.body.translation();
  return current.x-t.x>1 && P.pos.x-t.x>1 && Math.abs(P.pos.x-current.x)<1.5
    || 'rider did not follow: '+JSON.stringify({from:t,platform:current,rider:P.pos});
}`, 'proving');

test('First Light uses the same configurable gameplay widgets', `async () => {
  const game = n0.app.firstLight.game;
  if (!game?.gameplayHud) return 'First Light did not mount shared widgets';
  const c = n0.exec({cmd:'hud.configure',config:{scale:.85,widgets:{minimap:{visible:false},vehicle:{corner:'top-right'}}}});
  if (!c.ok || !game.$('.fl-mapwrap').classList.contains('fl-widget-off')) return 'minimap visibility was not applied';
  const vehicle = game.$('.fl-vehicle');
  return vehicle.style.top.includes('safe-area') && vehicle.style.zoom==='0.85' || 'vehicle placement was not applied';
}`, 'first-light');
