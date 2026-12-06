// Vehicle lab: driving dynamics (acceleration, ABS braking, cornering, handbrake drift, rest stability) and the lab's spawn / switch / reset controls, in headless Chrome.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;for(let i=0;i<120&&!(a.vlab&&a.vlab.cars.length);i++)await wait(200);const L=a.vlab;if(!L.cars.length)return 'lab did not start';a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const car=L.cur;const C=L.ctl={thr:0,str:0,brk:0,hb:0};const fresh=()=>{Object.assign(C,{thr:0,str:0,brk:0,hb:0});car.reset(80,0,-110,0);step(40)};const upto=(v,max=1800)=>{for(let k=0;k<max&&car.speed<v;k++){C.thr=1;step(1)}};";

t('vehicles: the lab opens with a drivable car, and spawn, switch, reset and remove work','/core.html?start=vehicles',`async()=>{${H}
if(a.driving!==car||!car.driven)return 'the first car should be driven';step(90);if(car.onGround<4)return 'wheels should be on the ground, '+car.onGround;
const n0c=L.cars.length;const b=L.spawn('compact');const c=L.spawn('utility');if(L.cars.length!==n0c+2)return 'spawn should add cars';L.drive(b);if(a.driving!==b||car.driven)return 'drive() should hand over control';
step(90);for(const k of L.cars)if(k.onGround<4)return k.labName+' not on its wheels';
b.body.setTranslation({x:b.cp.x,y:3,z:b.cp.z},true);L.resetCar(b);step(5);if(Math.hypot(b.cp.x-b.labSpawn.x,b.cp.z-b.labSpawn.z)>1)return 'resetCar should put it back at its spawn';
L.remove(c);if(L.cars.includes(c)||a.lv.rt.cars.includes(c))return 'remove should drop the car';L.cycle(1);if(!a.driving)return 'cycle should keep a driven car';return true}`);

t('vehicles: 0 to 100 km/h in a sane time, ABS stop without wheel lock, load moves forward under braking','/core.html?start=vehicles',`async()=>{${H}
fresh();let n=0;C.thr=1;while(car.speed<27.8&&n<1500){step(1);n++}const t100=n/60;if(t100<4||t100>9.5)return '0-100 should take 4 to 9.5 s, took '+t100.toFixed(2);
upto(27.8);C.thr=0;C.brk=1;let minK=0,fz0=car.wheelState[0].fz,fzB=0,s=0;const d0=car.cp.z;while(car.speed>1&&s<600){step(1);s++;if(car.speed>8){for(const w of car.wheelState)minK=Math.min(minK,w.kappa);fzB=Math.max(fzB,car.wheelState[0].fz)}}
const dist=car.cp.z-d0;if(s>=600)return 'did not stop';if(dist>55)return 'stopping distance from 100 km/h too long: '+dist.toFixed(1)+' m';if(minK<-0.45)return 'wheels locked under braking (slip '+minK.toFixed(2)+'), ABS should hold them near peak';
if(!(fzB>fz0*1.25))return 'weight should transfer to the front axle under braking '+fz0+' -> '+fzB;return true}`);

t('vehicles: a car at rest is still, a steady turn holds its line, the handbrake slides the tail and the car recovers, a flick at speed does not roll it','/core.html?start=vehicles',`async()=>{${H}
fresh();step(120);const p0=car.body.translation();step(120);const p1=car.body.translation();if(Math.hypot(p1.x-p0.x,p1.z-p0.z)>0.05||Math.abs(p1.y-p0.y)>0.01)return 'car at rest should not creep or bounce';
fresh();upto(15);for(let k=0;k<180;k++){C.thr=car.speed<15?0.6:0.15;C.str=0.5;step(1)}const yaw=car.body.angvel().y;if(!(yaw>0.15&&yaw<1.2))return 'steady left turn yaw rate odd '+yaw;if(car.upDot<0.97)return 'should not lean over in a gentle turn';
fresh();upto(24);C.thr=0.6;C.str=0.8;C.hb=1;let maxSlip=0;for(let k=0;k<90;k++){step(1);maxSlip=Math.max(maxSlip,car.slip)}if(maxSlip<0.4)return 'handbrake should break the tail loose, slip '+maxSlip.toFixed(2);
C.hb=0;C.str=0;C.thr=0.5;step(240);if(car.slip>0.1&&car.speed>3)return 'car should straighten out after the slide, slip '+car.slip.toFixed(2);if(car.upDot<0.9)return 'handbrake drift should not roll the car';
fresh();upto(33);C.thr=0;C.str=1;step(60);C.str=-1;step(60);if(car.upDot<0.8)return 'a left-right flick at 120 km/h should not roll a coupe, upDot '+car.upDot.toFixed(2);return true}`);

