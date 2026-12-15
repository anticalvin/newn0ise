/* Board: one shared entry in every page header, loaded by ui/kit.js after first paint (kept out of the eager bundle).
   Board takes the slot the Nodes shortcut used to have (#nodes-link on Effects, Lab and 3D) and joins the header's launcher host on every other page
   (Studio, Nodes, Character). Nodes stays one tap away: the tool switcher, the command palette, the hub and the desktop all list it.
   Inside a desktop window the click asks the desktop to open the Board app instead of navigating that one window. */
export function boardEntry({here, el, icon}) {
  const D = document;
  if (here === 'board' || here === 'room' || here === 'hub' || D.getElementById('board-link')) return;
  const mk = a => {
    a.id = 'board-link'; a.href = 'board.html'; a.setAttribute('aria-label', 'Board'); a.setAttribute('data-tip', 'Board'); a.removeAttribute('title');
    a.innerHTML = icon('board'); a.addEventListener('click', open); return a;
  };
  const old = D.getElementById('nodes-link');
  if (old) { mk(old); return; }
  const host = D.querySelector('[data-n-launch]') || (here === 'character' ? D.querySelector('#top') : null);
  if (!host) return;
  host.prepend(mk(el('a', {class: 'n-icon-btn'})));
}
function open(e) {
  if (self === top || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); let ok = false;
  const on = m => { if (m.source === parent && m.data && m.data.type === 'n0.app.opened') { ok = true; removeEventListener('message', on); } };
  addEventListener('message', on);
  try { parent.postMessage({type: 'n0.app.open', app: 'board'}, location.origin); } catch (x) { /* not framed by the desktop */ }
  setTimeout(() => { removeEventListener('message', on); if (!ok) location.href = 'board.html'; }, 350);
}
