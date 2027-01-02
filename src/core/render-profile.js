import {cityFinish} from './edge-finish.js';
import { scaleFog } from './atmosphere-profile.js';
// A common render budget/capability policy, not a common art style.
// Core/streamed views use the existing HDR post composer; Neural-Net keeps Paint's own
// grade, ink, pixel grid and portal transitions. Returned values never mutate a supplied world look.
export const RENDER_PROFILES=Object.freeze(['legacy','cinematic']);
const n=(v,d,a=0,b=1)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
const vec=(v,d)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?v.map(x=>n(x,1,0,8)):[...d];
const direction=v=>v?.isVector3&&[v.x,v.y,v.z].every(Number.isFinite)&&v.lengthSq()>1e-8?v.clone().normalize():null;
export function displayRenderMode(search=globalThis.location?.search||''){const x=new URLSearchParams(search).get('renderProfile');return RENDER_PROFILES.includes(x)?x:'cinematic';}
export function renderPolicy({route='blank',mode='cinematic',quality='high',fine=true,mobile=false,reduced=false,perf=0,shed=0}={}){
 const legacy=mode==='legacy',desktop=!mobile,high=desktop&&(quality==='high'||quality==='ultra'),full=high&&fine;
 const shadowLevel=Math.max(n(perf,0,0,3)|0,legacy?0:quality==='low'?3:mobile||!high?2:!fine?1:0);
 return Object.freeze({route,shadowLevel,smallShadows:!legacy&&(quality==='low'||mobile),lampShadows:high?2:0,mode:legacy?'legacy':'cinematic',tier:full?'full':high?'adaptive':'lean',compose:high,full,legacy,reduced:!!reduced,
   // Mobile retains native tone/material lighting; no additional full-screen HDR target allocation.
   wideBloom:legacy||(!mobile&&fine),paintLighting:fine,aa:full&&!(shed>1)?4:2,shed:full?n(shed,0,0,3)|0:3});
}
const defaults={ao:.75,strength:.10,threshold:1.25,radius:.60,vignette:.1,grain:0,lens:null,sun:null,bounce:0,crisp:0,grade:{gain:[1.03,1,.97],shade:[.98,.99,1.02],sat:1.06,contrast:1.06},air:null,scene:null,camera:null,overlay:null};
export const legacyBlankLook=()=>({...defaults,grade:{...defaults.grade,gain:[...defaults.grade.gain],shade:[...defaults.grade.shade]}});
export function blankLook(p,env){
 const d=legacyBlankLook();if(p.legacy)return d;
 // The lightest desktop picture keeps the same film curve and colour, so nothing changes shade when a slow machine drops to it.
 if(!p.full)return {...d,ao:0,photographic:true,strength:.11,threshold:1.45,radius:.6,vignette:.07,crisp:.12,edgeSafe:true,grade:{gain:[1.018,1,.986],shade:[.993,1,1.018],sat:1.035,contrast:1.035},samples:p.aa};
 const day=n(env?.day,1),up=n(env?.lightDir?.y,1,-1,1),cloud=n(env?.p?.cloud,.25),gold=Math.exp(-((up/.26)**2))*n((up+.06)/.14,0),light=env?.lightDir;
 const dir=direction(light);
 // Existing sun map remains the main shadow; this adds only nearby depth contact and gentle colour bleeding.
 const sun=dir?{dir,k:.35*day*n((up+.02)/.16,0)*(1-cloud*.65)}:null;
 // Short-range foreground is almost untouched. Warm low sun and cool, thin distance haze are independent of the scene material palette.
 const air=dir?{sun:dir,light:[.34+.46*gold,.35+.23*gold,.37+.05*gold],haze:[.18+.10*gold,.24+.03*gold,.31-.04*gold],density:(.00044+.00024*gold)*(.75+.25*cloud),floor:0,height:90-35*gold,shafts:.28*day*(.6+.4*gold)*(1-cloud*.6)}:null;
 return {...d,photographic:true,ao:.89,aoRadius:.82,bounce:p.shed>1?0:.57,sun:p.shed>1?null:sun,air:scaleFog(air,env?.p),strength:.135,threshold:1.45,radius:.66,vignette:.07,crisp:.12,edgeSafe:true,grade:{gain:[1.018,1,.986],shade:[.993,1,1.018],sat:1.035,contrast:1.035},samples:p.aa};
}
const oldLean={ao:0,mirror:0,lens:null,sun:null,bounce:0,crisp:0,clouds:null},lean={...oldLean,crisp:.12};
// Choose cloud ownership exactly once per draw. The desktop compositor remains
// active on the adaptive tier, so use the same weather field at every rung.
export const streamedClouds=(base,p)=>p.compose?base.clouds||null:null;
export function streamedLook(base,p,context={}){
 if(p.legacy)return p.full?{}:{...oldLean,clouds:streamedClouds(base,p),cloudScale:3};
 // The streamed world owns region-specific grade, weather, camera lens and day/night exposure.
 // Clamp the screen-space finish, not the authored/source object.
 const d=direction(base.air?.sun),air=d&&Number.isFinite(base.air.density)?{...base.air,sun:d,density:n(base.air.density,0,0,.01),floor:n(base.air.floor,0,-100000,100000),height:n(base.air.height,120,1,2000),light:vec(base.air.light,[.34,.35,.37]),haze:vec(base.air.haze,[.18,.24,.31]),shafts:n(base.air.shafts,0,0,p.full?(p.reduced?.3:.62):.12)}:null;
 const strength=n(base.strength,.3,0,.30);
 const grade=cityFinish(base.grade,context);const common={...(grade?{grade}:{}),edgeSafe:true,photographic:true,film:.85,beam:null,strength:strength*.60,threshold:n(base.threshold,1.35,.72,3),radius:n(base.radius,.72,.35,.76),grain:p.reduced?0:n(base.grain,0,0,.0035),vignette:n(base.vignette,.12,0,.14),air,samples:p.aa};
 if(!p.full)return {...common,...lean,clouds:streamedClouds(base,p),cloudScale:3};
 const sd=direction(base.sun?.dir),sun=sd?{dir:sd,k:n(base.sun.k,0,0,.7)}:null;
 const light=p.shed>0;   // one thing at a time goes, least noticed first
 return {...common,...(light?{mirror:0,cloudScale:3}:{}),beam:light?null:base.beam||null,sun:p.shed>1?null:sun,ao:n(base.ao,.85,0,.91),aoRadius:.84,bounce:p.shed>1?0:n(base.bounce,.8,0,.85),crisp:n(base.crisp,.18,0,.16),lens:p.reduced||light?null:base.lens?{...base.lens,focus:n(base.lens.focus,2,.1,2000),amount:n(base.lens.amount,0,0,.55)}:null};
}
// Paint's style values are intentionally not replaced; only natural styles get a calibrated light/glow finish.
// Explicit print/etching/console/underwater styles keep their authored shading and grid patterns.
export const naturalPhotoStyle=style=>['photo','film','painted','gouache'].includes(style);
export function neuralLook(lit,style,p){
 const natural=naturalPhotoStyle(style),active=!p.legacy&&natural;
 return {lit:lit&&active?{...lit,ao:n((lit.ao??1)*1.06,1,0,1),bounce:n(lit.bounce,1,0,1),lampK:n(lit.lampK,1,0,.95)}:lit,
   photographic:active,bloom:active?.86:1,wide:p.wideBloom?1:0,motion:p.reduced?0:1,lighting:p.paintLighting};
}
