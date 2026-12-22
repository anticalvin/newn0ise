// The XMB wave: one sheet of silk made of fine threads, with light catching its folds and a little dust in the air. One fragment shader on its own small canvas (separate context, so it never touches the game renderer).
// `rise` (0 to 1) is how far the sheet has come up; the start-up sequence raises it from a flat line.
// The palette follows the month and the hour (like the PS3's monthly colours) unless the user picks a fixed theme. It drops to a static CSS gradient on low quality and with reduced motion.
const MONTH_HUE = [212, 262, 330, 345, 140, 168, 195, 25, 48, 22, 265, 220];   // Jan .. Dec
export const THEMES = [['auto', 'Time of day'], ['blue', 'Blue'], ['violet', 'Violet'], ['green', 'Green'], ['amber', 'Amber'], ['rose', 'Rose'], ['mono', 'Graphite']];
const FIXED = { blue: 215, violet: 268, green: 150, amber: 36, rose: 340 };
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const css = c => 'rgb(' + c.map(v => Math.round(v * 255)).join(',') + ')';
// returns {top, bot, glow} as 0..1 RGB triples, plus css strings
export function paletteFor(theme = 'auto', date = new Date()) {
  const hr = date.getHours() + date.getMinutes() / 60;
  const day = Math.max(0, Math.sin((hr - 6) / 12 * Math.PI));          // 0 at night, 1 at midday
  const dusk = Math.exp(-Math.pow((hr - 18.5) / 1.6, 2)) + Math.exp(-Math.pow((hr - 6.3) / 1.4, 2));
  let hue, sat = 0.5;
  if (theme === 'mono') { hue = 220; sat = 0.04; }
  else if (FIXED[theme] != null) hue = FIXED[theme];
  else hue = MONTH_HUE[date.getMonth()] - dusk * 6;
  const lift = 0.5 + day * 0.5;                                         // brighter by day, deep at night
  const top = hsl(hue, sat, 0.07 + 0.13 * lift), bot = hsl(hue + 6, sat, 0.02 + 0.045 * lift), glow = hsl(hue, sat, 0.72 + 0.06 * day);
  return { top, bot, glow, hue, css: { top: css(top), bot: css(bot), glow: css(glow) } };
}
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;uniform vec2 R;uniform float T;uniform vec3 A,B,G;uniform float K;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/* height of thread u (0..1 across the sheet) at x */
float fold(float x,float u){
  float a=.150*sin(x*1.25+T*.21+u*1.9)+.075*sin(x*2.35-T*.17+u*3.1+1.3)+.030*sin(x*4.6+T*.29-u*4.7);
  return a*(.35+.65*K);
}
void main(){
  vec2 q=gl_FragCoord.xy/R, uv=vec2(q.x*R.x/R.y,q.y);
  vec3 col=mix(B,A,smoothstep(-.1,1.05,q.y*.75+q.x*.25));
  col+=G*.10*K*exp(-dot((q-vec2(.72,.40))*vec2(1.1,1.7),(q-vec2(.72,.40))*vec2(1.1,1.7))*5.);
  float px=1.4/R.y, lines=0., sheet=0., prev=0.;
  for(int i=0;i<22;i++){
    float u=float(i)/21.;
    float y=.40+fold(uv.x,u)+(u-.5)*(.055+.075*sin(uv.x*.9+T*.13))*K;
    float s=(fold(uv.x+.01,u)-fold(uv.x-.01,u))/.02;
    float d=abs(uv.y-y)/sqrt(1.+s*s);
    float edge=1.-abs(u*2.-1.);
    float lit=.25+.75*pow(.5+.5*sin(uv.x*1.7+u*5.+T*.33),3.);
    lines+=smoothstep(px*1.7,0.,d)*lit*(.10+.16*edge);
    sheet+=exp(-d*d*2600.)*.030*lit+exp(-d*24.)*.006;
  }
  /* the list sits on the left: once the menu is up the threads stay dim there, so text never fights a bright strand */
  float lum=(.42+.58*K)*mix(1.,mix(.30,1.,smoothstep(.40,.66,q.x)),smoothstep(.35,1.,K));
  col+=mix(G,vec3(1.),.45)*lines*lum*.95+G*sheet*lum*1.15;
  /* dust: two slow layers, brighter near the sheet */
  for(int l=0;l<2;l++){
    float z=26.+float(l)*17.; vec2 g=uv*z+vec2(T*(.10+.05*float(l)),-T*.06), c=floor(g), f=fract(g)-.5;
    float r=h(c+float(l)*7.); if(r>.86){ vec2 o=vec2(h(c+3.),h(c+9.))-.5; float near=exp(-abs(uv.y-.40-fold(uv.x,.5))*5.);
      col+=mix(G,vec3(1.),.6)*smoothstep(.075,0.,length(f-o*.7))*(.5+.5*sin(T*(1.+r)+r*40.))*near*.55*K; }
  }
  col*=1.-.42*dot(q-.5,q-.5);
  col+=(h(gl_FragCoord.xy+fract(T))-.5)/255.;
  gl_FragColor=vec4(col,1.);
}`;
export function createWave(canvas) {
  const W = { on: false, running: false, ok: false, scale: 0.8, fps: 60, rise: 1, pal: paletteFor('auto') };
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
  const size = () => { const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, k = W.scale * Math.min(1.5, devicePixelRatio || 1), nw = Math.max(2, Math.round(cw * k)), nh = Math.max(2, Math.round(ch * k)); if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; gl && gl.viewport(0, 0, w, h); dirty = true; } };
  const draw = (now) => {
    if (!W.ok) return; size();
    gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, (now - t0) / 1000 + 20); gl.uniform3fv(U.A, W.pal.top); gl.uniform3fv(U.B, W.pal.bot); gl.uniform3fv(U.G, W.pal.glow); gl.uniform1f(U.K, W.rise);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (now - lastDraw < 1000 / W.fps - 4) return; if (W.riseTo != null) { const k = Math.min(.1, (now - (lastDraw || now)) / 1000); W.rise += (W.riseTo - W.rise) * (1 - Math.exp(-k * 1.9)); if (Math.abs(W.riseTo - W.rise) < .002) { W.rise = W.riseTo; W.riseTo = null; } } lastDraw = now; draw(now); };
  W.setPalette = p => { W.pal = p; dirty = true; if (!W.running) W.still(); };
  W.still = () => { if (W.ok) draw(performance.now()); };
  W.start = () => { if (W.running || !W.ok) return; W.running = true; raf = requestAnimationFrame(loop); };
  W.stop = () => { W.running = false; cancelAnimationFrame(raf); };
  W.resize = () => { size(); if (!W.running) W.still(); };
  addEventListener('resize', () => W.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { W._was = W.running; W.stop(); } else if (W._was) W.start(); });
  return W;
}
