import { fields, styles, movement } from './movement.js';
// Build, test and package the same level without switching to the console.
export function gamePanel(app, host) {
  const level = app.lv, records = [...app.entities.recs.values()];
  const count = type => records.filter(r => r.prefab === type).length;
  host.innerHTML = `<section class="ws-detail-section game-publish">
    <h4>Game settings</h4>
    ${records.length ? '' : `<button class="ws-detail-action" data-skyline>Build Skyline Run</button>
      <p>Editable parkour course · 12 coins in 75s. Replaces game settings. Undo to restore.</p>`}
    <label class="ws-field"><span>Title</span><input maxlength="90" data-game-name></label>
    <label class="ws-field"><span>Player</span><select data-game-camera><option value="default">Third person</option><option value="fps">First person</option></select></label>
    <label class="ws-field"><span>Movement</span><select data-motion>
      <option value="">Use local Tune</option>
      ${Object.keys(styles).map(k=>`<option>${k}</option>`).join('')}
      <option disabled>Custom</option></select></label>
    <details data-motion-fields><summary>Fine-tune movement</summary>
      <p>Third person · Shift to sprint, Z to walk. Changes save with the level.</p>
      ${fields.map(([key,label,min,max,step])=>`<label class="ws-field"><span>${label}</span><input type="number" data-motion-key="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}
    </details>
    <label class="ws-field"><span>Weapons · third person</span><select data-game-arms><option value="all">All of them</option><option value="none">Pickups only</option></select></label>
    <label class="ws-field"><span>First-person loadout</span><select data-game-weapon><option value="">Pickups only</option><option value="pistol">Pistol</option><option value="rifle">Rifle</option><option value="shotgun">Shotgun</option></select></label>
    <label class="ws-field"><span>SOMA balance · third person</span><select data-soma><option value="regular">Regular · 70 kg</option><option value="light">Light · 54 kg</option><option value="heavy">Heavy · 94 kg</option></select></label>
    <label class="ws-field"><span>Ground</span><select data-ground><option value="grid">Workshop grid</option><option value="grass">Grass</option><option value="dirt">Dirt</option><option value="sand">Sand</option><option value="reactive-sand">Reactive sand · wheel ruts</option><option value="snow">Snow</option><option value="concrete">Concrete</option><option value="asphalt">Asphalt</option><option value="wet">Wet asphalt · ray reflections</option></select></label>
    <label class="ws-field"><span>Lighting</span><select data-interior-light><option value="0">Exterior sky</option><option value="0.62">Interior daylight</option><option value="1">Interior practicals</option></select></label>
    <p>Interior reduces the broad sky fill. Add Spot lights and actual walls/openings to motivate light.</p>
    <p>Wet reflections trace up to 40 unrotated blocks or pillars.</p>
    <p>${records.length} objects · ${count('logic.mission')} missions · ${count('spawn.player') || 'No'} player starts</p>
    <details data-vehicle hidden><summary>Drive an imported GLB</summary>
      <p>Import your model in Assets first. Name each door and wheel separately for moving parts. Play to test. Save the project to keep assets.</p>
      <label class="ws-field">Car<select data-car></select></label>
      <label class="ws-field">Body<select data-body></select></label>
      <p data-car-status role="status"></p>
    </details>
    <button class="ws-detail-action" data-test-game>Play from spawn</button>
    </section><details class="ws-detail-section game-publish" data-course-panel></details>
    <section class="ws-detail-section game-publish"><h4>Save and publish</h4>
    <button class="ws-detail-action" data-save-game>Save editable level</button>
    <button class="ws-detail-action" data-open-game>Open level…</button>
    <p>Keep the project for imported assets and prefab definitions.</p>
    <button class="ws-detail-action" data-export-game>Publish game (HTML)</button>
    <p>Desktop browser · Procedural characters. Test custom assets offline before sharing.</p>
    </section>`;
  const q = s => host.querySelector(s);
  const skyline = q('[data-skyline]');
  if (skyline) skyline.onclick = () => {
    if (app.entities.recs.size) return gamePanel(app,host);
    const result = app.core.exec({cmd:'level.start',id:'skyline-run'});
    app.ui.toast(result.warnings?.[0] || result.msg,4500);
    if (host.isConnected) gamePanel(app,host);
  };
  const cars = records.filter(r=>r.prefab==='vehicle.car');
  if (cars.length) {
    const vehicle=q('[data-car]'), body=q('[data-body]'), note=q('[data-car-status]');
    q('[data-vehicle]').hidden=false;
    for (const r of cars) vehicle.add(new Option(r.tags[0] || r.id,r.id));
    body.add(new Option('Stock',''));
    for (const m of app.importer.list()) body.add(new Option(m.name || m.id,m.id));
    vehicle.onchange=()=>{ body.value=app.entities.recs.get(vehicle.value)?.parameters.assetId || ''; };
    vehicle.onchange();
    body.onchange=async()=>{
      const id=vehicle.value, assetId=body.value, scene=app.entities.recs, car=scene.get(id);
      body.disabled=vehicle.disabled=true;
      try {
        if (assetId) await app.assets.ensure(assetId);
        if (app.entities.recs.get(id)!==car) return;
        const result=app.core.exec({cmd:'entity.set',id,parameters:{assetId}});
        note.textContent=result.ok?'Body set for Play.':result.msg;
      } catch (e) { note.textContent=e.message; vehicle.onchange(); }
      finally { body.disabled=vehicle.disabled=false; }
    };
  }
  const title = q('[data-game-name]'), camera = q('[data-game-camera]'), weapon = q('[data-game-weapon]'), arms = q('[data-game-arms]'), soma = q('[data-soma]');
  function change(label, before, after, apply) {
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    apply(after);
    app.core.push({label, undo: () => apply(before), redo: () => apply(after)});
    app.ui.updHist();
  }
  const ground = q('[data-ground]');
  ground.value = app.levelSurface;
  ground.onchange = () => change('Level surface',app.levelSurface,ground.value,value => app.setLevelSurface(value));
  const lighting=q('[data-interior-light]');const currentLight=app.env.p.interiorLight||0;lighting.value=currentLight<.31?'0':currentLight<.81?'0.62':'1';lighting.onchange=()=>change('Interior lighting',app.env.p.interiorLight||0,+lighting.value,value=>app.env.set({interiorLight:value}));
  title.value = app.name;
  title.onchange = () => {
    change('Game title',app.name,title.value.trim() || app.name,value => { app.name=value; app.ui.brand(); });
    const lighting=q('[data-interior-light]');const currentLight=app.env.p.interiorLight||0;lighting.value=currentLight<.31?'0':currentLight<.81?'0.62':'1';lighting.onchange=()=>change('Interior lighting',app.env.p.interiorLight||0,+lighting.value,value=>app.env.set({interiorLight:value}));
  title.value = app.name;
  };
  soma.value = level.profile || 'regular';
  soma.onchange = () => change('SOMA balance',level.profile,soma.value,value => { level.profile=value; });
  camera.value = level.plan?.mode || 'default';
  weapon.value = level.plan?.loadout?.[0] || '';
  weapon.disabled = camera.value !== 'fps';
  arms.value = level.plan?.weapons || 'all'; arms.disabled = !weapon.disabled;
  soma.disabled = !weapon.disabled;
  const style = q('[data-motion]'), inputs = host.querySelectorAll('[data-motion-key]');
  function applyPlan(plan) {
    level.plan = plan;
    camera.value = plan?.mode || 'default';
    weapon.value = plan?.loadout?.[0] || '';
    arms.value = plan?.weapons || 'all';
    weapon.disabled = camera.value !== 'fps';
    soma.disabled = arms.disabled = style.disabled = !weapon.disabled;
    q('[data-motion-fields]').hidden = style.disabled;
    const values = movement(plan?.movement);
    style.value = !plan?.movement ? '' : Object.keys(styles).find(k =>
      JSON.stringify(movement(styles[k])) === JSON.stringify(values)) || 'Custom';
    for (const input of inputs) input.value = values[input.dataset.motionKey];
  }
  applyPlan(level.plan);
  function setMotion(values) {
    const plan = {...(level.plan || {mode:'default',weapons:'all'})};
    if (values) plan.movement = movement(values);
    else delete plan.movement;
    change('Movement',level.plan,plan,applyPlan);
    applyPlan(level.plan);
  }
  style.onchange = () => setMotion(styles[style.value]);
  for (const input of inputs) input.onchange = () => {
    if (!Number.isFinite(input.valueAsNumber)) return applyPlan(level.plan);
    setMotion({...level.plan?.movement,[input.dataset.motionKey]:input.valueAsNumber});
  };
  camera.onchange = weapon.onchange = arms.onchange = () => {
    const plan = camera.value === 'fps' ? {mode:'fps',loadout:weapon.value ? [weapon.value] : []}
      : {mode:'default',weapons:arms.value,...(level.plan?.skate ? {skate:true} : {})};
    if (level.plan?.movement) plan.movement = level.plan.movement;
    change('Player settings',level.plan,plan,applyPlan);
  };
  coursePanel(app,q('[data-course-panel]'),records);
  q('[data-test-game]').onclick = level.play;
  q('[data-save-game]').onclick = level.saveFile;
  q('[data-open-game]').onclick = level.openFile;
  q('[data-export-game]').onclick = () => window.n0.workspace.publishGame();
}

function coursePanel(app, host, records) {
  const zones = records.filter(r => r.prefab === 'logic.zone');
  const mission = records.find(r => r.prefab === 'logic.mission' && r.tags?.includes('checkpoint-course'));
  host.innerHTML = `<summary>Checkpoint course · ${zones.length} zones</summary>
    <p>Place Trigger zones in Level kit, then arrange them in crossing order.</p><ol></ol>
    <label class="ws-field"><span>Seconds (0 for unlimited)</span><input type="number" min="0" max="3600" step="1" value="90"></label>
    <button data-course class="ws-detail-action">${mission ? 'Update' : 'Create'} course</button>`;
  const seconds = host.querySelector('input'), list = host.querySelector('ol'), button = host.querySelector('button');
  if (mission) {
    seconds.value = mission.parameters.limit;
    let rules;
    try { rules = JSON.parse(mission.parameters.rules || '[]'); } catch { rules = []; }
    const order = Array.isArray(rules) ? rules.map(r => r?.when?.zoneId).filter(Boolean) : [];
    const rank = r => order.includes(r.id) ? order.indexOf(r.id) : Infinity;
    zones.sort((a,b) => rank(a) - rank(b));
  }
  function draw() {
    list.replaceChildren();
    zones.forEach((z,i) => {
      const li = document.createElement('li'), move = document.createElement('button');
      move.type = 'button'; move.textContent = '↑'; move.disabled = !i;
      move.setAttribute('aria-label','Move ' + z.id + ' earlier');
      move.onclick = () => { zones.splice(i-1,0,...zones.splice(i,1)); draw(); };
      li.append(move, document.createTextNode(z.parameters.zone + ' · ' + z.id));
      list.appendChild(li);
    });
  }
  draw(); button.disabled = zones.length === 0;
  button.onclick = () => {
    if (!seconds.reportValidity()) return;
    const objective = i => ({objective:'gate'+i,text:(i+1)+' / '+zones.length+' · '+zones[i].parameters.zone});
    const rules = [{when:{event:'mission.started'},once:true,then:[objective(0)]}];
    zones.forEach((zone,i) => {
      const key = 'gate'+i;
      rules.push({when:{event:'zone.enter',actor:'player',zoneId:zone.id},once:true,
        if:i ? [{flag:'gate'+(i-1)}] : [],
        then:[{set:key},{done:key},i+1<zones.length ? objective(i+1) : {complete:'Course finished'}]});
    });
    const parameters = {title:app.name,limit:Number(seconds.value),autostart:true,rules:JSON.stringify(rules)};
    const panel = host.parentNode;
    const result = app.core.exec(mission ? {cmd:'entity.set',id:mission.id,parameters} :
      {cmd:'entity.create',prefab:'logic.mission',tags:['checkpoint-course'],parameters});
    app.ui.toast(result.ok ? 'Course ready. Play to test.' : result.msg);
    if (result.ok) { app.ui.updHist(); if (panel.isConnected) gamePanel(app,panel); }
  };
}
