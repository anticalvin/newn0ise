// A fictional equinox day at representative South African latitudes, not the user's
// physical location, calendar ephemeris, real star catalog or astronomical simulator.
// Engine axes: +x east, +y up, +z south. Hours are local solar time.
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const SKY_LATITUDES=Object.freeze({capetown:-33.9,johannesburg:-26.2,durban:-29.9,robben:-33.8});
export const skyLatitude=region=>SKY_LATITUDES[region]??-30;
export function horizontalDirection(hour,lat,ra=0,dec=0){const phi=clamp(Number.isFinite(lat)?lat:-30,-89,89)*rad,h=((Number.isFinite(hour)?hour:12)-12)*Math.PI/12-ra*rad,d=dec*rad;
 return [-Math.cos(d)*Math.sin(h),Math.sin(phi)*Math.sin(d)+Math.cos(phi)*Math.cos(d)*Math.cos(h),-(Math.cos(phi)*Math.sin(d)-Math.sin(phi)*Math.cos(d)*Math.cos(h))];}
export const MOON_RA=135,MOON_DEC=8,MOON_PHASE=.5*(1-Math.cos(MOON_RA*rad));
export function skyFrame(hour,lat){const phi=lat*rad,l=(hour-12)*Math.PI/12,s=Math.sin(l),c=Math.cos(l),p=Math.sin(phi),q=Math.cos(phi);
 // columns: east, up, south represented in equatorial Cartesian coordinates
 return [-s,q*c,p*c,c,q*s,p*s,0,p,-q];}
export function atmosphereState(hour,lat){return {sun:horizontalDirection(hour,lat),moon:horizontalDirection(hour,lat,MOON_RA,MOON_DEC),basis:skyFrame(hour,lat),phase:MOON_PHASE};}
export function opticalCloudLight({sunY=0,moonY=0,phase=MOON_PHASE,cover=0,town=0,gloom=0}={}){
 const day=sm(-.08,.28,sunY),low=Math.exp(-((sunY/.22)**2))*sm(-.15,.05,sunY),night=1-sm(-.15,.02,sunY),moon=sm(0,.45,moonY)*phase*night,over=sm(.58,1,cover),dim=(1-.62*over)*(1-.45*gloom);
 const sunlight=[1.18*day+.95*low,1.12*day+.47*low,1.04*day+.12*low],moonlight=[.024,.039,.070];
 const sky=[.27*day+.095*low,.38*day+.06*low,.54*day+.085*low],city=[.010+.048*town,.013+.027*town,.023+.012*town];
 return {lit:sunlight.map((v,i)=>Math.max(.002,(v+moonlight[i]*moon)*dim)),shade:sky.map((v,i)=>Math.max(.003,v*(1-.42*over)*(1-.35*gloom)+city[i]*night))};
}
