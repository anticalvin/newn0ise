// No separate runtime: these controls edit the actual scene controller contract.
import {MOVEMENT_FIELDS,MOVEMENT_PRESETS,canAuthorMovement} from './movement-profile.js';
const GROUPS=[['Pace',['walk','jog','run','accel','decel','airAccel']],['Jump',['jump','gUp','gCut','gDown','coyote','jbuf']],['Camera',['distance','camFollow','camFollowY','camRot','camZoom','fov','shake']]];
export function movementPanel(app,host){
  const result=app.core.exec({cmd:'movement.get'}),stored=result.profile,selected=stored||MOVEMENT_PRESETS.balanced;
  host.innerHTML=`<summary>Player movement &amp; camera</summary><p>Author the native Blank player, with the existing gait, balance, ground contacts and Human or Basic body. Test unarmed walking, sprinting, stairs, jumping and crouch directly in Play.</p>
    <label class="ws-field"><span>Controller preset</span><select data-move-preset><option value="legacy">Legacy · engine Tune</option><option value="balanced">Balanced</option><option value="responsive">Responsive</option><option value="deliberate">Deliberate</option><option value="parkour">Parkour</option><option value="custom">Custom</option></select></label>
    ${GROUPS.map(([title,keys])=>`<h4>${title}</h4>${keys.map(key=>{const [name,min,max,step]=MOVEMENT_FIELDS[key];return `<label class="ws-field"><span>${name}</span><input data-move-field="${key}" type="number" min="${min}" max="${max}" step="${step}"></label>`;}).join('')}`).join('')}
    <button class="ws-detail-action" type="button" data-move-apply>Apply controller</button>
    <p data-move-status role="status">Profile applies to local unarmed Blank locomotion; vehicles, city, combat and imported controllers keep their native settings.</p>`;
  const preset=host.querySelector('[data-move-preset]'),fields=[...host.querySelectorAll('[data-move-field]')],apply=host.querySelector('[data-move-apply]'),status=host.querySelector('[data-move-status]');
  const match=p=>Object.keys(MOVEMENT_PRESETS).find(k=>JSON.stringify(MOVEMENT_PRESETS[k])===JSON.stringify(p));
  preset.value=!stored?'legacy':match(stored)||'custom';
  const fill=p=>fields.forEach(el=>{el.value=p[el.dataset.moveField];});
  fill(selected);
  preset.onchange=()=>{if(preset.value!=='custom')fill(MOVEMENT_PRESETS[preset.value]||MOVEMENT_PRESETS.balanced);};
  fields.forEach(el=>el.oninput=()=>{preset.value='custom';});
  const editable=canAuthorMovement(app);for(const e of [preset,apply,...fields])e.disabled=!editable;
  apply.onclick=()=>{
    if(!canAuthorMovement(app)){status.textContent='Stop Play before authoring movement.';return;}
    if(fields.some(e=>!e.reportValidity()))return;
    const p={version:1,...Object.fromEntries(fields.map(e=>[e.dataset.moveField,e.valueAsNumber]))};
    const r=app.core.exec(preset.value==='legacy'?{cmd:'movement.set',preset:'legacy'}:{cmd:'movement.set',profile:p});
    if(host.isConnected)status.textContent=r.msg;
    app.ui.updHist();app.ui.toast(r.msg);
  };
}
