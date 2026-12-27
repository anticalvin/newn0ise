// A fresh press, five taps or a sustained hold. All paths use simulation seconds.
export class Struggle {
  constructor(officer, door) {
    this.officer = officer;
    this.door = door;
    this.time = this.taps = this.held = 0;
    this.keys = new Set();
  }
  get window() { return this.time >= 1.3 && this.time < 2.05; }
  get progress() { return Math.min(1, Math.max(this.taps / 5, this.held / 1.6)); }
  input(source, down, fresh) {
    if (!down) {
      if (this.keys.delete(source) && !this.keys.size) this.held = 0;
      return;
    }
    if (!fresh || this.keys.has(source)) return;
    this.keys.add(source);
    this.taps += this.window ? 5 : 1;
  }
  step(dt) {
    this.time += dt;
    this.held = this.keys.size ? this.held + dt : 0;
    if (this.progress >= 1) return 'free';
    if (this.time >= 3.25) return 'arrest';
  }
}

export function contact(w, o, door) {
  const a = o.ac, p = w.walker;
  if (!a.alive || a.fall || a.hp <= 0 || Math.abs(a.pos.y - p.y) > 1.35) return false;
  if (o.in) return true; // Custody.with already checked indoor visibility
  const x = a.pos.x + w.origin.x, z = a.pos.z + w.origin.z;
  for (let i = 1; i < 5; i++) if (w.solidAt?.(x + (p.x-x)*i/5, z + (p.z-z)*i/5)) return false;
  return door || !w.cover?.between({x, y:a.pos.y+1.1, z}, {x:p.x,y:p.y+1.1,z:p.z});
}

export function showGrip(law) {
  const g = law.struggle;
  if (!g) { law.bar?.remove(); law.bar = null; return; }
  if (typeof document === 'undefined') return;
  if (!law.bar) {
    const b = law.bar = document.createElement('button');
    b.style.cssText = 'position:fixed;bottom:24%;left:50%;transform:translateX(-50%);z-index:3000;background:#151311ed;color:#fff6de;border:1px solid #caa56a;padding:12px 18px;width:min(88vw,340px);border-radius:6px;font:600 14px system-ui;touch-action:none';
    b.innerHTML = '<strong></strong><div style="margin:7px 0">Tap E / □ / X or hold · Tap once on gold</div><div style="height:5px;background:#554940"><div style="height:100%;background:#eee;transform-origin:left"></div></div><small></small>';
    b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); g.input('touch', true, true); };
    b.onlostpointercapture = () => g.input('touch', false);
    document.body.append(b);
  }
  const b = law.bar;
  b.firstChild.textContent = g.window ? 'BREAK FREE NOW' : g.door ? 'AT THE CAR' : 'IN THEIR GRIP';
  b.style.background = g.window ? '#815008' : '#151311ed';
  b.children[2].firstChild.style.transform = 'scaleX(' + g.progress + ')';
  b.lastChild.textContent = Math.max(0,3.25-g.time).toFixed(1) + ' s until arrest';
}
