// Schema-driven inspector: one form builder for every declared parameter list (prefab parameters, data components, anything a Module registers).
// A field is {name, type, label, group, min, max, step, default, options} (schema.js). The form never talks to the scene: it calls onCommit(name, value) and the caller sends an
// ordinary command (entity.set), so validation, undo and saving are the gateway's. Nothing here is bespoke per prefab: a new prefab or component with a schema gets its fields for free.
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const num = v => (v === '' || v == null ? NaN : Number(v));
const fmt = v => (typeof v === 'number' ? String(+v.toFixed(4)) : v);

// fields: schema list. values: current values by name. opt: {assets:()=>[{ref,label}], onCommit(name,value)->void, idPrefix}
export function schemaForm(fields, values, opt = {}) {
  const form = el('div', 'ws-form'), id = (opt.idPrefix || 'f') + '-';
  const commit = (f, v) => opt.onCommit && opt.onCommit(f.name, v);
  let group = null;
  for (const f of fields) {
    if (f.group && f.group !== group && f.group !== 'Parameters') { group = f.group; form.appendChild(el('h5', '', esc(group))); }
    const row = el('label', 'ws-field'), cur = values && values[f.name] !== undefined ? values[f.name] : f.default, label = f.label || f.name;
    row.dataset.field = f.name; row.dataset.type = f.type;
    const name = el('span', '', esc(label)); row.appendChild(name);
    let input;
    switch (f.type) {
      case 'number': case 'int': {
        input = el('input'); input.type = 'number'; input.value = fmt(cur); if (f.min != null) input.min = f.min; if (f.max != null) input.max = f.max; input.step = f.type === 'int' ? 1 : (f.step || 'any'); input.inputMode = 'decimal';
        input.onchange = () => { const v = num(input.value); if (!Number.isFinite(v)) { input.value = fmt(cur); return; } commit(f, f.type === 'int' ? Math.round(v) : v); }; break; }
      case 'bool': {
        row.classList.add('ws-field-bool'); input = el('button'); input.type = 'button'; input.setAttribute('aria-pressed', String(!!cur)); input.textContent = cur ? 'On' : 'Off';
        input.onclick = () => commit(f, !cur); break; }
      case 'color': {
        input = el('input'); input.type = 'color'; input.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : f.default; input.onchange = () => commit(f, input.value); break; }
      case 'enum': {
        input = el('select'); for (const o of f.options || []) { const op = el('option'); op.value = o; op.textContent = o; if (o === cur) op.selected = true; input.appendChild(op); }
        input.onchange = () => commit(f, input.value); break; }
      case 'vec3': {
        input = el('div', 'ws-vec'); const cur3 = Array.isArray(cur) ? cur : [0, 0, 0], boxes = [0, 1, 2].map(i => { const b = el('input'); b.type = 'number'; b.step = f.step || 'any'; b.inputMode = 'decimal'; b.value = fmt(cur3[i]); b.setAttribute('aria-label', label + ' ' + 'XYZ'[i]); if (f.min != null) b.min = f.min; if (f.max != null) b.max = f.max; input.appendChild(b); return b; });
        boxes.forEach(b => { b.onchange = () => { const v = boxes.map(x => num(x.value)); if (!v.every(Number.isFinite)) { boxes.forEach((x, i) => { x.value = fmt(cur3[i]); }); return; } commit(f, v); }; }); break; }
      case 'asset': {
        input = el('select'); const list = (opt.assets ? opt.assets() : []).slice(); if (cur && !list.some(a => a.ref === cur)) list.unshift({ ref: cur, label: cur + ' (not in project)', missing: true });
        if (!cur) { const op = el('option'); op.value = ''; op.textContent = 'None'; input.appendChild(op); }
        for (const a of list) { const op = el('option'); op.value = a.ref; op.textContent = a.label || a.ref; if (a.ref === cur) op.selected = true; input.appendChild(op); }
        if (list.some(a => a.ref === cur && a.missing)) row.classList.add('ws-field-missing');
        input.onchange = () => commit(f, input.value); break; }
      default: { input = el('input'); input.type = 'text'; input.value = cur == null ? '' : String(cur); input.onchange = () => commit(f, input.value); }
    }
    if (input.tagName !== 'DIV') { input.id = id + f.name; input.setAttribute('aria-label', label); }
    row.appendChild(input); form.appendChild(row);
  }
  return form;
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// the transform of an entity as a schema, so position, rotation (degrees) and scale are edited by the same form code
export const TRANSFORM_FIELDS = [
  { name: 'position', type: 'vec3', label: 'Position (m)', group: 'Transform', step: 0.1, default: [0, 0, 0] },
  { name: 'rotationDeg', type: 'vec3', label: 'Rotation (deg)', group: 'Transform', step: 5, default: [0, 0, 0] },
  { name: 'scale', type: 'vec3', label: 'Scale', group: 'Transform', step: 0.1, min: 0.01, max: 100, default: [1, 1, 1] },
];
export const transformValues = rec => ({ position: rec.transform.position, rotationDeg: rec.transform.rotation.map(r => +(r * 180 / Math.PI).toFixed(3)), scale: rec.transform.scale });
