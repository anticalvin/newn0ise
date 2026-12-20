import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const tau=2*Math.PI;
export function gear(teeth=36,bore=.25,depth=.18){
  const outline=new T.Shape();
  for(let i=0;i<teeth;i++)for(const [f,r] of [[0,.9],[.17,1],[.52,1],[.69,.9]]){
    const a=tau*(i+f)/teeth;
    outline[i||f?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  function hole(x,y,r){
    const p=new T.Path();p.absarc(x,y,r,0,tau,true);outline.holes.push(p);
  }
  hole(0,0,bore);
  if(bore<.42)for(let i=0;i<6;i++)hole(.64*Math.cos(i*tau/6),.64*Math.sin(i*tau/6),.165);
  const g=new T.ExtrudeGeometry(outline,{depth,curveSegments:16,bevelSize:.009,bevelThickness:.012,bevelSegments:3});
  return g.translate(0,0,-depth/2);
}

// One editable mesh per finish. Keep UVs for the paint stack.
export function chronometer(){
  const parts=new Map();
  const brass=0xc28b45,steel=0xc6d1d3,ink=0x18272c,ivory=0xffeabd,red=0xe14b31;
  function put(color,g,x,y,z,a=0){
    if(!parts.has(color))parts.set(color,[]);
    parts.get(color).push(g.rotateZ(a).translate(x,y,z));
  }
  const ring=(c,r,t,x,y,z)=>put(c,new T.TorusGeometry(r,t,12,Math.max(36,Math.round(r*88))),x,y,z);
  const pin=(c,r,x,y,z,d=.05)=>put(c,new T.CylinderGeometry(r,r,d,48).rotateX(Math.PI/2),x,y,z);
  function screw(x,y,z,a){
    pin(steel,.07,x,y,z);
    put(ink,new T.BoxGeometry(.105,.018,.006),x,y,z+.026,a);
  }
  pin(ink,2.62,0,0,0,.42);
  for(const [r,t,z,c] of [[2.55,.14,.19,brass],[2.37,.035,.25,steel],[2.04,.023,.25,brass],[1.99,.016,.25,brass]])ring(c,r,t,0,0,z);
  for(let i=0;i<120;i++){
    const a=tau*i/120,x=Math.cos(a),y=Math.sin(a),major=i%10===0;
    put(major?ivory:brass,new T.BoxGeometry(major?.23:i%2?.065:.115,major?.054:.016,.04),2.2*x,2.2*y,.235,a);
    if(major)screw(2.55*x,2.55*y,.33,a+.4);
  }
  for(const [x,y,r,n,z,c] of [[-.94,.61,.81,42,.35,brass],[.42,.84,.61,32,.37,steel],[1.19,.17,.44,24,.4,brass],[-.99,-.68,.52,28,.42,steel],[.26,-.72,.8,42,.36,brass],[1.31,-.59,.31,18,.46,steel]]){
    put(c,gear(n).scale(r,r,.6),x,y,z);
    ring(c,.84*r,.022,x,y,z+.065);
    ring(steel,.29*r,.024,x,y,z+.065);
    pin(ink,.21*r,x,y,z,.22);screw(x,y,z+.115,n);
    for(let i=0;i<6;i++){
      const a=i*tau/6;ring(ink,.166*r,.014,x+.64*r*Math.cos(a),y+.64*r*Math.sin(a),z+.067);
    }
  }
  for(const [a,l,w,z,c] of [[2.56,1.28,.14,.65,ivory],[.61,1.86,.093,.71,ivory],[4.42,2.16,.033,.77,red]]){
    const sh=new T.Shape();sh.moveTo(-.42,-w/2);sh.lineTo(l*.72,-w/2);sh.lineTo(l,0);sh.lineTo(l*.72,w/2);sh.lineTo(-.42,w/2);sh.closePath();
    put(c,new T.ExtrudeGeometry(sh,{depth:.018,bevelThickness:.005,bevelSize:.006,bevelSegments:2}),0,0,z,a);
  }
  pin(brass,.17,0,0,.65,.38);screw(0,0,.86,.6);
  ring(brass,.32,.054,0,3.05,0);
  for(let i=0;i<12;i++)put(i%2?brass:steel,new T.CylinderGeometry(.21,.21,.03,40),0,2.59+i*.03,0);
  return [...parts].map(([color,gs],i)=>({
    name:['Case','Brass','Steel','Markers','Seconds'][i],color,
    geometry:mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g))
  }));
}
