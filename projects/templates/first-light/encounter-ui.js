// FIRST LIGHT: the conversation panel (what the player sees) and the Encounter Editor (what a designer uses, from the pause menu or Settings).
// Both are thin: every change goes through the same `encounter.*` commands an agent uses (execEncounter), so the panel adds no rules of its own.
import {sharedSet} from './encounters.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// one entry for commands: authored-data commands first, then runtime ones. Returns undefined for anything that is not an encounter command.
export function execEncounter(session,c){
 if(!c||typeof c.cmd!=='string'||!c.cmd.startsWith('encounter.'))return undefined;
 const set=session?session.encounterSet:sharedSet();let r=set.exec(c);if(r===null&&session)r=session.encounters.exec(c);
if((r===null||r===undefined)&&!session)return{ok:false,msg:'"'+c.cmd+'" needs a running world. Open First Light, then run it again. Authoring commands work now.'};
 return r===null||r===undefined?{ok:false,msg:'Unknown encounter command "'+c.cmd+'". Try encounter.list, .get, .create, .set, .move, .outcome.add, .outcome.remove, .undo, .explain.'}:r;
}
export const ENCOUNTER_COMMANDS={
 'encounter.list':'{} -> every authored encounter (id, name, rev, place, mode, outcomes).','encounter.get':'{id} -> the whole definition.','encounter.validate':'{id | encounter} -> problems in plain words.',
 'encounter.create':'{encounter:{name, place:{kind:"street"|"shop"|"interior", x, z}, start:{mode:"player"|"ambient", radius, prompt}, when:{time:[from,to], weather, facts:[{fact, is}]}, actors:[{role, ref | spawn:{x,z}}], beats, outcomes, repeat, timeout, leave}} -> a new encounter; missing parts are filled with a working default.',
 'encounter.set':'{id, path:"start.radius"|"when.time"|"beats.0.text"|..., value} -> change one field. Validated whole; nothing changes if it is invalid. One undo step.',
 'encounter.move':'{id, x, z, kind?} -> move the encounter, its spawned actors and exit points together.','encounter.outcome.add':'{id, label, set?:{fact:value}, moves?, line?:{role,text}, choice?:{beat?, label}} -> a new outcome and (with choice) the button that reaches it.',
 'encounter.outcome.remove':'{id, outcome} -> remove an outcome and its buttons.','encounter.remove':'{id} -> remove an encounter (its id is retired, never reused).','encounter.undo':'{} -> undo the last authoring change.','encounter.redo':'{}','encounter.reset':'{} -> back to the shipped encounters (one undo step).',
 'encounter.export':'{} -> the authored set as one document.','encounter.import':'{doc} -> replace the authored set.',
 'encounter.explain':'{id?, log?} -> why each encounter is eligible, blocked, active or selected, plus the recent decision log.','encounter.state':'{} -> progress (facts, counts, outcomes), the open conversation and what can be started.',
 'encounter.start':'{id} -> start it now if eligible.','encounter.choose':'{choice} -> answer the open conversation (choice id or 1-based number).','encounter.cancel':'{} -> close the conversation without an outcome.','encounter.seed':'{seed} -> the seed for ambient choice.','encounter.progress.reset':'{} -> forget what happened (facts, counts); authored data is unchanged.'};

// ---------- the conversation ----------
export function paintDialogue(g){
 const d=g.session.encounters.dialogue,el=g.$('.fl-dialogue'),sig=d?d.encounter+d.beat+d.text:'';if(sig===g.dlgSig)return;g.dlgSig=sig;
 if(!d){el.hidden=true;el.innerHTML='';return;}
 el.hidden=false;el.innerHTML=`<div class="fl-dlg-head"><span class="fl-kicker">${esc(d.name)}</span><b>${esc(d.role.replace(/_/g,' '))}</b></div><p>${esc(d.text)}</p><div class="fl-dlg-choices">${d.choices.map((c,i)=>`<button type="button" data-act="enc:choose:${esc(c.id)}"><kbd>${i+1}</kbd>${esc(c.label)}</button>`).join('')}</div><button type="button" class="fl-dlg-leave" data-act="enc:cancel">Walk away <kbd>Esc</kbd></button>`;
}

