// Retained public raise() contract; the shared Core WheelWake now owns the
// actual streamed-player/near-traffic dust, spray and grounded tire marks.
import { WheelWake, streamedWheelWake } from '../../../src/core/wheelwake.js';
export function raise(ground, speed, slip, wet) {
  const v = Math.abs(speed), dry = Math.max(0, 1 - wet * 1.6); if (ground === 'Road') return slip > .22 && v > 6 ? [26 + 34 * Math.min(1, slip * 2), (.12 + .3 * Math.min(1, slip * 1.6)) * dry] : [0, 0];
  if (ground === 'Water') return v > 1.2 ? [Math.min(60, 12 + v * 7), Math.min(.5, .16 + v * .05)] : [0, 0];
  if (v < 3) return [0, 0]; const k = ground === 'Sand' ? 1.15 : ground === 'Gravel' ? 1 : .75; return [Math.min(70, v * 3.2 * k + slip * 40), Math.min(.6, .2 + v * .024) * k * dry];
}
export class Dust {
 constructor(world){this.w=world;this.wake=null;}
 update(dt){
  const w=this.w, wet=w.a.weather.wet||0, c=w.car;
  const near=[];for(const o of w.sim.actors.values()){if(o.kind==='car'&&o.tier!=='far'&&(o.v??o.speed??0)>=4){near.push(o);if(near.length>=6)break;}}
  if(!this.wake&&!w.driving&&!near.length)return;if(!this.wake)this.wake=new WheelWake(w.a.scene,{particles:420,marks:1200,seed:23});
  if(w.driving&&c)streamedWheelWake(this.wake,c,w,wet,dt,{brake:!!w.a.input?.keys?.has(' ')});
  for(const o of near)streamedWheelWake(this.wake,o,w,wet,dt,{traffic:true});
  const e=w.a.env,d=e.day,up=e.shared.uSun.value.y,gold=Math.exp(-((up/.24)**2))*d,wind=(e.p.wind||0)*1.6;
  this.wake.tick(dt,{originX:w.origin.x,originZ:w.origin.z,camera:w.a.camera,wind,light:[.08+.82*d+.22*gold,.09+.80*d+.06*gold,.13+.78*d-.12*gold]});
 }
 leave(){this.wake?.dispose();this.wake=null;}
}
