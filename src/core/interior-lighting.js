// Motivated interior light: authored practicals remain the direct light sources;
// budget the broad sky/hemisphere/IBL contribution rather than tinting objects.
const unit=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
export const INTERIOR_LIGHT_DEFAULT=0;
export function interiorScales(amount){const w=unit(amount);return {hemi:1-.82*w,environment:1-.74*w,sun:1-w*w};}
export function windowTransmission(open){return .12+.88*unit(open);}
// Two broad diffuse fills in Room previously added independently. Allocate a single
// source-aware budget, retaining cheap fill on low and letting the actual IBL carry more on high.
export function interiorDiffuseBudget({day,quality,lamp,ceiling,aperture}){
 const d=unit(day),open=windowTransmission(aperture),high=quality==='high',practical=(lamp?.055:0)+(ceiling?.08:0);
 const total=(high?.34:.66)+(high?.32:.36)*d*open+practical,skyShare=.58+.10*d;
 return {fill:total*(1-skyShare),sky:total*skyShare,spill:open,environment:.78+.22*unit(aperture)};
}
