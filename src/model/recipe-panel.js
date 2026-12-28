// Draft the explicitly exposed recipe values; Apply is one ordinary Model script
// edit, evaluated before committing. No implicit scene replacement or new format.
import { recipeParameters, recipeNumber, stepRecipeValue } from './recipe-parameters.js';

const CSS=`
.mk-params{border:1px solid var(--line,#ffffff26);border-radius:12px;padding:0 10px;color:var(--ink,#eee)}
.mk-params>.mk-p-toggle{width:100%;min-height:44px;box-sizing:border-box;padding:12px 0;cursor:pointer;font:650 13px var(--f-ui,system-ui);display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:inherit;text-align:left}
.mk-p-toggle::after{content:'⌄';font-size:16px}.mk-p-toggle[aria-expanded=true]::after{content:'⌃'}
.mk-p-body[hidden],.mk-p-body [hidden]{display:none!important}.mk-p-body{padding:0 0 12px;display:flex;flex-direction:column;gap:8px}
.mk-p-note{font-size:12px;color:var(--mute,#aaa);line-height:1.4;margin:0;overflow-wrap:anywhere}.mk-p-status.bad{color:#ff8a7a}
.mk-p-list{display:flex;flex-direction:column;gap:8px;max-height:260px;overflow:auto;overscroll-behavior:contain}
.mk-p-field{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;overflow-wrap:anywhere}
.mk-p-field input{width:100%;min-width:0;min-height:44px;box-sizing:border-box;border:1px solid var(--line,#ffffff26);border-radius:10px;padding:6px 10px;background:rgba(0,0,0,.26);color:inherit;font-family:inherit;font-size:16px}
.mk-p-field input[aria-invalid=true]{border-color:#ff8a7a}
.mk-p-controls{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:5px}.mk-p-controls button{min-height:44px;border:1px solid var(--line,#ffffff26);border-radius:10px;background:none;font:600 17px var(--f-ui,system-ui);color:inherit;cursor:pointer}
.mk-p-actions{display:flex;flex-wrap:wrap;gap:6px}.mk-p-actions .btn{flex:1;min-height:44px}
.mk-params button:focus-visible,.mk-params input:focus-visible{outline:2px solid var(--accent,#b9d);outline-offset:-2px}
`;

export function createRecipePanel(host,{el,btn,apply}){
  if(!document.getElementById('mk-param-css')){const s=document.createElement('style');s.id='mk-param-css';s.textContent=CSS;document.head.append(s);}
  const root=el('div','mk-params'),toggle=el('button','mk-p-toggle','Recipe parameters'),body=el('div','mk-p-body');
  toggle.type='button';toggle.setAttribute('aria-expanded','false');body.id='mk-param-body';body.hidden=true;toggle.setAttribute('aria-controls',body.id);
  root.append(toggle,body);host.append(root);
  const note=el('p','mk-p-note','Edit the script’s exposed sizes and values. Apply builds the draft once; Update selected or Add to scene is still separate.');
  const list=el('div','mk-p-list'),status=el('p','mk-p-note mk-p-status'),actions=el('div','mk-p-actions');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  let source=null, parameters=[], fields=new Map();
  const action=btn('Apply values','pri',applyValues), reset=btn('Discard edits','',()=>draw());
  action.type=reset.type='button';action.classList.add('mk-p-apply');reset.classList.add('mk-p-reset');actions.append(action,reset);body.append(note,list,status,actions);
  function message(text='',bad=false){status.textContent=text;status.classList.toggle('bad',bad);}
  function activate(b,fn){b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!b.disabled)fn();}});}
  const flip=()=>{body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));if(!body.hidden)draw();};
  toggle.addEventListener('click',flip);activate(toggle,flip);activate(action,applyValues);activate(reset,()=>draw());
  function dirty(){
    let changed=false,invalid=false;
    for(const p of parameters){const f=fields.get(p.name),v=recipeNumber(f.value),bad=v===null||v<p.min||v>p.max;invalid ||=bad;changed ||=!Object.is(v,p.value);f.setAttribute('aria-invalid',String(bad));}
    action.disabled=source===null||!changed||invalid;reset.disabled=!changed;
    message(invalid?'Correct the highlighted value to fit its declared range.':'',invalid);
  }
  function draw(){
    fields=new Map();list.replaceChildren();parameters=[];
    if(source===null){message('Build a valid script to edit its parameters.');actions.hidden=true;return;}
    const report=recipeParameters(source);
    if(!report.ok){message(report.errors.map(e=>'Line '+e.line+': '+e.message).join(' '),true);actions.hidden=true;return;}
    parameters=report.parameters;
    if(!parameters.length){message('No exposed values yet. Add a literal assignment such as width = 0.6 # @param 0.3 1.2 0.01 to your script.');actions.hidden=true;return;}
    actions.hidden=false;
    for(const p of parameters){
      const field=el('div','mk-p-field'),label=el('label','',p.name),range=el('small','mk-p-note',p.min+' to '+p.max+' · step '+p.step+' (script units)');
      const input=document.createElement('input');input.type='text';input.inputMode='decimal';input.autocomplete='off';input.spellcheck=false;input.id='mk-p-value-'+p.name;input.dataset.parameter=p.name;input.value=Object.is(p.value,-0)?'-0':String(p.value);label.htmlFor=input.id;range.id=input.id+'-range';input.setAttribute('aria-describedby',range.id);fields.set(p.name,input);
      input.addEventListener('input',dirty);input.addEventListener('keydown',e=>e.stopPropagation());input.addEventListener('keyup',e=>e.stopPropagation());
      const step=direction=>{
        // The step is a decimal increment, not a snapping lattice.
        const next=stepRecipeValue(input.value,p.step,direction,p.min,p.max);
        if(next!==null&&Number.isFinite(next))input.value=String(next);
        dirty();
      };
      const controls=el('div','mk-p-controls'),minus=el('button','','−'),plus=el('button','','+');
      for(const [b,d] of [[minus,-1],[plus,1]]){b.type='button';b.setAttribute('aria-label',(d<0?'Decrease ':'Increase ')+p.name);b.addEventListener('click',()=>step(d));activate(b,()=>step(d));}
      controls.append(minus,input,plus);field.append(label,controls,range);list.append(field);
    }
    dirty();
  }
  function applyValues(){
    if(action.disabled||source===null)return;
    const expected=source,values=Object.fromEntries([...fields].map(([name,input])=>[name,input.value])),r=apply(expected,values);
    if(!r.ok){message(r.errors.map(e=>(e.line?'Line '+e.line+': ':'')+e.message).join(' '),true);return;}
    message('Applied. Model Undo restores the previous recipe.');
  }
  return {setSource(value){source=typeof value==='string'?value:null;if(!body.hidden)draw();else{parameters=[];fields=new Map();list.replaceChildren();actions.hidden=true;}},show(){if(body.hidden)flip();else draw();},get parameters(){return parameters;}};
}
