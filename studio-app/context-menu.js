'use strict';

function studioContextMenu(element) {
  let previous;
  function close(restore = false) {
    if (element.hidden) return;
    element.hidden = true;
    if (restore && previous?.isConnected) previous.focus({preventScroll:true});
  }
  function show(x,y,actions) {
    if (element.hidden) previous = document.activeElement;
    element.replaceChildren();
    /* '-' draws a divider between groups (never first, last or doubled); destructive commands read red */
    for (const entry of actions) {
      if (entry === '-') { if (element.lastElementChild?.tagName === 'BUTTON') element.append(Object.assign(document.createElement('hr'),{role:'separator'})); continue; }
      const [label,run,disabled = false] = entry;
      const button = document.createElement('button');
      button.textContent = label;
      button.setAttribute('role','menuitem');
      button.disabled = !!disabled;
      if (/^(Delete|Remove|Clear)\b/.test(label)) button.className = 'danger';
      button.onclick = () => { if (!button.disabled) { close(); run(); } };
      element.append(button);
    }
    if (element.lastElementChild?.tagName === 'HR') element.lastElementChild.remove();
    if (!element.querySelector('button')) { close(); return; }
    element.hidden = false;
    element.style.left = Math.max(6,Math.min(x,innerWidth-element.offsetWidth-6))+'px';
    element.style.top = Math.max(6,Math.min(y,innerHeight-element.offsetHeight-6))+'px';
    const first = element.querySelector('button:not(:disabled)');
    if (first) first.focus({preventScroll:true});
    else { element.tabIndex = -1; element.focus({preventScroll:true}); }
  }
  element.addEventListener('keydown',e => {
    if (e.key === 'Tab') { close(true); return; }
    if (!['Escape','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') { close(true); return; }
    const items = [...element.querySelectorAll('button:not(:disabled)')], index = items.indexOf(document.activeElement);
    if (!items.length) return;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length-1 :
      (index+(e.key === 'ArrowUp' ? -1 : 1)+items.length)%items.length;
    items[next]?.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown',e => { if (!element.contains(e.target)) close(); },true);
  window.addEventListener('resize',() => close());
  return {show,close};
}
