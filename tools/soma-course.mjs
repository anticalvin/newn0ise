// Source for the editable facility. All fixtures use stock Blank prefabs.
export function course() {
  const commands = [];
  const place = (prefab, position, parameters = {}, tags = [], yaw = 0) =>
    commands.push({ cmd: 'entity.create', prefab, position, parameters, tags, rotation: [0, yaw, 0] });
  const ink = '#243748', ice = '#b8ced4', orange = '#f06b31', teal = '#198f92';
  const block = (x,y,z,w,h,d,color) => place('build.block',[x,y,z],{size:[w,h,d],color});
  place('spawn.player',[0,.35,2],{},['soma-03'],Math.PI);
  place('build.platform',[0,0,0],{size:[9,.3,8],travel:[3,0,0],period:6},['soma-deck']);
  place('actor.dummy',[-2,.35,-1],{},['soma-light']);
  place('actor.dummy',[2,.35,-1],{},['soma-heavy']);
  // Split stair and slope lanes meet at the same elevated landing.
  for(let i=0;i<10;i++) block(-3,0,-7.3-i*.6,4,.2*(i+1),.6,i%2?ice:teal);
  place('build.ramp',[3,0,-10],{size:[4,2,6],color:teal});
  block(0,0,-15,12,2,4,ink);
  for(const x of [-5.8,5.8]) block(x,2,-15,.4,.12,4,orange);
  for(const x of [-10,-13,-16]) block(x,0,0,1.4,1+(x+10)*-.15,7,teal);
  for(let i=0;i<6;i++) place('prop.crate',[10+i%3,Math.floor(i/3)*1.05,-2]);
  for(let i=0;i<5;i++) place('build.cylinder',[12+i%2*2,0,2+i*2.4],{size:[.65,1.7,.65],color:orange});
  for(let i=0;i<4;i++) block(-3+i*2,0,10+i*2,1.8,.45+i*.45,1.7,teal);
  for(const s of [-1,1]) {
    block(20*s,0,0,.5,1.1,40,ink);
    block(0,0,20*s,40,1.1,.5,ink);
    for(const x of [-16,-8,0,8,16]) {
      block(x,0,19.6*s,.55,4,.55,ink);
      block(x,4,19.6*s,.55,.5,.55,orange);
    }
  }
  return commands;
}