const H2=H+"const vel=(c,v,yaw)=>c.body.setLinvel({x:Math.sin(yaw)*v,y:0,z:Math.cos(yaw)*v},true);const B=L.spawn('compact',{x:60,z:0,yaw:0});const ev=[];a.vcrash.on(r=>ev.push(r));";
t('vehicles: a hard T-bone rolls the struck car, it settles without jitter, crash events carry impact point and force; a light one does not roll it','/core.html?start=vehicles',`async()=>{${H2}
const tb=v=>{C.thr=0;B.reset(70,0,0,Math.PI/2);car.reset(70,0,-45,0);step(40);ev.length=0;vel(car,v,0);C.thr=0.3;let m=1;for(let k=0;k<200;k++){step(1);m=Math.min(m,B.upDot)}return m};
const light=tb(14);if(light<0.7)return 'a 14 m/s tap should not roll the car, upDot '+light.toFixed(2);
const hs=[30,34,38].map(tb);const rolled=hs.filter(x=>x<0.3).length;if(rolled<2)return 'hard T-bones (30, 34, 38 m/s) should roll the struck car at least twice, min upDot '+hs.map(x=>x.toFixed(2));const hard=tb(34);
if(!ev.length)return 'no crash events';const big=ev.filter(e=>e.other).sort((x,y)=>y.dv-x.dv)[0];if(!big||big.dv<8)return 'car-to-car event should report a delta-v over 8 m/s, got '+(big&&big.dv);if(Math.abs(big.point.y)>1.2||Math.abs(big.point.x)>1.2)return 'impact point should be on the car, got '+big.point.toArray();
C.thr=0;C.brk=1;step(600);const v=B.body.linvel(),av=B.body.angvel();if(Math.hypot(v.x,v.y,v.z)>0.4||Math.hypot(av.x,av.y,av.z)>0.4)return 'wrecks should settle, still moving '+Math.hypot(v.x,v.y,v.z).toFixed(2);if(![B.cp.x,B.cp.y,B.cp.z].every(Number.isFinite))return 'NaN position';
TUNE0(0);const none=[30,34,38].map(tb);TUNE0(0.35);if(none.filter(x=>x<0.3).length>=rolled)return 'crashRoll 0 should roll less often than the default: '+none.map(x=>x.toFixed(2))+' vs '+hs.map(x=>x.toFixed(2));return true}`.replace('TUNE0(0)','n0.app.vlab.setCrashRoll(0)').replace('TUNE0(0.35)','n0.app.vlab.setCrashRoll(0.35)'));

t('vehicles: head-on at 90 km/h each and a wall at 216 km/h neither tunnel nor explode','/core.html?start=vehicles',`async()=>{${H2}
C.thr=0;car.reset(80,0,-40,0);B.reset(80,0,40,Math.PI);step(40);vel(car,25,0);vel(B,25,Math.PI);let vy=0;for(let k=0;k<240;k++){step(1);vy=Math.max(vy,Math.abs(car.body.linvel().y),Math.abs(B.body.linvel().y))}
if(car.cp.z>B.cp.z)return 'cars passed through each other';if(vy>12)return 'crash launched a car, vy '+vy.toFixed(1);
car.reset(5,0,-10,Math.PI/2);step(40);vel(car,60,Math.PI/2);let tun=false;for(let k=0;k<150;k++){step(1);if(car.cp.x>41)tun=true}if(tun)return 'car tunnelled through the 1.2 m wall at 216 km/h';return true}`);