// ---------- the editor ----------
const STATUS={eligible:'ready',blocked:'blocked',active:'running'};
const field=(label,body)=>`<label class="fl-enc-f"><span>${esc(label)}</span>${body}</label>`;
const num=(path,v,o={})=>`<input type="number" inputmode="decimal" data-set="${path}" data-type="number" value="${esc(v)}" step="${o.step||1}" ${o.min!==undefined?`min="${o.min}"`:''} ${o.max!==undefined?`max="${o.max}"`:''}>`;
const txt=(path,v)=>`<input type="text" data-set="${path}" data-type="text" value="${esc(v)}" maxlength="140">`;
const sel=(path,v,opts)=>`<select data-set="${path}" data-type="text">${opts.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
export function renderEncounterEditor(g){
 const set=g.session.encounterSet,rt=g.session.encounters,st=g.enc=g.enc||{sel:null,msg:''};
 if(!set.get(st.sel))st.sel=set.list[0]&&set.list[0].id;
 const e=set.get(st.sel),ex=rt.explain(),row=id=>ex.find(x=>x.id===id)||{};
 const list=set.list.map(x=>{const r=row(x.id),once=x.repeat.mode==='once'&&r.count>0;return `<button type="button" class="fl-enc-item${x.id===st.sel?' on':''}" data-act="enc:pick:${esc(x.id)}"><b>${esc(x.name)}</b><small>${esc(x.place.kind)} · ${x.start.mode}</small><i data-state="${once?'done':r.status||''}">${once?'done':STATUS[r.status]||r.status||''}</i></button>`;}).join('');
 let body='<p class="fl-enc-empty">No encounters. Add one at your position.</p>';
 if(e){
  const r=row(e.id),why=r.reasons?r.reasons.join('; '):'',facts=Object.entries(rt.progress.facts).map(([k,v])=>`${esc(k)} = ${esc(v)}`).join(' · ')||'none yet',p=rt.pr(e.id);
  const time=e.when.time;
  body=`<div class="fl-enc-why" data-state="${esc(r.status)}"><b>${esc(STATUS[r.status]||r.status||'')}</b> ${esc(why)}${r.selected?' · selected by seed':''}<small>Happened ${p.count}× ${p.outcome?'· last outcome "'+esc(p.outcome)+'"':''} · facts: ${facts}</small></div>
  <div class="fl-enc-grid">
   ${field('Name',txt('name',e.name))}
   ${field('Where',sel('place.kind',e.place.kind,['street','shop','interior']))}
   <div class="fl-enc-f"><span>Position</span><div class="fl-enc-pos"><code>${e.place.x.toFixed(1)}, ${e.place.z.toFixed(1)}</code><button type="button" data-act="enc:here">Move here</button></div></div>
   ${field('Starts',sel('start.mode',e.start.mode,['player','ambient']))}
   ${field('Trigger radius (m)',num('start.radius',e.start.radius,{min:1,max:80}))}
   ${field('Button text',txt('start.prompt',e.start.prompt||''))}
   <div class="fl-enc-f"><span>Time of day</span><div class="fl-enc-time"><label><input type="checkbox" data-time="any" ${time?'':'checked'}> Any</label><input type="number" inputmode="decimal" data-time="from" value="${time?time[0]:7}" min="0" max="24" step="0.5" aria-label="From hour"><input type="number" inputmode="decimal" data-time="to" value="${time?time[1]:19}" min="0" max="24" step="0.5" aria-label="To hour"></div></div>
   ${field('Weather',sel('when.weather',e.when.weather,['any','dry','rain']))}
   ${field('Repeats',sel('repeat.mode',e.repeat.mode,['once','repeatable']))}
   ${field('Cooldown (s)',num('repeat.cooldown',e.repeat.cooldown,{min:0,max:3600}))}
   ${field('Timeout (s, 0 none)',num('timeout.seconds',e.timeout.seconds,{min:0,max:600}))}
  </div>
  <h3>Dialogue</h3>
  ${e.beats.map((b,i)=>`<div class="fl-enc-beat"><span class="fl-kicker">${esc(b.id)} · ${esc(b.role)}</span><textarea data-set="beats.${i}.text" data-type="text" rows="2" maxlength="240">${esc(b.text)}</textarea>${b.variants.map((v,j)=>`<div class="fl-enc-var"><small>if ${esc(v.if.fact)} = ${esc(v.if.is??'…')}</small><textarea data-set="beats.${i}.variants.${j}.text" data-type="text" rows="2" maxlength="240">${esc(v.text)}</textarea></div>`).join('')}${b.choices.map((c,j)=>`<div class="fl-enc-choice">${txt(`beats.${i}.choices.${j}.label`,c.label)}<small>${c.outcome?'→ '+esc((e.outcomes.find(o=>o.id===c.outcome)||{}).label||c.outcome):'→ beat '+esc(c.goto)}</small></div>`).join('')}</div>`).join('')}
  <h3>Outcomes</h3>
  ${e.outcomes.map((o,i)=>`<div class="fl-enc-out"><div>${txt(`outcomes.${i}.label`,o.label)}<small>${Object.keys(o.set||{}).length?'sets '+esc(Object.entries(o.set).map(([k,v])=>k+' = '+v).join(', ')):'sets nothing'}${o.line?' · says “'+esc(o.line.text)+'”':''}</small></div><button type="button" data-act="enc:rmout:${esc(o.id)}" aria-label="Remove outcome ${esc(o.label)}" ${e.outcomes.length<2?'disabled':''}>Remove</button></div>`).join('')}
  <div class="fl-enc-add"><input type="text" class="fl-enc-new" placeholder="New outcome, e.g. Offered a lift" maxlength="60"><input type="text" class="fl-enc-newfact" placeholder="fact it sets, e.g. delivery=lift" maxlength="60"><button type="button" data-act="enc:addout">Add outcome</button></div>
  <div class="fl-enc-actions"><button type="button" data-act="enc:try">Try it now</button><button type="button" data-act="enc:remove" class="danger">Delete encounter</button></div>`;
 }
 const lg=rt.log.slice(-5).reverse().map(l=>`<li><b>${esc(l.verdict)}</b> ${esc(l.id.replace(/^enc\./,''))} <small>${esc(l.why)}</small></li>`).join('');
 g.modalEl.innerHTML=`<div class="fl-screen fl-enc"><header><button type="button" class="fl-close" data-act="resume" aria-label="Close the editor">✕</button><h2>Encounters</h2><div class="fl-enc-tools"><button type="button" data-act="enc:undo" ${set.undoStack.length?'':'disabled'}>Undo</button><button type="button" data-act="enc:redo" ${set.redoStack.length?'':'disabled'}>Redo</button><button type="button" data-act="enc:new">Add here</button></div></header>
 <div class="fl-body fl-enc-body"><nav class="fl-enc-list" aria-label="Encounters">${list}</nav><section class="fl-enc-detail" aria-live="polite"><p class="fl-enc-msg" role="status">${esc(st.msg)}</p>${body}<details class="fl-enc-log"><summary>Why things happened</summary><ul>${lg||'<li><small>Nothing yet. Walk near an encounter.</small></li>'}</ul><div class="fl-enc-seed">${field('Seed for ambient choice',`<input type="number" data-seed value="${rt.progress.seed}" step="1">`)}<button type="button" data-act="enc:resetprogress">Reset progress</button><button type="button" data-act="enc:resetset">Restore shipped encounters</button></div></details></section></div></div>`;
}
const run=(g,c)=>{const r=execEncounter(g.session,c);g.enc.msg=r.ok===false?r.msg:(r.msg||'');renderEncounterEditor(g);return r;};
const parseFact=s=>{const m=String(s||'').trim().match(/^([a-z][a-z0-9_]{0,23})\s*=\s*(.+)$/i);return m?{[m[1]]:isNaN(+m[2])?m[2].trim():+m[2]}:{};};
// an editor button (data-act="enc:...")
export function encAction(g,a){
 const set=g.session.encounterSet,st=g.enc=g.enc||{sel:null,msg:''},[,cmd,arg]=a.match(/^enc:([a-z]+):?(.*)$/)||[];
 const P=g.session.player,sel=st.sel;
 if(cmd==='pick'){st.sel=arg;st.msg='';return renderEncounterEditor(g);}
 if(cmd==='here')return run(g,{cmd:'encounter.move',id:sel,x:+P.x.toFixed(1),z:+P.z.toFixed(1)});
 if(cmd==='new'){const r=run(g,{cmd:'encounter.create',encounter:{name:'New encounter',place:{kind:'street',x:+P.x.toFixed(1),z:+P.z.toFixed(1)}}});if(r.ok){st.sel=r.id;renderEncounterEditor(g);}return;}
 if(cmd==='remove')return run(g,{cmd:'encounter.remove',id:sel});
 if(cmd==='undo')return run(g,{cmd:'encounter.undo'});if(cmd==='redo')return run(g,{cmd:'encounter.redo'});
 if(cmd==='rmout')return run(g,{cmd:'encounter.outcome.remove',id:sel,outcome:arg});
 if(cmd==='addout'){const label=g.modalEl.querySelector('.fl-enc-new').value.trim()||'New outcome',fact=parseFact(g.modalEl.querySelector('.fl-enc-newfact').value);return run(g,{cmd:'encounter.outcome.add',id:sel,label,set:fact,choice:{label}});}
 if(cmd==='resetprogress'){g.session.encounters.resetProgress();st.msg='Progress cleared.';return renderEncounterEditor(g);}
 if(cmd==='resetset')return run(g,{cmd:'encounter.reset'});
 if(cmd==='try'){g.open(null);const r=g.session.encounters.start(sel,'player');g.notify(r.ok?'':r.msg,4);return;}
 if(cmd==='choose'){const r=g.session.encounters.choose(arg);if(r&&r.ok===false)g.notify(r.msg);return;}
 if(cmd==='cancel'){g.session.encounters.cancel('walked away');return;}
 if(cmd==='key'){const d=g.session.encounters.dialogue;if(d&&d.choices[+arg-1])g.session.encounters.choose(d.choices[+arg-1].id);return;}
}
// a field changed in the editor
export function encChange(g,el){
 const st=g.enc,e=g.session.encounterSet.get(st&&st.sel);if(el.matches('[data-seed]')){g.session.encounters.setSeed(+el.value||1);return;}
 if(!e)return;let c;
 if(el.dataset.time){const box=g.modalEl.querySelector('[data-time=any]'),f=g.modalEl.querySelector('[data-time=from]'),t=g.modalEl.querySelector('[data-time=to]');c={cmd:'encounter.set',id:e.id,path:'when.time',value:box.checked?null:[+f.value,+t.value]};}
 else if(el.dataset.set){let v=el.value;if(el.dataset.type==='number')v=+v;c={cmd:'encounter.set',id:e.id,path:el.dataset.set,value:v};}
 else return;
 run(g,c);
}
