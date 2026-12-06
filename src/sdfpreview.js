/* Live sphere-traced preview of an SDF recipe: one shared WebGL2 canvas, drawn from the GLSL that src/sdf generates. It is for editing only (a quick
   look while a slider moves); the mesh the scene uses is baked by surface nets when the edit settles. Drag to orbit, wheel or pinch to zoom.
   If WebGL2 is missing or the shader fails to compile, it says so and the baked mesh still updates. */
import { normalize, previewShaders } from './sdf/index.js';

let shared = null;
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export function sdfPreview() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  canvas.className = 'sdfprev'; canvas.style.cssText = 'width:100%;height:220px;border-radius:12px;display:block;touch-action:none;background:#000;cursor:grab';
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Live preview of the shape. Drag to turn it.');
  const note = document.createElement('div'); note.className = 'note'; note.style.cssText = 'margin:4px 0 8px';
  const wrap = document.createElement('div'); wrap.append(canvas, note);
  const gl = canvas.getContext('webgl2', { antialias: false });
  const st = { yaw: 0.7, pitch: 0.3, zoom: 1, prog: null, loc: null, cols: new Float32Array(48), radius: 1, center: [0, 0, 0], raf: 0, ok: !!gl, dark: true };
  if (!gl) note.textContent = 'This browser has no WebGL 2, so there is no live preview. The shape still updates when you stop editing.';
  const draw = () => {
    st.raf = 0; if (!gl || !st.prog) return;
    const w = Math.max(2, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5) * 0.7)), h = Math.max(2, Math.round(canvas.clientHeight * Math.min(devicePixelRatio || 1, 1.5) * 0.7));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(st.prog);
    const d = st.radius * 2.5 * st.zoom, cp = Math.cos(st.pitch), eye = [st.center[0] + Math.sin(st.yaw) * cp * d, st.center[1] + Math.sin(st.pitch) * d, st.center[2] + Math.cos(st.yaw) * cp * d];
    gl.uniform2f(st.loc.uRes, w, h); gl.uniform3f(st.loc.uEye, ...eye); gl.uniform3f(st.loc.uCenter, ...st.center); gl.uniform3fv(st.loc.uCols, st.cols); gl.uniform1f(st.loc.uDark, st.dark ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const redraw = () => { if (!st.raf) st.raf = requestAnimationFrame(draw); };
  /* one big triangle covers the screen */
  if (gl) { const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); }
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader error'); return s; };
  const api = {
    el: wrap, canvas,
    /* attach the preview inside `host` (moving it from wherever it was) */
    mount(host) { host.appendChild(wrap); redraw(); },
    set(recipe) {
      if (!gl) return;
      try {
        const rec = normalize(recipe), sh = previewShaders(rec), prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, sh.vert)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, sh.frag)); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link error');
        if (st.prog) gl.deleteProgram(st.prog);
        st.prog = prog; st.loc = {}; for (const n of ['uRes', 'uEye', 'uCenter', 'uCols', 'uDark']) st.loc[n] = gl.getUniformLocation(prog, n);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        st.radius = sh.radius; st.center = sh.center; st.cols.fill(0.72);
        (rec.materials || [{ color: '#b9b4ac' }]).forEach((m, i) => st.cols.set(hex(m.color), i * 3));
        note.textContent = ''; redraw();
      } catch (e) { note.textContent = 'The live preview could not draw this shape (' + String(e.message || e).split('\n')[0].slice(0, 90) + '). The baked shape is unaffected.'; }
    },
    redraw, state: st
  };
  let drag = null; const pts = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { st.zoom = Math.min(4, Math.max(0.3, st.zoom * pinch / d)); redraw(); } pinch = d; return; }
    if (drag) { st.yaw -= (e.clientX - drag[0]) * 0.01; st.pitch = Math.max(-1.4, Math.min(1.4, st.pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; redraw(); }
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; drag = pts.size ? [...pts.values()][0] : null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); st.zoom = Math.min(4, Math.max(0.3, st.zoom * (1 + Math.sign(e.deltaY) * 0.1))); redraw(); }, { passive: false });
  shared = api; return api;
}
