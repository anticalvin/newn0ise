// Original gesture interpreter: hold a full vertical deflection to load, cross
// centre rapidly to pop, or scoop sideways for a combined flip. A neutral return alone
// cancels instead of jumping. Inputs are standard Gamepad API axes, y down.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function analogAxis(v,dead=.14){
  return Math.abs(v)<=dead?0:Math.sign(v)*clamp((Math.abs(v)-dead)/(1-dead),0,1);
}
export function createSkateStick(){
  let mode='idle',wait=0,scoop=0;
  function reset(requireNeutral=true){mode=requireNeutral?'lock':'idle';wait=0;scoop=0}
  function update(x,y,dt,ground=true){
    x=clamp(x||0,-1,1);y=clamp(y||0,-1,1);dt=clamp(dt||0,0,.1);
    const r=Math.hypot(x,y),out={jump:false,cancel:false,flip:false,dir:'none',manual:false};
    if(!ground){
      out.cancel=mode==='load';reset();return out;
    }
    if(mode==='lock'){if(r<.24)mode='idle';return out}
    if(mode==='idle'){
      if(y>.72&&Math.abs(x)<.42){mode='load';wait=0;scoop=0;out.jump=true;return out}
      out.manual=Math.abs(y)>.3&&Math.abs(y)<.68&&Math.abs(x)<.36;
      return out;
    }
    // Tail load can roll through the lower side of the stick before
    // crossing centre. Remember that path rather than treating every diagonal as a flip.
    if(Math.abs(x)>.55&&y>.32)scoop=Math.sign(x);
    if(y>.48&&Math.abs(x)<.68){wait=0;out.jump=true;return out}
    wait+=dt;
    const opposite=y<-.55,side=Math.abs(x)>.72&&Math.abs(y)<.42;
    if(opposite||side){
      if(side){out.flip=true;out.dir=x<0?'down':'up'}
      else if(scoop){out.flip=true;out.dir=scoop<0?'down':'up'}
      else if(Math.abs(x)>.32){out.flip=true;out.dir=x<0?'left':'right'}
      reset();return out;
    }
    if(wait>.17){out.cancel=true;reset(r>=.24);return out}
    out.jump=true;return out;
  }
  return {update,reset};
}
