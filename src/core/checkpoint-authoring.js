// Author a simple ordered walking course using the existing logic.zone and RuleWorld.
// This is a compiler to existing JSON rules, not a new game/runtime or hidden save format.
export const checkpointZones = records => [...records].filter(r=>r.prefab==='logic.zone').map(r=>({id:r.id, name:r.parameters.zone}));
const LIMIT=24, prefix='course.v1.';
export function checkpointRules(mission, steps, zones) {
  if(typeof mission!=='string'||!mission||!Array.isArray(steps)||steps.length<1||steps.length>LIMIT)throw Error('Choose 1–24 trigger zones.');
  const available=new Set(zones.map(z=>z.id)),seen=new Set();
  const clean=steps.map((s,i)=>{
    if(!s||typeof s.zone!=='string'||!available.has(s.zone)||seen.has(s.zone))throw Error(`Checkpoint ${i+1} needs a different existing trigger zone.`);
    seen.add(s.zone);const text=typeof s.text==='string'?s.text.trim():'';
    if(!text||text.length>120)throw Error(`Checkpoint ${i+1} needs a label (1–120 characters).`);
    return {zone:s.zone,text};
  });
  const start={id:prefix+'start',when:{event:'mission.started',mission},once:true,then:clean.map((s,i)=>({objective:prefix+i,text:s.text}))};
  return [start,...clean.map((s,i)=>({id:prefix+'step'+i,when:{event:'zone.enter',zoneId:s.zone,actor:'player'},once:true,...(i?{if:[{objective:prefix+(i-1),done:true}]}:{}),then:[{done:prefix+i},...(i===clean.length-1?[{complete:'Course complete'}]:[])]}))];
}
// Only round-trip a previously authored, exactly equivalent course. Never replace hand-written rules.
export function readCheckpointRules(mission,raw) {
  let rules;try{rules=JSON.parse(raw||'[]');}catch{return null;}
  if(Array.isArray(rules)&&rules.length===0)return [];
  if(!Array.isArray(rules)||rules.length<2||rules.length>LIMIT+1||!Array.isArray(rules[0]?.then))return null;
  try{const steps=rules.slice(1).map((r,i)=>({zone:r.when.zoneId,text:rules[0].then[i].text}));
    const expected=checkpointRules(mission,steps,steps.map(s=>({id:s.zone})));
    const canonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    return canonical(expected)===canonical(rules)?steps:null;
  }catch{return null;}
}
// Compact inspector: choose real scene zone IDs, order the course, then explicitly commit one edit.
export function checkpointInspector({mission,records,raw,onApply}) {
  const doc=document,el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const main=el('section','','ws-form');main.dataset.checkpointAuthoring='';
  const intro=el('p','Create an ordered route through placed Trigger zone objects. The existing mission engine handles progress, HUD and time limit.');main.append(intro);
  let steps=readCheckpointRules(mission,raw);if(steps===null){main.append(el('p','Custom rules are present. Edit them below; the course builder will not overwrite them.'));return main;}
  steps=steps.map(x=>({...x}));const zones=checkpointZones(records);const list=el('div'),status=el('p');status.role='status';status.setAttribute('aria-live','polite');
  const add=el('button','Add checkpoint','ws-detail-action'),apply=el('button','Apply course','ws-detail-action');add.type=apply.type='button';add.dataset.courseAdd='';apply.dataset.courseApply='';main.append(list,add,apply,status);
  const render=()=>{list.replaceChildren();steps.forEach((s,i)=>{
    const row=el('div');row.style.cssText='border-top:1px solid #8884;padding:8px 0;display:grid;gap:5px';row.append(el('strong',`Checkpoint ${i+1}`));
    const zone=el('select');zone.setAttribute('aria-label',`Checkpoint ${i+1} trigger zone`);zone.dataset.courseZone=String(i);
    const blank=el('option','Choose trigger zone');blank.value='';zone.append(blank);for(const z of zones){const o=el('option',`${z.name} · ${z.id}`);o.value=z.id;zone.append(o);}if(s.zone&&!zones.some(z=>z.id===s.zone)){const missing=el('option',`Missing zone · ${s.zone}`);missing.value=s.zone;zone.append(missing);}zone.value=s.zone;
    const label=el('input');label.type='text';label.maxLength=120;label.setAttribute('aria-label',`Checkpoint ${i+1} objective`);label.dataset.courseText=String(i);label.value=s.text;label.oninput=()=>{s.text=label.value;validate();};zone.onchange=()=>{s.zone=zone.value;if(!s.text){s.text=zones.find(z=>z.id===s.zone)?.name||'';label.value=s.text;}validate();};row.append(zone,label);
    const actions=el('div','','ws-spawn-grid');for(const [name,fn,disabled] of [['Move up',()=>{[steps[i-1],steps[i]]=[steps[i],steps[i-1]];render();},i===0],['Move down',()=>{[steps[i],steps[i+1]]=[steps[i+1],steps[i]];render();},i===steps.length-1],['Remove',()=>{steps.splice(i,1);render();},false]]){const b=el('button',name);b.type='button';b.disabled=disabled;b.onclick=fn;actions.append(b);}row.append(actions);list.append(row);
  });validate();};
  const validate=()=>{add.disabled=steps.length>=LIMIT||steps.length>=zones.length;try{checkpointRules(mission,steps,zones);apply.disabled=false;status.textContent=`${steps.length} checkpoints · enter each in order while playing. Apply to commit one undoable edit.`;}catch(e){apply.disabled=true;status.textContent=zones.length?'Choose a different trigger and label for each checkpoint.':'Place Trigger zones in Build → Game, then return to this mission.';if(steps.length)status.textContent=e.message;}};
  add.onclick=()=>{const z=zones.find(z=>!steps.some(s=>s.zone===z.id));if(!z)return;steps.push({zone:z.id,text:z.name});render();};apply.onclick=()=>{try{checkpointRules(mission,steps,zones);onApply(steps.map(s=>({...s})));}catch(e){status.textContent=e.message;}};render();return main;
}
