import {RUNGS,scaleFor} from '../core/governor.js';
import {interiorDiffuseBudget} from '../core/interior-lighting.js';
// Small, testable quality and lighting policy. No browser/GPU dependencies.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function roomRenderBudget({width,height,dpr,mobile,quality}){
 const high=quality==='high',native=Math.max(.25,dpr||1),area=Math.max(1,width*height);
 // Cap HDR+AO buffer area, not just DPR (large external screens otherwise
 // allocate several full-resolution half-float render targets).
 // On a computer Cinematic's canvas is the screen itself: how many of its pixels the room is drawn with is the governor's business.
 const pixels=mobile?(high?1_250_000:850_000):(high?8_400_000:2_800_000);
 const max=Math.min(native,mobile?1:high?2:1.5,Math.sqrt(pixels/area));
 return {max,min:Math.min(max,.75),pixels};
}
// What a slow machine gives up, least noticed first. Lights, shadows, colours and the chosen look are never on this list.
//  canvas: size of the picture on screen   scale: how much of it the room is drawn with before the sharp upscale
export function roomPicture({rung,budget,width,height,quality}){
 const k=scaleFor(rung,width*height*budget.max**2),shed=RUNGS[rung].shed;
 if(quality!=='high')return {canvas:Math.max(budget.min,budget.max*k),scale:1,lens:false,mirror:false,ao:false,samples:0};
 return {canvas:budget.max,scale:k,lens:shed<1,mirror:shed<2,ao:shed<3,samples:shed>1?2:4};
}
export function roomLightingProfile({day,quality,lamp,ceiling}){
 const d=clamp(day,0,1),night=1-d,high=quality==='high';
 // Low-cost authored bounce accompanies the active sources. Cinematic has
 // captured room IBL, so it needs less ambient compensation, not none.
 const warmth=(lamp?.22:0)+(ceiling?.25:0);
 // The captured room has strong area-average luminance at night. Keep
 // enough indirect light for dark materials, but let the desk and window
 // practicals establish the scene's contrast instead of flattening it.
 return {fill:high?.13+.035*night+.42*warmth:.64+.18*night+warmth,
  exposure:(1.3-.5*d)*(high?.86-.035*night:.86+.045*night),
  environment:(high?.42:.58)+(high?.36:.26)*d,
  warmFraction:clamp(warmth*1.6+night*.22,0,1)};
}

// Keep the prior explicit legacy and exterior/gameplay mood. Interior has one diffuse
// budget for the sky hemisphere and compensating fill; window spill follows the
// actual animated opening, practicals remain actual point/spotlights.
export function roomMotivatedProfile({day,quality,lamp,ceiling,aperture=1,skyHemi=.42,spill=.6,enabled=true}){
 const p=roomLightingProfile({day,quality,lamp,ceiling});if(!enabled)return {...p,skyHemi,spill};
 const b=interiorDiffuseBudget({day,quality,lamp,ceiling,aperture});return {...p,fill:b.fill,skyHemi:b.sky,spill:spill*b.spill,environment:p.environment*b.environment};
}
