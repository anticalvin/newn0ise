import {openMenu,menuEntriesCommon,toast} from '../ui/ui.js';
const $q=s=>document.querySelector(s);
document.querySelectorAll('#lab-actions [data-drawer]').forEach(b=>b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';document.querySelectorAll('#lab-actions [data-drawer]').forEach(x=>{const on=x===b&&open;x.setAttribute('aria-expanded',String(on));$q('#lab-'+x.dataset.drawer).hidden=!on;});}));
$q('#studio-link').addEventListener('click',e=>{e.preventDefault();toast('Coming soon');});
$q('#preset').addEventListener('change',e=>{$q('#sketch-name').textContent=e.target.selectedOptions[0].textContent;});
$q('#desktop-save').addEventListener('click',()=>$q($q('#lab').dataset.mode==='vector'?'#vector-save':'#save').click());
const labMenu=e=>openMenu('Lab',$q('#lab').dataset.mode==='vector'?[
  {label:'Save vector project',icon:'presets',click:'#vector-save'},{label:'Open vector project',icon:'export',click:'#vector-open'},
  {label:'Download SVG',icon:'export',click:'#vector-svg'},
  {label:$q('#vector-studio').textContent,icon:'export',click:'#vector-studio'},...menuEntriesCommon()]:[
  {h:'Sketch'},{label:'New sketch',icon:'plus',click:'#new'},{label:'3D object',icon:'cube',click:'#modeForm'},{label:'Save',icon:'presets',click:'#save'},{label:'Save as…',icon:'presets',click:'#saveas'},{label:'Reset code',icon:'undo',click:'#reset'},
  {h:'Share'},{label:'Send still to Studio',icon:'export',click:'#tostudio'},{label:'Send to Effects',icon:'export',click:'#tofx'},{label:'Download PNG',icon:'export',click:'#export'},{label:'Download JavaScript',icon:'export',click:'#dl'},{label:'Copy code',icon:'export',click:'#copy'},
  {h:'How it works'},{p:'Write standard p5.js using setup() and draw(). Read values from params.speed, density, scale, hue, sat, bright and trail, plus any slider you add. lum(u,v), px(u,v) and rgbc(px) read your loaded photo. The preview is isolated from the editor.'},{label:'Duplicate to editor',icon:'plus',click:'#duplicate'},
  ...menuEntriesCommon()],e.currentTarget);
$q('#menubtn').addEventListener('click',labMenu);$q('#lab-menu').addEventListener('click',labMenu);
$q('#src-toggle').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));$q('#lab').dataset.src=on?'on':'off';});
