/* Phones: the n0ise launcher opens as a plain full-screen list of tools, with recent work reopened straight in the tool.
   The windowed desktop (desktop.html's shell) stays one tap away: "Windowed desktop". Core and After Hours are desktop only (ui/device.js).
   ?windowed=1 or the choice below (kept for the tab) skips this list. */
const KEY = 'n0-desktop-windowed';
const mobile = !!(window.n0Device && window.n0Device.mobile);
let windowed = /[?&]windowed=1\b/.test(location.search);
try { windowed ||= sessionStorage.getItem(KEY) === '1'; } catch (e) {}
if (mobile && !windowed) {
  const TOOLS = [['Studio', 'studio-app.html', 'Design with layers'], ['Effects', 'effects.html', 'Looks for pictures and video'], ['Camera', 'effects.html?cam=1', 'Shoot with a look on'], ['Lab', 'lab.html', 'Generative sketches'], ['3D', '3d.html', 'Models and scenes'], ['Living', 'living.html', 'Words and pictures that are alive'], ['Signals', 'signals.html', 'One sound moves every tool at once'], ['Sculpt', 'sculpt.html', 'Sounds, shadows and mountains as solids'], ['Time', 'time.html', 'Cut a video with a line you draw'], ['Breed', 'breed.html', 'Cross two unlike things, get nine children'], ['Board', 'board.html', 'An infinite canvas'], ['Library', 'library.html', 'Everything you saved'], ['Character', 'character.html', 'Build and pose a figure'], ['Nodes', 'nodes.html', 'Where work flows between tools']];
  const css = document.createElement('style');
  css.textContent = `#phoneHome{position:fixed;inset:0;z-index:200;overflow:auto;background:var(--n-stage,#0f0e0d);color:var(--n-ink,#eee);padding:max(18px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));font-family:var(--f-ui,system-ui,sans-serif)}
#phoneHome h1{margin:6px 0 4px;font-size:30px;letter-spacing:-.04em}#phoneHome h2{margin:22px 0 8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--n-mute,#a3a59b);font-weight:600}
#phoneHome .ph-list{display:grid;gap:8px}#phoneHome a.ph-row,#phoneHome button.ph-row{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 10px;min-height:56px;padding:10px 16px;border:1px solid var(--n-line,#3b3c3e);border-radius:16px;background:var(--n-panel,#1b1c1d);color:inherit;text-decoration:none;font:inherit;text-align:left;width:100%}
#phoneHome .ph-row b{font-size:16px}#phoneHome .ph-row small{grid-column:1;color:var(--n-mute,#a3a59b);font-size:12px}#phoneHome .ph-row i{grid-row:1/3;grid-column:2;font-style:normal;color:var(--n-acc,#e8e1d5)}
#phoneHome .ph-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#phoneHome .ph-grid .ph-row{grid-template-columns:1fr}
#phoneHome .ph-row:focus-visible{outline:2px solid var(--n-acc,#e8e1d5);outline-offset:2px}#phoneHome .ph-note{margin:16px 2px 0;color:var(--n-mute,#a3a59b);font-size:12px;line-height:1.5}
#phoneHome .ph-win{margin-top:12px;background:transparent;border-style:dashed}`;
  document.head.append(css);
  const home = document.createElement('main'); home.id = 'phoneHome'; home.setAttribute('aria-label', 'n0ise tools');
  home.innerHTML = '<h1>n0ise</h1><div id="phRecent"></div><h2>Tools</h2><div class="ph-grid" id="phTools"></div><p class="ph-note">Core and After Hours need a desktop browser.</p><button class="ph-row ph-win" id="phWin" type="button"><b>Windowed desktop</b><small>Open the desktop with movable windows</small><i aria-hidden="true">›</i></button>';
  const desk = document.getElementById('desk'), wasInert = desk?.inert;
  if (desk) desk.inert = true;
  document.body.append(home);
  const grid = home.querySelector('#phTools');
  for (const [n, href, sub] of TOOLS) { const a = document.createElement('a'); a.className = 'ph-row'; a.href = href; a.innerHTML = `<b>${n}</b><small>${sub}</small>`; grid.append(a); }
  home.querySelector('#phWin').onclick = () => {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    home.remove();
    if (desk) { desk.inert = wasInert; desk.querySelector('#brand')?.focus({preventScroll:true}); }
  };
  /* recent work: the hub keeps one record per tool; reopen the newest ones directly in the tool, full screen */
  import('../src/hub.js').then(async hub => {
    const data = await hub.load(); const rec = (data.nodes || []).filter(r => hub.TOOLS[r.tool]).sort((a, b) => b.t - a.t).slice(0, 3);
    if (!rec.length) return;
    const box = home.querySelector('#phRecent'); box.innerHTML = '<h2>Recent</h2><div class="ph-list"></div>';
    for (const r of rec) { const a = document.createElement('a'); a.className = 'ph-row'; a.href = r.tool === 'effects' || r.tool === '3d' ? hub.TOOLS[r.tool].page.replace('#from=hub', '') : hub.TOOLS[r.tool].page; const b = document.createElement('b'), s = document.createElement('small'); b.textContent = r.name || 'Untitled'; s.textContent = hub.TOOLS[r.tool].name + ' · ' + new Date(r.t).toLocaleDateString(); a.append(b, s, Object.assign(document.createElement('i'), {textContent: 'Reopen'})); box.lastElementChild.append(a); }
  }).catch(() => {});
}
