// Granular sand in the real page (desert biome): pouring, heaps the terrain and physics follow, a drivable car with sinkage and ruts, footprints. Same format as core-smoke.mjs.
// The kernel itself (mass conservation, angle of repose, determinism) is tested in pure node: tools/sand-test.mjs.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const sw=a.sandw;if(!sw)return 'no sand world';const built=async()=>{for(let i=0;i<60&&a.phys.hfRev!==a.terrain.rev;i++){a.phys.syncTerrain(false);await wait(80)}};";

t('sand: the desert is built from poured dunes and loose sand covers it','/core.html?start=blank',`async()=>{${H}
const r=a.biomes.create('desert');if(!r.ok)return 'desert failed';await wait(300);if(!sw.ready)return 'sim not ready';
if(sw.sim.volume()<5000)return 'desert should hold thousands of m3 of loose sand, has '+sw.sim.volume().toFixed(0);
let lo=1e9,hi=-1e9;for(let x=-90;x<=90;x+=3)for(let z=-90;z<=90;z+=3)if(sw.isSand(x,z)){const h=a.terrain.hAt(x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);}
if(hi-lo<2)return 'dunes should rise a few metres, range '+(hi-lo).toFixed(2);
if(a.ground.materialAt(30,30)!=='sand'&&!sw.isSand(30,30)&&!sw.isSand(-30,30))return 'surface class sand not reported';return true}`);

t('sand: sand.pour adds exactly the poured volume, it falls into a heap at its angle of repose, terrain and physics follow','/core.html?start=blank',`async()=>{${H}
a.biomes.create('desert');await wait(300);const x=0,z=-26;const v0=sw.sim.volume(),h0=a.terrain.hAt(x,z);
const r=n0.exec({cmd:'sand.pour',at:[x,z],volume:5,rate:5,height:2});if(!r.ok)return 'pour failed '+JSON.stringify(r);
for(let i=0;i<600&&(sw.sources.length||sw.sim.anyActive());i++)sw.update(1/60);
const dv=sw.sim.volume()-v0;if(Math.abs(dv-5)>0.02)return 'poured 5 m3, volume changed by '+dv.toFixed(3);
const top=sw.sim.at(x,z)-h0;if(top<0.6)return 'a 5 m3 heap should stand over 0.6 m, got '+top.toFixed(2);
// slope of the heap flank: no steeper than repose + a cell of slack
let worst=0;for(let a2=0;a2<6.28;a2+=0.4)for(let d=0.4;d<2.2;d+=0.25){const p=sw.sim.at(x+Math.cos(a2)*d,z+Math.sin(a2)*d),q=sw.sim.at(x+Math.cos(a2)*(d+0.25),z+Math.sin(a2)*(d+0.25));worst=Math.max(worst,(p-q)/0.25);}
if(Math.atan(worst)*57.3>38)return 'flank steeper than repose: '+(Math.atan(worst)*57.3).toFixed(1)+' deg';
if(a.terrain.hAt(x,z)<h0+0.3)return 'the 1 m terrain should follow the heap, '+(a.terrain.hAt(x,z)-h0).toFixed(2);
for(let i=0;i<40&&a.phys.hfRev!==a.terrain.rev;i++){a.phys.syncTerrain(false);await wait(80);}
if(a.phys.hfRev!==a.terrain.rev)return 'physics collider should rebuild from the new heap';
const dug=n0.exec({cmd:'sand.dig',at:[x,z],volume:1,radius:0.6});if(!(dug.removed>0.9))return 'dig removed '+dug.removed;return true}`);

t('sand: a car drives on desert sand, sinks a few cm, drags, and leaves ruts with berms','/core.html?start=blank',`async()=>{${H}
a.biomes.create('desert');await wait(300);await built();const car=a.lv&&a.lv.rt&&a.lv.rt.cars[0];if(!car)return 'no car';
const spot=[0,-20];car.reset(spot[0],a.terrain.hAt(spot[0],spot[1])+0.8,spot[1],0);car.input.hb=0;step(150);
const sk=()=>car.wheelState.map(w=>(w.sandSt&&w.sandSt.sink)||0);const rest=sk();
if(!rest.every(s=>s>0.008&&s<0.1))return 'resting tyres should sink 1-10 cm into the sand: '+rest.map(s=>s.toFixed(3));
if(car.onGround<4)return 'wheels should be on the ground '+car.onGround;
car.input.thr=1;let vmax=0,spin=0;const t0=car.cp.z,path=[];for(let i=0;i<420;i++){step(1);if(i%6==0){sw.update(1/60);}vmax=Math.max(vmax,car.speed);const w=car.wheelState[0];if(w.sand)path.push([w.sand.px,w.sand.pz]);}
if(vmax<8)return 'sand must be drivable: top speed in 7 s only '+vmax.toFixed(1)+' m/s';
if(Math.abs(car.cp.z-t0)<15)return 'the car should cover 15 m in 7 s, did '+Math.abs(car.cp.z-t0).toFixed(1);
if(car.upDot<0.8)return 'car should stay upright '+car.upDot.toFixed(2);
// ruts: the surface on the wheel path is lower than the surface 0.9 m beside it, and a berm stands higher than that beside the track
let ok=0,n=0,berm=0;for(let i=20;i<path.length-60;i+=15){const [px,pz]=path[i],on=sw.sim.at(px,pz),off=(sw.sim.at(px-0.95,pz)+sw.sim.at(px+0.95,pz))/2,side=Math.max(sw.sim.at(px-0.42,pz),sw.sim.at(px+0.42,pz));n++;if(off-on>0.008)ok++;if(side>off+0.002)berm++;}
if(ok<n*0.6)return 'only '+ok+'/'+n+' wheel-path samples are rutted';
if(berm<n*0.3)return 'berms beside the ruts are missing: '+berm+'/'+n;
car.input.thr=0;car.input.hb=1;return true}`);

t('sand: a walking character leaves footprints that dent the sand','/core.html?start=blank',`async()=>{${H}
a.biomes.create('desert');await wait(300);await built();const P=a.player;const sp=[-4,-26];P.respawn(sp[0],a.terrain.hAt(sp[0],sp[1]),0);P.pos.z=sp[1];step(30);
const snap=new Float32Array(sw.sim.F);const x0=P.pos.x,z0=P.pos.z;
for(let k=0;k<6;k++){P.footstep(k%2?1:-1,3);P.pos.z+=0.45;}
let deepest=0;const G=sw.sim.G,c=sw.sim.cell;for(let j=Math.floor(sw.sim.ix(z0))-4;j<sw.sim.ix(z0+3.2)+4;j++)for(let i=Math.floor(sw.sim.ix(x0))-6;i<sw.sim.ix(x0)+6;i++)deepest=Math.max(deepest,snap[j*G+i]-sw.sim.F[j*G+i]);
if(!(deepest>0.012))return 'footprints should dent the sand by over 1 cm, deepest '+(deepest*100).toFixed(1)+' cm';
if(deepest>0.1)return 'footprints should be shallow, '+(deepest*100).toFixed(1)+' cm';return true}`);
