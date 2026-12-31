/* "In hand": pick a thing and how it is held. */
import {PROPS,STANCE_LABEL} from './hx/props.js';
const COL=['#1b1d20','#f2efe8','#c8452f','#1d2a44','#2f5c44','#c79a62','#7a1f2c','#8b9096','#e8b84a'];
export function heldPanel(p,{H,head,tiles,chips,sw,touch,put}){const S=()=>H.S.held||null,set=o=>{touch();H.S.held=o;put(true);};head(p,'In hand');
  for(const g of [...new Set(Object.values(PROPS).map(d=>d.group))])tiles(p,g,Object.keys(PROPS).filter(k=>PROPS[k].group===g).map(k=>({id:k,label:PROPS[k].label,thumb:'assets/human/h/'+k+'.webp'})),id=>!!S()&&S().id===id,id=>{if(S()&&S().id===id)return set(null);const h=PROPS[id].how;set({id,hand:(S()&&S().hand)||'R',stance:S()&&h.includes(S().stance)?S().stance:h[0]});});
  const e=S();if(!e||!Object.hasOwn(PROPS,e.id))return;const d=PROPS[e.id],L=d.how.map(k=>STANCE_LABEL[k]);
  chips(p,'How',L,()=>STANCE_LABEL[S().stance]||L[0],n=>set({...S(),stance:d.how[L.indexOf(n)]}));
  chips(p,'Hand',['Left','Right'],()=>S().hand==='L'?'Left':'Right',n=>set({...S(),hand:n[0]}));
  if(d.c)sw(p,'Colour',[d.c,...COL.filter(c=>c!==d.c)],()=>S().color||d.c,c=>{H.S.held={...S(),color:c};put(false);});
  chips(p,'Hands',['Put it down'],()=>'',()=>set(null));}
