// After Hours: driving feel, seats, elevator, race lap and phone state, all through Core commands in headless Chrome.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app,W=a.water;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const put=(P,x,y,z,yaw)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.yaw=yaw;P.vel.set(0,0,0);a.phys.teleport(P)};const mk=(prefab,x,y,z,ry=0,parameters={})=>ex({cmd:'entity.create',prefab,id:undefined,position:[x,y,z],rotationDeg:[0,ry,0],parameters});";

t('afterhours: the coupe shifts through the gears on a full-throttle run, brakes, handbrakes, and grips less in the wet','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',80,0,0,180);mk('vehicle.car',0,0,0);ex({cmd:'level.play'});await wait(400);const car=a.lv.rt.cars[0];step(100);
const run=()=>{car.reset(0,0,-122,0);car.body.setLinvel({x:0,y:0,z:0},true);car.driven=true;car.input.hb=0;step(40)};
run();car.input.thr=1;const seen=[];let g0=1;for(let i=0;i<520;i++){step(1);if(car.gear!==g0){seen.push([car.gear,+car.speed.toFixed(1)]);g0=car.gear}}
if(seen.length<2)return 'should reach 3rd gear within 9 s, saw '+JSON.stringify(seen);if(seen[0][1]>16||seen[0][1]<9)return 'first gear should end between 9 and 16 m/s, ended at '+seen[0][1];
if(car.speed<24)return 'speed after 12 s too low '+car.speed;
const stop=()=>{car.input.thr=0;car.input.brk=1;let n=0;while(car.speed>1&&n<900){step(1);n++}return n};
const to22=()=>{run();car.input.brk=0;car.input.thr=1;while(car.speed<22)step(1)};
a.weather.rain=0;a.weather.target=0;a.weather.wet=0;to22();const dry=stop();if(dry>=900)return 'did not brake to a stop';
// wet: the same braking from the same speed takes longer
a.weather.target=1;a.weather.rain=1;a.weather.wet=1;to22();a.weather.wet=1;const wet=stop();
if(!(wet>dry))return 'braking in the wet ('+wet+') should take longer than dry ('+dry+')';
// handbrake: tail steps out, yaw rate appears
a.weather.wet=0;a.weather.target=0;run();car.input.brk=0;car.input.thr=1;while(car.speed<18)step(1);car.input.thr=0.4;car.input.str=1;car.input.hb=1;step(40);const slipA=car.slip;if(!(slipA>0.08))return 'handbrake turn should slide, slip='+slipA;
return true}`);
