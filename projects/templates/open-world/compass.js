// RegionFrame axes are east (+X) and south (+Z). Character/vehicle yaw is
// measured from +Z toward +X; compass bearings are clockwise from grid north.
const full=360,dirs=['N','NE','E','SE','S','SW','W','NW'];
const wrap=d=>((d%full)+full)%full;
export function compassHeading(yaw){
  if(!Number.isFinite(yaw))return null;
  const bearing=wrap(180-yaw*180/Math.PI),degrees=wrap(Math.round(bearing)),index=Math.floor((bearing+22.5)/45)%8;
  return {bearing,degrees,direction:dirs[index],cardinals:index%2?[dirs[(index+7)%8],dirs[(index+1)%8]]:[dirs[index]]};
}
export function mapFacing(world){
  return world.driving&&Number.isFinite(world.car?.yaw)?world.car.yaw:world.walker?.yaw;
}
export const COMPASS_HTML='<div class="za-compass" role="img" aria-label="Compass heading unavailable"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" opacity=".38"/><path d="M10 2.5 14 14 10 11.5 6 14Z" fill="currentColor"/></svg><div class="za-cardinals" aria-hidden="true">'+['N','E','S','W'].map(c=>'<i data-cardinal="'+c+'">'+c+'</i>').join('')+'</div><b aria-hidden="true">—</b></div>';
export const COMPASS_CSS=`
#za-play .za-map-frame{position:relative;width:100%}
#za-play .za-compass{position:absolute;top:6px;left:50%;transform:translateX(-50%);height:23px;box-sizing:border-box;display:flex;align-items:center;gap:7px;padding:2px 7px 2px 5px;white-space:nowrap;pointer-events:none;border:1px solid #ffffff4d;border-radius:9px;background:#101719ed;box-shadow:0 2px 7px #0008;text-shadow:none;font:650 10px/1 var(--f-ui,system-ui);font-variant-numeric:tabular-nums}
#za-play .za-compass svg{width:17px;height:17px;flex:none;color:#e9c67d}
#za-play .za-compass .za-cardinals{display:flex;gap:5px;align-items:center;color:#b4bfbd}
#za-play .za-compass i{font-style:normal;width:8px;text-align:center}
#za-play .za-compass i.active{color:#fff;font-weight:800}
#za-play .za-compass b{min-width:43px;text-align:right;color:#e9c67d;letter-spacing:.1px}
#za-play.nomap .za-map-frame{display:none!important}
@media(max-width:840px){#za-play .za-compass{height:22px;gap:5px;padding:2px 5px;top:5px}#za-play .za-compass .za-cardinals{gap:3px}}
/* At the narrowest widths the existing radio strip sits across the map's top edge. */
@media(max-width:370px){#za-play .za-compass{top:auto;bottom:5px}}
`;
export function updateCompass(el,yaw){
  if(!el)return;
  const heading=compassHeading(yaw),key=heading?.degrees??'—';
  if(el.compassKey===key)return;
  el.compassKey=key;
  const label=heading?heading.direction+' '+String(heading.degrees).padStart(3,'0')+'°':'—';
  el.querySelector('b').textContent=label;
  el.setAttribute('aria-label',heading?'Grid heading '+heading.direction+', '+heading.degrees+' degrees':'Compass heading unavailable');
  for(const node of el.querySelectorAll('[data-cardinal]'))node.classList.toggle('active',!!heading?.cardinals.includes(node.dataset.cardinal));
  const arrow=el.querySelector('svg path');arrow.setAttribute('transform',heading?'rotate('+heading.degrees+' 10 10)':'');
  arrow.setAttribute('opacity',heading?'1':'0');
}
