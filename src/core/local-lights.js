// Reusable native, physically falling-off spot emitters. A fixed bank is mounted
// by the host, not one light per generated prop. Intensities are calibrated for
// Three's inverse-square direct lighting, not a global exposure trick.
import * as THREE from 'three';
import {PracticalShadow} from './practical-shadow.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function nightSky(day){const t=clamp((.34-day)/.30,0,1),n=t*t*(3-2*t);return {hemi:1-.50*n,env:1-.52*n,moon:1-.31*n};}
export function streetEmitter(head,power,white){return {intensity:head*head*.93*power,range:head*2.25,angle:.83,penumbra:.72,color:new THREE.Color().setRGB(1,.54,.23).lerp(new THREE.Color().setRGB(.77,.88,1),white)};}
export function headEmitter({player=false}={}){return {intensity:player?270:195,range:player?43:35,angle:.32,penumbra:.69,color:new THREE.Color().setRGB(1,.89,.68)};}
export class LocalLights {
 constructor(group,count){this.group=group;this.shadow=new PracticalShadow();this.lights=Array.from({length:count},()=>{const s=new THREE.SpotLight(0xffffff,0,1,.6,.5,2);s.castShadow=false;s.name='Local physical light';group.add(s,s.target);return s;});}
 set(i,p,target,profile,gain=1){const s=this.lights[i];if(!s)return;s.position.set(...p);s.target.position.set(...target);s.color.copy(profile.color);s.intensity=profile.intensity*clamp(gain,0,1);s.distance=profile.range;s.angle=profile.angle;s.penumbra=profile.penumbra;}
 shadows(eye,enabled){return this.shadow.update(this.lights,eye,enabled);}
 off(i){if(i==null){for(const s of this.lights)s.intensity=0;this.shadow.off();}else if(this.lights[i]){this.lights[i].intensity=0;if(this.shadow.chosen===this.lights[i])this.shadow.off();}}
 dispose(){this.shadow.off();for(const s of this.lights){this.group.remove(s,s.target);s.dispose?.();}this.lights.length=0;}
}