const H3=H2+"const V3=car.cp.constructor;const rec=(c,pt,dir,dv)=>({car:c,other:null,dv,impulse:dv*c.mass,point:new V3(...pt),dir:new V3(...dir).normalize(),worldPoint:new V3(...pt).applyQuaternion(c.cq).add(c.cp),worldDir:new V3(...dir).normalize().applyQuaternion(c.cq),t:0});const maxDisp=c=>{let m=0;for(const it of c.dmg.def.items)for(let i=0;i<it.disp.length;i++)m=Math.max(m,Math.abs(it.disp[i]));return m};";
t('vehicles: a hit dents the panels where it lands, darkens paint, cracks glass, breaks parts off as rigid bodies that settle, and Repair puts it all back','/core.html?start=vehicles',`async()=>{${H3}
const d=car.dmg;if(!d||!d.def.items.length)return 'the car should have dent meshes';const tris=d.def.tris;if(tris>30000)return 'dent meshes too heavy: '+tris+' triangles';
car.reset(80,0,-110,0);step(60);car.render(1,0);d.hit(rec(car,[0.5,-0.2,2.2],[-0.2,0,-1],14));const m1=maxDisp(car);if(m1<0.08)return 'a 14 m/s nose hit should dent more than 8 cm, got '+m1.toFixed(3);
if(m1>0.56)return 'dent exceeds the cap '+m1;const near=d.def.items.some(it=>{for(let i=0;i<it.dm.length;i++)if(it.dm[i]>0.3)return true;return false});if(!near)return 'paint should darken at the dent';
d.hit(rec(car,[0.9,0.2,0.2],[-1,0,0],24));d.hit(rec(car,[-0.9,0.2,0.3],[1,0,0],24));if(!d.parts.some(p=>p.detached))return 'two 24 m/s side hits should tear a door or mirror off';
step(240);if(!a.vlab.dmg.debris.length)return 'broken parts should exist as debris';for(const x of a.vlab.dmg.debris){const t=x.body.translation();if(!(t.y>-0.5&&t.y<3))return 'debris fell through the world or flew off: y '+t.y;}
for(let k=0;k<400;k++)step(1);for(const x of a.vlab.dmg.debris){const v=x.body.linvel();if(Math.hypot(v.x,v.y,v.z)>1.5)return 'debris should come to rest, still moving '+Math.hypot(v.x,v.y,v.z).toFixed(1)}
const cracked=d.glassCr.some(g=>g.cr.some(v=>v.w>0));d.hit(rec(car,[0,0.35,0.9],[0,-0.3,-1],26));if(!d.glassCr.some(g=>g.cr.some(v=>v.w>1)))return 'a hard hit near the windscreen should shatter it';void cracked;
d.repair();if(maxDisp(car)>0||d.parts.some(p=>p.detached)||a.vlab.dmg.debris.length)return 'repair should restore panels, parts and remove debris';if(d.glassCr.some(g=>g.cr.some(v=>v.w>0)))return 'repair should clear the cracks';return true}`);

t('vehicles: a torn-off wheel and a flat tyre change the handling, bent steering pulls, a hurt engine loses power and smokes, and the car stays controllable','/core.html?start=vehicles',`async()=>{${H3}
const d=car.dmg;const accel=()=>{fresh();let n=0;C.thr=1;while(car.speed<20&&n<1200){step(1);n++}return n/60};const base=accel();
d.repair();car.reset(80,0,-110,0);step(40);car.render(1,0);d.hit(rec(car,[0.9,-0.4,1.4],[-1,0,0],30));if(!car.wheelState.some(s=>s.lost))return 'a 30 m/s hit beside a wheel should tear it off';const lost=car.wheelState.findIndex(s=>s.lost);
fresh();C.thr=0.6;step(200);if(![car.cp.x,car.cp.y,car.cp.z].every(Number.isFinite))return 'NaN with a wheel missing';if(car.upDot<0.3)return 'a car missing a wheel should not instantly flip at low throttle';
d.repair();if(car.wheelState.some(s=>s.lost))return 'repair should refit the wheel';
car.wheelState[0].flat=1;fresh();let yaw=0;C.thr=0.8;for(let k=0;k<180;k++){step(1);yaw+=car.body.angvel().y}car.wheelState[0].flat=0;const flatYaw=yaw;fresh();yaw=0;C.thr=0.8;for(let k=0;k<180;k++){step(1);yaw+=car.body.angvel().y}if(!(Math.abs(flatYaw)>Math.abs(yaw)+0.5))return 'a flat front tyre should pull the car sideways, flat '+flatYaw.toFixed(2)+' vs '+yaw.toFixed(2);
d.repair();d.hit(rec(car,[0.4,0,2.1],[-0.6,0,-1],22));if(!(car.steerBend!==0))return 'a front hit should bend the steering';if(!(car.engineHealth<0.9&&d.smoke>0.2))return 'a front hit should hurt the engine and start smoke';
const hurt=accel();if(!(hurt>base*1.05))return 'a hurt engine should accelerate slower: '+hurt.toFixed(2)+' vs '+base.toFixed(2);d.repair();if(car.steerBend!==0||car.engineHealth!==1)return 'repair should reset steering and engine';return true}`);

