// Streaming debug overlay: loaded sectors as a small map (green = real, blue = impostor, grey = planned/unloaded, orange = loading), pool usage, memory estimate and queue length.
// Off by default. ?debug=1 or ?stream_overlay=1 turns it on, or core command stream.overlay {on:true}.
export function createOverlay(S) {
  let el = null, cv = null, g = null, txt = null, n = 0; const o = { on: false };
  o.show = on => {
    o.on = !!on; if (!on) { if (el) el.style.display = 'none'; return; } if (typeof document === 'undefined') return;
    if (!el) { el = document.createElement('div'); el.id = 'streamdbg'; el.style.cssText = 'position:fixed;right:8px;top:8px;z-index:9;padding:6px;font:10px/1.35 ui-monospace,monospace;color:#ede8df;background:rgba(10,11,13,.72);border-radius:8px;pointer-events:none;max-width:200px'; cv = document.createElement('canvas'); cv.width = cv.height = 160; cv.style.cssText = 'display:block;width:160px;height:160px;margin-bottom:4px'; g = cv.getContext('2d'); txt = document.createElement('pre'); txt.style.cssText = 'margin:0;font:inherit;white-space:pre-wrap'; el.append(cv, txt); document.body.appendChild(el); }
    el.style.display = 'block';
  };
  o.update = () => {
    if (!el || ++n % 10) return; const r = S.report(), grid = S.grid, P = S.a.player; if (!grid) return; const cx = P ? P.pos.x : 0, cz = P ? P.pos.z : 0;
    g.clearRect(0, 0, 160, 160); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, 160, 160);
    const span = Math.max(S.prof.proxy, S.prof.full) * 1.2, k = 80 / span, cs = grid.size * k;
    for (const q of S.sectors.values()) { const x = 80 + (q.sx * grid.size - cx) * k, y = 80 + (q.sz * grid.size - cz) * k; g.fillStyle = q.full ? (q.fullReady ? '#7ed48f' : '#e0a040') : q.proxy ? '#5b8fd6' : '#666'; g.fillRect(x + 0.5, y + 0.5, Math.max(1, cs - 1), Math.max(1, cs - 1)); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(80, 80, 2.5, 0, 7); g.fill();
    txt.textContent = `${r.world} [${r.profile}]\nsectors full ${r.sectors.full} proxy ${r.sectors.proxy}\nqueue ${r.queue}  step max ${r.maxStepMs} ms\nmem ~${r.memoryMB} MB  geo ${r.geometries} tex ${r.textures}\ncars ${r.pools.cars.resident}/${r.pools.cars.slots} peds ${r.pools.peds.resident}/${r.pools.peds.slots}\nrescues ${r.guard ? r.guard.rescues : 0} floor ${r.guard ? r.guard.floorFrames : 0}\ncalls ${r.calls}`;
  };
  return o;
}
