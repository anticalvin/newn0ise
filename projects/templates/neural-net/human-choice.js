// Local human choice and wire appearance are separate: the Character Builder
// handoff is the full appearance, while the existing room protocol is bounded.
import { AVATARS } from './data.js';
import { cleanLook } from './room.js';

export const isHumanPreset = id => id === 'human' || id === 'mine' || AVATARS[id]?.group === 'People';
export const humanChoice = look => look ? 'mine' : 'human';
// Protocol/body library retains every legacy identifier. Only the user-facing
// selector maps old human variants to the single canonical choice.
export const choiceAvatar = (id, look) => isHumanPreset(id) ? humanChoice(look) : id;
export const bodyChoices = look => [humanChoice(look), ...Object.keys(AVATARS).filter(id => !isHumanPreset(id))];
export const choiceInfo = (id, look) => isHumanPreset(id) ? {
  ...AVATARS[humanChoice(look)],group:'People',name:'Human',
  line:look?'Your saved Character Builder character':'Reference human · create or import in Character Builder'
} : AVATARS[id];

export function wireHumanLook(look) {
  if(!look)return null;
  // Only network-facing copies lose inline images/oversize or deeply nested values.
  // Never touch the local handoff, and never loosen the server validation contract.
  const cut=(v,d=0)=>{
    if(d>5)return undefined;
    if(typeof v==='string')return v.length>80||/[<>]|:\/\/|\.\.|^data:/i.test(v)?undefined:v;
    if(typeof v==='number')return Number.isFinite(v)?Math.round(v*1000)/1000:undefined;
    if(Array.isArray(v))return v.slice(0,64).map(q=>cut(q,d+1)).filter(q=>q!==undefined);
    if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>/^[\w.:|/ -]{1,60}$/.test(k)&&k!=='__proto__'&&k!=='constructor').map(([k,q])=>[k,cut(q,d+1)]).filter(([,q])=>q!==undefined));
    return v;
  };
  const safe=cut(look);delete safe.decal;
  const all=cleanLook(safe);if(all)return all;
  // Complex face/garment detail must never make the human's entire shared
  // appearance disappear. Prioritize core morphology, face colours and wardrobe.
  const keys=['base','gender','stature','statureUser','age','muscle','weight','height','prop','race','skin','skinTex','tone','eye','hair','beard','brows','lashes','suit','top','bottom','shoes','head','glasses','neck','gloves','outer','mat','nude','detail','parts','eyeX','skinx','extras','piercings','tattoos','chains','wet','liveHair','hairLive'];
  let out={};
  for(const k of [...new Set([...keys,...Object.keys(safe)])]){
    if(!(k in safe))continue;const next={...out,[k]:safe[k]};if(cleanLook(next))out=next;
  }
  return cleanLook(out);
}
