// Common authored atmosphere controls. Defaults preserve older saved scenes.
export const FOG_DEFAULTS=Object.freeze({fogAmount:1,fogHeight:1,fogShafts:1});
const bound=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
export function fogSettings(p={}){return {fogAmount:bound(p.fogAmount,1,0,8),fogHeight:bound(p.fogHeight,1,.2,4),fogShafts:bound(p.fogShafts,1,0,2)};}
export function scaleFog(air,p={}){if(!air)return null;const f=fogSettings(p);return {...air,density:bound(air.density,0,0,.01)*f.fogAmount,height:bound(air.height,90,1,2000)*f.fogHeight,shafts:f.fogAmount>0?Math.min(1,bound(air.shafts,0,0,1)*f.fogShafts):0};}
// Layered ground mist is limited to particular outdoor dream cities. Height is
// relative to the walking floor. No fog is added to the approved Sulphur look,
// private rooms, creator worlds, or intentionally printed channels.
const DISTRICT=Object.freeze({elm:[.004,5,0],east:[.0035,13,0],flood:[.007,4,.4]});
export function districtMist(id){return DISTRICT[id]?[...DISTRICT[id]]:[0,1,0];}
export function mistOpacity(distance,heightAbove,density,height){return 1-Math.exp(-Math.max(0,distance-5)*Math.max(0,density)*Math.exp(-Math.max(0,heightAbove)/Math.max(.1,height)));}
// Visibility of a practical beam in homogeneous air. Ordinary clear air stays
// subtle; weather and authored fog reveal a soft cone without raising exposure.
export function practicalScatter(dark,haze=1,wet=0){const dusk=bound((dark-.5)*3,0,0,1);return dusk*bound(.075+.20*Math.max(0,haze-1)+.46*bound(wet,0,0,1),0,0,1);}
