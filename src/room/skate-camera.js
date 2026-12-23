// Chase camera in room metres, independent of renderer and gameplay frame rate.
// Exact critically damped response to a target: no oscillation on variable dt.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const TAU=Math.PI*2;
export const wrapAngle=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
export function damp(x,v,target,omega,dt){
  const error=x-target, j=v+omega*error, e=Math.exp(-omega*dt);
  return [target+(error+j*dt)*e,(v-omega*j*dt)*e];
}
const copy=v=>v.slice();
function spring3(v,velocity,target,omega,dt){
  for(let i=0;i<3;i++)[v[i],velocity[i]]=damp(v[i],velocity[i],target[i],omega,dt);
}
const bounds=p=>[clamp(p[0],-2.90,2.90),clamp(p[1],.035,2.54),clamp(p[2],-2.42,1.90)];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function clearEndpoint(p,surface,blocked){
  if(surface)for(const [dx,dz] of [[0,0],[.018,0],[-.018,0],[0,.018],[0,-.018]]){
    const h=surface(p[0]+dx,p[2]+dz,p[1]+.040);
    if(Number.isFinite(h)&&h>p[1]-.034)return false;
  }
  return !blocked?.(p[0],p[2],p[1],.022);
}
// Use a swept boom, not only a floor check at the intended endpoint.
// A clipped boom retracts immediately and extends gently after clearance returns.
export function clearBoom(anchor,desired,surface,blocked){
  desired=bounds(desired);
  // Anticipate a ramp lip rather than abruptly collapsing the boom when
  // it reaches the obstruction. Probe only a modest band above the rider
  // so a floor-level chase camera may still travel beneath the tabletop.
  if(surface){
    let lift=desired[1];
    for(let j=2;j<=12;j++){
      const t=j/12,p=mix(anchor,desired,t);
      const h=surface(p[0],p[2],Math.max(anchor[1],desired[1])+.14);
      if(Number.isFinite(h))lift=Math.max(lift,anchor[1]+(h+.04-anchor[1])/t);
    }
    desired[1]=Math.min(2.54,desired[1]+.24,lift);
  }
  const clear=p=>clearEndpoint(p,surface,blocked);
  const distance=Math.hypot(...desired.map((x,i)=>x-anchor[i]));
  const n=Math.max(8,Math.ceil(distance/.018));
  let t=1;
  for(let i=1;i<=n;i++){
    if(!clear(mix(anchor,desired,i/n))){t=Math.max(0,(i-2)/n);break;}
  }
  // At a wall or tabletop edge, try a short, raised boom first. This is useful
  // even if the unobstructed camera position would be behind the wall.
  if(t<.26){
    const dx=desired[0]-anchor[0],dz=desired[2]-anchor[2];
    for(const side of [.35,-.35,0]){
      const raised=bounds([anchor[0]+dx*.25-dz*side,anchor[1]+.13,anchor[2]+dz*.25+dx*side]);
      if(clear(raised)&&clear(mix(anchor,raised,.5))&&clear(mix(anchor,raised,.25)))return raised;
    }
  }
  return mix(anchor,desired,t);
}
export function createSkateCamera(){
  let ready=false,pos=[0,0,0],look=[0,0,0],pv=[0,0,0],lv=[0,0,0],
    last=[0,0,0],velocity=[0,0,0],h=0,hv=0,fov=60,fv=0;
  return {
    reset(){ready=false;},
    update(dt,{target,heading,speed=0,inAir=false,crouch=0,aspect=1.6,bailing=false,surface,blocked}){
      dt=clamp(Number(dt)||0,0,.1);
      const jump=ready&&Math.hypot(...target.map((x,i)=>x-last[i]))>.58;
      if(jump)ready=false; // resets and teleports cannot drag the camera through the room
      const moving=clamp(Math.abs(speed)/13,0,1);
      if(!ready){h=heading;hv=0;last=copy(target);velocity=[0,0,0];}
      else{
        [h,hv]=damp(h,hv,h+wrapAngle(heading-h),inAir?4.8:8,dt);
        h=wrapAngle(h);
        if(dt>1e-4){
          const a=1-Math.exp(-dt*13);
          for(let i=0;i<3;i++)velocity[i]+=(clamp((target[i]-last[i])/dt,-1.3,1.3)-velocity[i])*a;
        }
      }
      last=copy(target);
      const fx=Math.cos(h),fz=Math.sin(h);
      const portrait=clamp((1.15-aspect)/.65,0,1);
      const back=.235+moving*.085+portrait*.055;
      const side=.065*(1-portrait*.55);
      const up=.135+(inAir?.025:0)+portrait*.04-(bailing?0:.015*crouch);
      const anchor=bounds([target[0],target[1]+.047,target[2]]);
      const wish=[target[0]-fx*back-fz*side,target[1]+up,target[2]-fz*back+fx*side];
      const wantLook=[target[0]+fx*(.035+moving*.045)+velocity[0]*.025,
        target[1]+(bailing?.027:.055)+clamp(velocity[1]*.027,-.018,.020),
        target[2]+fz*(.035+moving*.045)+velocity[2]*.025];
      const wantFov=57+moving*8+portrait*10;
      if(!ready){
        pos=clearBoom(anchor,wish,surface,blocked);look=copy(wantLook);fov=wantFov;
        pv=[0,0,0];lv=[0,0,0];fv=0;ready=true;
      }else{
        const safe=clearBoom(anchor,wish,surface,blocked);
        spring3(pos,pv,safe,inAir?16:20,dt);
        // Anticipate a swept-boom obstruction using the spring target. Only
        // hard-correct if the *lens itself* hits an obstacle: a temporarily
        // occluded ray near a ramp lip must not teleport the whole camera.
        pos=bounds(pos);
        if(!clearEndpoint(pos,surface,blocked)){
          const lifted=bounds([pos[0],pos[1]+.06,pos[2]]);
          if(clearEndpoint(lifted,surface,blocked)){pos=lifted;pv[1]=0;}
          else{pos=clearBoom(anchor,pos,surface,blocked);pv=[0,0,0];}
        }
        spring3(look,lv,wantLook,24,dt);
        [fov,fv]=damp(fov,fv,wantFov,10,dt);
      }
      // During a short obstruction boom, never let lookahead push the rider
      // out of frame. Bound target displacement by distance and horizontal FOV.
      const range=Math.hypot(...pos.map((x,i)=>x-anchor[i]));
      const aimRadius=Math.max(.001,range*Math.min(.22,aspect*.26));
      const aimDelta=look.map((x,i)=>x-anchor[i]),aimDistance=Math.hypot(...aimDelta);
      const aim=aimDistance>aimRadius?anchor.map((x,i)=>x+aimDelta[i]*aimRadius/aimDistance):copy(look);
      return {position:copy(pos),look:aim,heading:h,fov};
    }
  };
}
