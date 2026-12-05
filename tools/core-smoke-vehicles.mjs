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
