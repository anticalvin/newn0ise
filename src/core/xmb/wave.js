// The XMB wave: layered sine-noise ribbons with additive glow and slow drift, drawn by one fragment shader on its own small canvas (separate context, so it never touches the game renderer).
// The palette follows the month and the hour (like the PS3's monthly colours) unless the user picks a fixed theme. It drops to a static CSS gradient on low quality and with reduced motion.
const MONTH_HUE = [212, 262, 330, 345, 140, 168, 195, 25, 48, 22, 280, 232];   // Jan .. Dec
export const THEMES = [['auto', 'Time of day'], ['blue', 'Blue'], ['violet', 'Violet'], ['green', 'Green'], ['amber', 'Amber'], ['rose', 'Rose'], ['mono', 'Graphite']];
const FIXED = { blue: 215, violet: 268, green: 150, amber: 36, rose: 340 };
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const css = c => 'rgb(' + c.map(v => Math.round(v * 255)).join(',') + ')';
// returns {top, bot, glow} as 0..1 RGB triples, plus css strings
export function paletteFor(theme = 'auto', date = new Date()) {
  const hr = date.getHours() + date.getMinutes() / 60;
  const day = Math.max(0, Math.sin((hr - 6) / 12 * Math.PI));          // 0 at night, 1 at midday
  const dusk = Math.exp(-Math.pow((hr - 18.5) / 1.6, 2)) + Math.exp(-Math.pow((hr - 6.3) / 1.4, 2));
  let hue, sat = 0.62;
  if (theme === 'mono') { hue = 220; sat = 0.04; }
  else if (FIXED[theme] != null) hue = FIXED[theme];
  else hue = MONTH_HUE[date.getMonth()] + dusk * 18;
  const lift = 0.5 + day * 0.5;                                         // brighter by day, deep at night
  const top = hsl(hue, sat, 0.1 + 0.2 * lift), bot = hsl(hue + 24, sat * 0.9, 0.04 + 0.1 * lift), glow = hsl(hue - 8, Math.min(1, sat + 0.15), 0.52 + 0.12 * day);
  return { top, bot, glow, hue, css: { top: css(top), bot: css(bot), glow: css(glow) } };
}
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;uniform vec2 R;uniform float T;uniform vec3 A,B,G;uniform float K;
float h(float n){return fract(sin(n*91.3)*43758.5);}
float ribbon(vec2 uv,float i){
  float s=0.18+0.07*h(i), ph=i*1.7;
  float y=0.5+0.20*sin(uv.x*(1.6+0.5*h(i+1.))+T*s+ph)+0.11*sin(uv.x*(3.1+h(i+2.))-T*s*1.3+ph*1.9)+0.05*sin(uv.x*7.0+T*0.35+i);
  y+=(i-2.)*0.045;
  float w=0.016+0.022*(0.5+0.5*sin(uv.x*2.2+T*0.2+i*2.));
  float d=abs(uv.y-y);
  return exp(-d*d/(w*w*2.))*0.55+exp(-d*5.5)*0.1;
}
void main(){
  vec2 uv=gl_FragCoord.xy/R; uv.x*=R.x/R.y; uv.y=uv.y;
  vec3 col=mix(B,A,smoothstep(0.,1.,uv.y));
  float v=0.;for(int i=0;i<5;i++){v+=ribbon(uv,float(i))*(0.55+0.12*float(i));}
  col+=G*v*K;
  col*=1.-0.35*length((gl_FragCoord.xy/R-0.5)*vec2(1.,.8));
  gl_FragColor=vec4(col,1.);
}`;
export function createWave(canvas) {
  const W = { on: false, running: false, ok: false, scale: 0.5, fps: 40, pal: paletteFor('auto') };
  let gl = null, prog, U = {}, raf = 0, t0 = performance.now(), lastDraw = 0, w = 0, h = 0, dirty = true;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (v && f) {
      prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        for (const n of ['R', 'T', 'A', 'B', 'G', 'K']) U[n] = gl.getUniformLocation(prog, n); W.ok = true;
      }
    }
  }
  const size = () => { const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, nw = Math.max(2, Math.round(cw * W.scale)), nh = Math.max(2, Math.round(ch * W.scale)); if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; gl && gl.viewport(0, 0, w, h); dirty = true; } };
  const draw = (now) => {
    if (!W.ok) return; size();
    gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, (now - t0) / 1000 + 20); gl.uniform3fv(U.A, W.pal.top); gl.uniform3fv(U.B, W.pal.bot); gl.uniform3fv(U.G, W.pal.glow); gl.uniform1f(U.K, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (now - lastDraw < 1000 / W.fps) return; lastDraw = now; draw(now); };
  W.setPalette = p => { W.pal = p; dirty = true; if (!W.running) W.still(); };
  W.still = () => { if (W.ok) draw(performance.now()); };
  W.start = () => { if (W.running || !W.ok) return; W.running = true; raf = requestAnimationFrame(loop); };
  W.stop = () => { W.running = false; cancelAnimationFrame(raf); };
  W.resize = () => { size(); if (!W.running) W.still(); };
  addEventListener('resize', () => W.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { W._was = W.running; W.stop(); } else if (W._was) W.start(); });
  return W;
}
