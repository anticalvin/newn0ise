// A navigable visual atlas. Thumbnails are compressed crops of actual authored
// world captures, NEVER generated popularity, location or online status.
import { ATLAS } from './atlas.js';
import { world } from './data.js';
const SHOTS=Object.freeze({
 street:'A city that feels lived in.',bar:'A warm place to meet, sit and listen.',
 'aster-basin':'Open space beyond the city.', 'aster-ridge':'A walk beneath monumental stone.',
 unsent:'Between one arrival and the next.',reservoir:'Water, light and a little stillness.',
 garden:'A place where gravity and feeling meet.',moon:'A landscape below a distant planet.',
 archive:'Step inside the network’s memory.',market:'The market, after its lights go out.'
});
const GROUPS=Object.freeze({
 places:[['places','Explore'],['workshop','Workshop']],
 people:[],
 work:[['work','Tonight'],['survey','Survey']],
 residences:[],
 you:[['you','Body & pockets'],['settings','Settings']]
});
export function principalTab(id){return ({workshop:'places',survey:'work',settings:'you'})[id]||id;}
export const subpages=id=>GROUPS[principalTab(id)]||[];
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function button(label,fn,cls){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
const picture=id=>{
 const img=el('img','nn-atlas-image');img.src=new URL('assets/neural/atlas/'+id+'.webp',document.baseURI).href;img.alt='';img.width=640;img.height=360;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>{img.parentNode?.classList.add('nn-atlas-no-image');img.remove();});return img;
};
function captureCard(id,arrive,{hero=false,current=false}={}){
 const w=world(id);if(!w||!SHOTS[id])return null;
 const card=el('article',hero?'nn-atlas-feature':'nn-atlas-destination');card.dataset.destination=id;
 const visual=el('div','nn-atlas-visual');visual.append(picture(id));card.append(visual);
 const content=el('div','nn-atlas-meta');const family=ATLAS.find(f=>f.places.includes(id))?.name||'Destination';
 content.append(el('small','nn-atlas-code',family+'  /  '+(w.address||id)+' · by '+(w.by||'anticalvin')),el(hero?'h2':'h3','',w.name),el('p','',SHOTS[id]));
 const b=button(current?'You are here':hero?'Enter '+w.name:'Enter',()=>arrive(id),hero?'go':'nn-atlas-enter');b.disabled=current;b.setAttribute('aria-label',current?w.name+', current reality':'Enter '+w.name);content.append(b);card.append(content);return card;
}
export function mountAtlas(hud,host,addressForm){
 const g=hud.g,arrive=id=>{if(id===g.sector||!world(id))return;g.net.send({k:'dial',to:id});hud.dial(false);hud.side(null);};
 const atlas=el('section','nn-atlas full'),intro=el('div','nn-atlas-intro');
 const title=el('div');title.append(el('div','nn-kicker','Find a reality / Atlas'),el('h2','','Where do you want to be?'),el('p','','Places have moods, not just coordinates. Explore, meet someone, or spend a moment alone.'));intro.append(title,button('Call a new reality',()=>addressForm?.querySelector('input')?.focus(), 'nn-atlas-enter'));
 atlas.append(intro);
 const featureId=g.sector==='street'?'bar':'street',feature=captureCard(featureId,arrive,{hero:true,current:featureId===g.sector});
 if(feature)atlas.append(feature);
 const heading=el('div','nn-atlas-section-head');heading.append(el('h2','','Somewhere different'),el('small','','Reference views from authored worlds · not live'));
 atlas.append(heading);
 const gallery=el('div','nn-atlas-gallery');
 // A selection, not an exhaustive or popularity-ranked feed. All destinations
 // stay in the directory below even when they have no available capture.
 for(const id of ['garden','aster-basin','unsent','reservoir','moon','aster-ridge','archive','market']){if(id===featureId)continue;const card=captureCard(id,arrive,{current:id===g.sector});if(card)gallery.append(card);}
 atlas.append(gallery);if(addressForm){addressForm.classList.add('nn-atlas-call');atlas.append(addressForm);}
 const directory=el('section','nn-atlas-directory'),row=el('div','nn-atlas-section-head');row.append(el('h2','','All addresses'));const search=el('input','nn-find');search.type='search';search.placeholder='Find a place or address';search.setAttribute('aria-label','Find authored destination');row.append(search);directory.append(row);
 const blocks=el('div','nn-atlas-directory-list'),empty=el('p','','No matching authored destinations. Use the address field above to call a new reality.');empty.hidden=true;directory.append(blocks,empty);
 const expand=new Set(['civilization']);
 const draw=()=>{const q=search.value.toLowerCase().trim();blocks.replaceChildren();let n=0;for(const f of ATLAS){const places=f.places.filter(id=>{const w=world(id);return w&&(!q||(w.name+' '+w.address+' '+f.name+' '+id).toLowerCase().includes(q))});if(!places.length)continue;n+=places.length;
 const region=el('section','nn-atlas-family'),line=button('',()=>{if(expand.has(f.id))expand.delete(f.id);else expand.add(f.id);draw();blocks.querySelector('[data-family="'+f.id+'"]')?.focus({preventScroll:true});},'nn-atlas-fold');line.dataset.family=f.id;line.append(el('strong','',f.name),el('small','',places.length+' destinations'),el('span','nn-atlas-chevron','›'));const open=!!q||expand.has(f.id);line.setAttribute('aria-expanded',String(open));region.append(line);const list=hud.places(places);list.hidden=!open;region.append(list);blocks.append(region);}
 empty.hidden=!!n;};search.addEventListener('input',draw);draw();atlas.append(directory);host.append(atlas);
}
