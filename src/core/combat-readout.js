// Both camera HUDs use the same magazine scale. A reload switches the rail to time.
export function magazine(el, state, size, arsenal) {
  const loading = arsenal.reloading;
  const mode = loading ? 'loading' : !state.mag ? 'empty' : state.mag <= size * .25 ? 'low' : 'ready';
  if (el.dataset.mag !== mode) el.dataset.mag = mode;
  el.style.setProperty('--fill', String(loading ? arsenal.reloadProgress : state.mag / size));
}
