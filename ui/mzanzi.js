import {mountMzanziReel} from './mzanzi-presentation.js';
import {ONLINE_TICKET,ONLINE_ERROR,onlineTicket,onlineWorldURL} from './mzanzi-online-session.js';
import {PROFILE,CUSTOM,DRAFT,CITIES,read,validProfile,localWorldURL,launchCity} from './mzanzi-state.js';
const form=document.querySelector('#launch'), name=document.querySelector('#name'), status=document.querySelector('#status'), play=document.querySelector('#play'), resume=document.querySelector('#resume'), custom=document.querySelector('#custom-status');
const hasSave=()=>!!read(localStorage,'n0ise.world.save.v1');
const selection=()=>{const raw=Object.fromEntries(new FormData(form));return validProfile({...raw,city:launchCity(raw.mode,raw.city)});};
const saved=read(sessionStorage,DRAFT)||read(localStorage,DRAFT);if(saved){for(const k of ['mode','city','kind']){const el=Array.from(form.elements[k]).find(x=>x.value===saved[k]);if(el)el.checked=true}name.value=typeof saved.name==='string'?saved.name.slice(0,40):'Sienna'}
const customLook=()=>read(sessionStorage,CUSTOM)||read(localStorage,CUSTOM);
const main=document.querySelector('.mz'), modeNote=document.querySelector('#mode-note'), saveNote=document.querySelector('#save-note'), customOptions=document.querySelector('#custom-options'), builder=document.querySelector('#builder');
const modeNotes=Object.freeze({story:"Chapter one begins at your family home in Johannesburg. Continue to return to existing progress.",roam:"Explore at your own pace and build your life.",online:"Sign in with your n0ise account. Private game beta."});
const coordinates=Object.freeze({joburg:"26°12′ S", "cape-town":"33°55′ S",durban:"29°51′ S"});
let previousKind=form.elements.kind.value;
const names={sienna:'Sienna',male:'Jules',custom:''};
names[previousKind]=name.value;
function sync(){
 const mode=form.elements.mode.value, city=launchCity(mode,form.elements.city.value), creating=form.elements.kind.value==='custom';
 play.textContent=mode==='online'?'Open Online lobby':mode==='roam'?'Enter Roam':hasSave()?'Continue Story':'Enter Story';
 document.querySelector('#starting-city').hidden=mode==='story';
 resume.hidden=mode!=='roam'||!hasSave();
 modeNote.textContent=modeNotes[mode];saveNote.hidden=mode==='online';
 customOptions.hidden=!creating;builder.hidden=!creating;
 custom.textContent=customLook()?.format==='n0character'?'Your builder look is ready.':'Create your look first.';
 main.dataset.city=city;document.querySelector('#city-name').textContent=CITIES[city].label;document.querySelector('#city-coordinate').textContent=coordinates[city];
}
name.addEventListener('input',()=>{names[form.elements.kind.value]=name.value});
form.addEventListener('change',e=>{
 if(e.target.name==='kind'){
  names[previousKind]=name.value;const k=e.target.value;name.value=names[k];previousKind=k;
 }
 status.textContent='';sync();
});
document.querySelector('#builder').addEventListener('click',()=>{form.elements.kind.value='custom';const draft=JSON.stringify(Object.fromEntries(new FormData(form)));sessionStorage.setItem(DRAFT,draft);try{localStorage.setItem(DRAFT,draft)}catch{}location.href='character.html?from=mzanzi'});
async function enter(resuming=false){const p=selection();if(!p){form.reportValidity();return}if(p.kind==='custom'&&customLook()?.format!=='n0character'){status.textContent='Create or confirm a character in Character Builder first.';return}try{const draft=JSON.stringify({...p,city:form.elements.city.value});sessionStorage.setItem(DRAFT,draft);try{localStorage.setItem(DRAFT,draft)}catch{}if(p.mode==='online'){play.disabled=true;status.textContent='Opening private lobby…';const {openMzanziOnline}=await import('./mzanzi-online.js');await openMzanziOnline({name:p.name,city:p.city,character:{kind:p.kind}},{onLaunch:ticket=>{
  if(!onlineTicket(ticket))throw Error('Invalid online game.');
  const profile={...p,city:ticket.city};
  if(p.kind==='custom')sessionStorage.setItem(CUSTOM,JSON.stringify(customLook()));
  sessionStorage.setItem(PROFILE,JSON.stringify(profile));
  sessionStorage.setItem(ONLINE_TICKET,JSON.stringify(ticket));
  location.href=onlineWorldURL(profile);
}});status.textContent='Open a private lobby, then launch or join the game.';return}sessionStorage.removeItem(ONLINE_TICKET);if(p.kind==='custom')sessionStorage.setItem(CUSTOM,JSON.stringify(customLook()));sessionStorage.setItem(PROFILE,JSON.stringify(p));location.href=localWorldURL(p,{resume:resuming||p.mode==='story'&&hasSave()})}catch(e){status.textContent=e.message||'Could not open Mzanzi.'}finally{play.disabled=false}}
try{const error=sessionStorage.getItem(ONLINE_ERROR);if(error){status.textContent=error;sessionStorage.removeItem(ONLINE_ERROR);}}catch{}
form.addEventListener('submit',e=>{e.preventDefault();enter()});resume.addEventListener('click',()=>enter(true));sync();
void mountMzanziReel(document.querySelector('.mz-reel'),{caption:document.querySelector('#mz-shot-caption')});
// D-pad / left stick focus, A activates a control; B returns to the preceding page.
let last='',lastAt=0;function pad(){const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(g){const pressed=i=>!!g.buttons[i]?.pressed,dir=pressed(12)||g.axes[1]<-.6?'up':pressed(13)||g.axes[1]>.6?'down':pressed(14)||g.axes[0]<-.6?'up':pressed(15)||g.axes[0]>.6?'down':pressed(0)?'ok':pressed(1)?'back':'';if(dir&&(!last||dir!==last||dir!=='ok'&&dir!=='back'&&performance.now()-lastAt>280)){const modal=document.querySelector('dialog[open]');const nodes=[...(modal||main).querySelectorAll('a,button:not([disabled]),input:not([disabled])')].filter(n=>n.getClientRects().length&&!n.closest('[hidden]'));const i=nodes.indexOf(document.activeElement);if(dir==='up'||dir==='down'){const next=i<0?(dir==='up'?nodes.length-1:0):(i+(dir==='up'?-1:1)+nodes.length)%nodes.length;nodes[next]?.focus();}else if(dir==='ok'){if(document.activeElement?.type==='radio')document.activeElement.click();else if(document.activeElement?.tagName==='BUTTON'||document.activeElement?.tagName==='A')document.activeElement.click()}else if(dir==='back'){if(modal){const e=new Event('cancel',{cancelable:true});if(modal.dispatchEvent(e))modal.close()}else location.href='core.html';}lastAt=performance.now()}last=dir}requestAnimationFrame(pad)}requestAnimationFrame(pad);
