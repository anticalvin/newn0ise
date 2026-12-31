/* Phones: the n0ise launcher opens as a plain full-screen list of tools, with recent work reopened straight in the tool.
   The windowed desktop (desktop.html's shell) stays one tap away: "Windowed desktop". Core and After Hours are desktop only (ui/device.js).
   ?windowed=1 or the choice below (kept for the tab) skips this list. */
const KEY = 'n0-desktop-windowed';
const mobile = !!(window.n0Device && window.n0Device.mobile);
let windowed = /[?&]windowed=1\b/.test(location.search);
try { windowed ||= sessionStorage.getItem(KEY) === '1'; } catch (e) {}
if (mobile && !windowed) {
  const TOOLS = [['Studio', 'studio-app.html', 'Design with layers'], ['Effects', 'effects.html', 'Looks for pictures and video'], ['Camera', 'effects.html?cam=1', 'Shoot with a look on'], ['Lab', 'lab.html', 'Generative sketches'], ['3D', '3d.html', 'Models and scenes'], ['Living', 'living.html', 'Words and pictures that are alive'], ['Signals', 'signals.html', 'One sound moves every tool at once'], ['Sculpt', 'sculpt.html', 'Sounds, shadows and mountains as solids'], ['Time', 'time.html', 'Cut a video with a line you draw'], ['Breed', 'breed.html', 'Cross two unlike things, get nine children'], ['Board', 'board.html', 'An infinite canvas'], ['Library', 'library.html', 'Everything you saved'], ['Character', 'character.html', 'Build and pose a figure'], ['Nodes', 'nodes.html', 'Where work flows between tools']];
  const ICON = {Studio: '<rect x="4" y="4" width="10" height="10" rx="2"/><rect x="10" y="10" width="10" height="10" rx="2"/>', Effects: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 15.500l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/>', Camera: '<path d="M4 8h3l1.500-2.500h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/>', Lab: '<path d="M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 15h9"/>', '3D': '<path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10"/>', Living: '<path d="M12 21V10M12 13c-5 0-7-3-7-7 5 0 7 3 7 7zM12 10c0-4 2-6 7-6 0 5-3 6-7 6"/>', Signals: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 11l10-4M7 13l10 4"/>', Sculpt: '<circle cx="12" cy="13" r="7"/><path d="M8 11c2-2 5-2 8 0M12 3v4"/>', Time: '<path d="M4 18C8 4 14 20 20 6"/><rect x="3" y="3" width="18" height="18" rx="3"/>', Breed: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M6 7c0 5 6 4 6 10M18 7c0 5-6 4-6 10"/>', Board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m6 15 4-5 4 4 2-2 2 3"/>', Library: '<path d="M5 4v16M10 4v16M14 4l5 15"/>', Character: '<circle cx="12" cy="5" r="2.500"/><path d="M12 8v7M7 11h10M12 15l-4 6M12 15l4 6"/>', Nodes: '<rect x="3" y="5" width="6" height="5" rx="1"/><rect x="15" y="14" width="6" height="5" rx="1"/><path d="M9 7.500h3v9h3"/>'};
  const START = [['Shoot', 'effects.html?cam=1', 'Night, trails, live looks', 'Camera'], ['Design', 'studio-app.html', 'Poster, logo, video', 'Studio'], ['Build in 3D', '3d.html', 'Model, animate, render', '3D'], ['Write light', 'lab.html?sketch=glchrome', 'Live shaders', 'Lab'], ['Make it alive', 'living.html', 'A word that grows', 'Living']];
  const css = document.createElement('style'), svg = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || ICON['3D']) + '</svg>';
  css.textContent = `#phoneHome{position:fixed;inset:0;z-index:200;overflow:auto;overscroll-behavior:contain;background:#050506;color:#f4f4f5;padding:0 0 max(28px,env(safe-area-inset-bottom));font-family:var(--f-ui,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}
#phoneHome .ph-hero{position:relative;height:min(46dvh,400px);display:flex;flex-direction:column;justify-content:flex-end;padding:max(18px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) 20px max(20px,env(safe-area-inset-left));box-sizing:border-box;touch-action:pan-y}
#phoneHome .ph-hero canvas{position:absolute;inset:0;width:100%;height:100%;-webkit-mask:linear-gradient(#000 62%,transparent);mask:linear-gradient(#000 62%,transparent)}#phoneHome .ph-hero>:not(canvas){position:relative;pointer-events:none}
#phoneHome h1{margin:0;font-size:clamp(46px,15vw,68px);font-weight:700;line-height:.92;letter-spacing:-.06em;text-shadow:0 2px 24px #0009}#phoneHome .ph-hero p{margin:10px 0 0;font-size:17px;line-height:1.35;color:#fffc;text-shadow:0 1px 10px #000}
#phoneHome h2{margin:26px 20px 10px;font-size:17px;font-weight:650;letter-spacing:-.01em}
#phoneHome .ph-start{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:20px;padding:2px 20px;scrollbar-width:none}#phoneHome .ph-start::-webkit-scrollbar,#phoneHome .ph-list::-webkit-scrollbar{display:none}
#phoneHome a{color:inherit;text-decoration:none}#phoneHome .ph-go{flex:0 0 152px;height:136px;box-sizing:border-box;padding:15px;border-radius:24px;background:#1b1b1e;scroll-snap-align:start;display:flex;flex-direction:column;transition:transform .15s}#phoneHome .ph-go:first-child{background:#f4f4f5;color:#111}#phoneHome .ph-go:active,#phoneHome .ph-tool:active,#phoneHome .ph-rec:active{transform:scale(.96)}
#phoneHome svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}#phoneHome .ph-go b{margin-top:auto;font-size:18px;letter-spacing:-.02em}#phoneHome .ph-go small{margin-top:3px;font-size:13px;opacity:.68}
#phoneHome .ph-list{display:flex;gap:10px;overflow-x:auto;padding:0 20px;scrollbar-width:none}#phoneHome .ph-rec{flex:0 0 176px;border-radius:20px;overflow:hidden;background:#1b1b1e}#phoneHome .ph-rec span{display:block;height:108px;background:#26262a center/cover}#phoneHome .ph-rec b{display:block;padding:10px 13px 0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#phoneHome .ph-rec small{display:block;padding:2px 13px 12px;font-size:12.5px;color:#a5a5ab}
#phoneHome .ph-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 6px;padding:0 14px}#phoneHome .ph-tool{display:grid;justify-items:center;gap:8px;padding:12px 0 8px;min-height:88px;box-sizing:border-box;border-radius:20px;font-size:13px;font-weight:550}#phoneHome .ph-tool i{display:grid;place-items:center;width:58px;height:58px;border-radius:19px;background:#1b1b1e}
#phoneHome .ph-foot{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:24px 20px 0;color:#a5a5ab;font-size:13px}#phoneHome .ph-foot button{min-height:44px;padding:0 16px;border:0;border-radius:22px;background:#1b1b1e;color:#f4f4f5;font:600 14px var(--f-ui,system-ui)}
#phoneHome :focus-visible{outline:2px solid #fff;outline-offset:2px}@media(min-width:600px){#phoneHome .ph-grid{grid-template-columns:repeat(7,minmax(0,1fr))}}`;
  document.head.append(css);
  const home = document.createElement('main'); home.id = 'phoneHome'; home.setAttribute('aria-label', 'n0ise tools');
  home.innerHTML = '<div class="ph-hero"><canvas aria-hidden="true"></canvas><h1>n0ise</h1><p>Make something nobody has seen.</p></div><nav class="ph-start" aria-label="Start something"></nav><div id="phRecent"></div><h2>All tools</h2><div class="ph-grid" id="phTools"></div><div class="ph-foot"><button id="phWin" type="button">Windowed desktop</button><span>Core and After Hours need a desktop browser.</span></div>';
  for (const [n, href, sub, ic] of START) { const a = document.createElement('a'); a.className = 'ph-go'; a.href = href; a.innerHTML = svg(ic) + `<b>${n}</b><small>${sub}</small>`; home.querySelector('.ph-start').append(a); }
  const desk = document.getElementById('desk'), wasInert = desk?.inert;
  if (desk) desk.inert = true;
  document.body.append(home);
  const grid = home.querySelector('#phTools');
  for (const [n, href, sub] of TOOLS) { const a = document.createElement('a'); a.className = 'ph-tool'; a.href = href; a.title = sub; a.innerHTML = '<i>' + svg(n) + '</i>' + n; grid.append(a); }
  home.querySelector('#phWin').onclick = () => {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    home.remove();
    if (desk) { desk.inert = wasInert; desk.querySelector('#brand')?.focus({preventScroll:true}); }
  };
  /* recent work: the hub keeps one record per tool; reopen the newest ones directly in the tool, full screen */
  import('../src/hub.js').then(async hub => {
    const data = await hub.load(); const rec = (data.nodes || []).filter(r => hub.TOOLS[r.tool]).sort((a, b) => b.t - a.t).slice(0, 6);
    if (!rec.length) return;
    const box = home.querySelector('#phRecent'); box.innerHTML = '<h2>Carry on</h2><div class="ph-list"></div>';
    for (const r of rec) { const a = document.createElement('a'); a.className = 'ph-rec'; a.href = r.tool === 'effects' || r.tool === '3d' ? hub.TOOLS[r.tool].page.replace('#from=hub', '') : hub.TOOLS[r.tool].page; const b = document.createElement('b'), s = document.createElement('small'); b.textContent = r.name || 'Untitled'; s.textContent = hub.TOOLS[r.tool].name + ' · ' + new Date(r.t).toLocaleDateString(); const pic = document.createElement('span'); if (/^data:image\/(jpeg|png|webp);base64,/.test(r.thumb || '')) pic.style.backgroundImage = 'url(' + r.thumb + ')'; a.append(pic, b, s); box.lastElementChild.append(a); }
  }).catch(() => {});
  hero(home);
}
/* the living header: chrome drops you can push with a finger. Small, 30 frames a second, stopped when it is off screen, hidden or motion is reduced */
function hero(home) {
  const cv = home.querySelector('canvas'), gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'}); if (!gl) { cv.remove(); return; }
  const fs = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 M;
float map(vec3 p){float d=9.;for(float i=0.;i<6.;i++){float t=T*.42+i*2.4;vec3 c=vec3(sin(t*1.1+i)*.62,cos(t*.9+i*1.7)*.34+.1,sin(t*.7+i*.6)*.25);float r=length(p-c)-.16-.06*sin(i*3.),h=clamp(.5+.5*(d-r)/.3,0.,1.);d=mix(d,r,h)-.3*h*(1.-h);}
if(M.z>.01){float r=length(p-vec3(M.xy,.1))-.2*M.z,h=clamp(.5+.5*(d-r)/.3,0.,1.);d=mix(d,r,h)-.3*h*(1.-h);}return d;}
vec3 room(vec3 d){float s=smoothstep(.5,.6,sin(d.y*5.+d.x*2.+.6));return mix(vec3(.03,.032,.04),vec3(.98,.97,.95),s)+vec3(1.,.36,.2)*pow(max(0.,1.-abs(d.y+.25)),9.)*.75+vec3(.2,.35,1.)*pow(max(0.,1.-abs(d.x-.75)),7.)*.6;}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);vec3 q=vec3(0,0,1.9),d=normalize(vec3(p,-1.5));float t=0.,m=1.;for(int i=0;i<48;i++){m=map(q+d*t);if(m<.002||t>4.)break;t+=m*.85;}
vec3 c=mix(vec3(.02,.02,.026),vec3(.1,.1,.125),exp(-dot(p,p)*2.));if(t<4.){vec3 a=q+d*t;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(a+e.xyy)-m,map(a+e.yxy)-m,map(a+e.yyx)-m));c=mix(room(reflect(d,n))*vec3(.95,.96,1.),vec3(1),pow(1.-max(0.,dot(n,-d)),4.)*.5);}
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5);o=vec4(pow(c,vec3(.95))+(g-.5)*.045,1);}`;
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(p); const R = gl.getUniformLocation(p, 'R'), T = gl.getUniformLocation(p, 'T'), M = gl.getUniformLocation(p, 'M'), still = matchMedia('(prefers-reduced-motion:reduce)'), box = cv.parentElement; let seen = true, last = 0, x = 0, y = 0, press = 0, want = 0, q = 1;
  const draw = t => { const k = Math.min(1, 460 / Math.max(cv.clientWidth, 1)) * q, w = Math.max(2, Math.round(cv.clientWidth * k)), h = Math.max(2, Math.round(cv.clientHeight * k)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.uniform2f(R, w, h); gl.uniform1f(T, t / 1000 + 20); gl.uniform3f(M, x, y, press); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const at = e => { const r = cv.getBoundingClientRect(), m = Math.min(r.width, r.height); x = (e.clientX - r.left - r.width / 2) / m * 1.25; y = -(e.clientY - r.top - r.height / 2) / m * 1.25; };
  box.addEventListener('pointerdown', e => { at(e); want = 1; }); box.addEventListener('pointermove', e => { if (want) at(e); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(n, () => { want = 0; });
  new IntersectionObserver(l => { seen = l[0].isIntersecting; }).observe(cv); let slow = 0;
  const loop = t => { if (!home.isConnected) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return; } requestAnimationFrame(loop); if (!seen || document.hidden || t - last < 32) return; const gap = t - last; last = t; press += (want - press) * .16; slow = gap > 60 && gap < 400 ? slow + 1 : Math.max(0, slow - 1); if (slow > 12 && q > .4) { q *= .75; slow = 0; } if (!still.matches || !cv.dataset.on) { cv.dataset.on = 1; draw(t); } };
  requestAnimationFrame(loop);
}
