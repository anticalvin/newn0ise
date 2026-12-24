/* Lab on a phone: the sketch gets the screen; one control, a filmstrip of every sketch and the four places to go sit under the thumb.
   It drives the same functions and buttons as the desktop layout (globals from lab-page.js), so nothing behaves twice. */
const $ = id => document.getElementById(id), el = (t,c,h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const buzz = n => { try { navigator.vibrate?.(n); } catch (e) {} };
const lab = $('lab'), MORE_S = window.labMoreSketches || {labels:{},groups:[]}, nameOf = n => LABELS[n] || MORE_S.labels[n] || n;
/* sprite of all sketches, made by tools/lab-thumbs.mjs */
let sheet = null;
const css = (n,s = 100) => { const i = sheet ? sheet.names.indexOf(n) : -1; if (i < 0) return ''; const rows = Math.ceil(sheet.names.length/sheet.cols), x = i%sheet.cols, y = Math.floor(i/sheet.cols);
  return `background-image:url(assets/lab-thumbs.webp);background-size:${sheet.cols*s}% ${rows*s}%;background-position:${x/(sheet.cols-1)*100}% ${rows > 1 ? y/(rows-1)*100 : 0}%`; };
window.labThumb = css;
const groups = [['Studies',Object.keys(LABELS).filter(k => !(k in MORE_S.labels))],...MORE_S.groups];
const START = ['flow','truchet','starfield','voronoi','kaleido','tunnel','mandala','text','spiral','metaballs','boids','ripple','halftone','spiro'];
const all = [['Start',START.filter(n => presets[n])],...groups];
let fam = 'Start', key = 'density';
const dock = el('div','labdock fxp fxp-dock','<div class="fxp-ctl"></div><div class="fxp-strip" role="group" aria-label="Sketches"></div><div class="fxp-fams" role="group" aria-label="Collections"></div><div class="labnav" role="group" aria-label="Lab sections"></div>');
const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const strip = dock.querySelector('.fxp-strip'), fams = dock.querySelector('.fxp-fams'), ctl = dock.querySelector('.fxp-ctl'), nav = dock.querySelector('.labnav');
const title = k => ({sat:'Saturation',bright:'Brightness',trail:'Trails',hue:'Hue'})[k] || k[0].toUpperCase()+k.slice(1);
function mark(center) { for (const t of strip.children) { const on = t.dataset.id === current; t.setAttribute('aria-pressed',on); if (on && center) strip.scrollTo({left:t.offsetLeft-(strip.clientWidth-t.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); } }
function tiles() {
  const names = all.find(g => g[0] === fam)[1];
  strip.replaceChildren(...names.map(n => { const b = el('button','fxt'); b.type = 'button'; b.dataset.id = n; const i = el('i','th'); i.style.cssText = css(n); const s = el('span'); s.textContent = nameOf(n).replace(/ · photo$/,''); b.append(i,s); b.onclick = () => { buzz(6); load(n); $('sketch-name').textContent = nameOf(n); mark(true); control(); }; return b; }));
  strip.scrollLeft = 0; mark(true);
  const find = el('button','fxp-all',I('<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>')); find.type = 'button'; find.setAttribute('aria-label','Browse every sketch'); find.onclick = () => $('gallery').click(); find.firstChild.setAttribute('style','width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round');
  fams.replaceChildren(find,...all.map(([f]) => { const b = el('button','fxp-fam'); b.type = 'button'; b.textContent = f; b.setAttribute('aria-pressed',f === fam); b.onclick = () => { fam = f; buzz(5); tiles(); }; return b; }));
  const on = fams.querySelector('[aria-pressed=true]'); if (on) fams.scrollLeft = Math.max(0,on.offsetLeft-60);
}
function control() {
  if (!specs.some(s => s[0] === key)) key = specs[0][0];
  const row = el('div','fxp-params'), box = el('div','fxp-val'), used = $('code').value, live = specs.filter(s => new RegExp('params\\.'+s[0]+'\\b').test(used)), list = live.length ? live : specs;
  if (!list.some(s => s[0] === key)) key = list[0][0];
  for (const [k] of list) { const b = el('button','fxp-param'); b.type = 'button'; b.textContent = title(k); b.setAttribute('aria-pressed',k === key); b.onclick = () => { key = k; buzz(4); control(); }; row.append(b); }
  const [k,min,max,step,def] = specs.find(s => s[0] === key), i = el('input'), o = el('output'); Object.assign(i,{type:'range',min,max,step}); i.value = params[k]; i.setAttribute('aria-label',title(k));
  const paint = () => { i.style.setProperty('--p',(i.value-min)/(max-min)*100+'%'); o.textContent = +(+i.value).toFixed(2); };
  /* the desktop slider owns the value, so both stay equal */
  i.oninput = () => { const d = $('ctl-'+k); if (d) { d.value = i.value; d.dispatchEvent(new Event('input')); } paint(); };
  i.onchange = () => $('ctl-'+k)?.dispatchEvent(new Event('change',{bubbles:true}));
  const back = el('button','fxp-reset',I('<path d="M5 12a7 7 0 1 0 2.300-5.200M5 5v4h4"/>')); back.type = 'button'; back.setAttribute('aria-label','Reset '+title(k)); back.firstChild.setAttribute('style','width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round');
  back.onclick = () => { i.value = def ?? min; i.oninput(); buzz(6); };
  paint(); box.append(i,o,back); ctl.replaceChildren(row,box); const on = row.querySelector('[aria-pressed=true]'); if (on) row.scrollLeft = Math.max(0,on.offsetLeft-60);
}
const drawer = d => document.querySelector(`#lab-actions [data-drawer=${d}]`);
const places = [['sketch','Sketches','<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'],
  ['params','Settings','<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'],['presets','Library','<path d="M5 4h11l3 3v13H5zM9 4v5h6V4M9 20v-6h6v6"/>'],['export','Share','<path d="M12 15V4m-4 4 4-4 4 4M5 13v6h14v-6"/>']];
function sync() { const open = ['params','presets','export'].find(d => drawer(d)?.getAttribute('aria-expanded') === 'true') || 'sketch'; lab.classList.toggle('dock-panel',open !== 'sketch'); for (const b of nav.children) b.setAttribute('aria-pressed',b.dataset.p === open); }
places.forEach(([p,t,d]) => { const b = el('button','',I(d)+'<span>'+t+'</span>'); b.type = 'button'; b.dataset.p = p; b.onclick = () => { buzz(6); const now = ['params','presets','export'].find(x => drawer(x)?.getAttribute('aria-expanded') === 'true'); if (p === 'sketch') { if (now) drawer(now).click(); } else drawer(p).click(); sync(); }; nav.append(b); });
const dice = el('button','labdice',I('<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><circle cx="9" cy="15" r=".8" fill="currentColor"/>'));
dice.type = 'button'; dice.setAttribute('aria-label','New variation'); dice.onclick = () => { buzz(12); $('seed').click(); };
const cam = el('button','labdice labcam',I('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 11 5-3v8l-5-3"/>'));
cam.type = 'button'; cam.dataset.labcam = ''; cam.setAttribute('aria-pressed','false'); cam.setAttribute('aria-label','Draw with the live camera'); cam.onclick = () => { buzz(12); $('labcam').click(); setTimeout(() => { mark(true); control(); },600); };
$('stage').append(cam,dice); lab.querySelector('.lab-workbench').append(dock); lab.classList.add('has-dock');
const init = () => { tiles(); control(); sync(); };
init(); fetch('assets/lab-thumbs.json').then(r => r.json()).then(j => { sheet = j; tiles(); }).catch(() => {});
$('controls').addEventListener('input',e => { if (!dock.contains(e.target) && document.activeElement === e.target) control(); });
for (const id of ['random','cadd']) $(id)?.addEventListener('click',() => setTimeout(control,0));
$('preset').addEventListener('change',() => setTimeout(() => { mark(true); control(); },0));
addEventListener('lab-ready',() => { mark(false); });
