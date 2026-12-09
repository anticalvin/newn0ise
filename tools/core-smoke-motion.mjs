// Character Motion service (Big Nice Patch, batch 2). Run: node tools/core-smoke.mjs motion:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const P=a.player,M=P.cm;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const put=(x,z)=>{P.pos.set(x,P.groundAt(x,z),z);P.prev.copy(P.pos);P.vel.set(0,0,0);P.yaw=Math.PI;a.phys.teleport(P)};put(0,0);step(30);const g0=P.pos.y;"+
// wall straight ahead (the player faces +z at yaw 0, -z at yaw PI; yaw PI faces -z): a block of height h whose top sits h above the ground, depth d, 0.55 m away
"const blk=async(h,d=1.2,dz=-0.62,w=4)=>{const gy=P.groundAt(0,dz-d/2);const r=n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy,dz-d/2],parameters:{size:[w,h,d]}});if(!r.ok)throw new Error(r.msg);await wait(250);step(8);return r};const dirF={x:0,z:-1};";
t('motion: low vault and a higher ledge are mantled, control comes back, no NaN','/core.html?start=island',`async()=>{${H}
await blk(0.95);let p=M.probeLedge(dirF);if(!p.ok)return 'vault probe: '+JSON.stringify(p);if(p.type!=='vault')return 'type '+p.type+' h '+p.height;
P.state='free';if(!M.tryMantle(dirF))return 'tryMantle refused';if(P.state!=='mantle')return 'state '+P.state;let z0=P.pos.z;step(5);if(!(P.pos.y>g0+0.05))return 'did not rise';for(let i=0;i<60&&P.state==='mantle';i++)step();
if(P.state!=='free')return 'mantle did not end: '+P.state;if(!(P.pos.y>g0+0.8))return 'not on top: '+(P.pos.y-g0);if(!(P.pos.z<z0-0.5))return 'did not move over the ledge '+(P.pos.z-z0);for(const k of ['x','y','z'])if(!isFinite(P.pos[k]))return 'NaN';
step(40);if(Math.abs(P.pos.y-(g0+p.height))>0.15)return 'did not settle on top '+(P.pos.y-g0)+' vs '+p.height;
a.input.mv.x=0;a.input.mv.y=1;step(30);a.input.mv.y=0;if(!(P.speed>0.5))return 'no control after the mantle: '+P.speed;
put(0,3);step(20);await blk(1.55,1.2,3-0.62);const gg=P.pos.y;const p2=M.probeLedge(dirF);if(!p2.ok||p2.type!=='high')return 'high probe '+JSON.stringify(p2);M.cool=0;P.state='free';if(!M.tryMantle(dirF))return 'high refused';for(let i=0;i<120&&P.state==='mantle';i++)step();if(P.state!=='free'||P.pos.y<gg+1.4)return 'high mantle ended wrong: '+P.state+' '+(P.pos.y-gg);return true}`);
t('motion: blocked tops, overhangs and too-high walls are rejected with a reason','/core.html?start=island',`async()=>{${H}
await blk(2.6);let p=M.probeLedge(dirF);if(p.ok||p.reason!=='too_high'&&p.reason!=='no_top'&&p.reason!=='blocked_top')return 'tall wall: '+JSON.stringify(p);
put(0,10);step(20);{const gy=P.groundAt(0,10);n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy,10-0.62-0.6],parameters:{size:[4,1.2,1.2]}});n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy+1.55,10-0.62-0.6],parameters:{size:[4,0.3,1.8]}});await wait(250);step(8);}
p=M.probeLedge(dirF);if(p.ok)return 'overhang accepted: '+JSON.stringify(p);if(p.reason!=='no_headroom'&&p.reason!=='blocked_top'&&p.reason!=='too_high')return 'overhang reason '+p.reason;
put(0,20);step(20);{const gy=P.groundAt(0,20);n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy,20-0.62-0.2],parameters:{size:[4,0.9,0.4]}});n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy,20-0.62-0.6],parameters:{size:[4,3,0.4]}});await wait(250);step(8);}
p=M.probeLedge(dirF);if(p.ok)return 'wall behind the ledge accepted: '+JSON.stringify(p);put(0,30);step(20);p=M.probeLedge(dirF);if(p.ok||p.reason!=='no_wall')return 'open ground: '+JSON.stringify(p);
P.state='free';const st0=P.state;if(M.tryMantle(dirF))return 'mantled open ground';if(P.state!==st0)return 'state changed on reject';return true}`);
t('motion: roll follows the ground, ends without a snap, and a running dodge is a roll','/core.html?start=island',`async()=>{${H}
a.input.mv.run=true;a.input.mv.x=0;a.input.mv.y=1;step(40);const p0=P.pos.clone();if(!P.tryDodge(0,-1)||P.state!=='roll')return 'running dodge was not a roll: '+P.state;let maxY=0,minY=9;for(let i=0;i<30&&P.state==='roll';i++){step();maxY=Math.max(maxY,P.pos.y);minY=Math.min(minY,P.pos.y)}
for(let i=0;i<40&&P.state==='roll';i++)step();if(P.state!=='free')return 'roll did not end';const d=Math.hypot(P.pos.x-p0.x,P.pos.z-p0.z);if(d<2.5||d>7)return 'roll distance '+d;const gr=P.groundAt(P.pos.x,P.pos.z);if(Math.abs(P.pos.y-gr)>0.25)return 'left the ground '+(P.pos.y-gr);
const v1=Math.hypot(P.vel.x,P.vel.z);step(1);const v2=Math.hypot(P.vel.x,P.vel.z);if(Math.abs(v2-v1)>2.2)return 'velocity snapped '+v1+' -> '+v2;if(P.cm.tumble!==0)return 'tumble not reset';
// into a wall: stops at it, does not clip through
await blk(2.6,1.2,-3);put(0,0);P.state='free';P.cm.rollCool=0;P.tryDodge(0,-1);for(let i=0;i<60;i++)step();a.input.mv.run=false;a.input.mv.y=0;if(P.pos.z<-2.75)return 'rolled through a wall: z='+P.pos.z;return true}`);
t('motion: jump is capped under a low ceiling, landing rolls out of a hard fall, same seed gives the same variants','/core.html?start=island',`async()=>{${H}
const open=M.jumpSpeed(7.4);if(Math.abs(open-7.4)>1e-6)return 'open air changed the jump: '+open;
{const gy=P.groundAt(0,0);n0.exec({cmd:'entity.create',prefab:'build.block',position:[0,gy+2.1,0],parameters:{size:[3,0.4,3]}});await wait(250);step(8);}
const low=M.jumpSpeed(7.4);if(!(low<6.5)||!(low>0))return 'low ceiling did not cap the jump: '+low;
const {CharacterMotion}=await import('/src/core/charmotion.js');const A1=new CharacterMotion(P,{seed:7}),A2=new CharacterMotion(P,{seed:7}),A3=new CharacterMotion(P,{seed:8});if(JSON.stringify(A1.v)!==JSON.stringify(A2.v))return 'same seed differs';if(JSON.stringify(A1.v)===JSON.stringify(A3.v))return 'different seeds equal';
put(8,8);step(20);a.input.mv.x=0;a.input.mv.y=1;a.input.mv.run=true;step(10);P.pos.y+=14;P.prev.copy(P.pos);P.onGround=false;P.vel.y=-1;let rolled=false;for(let i=0;i<120;i++){step();if(P.state==='roll'){rolled=true;break}}if(!rolled)return 'no roll after a 14 m drop while moving';for(let i=0;i<90&&P.state==='roll';i++)step();if(P.state!=='free')return 'did not recover '+P.state;a.input.mv.y=0;a.input.mv.run=false;return true}`);
t('motion: a prop that reaches an NPC staggers it once, bounded and directional','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'actor.spawn',kind:'dummy',x:10,z:10});const N=a.combat.actors[a.combat.actors.length-1];N.dummy=true;N.brain=null;step(30);const nm=N.cm;
const r=n0.exec({cmd:'boulder.drop',kind:'crate',x:6,z:10,radius:0.5,height:1.2});if(!r.ok)return 'drop: '+r.msg;const b=a.boulders.items[a.boulders.items.length-1];for(let i=0;i<60;i++)step();
b.body.setTranslation({x:7.2,y:N.pos.y+0.7,z:N.pos.z},true);const ev0=nm.events.length;let n=0;for(let i=0;i<90;i++){b.body.setLinvel({x:4.5,y:0,z:0},true);step();if(i===2)n=nm.events.length;}
const rea=nm.events.filter(e=>e.type==='react');if(rea.length!==1)return 'reacted '+rea.length+' times: '+JSON.stringify(nm.events.map(e=>e.type));const L=nm.last.react;if(!(L.dir[0]>0.7))return 'not directional: '+L.dir;if(L.impulse>nm.P.react.maxImpulse+1e-6)return 'impulse not bounded '+L.impulse;
if(N.state==='free'&&N.stateT<0.01)return 'no stagger state';const ok=[N.pos.x,N.pos.y,N.pos.z].every(isFinite);if(!ok)return 'NaN';
for(let i=0;i<120;i++)step();if(N.state==='down'||N.state==='dead')return 'knocked down by one nudge: '+N.state;return true}`);
t('motion: rigs without the limbs ignore the pose overlay, and the service never throws for a missing collider','/core.html?start=island',`async()=>{${H}
M.loose=1;M.arms=1;M.tumble=1;P.applyMotionPose({body:null},0.016);P.applyMotionPose({body:{rotation:{x:0}},armR:null,armL:undefined},0.016);
const saved=a.phys.ready;a.phys.ready=false;const p=M.probeLedge(dirF);a.phys.ready=saved;if(p.ok)return 'probe without physics said ok';M.reset();return true}`);