// user vehicles: a model with named wheels and parts, the same model with the names stripped, and a single merged lump all become drivable, crashable cars
const H4=H3+"const T=n0.mods.THREE;const mk=(named,lump)=>{const g=new T.Group(),M=(c,o)=>new T.MeshStandardMaterial({color:c,...o});const bx=(w,h,d,x,y,z,nm,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat||M(0x886644));m.position.set(x,y,z);m.name=named?nm:'';g.add(m);return m};bx(4.4,0.6,1.8,0,0.55,0,'Body');bx(1.8,0.5,1.5,-0.3,1.1,0,'Cabin');bx(1.2,0.1,1.5,1.5,0.9,0,'Hood_Front');bx(0.2,0.35,1.8,2.3,0.4,0,'Bumper_F');bx(0.2,0.35,1.8,-2.3,0.4,0,'Bumper_R');bx(0.05,0.4,1.4,0.55,1.1,0,'Windshield',M(0x88aacc,{transparent:true,opacity:0.4}));if(!lump)for(const [x,z,n] of [[1.4,0.9,'FL'],[1.4,-0.9,'FR'],[-1.4,0.9,'RL'],[-1.4,-0.9,'RR']]){const w=new T.Mesh(new T.CylinderGeometry(0.33,0.33,0.24,20).rotateX(Math.PI/2),M(0x111111));w.position.set(x,0.33,z);w.name=named?'Wheel_'+n:'';g.add(w)}g.scale.setScalar(0.5);g.updateMatrixWorld(true);return g};const glb=async g=>{const buf=await new n0.mods.GLTFExporter().parseAsync(g,{binary:true});return new File([buf],'test.glb')};";
t('vehicles: a loaded model gets wheels, body and breakable parts found automatically, drives, and takes damage','/core.html?start=vehicles',`async()=>{${H4}
for(const [label,named,lump,want] of [['named',true,false,'named'],['unnamed',false,false,'shape'],['merged',false,true,'generic']]){
 const c=await L.rig.load(await glb(mk(named,lump)));if(!c)return label+': the model did not load';const R=L.rig.report;if(R.wheels!==want)return label+': wheels should be '+want+', got '+R.wheels;
 if(c.p.L<4.2||c.p.L>4.6)return label+': a model half the size should be rescaled to a car, L='+c.p.L.toFixed(2);if(c.p.wr<0.25||c.p.wr>0.45)return label+': wheel radius odd '+c.p.wr;
 if(named&&!(R.parts.hood===1&&R.parts.bumper===2))return 'named parts not found '+JSON.stringify(R.parts);if(named&&R.glass!==1)return 'windscreen not found';
 if(!lump&&!named&&!(R.parts.bumper>=1))return 'unnamed bumpers should be guessed from size and position '+JSON.stringify(R.parts);
 step(120);if(c.onGround<4)return label+': should rest on four wheels, '+c.onGround;if(L.cur!==c||a.driving!==c)return label+': the new vehicle should be driven';
 const C2=L.ctl;C2.thr=1;C2.hb=0;C2.str=0;c.reset(80,0,-110,0);step(30);const r0=c.wp[0].r;let n=0;while(c.speed<14&&n<900){step(1);n++}if(c.speed<14)return label+': should accelerate, speed '+c.speed.toFixed(1);if(!(c.fwd>10))return label+': should drive forward, fwd '+c.fwd.toFixed(1);if(c.wp[0].r===r0)return label+': wheels should turn';
 C2.thr=0;C2.brk=1;step(240);C2.brk=0;if(c.speed>1.5)return label+': should brake to a stop';
 const d=c.dmg;if(!d)return label+': custom cars should get damage';d.hit(rec(c,[0,0,2.1],[0,0,-1],22));if(!(d.dents>0&&maxDisp(c)>0.03))return label+': a front hit should dent the model';
 if(named){const bp=d.parts.find(p=>p.kind==='bumper'&&p.center.z>0);if(!bp||!(bp.hp<bp.hpMax))return 'the front bumper should take the hit'}
 d.hit(rec(c,[0,0,2.1],[0,0,-1],26));d.hit(rec(c,[0,0.2,2.1],[0,0,-1],26));step(120);if(![c.cp.x,c.cp.y,c.cp.z].every(Number.isFinite))return label+': NaN after hits';d.repair();}
return true}`);
