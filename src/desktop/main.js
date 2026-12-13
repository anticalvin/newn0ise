// Entry point for desktop.html. Paints the boot overlay away as soon as the shell is built, then tells the room (if any) that the desktop is ready.
import { start, VERSION } from './shell.js';
const boot = document.getElementById('boot'), embedded = parent !== window, qs = new URLSearchParams(location.search);
let api;
try { api = start(); } catch (e) { console.error(e); document.body.dataset.fail = '1'; if (boot) boot.querySelector('.msg').textContent = 'The desktop could not start: ' + e.message; throw e; }
window.N0Desktop = api;
// Fast boot: when the room hosts us its CRT power-on is the boot, so we only fade in; standalone gets one short beat.
const quick = embedded || qs.get('boot') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches || api.state().prefs.reduce;
const hide = () => { if (!boot) return; boot.classList.add('off'); setTimeout(() => boot.remove(), quick ? 160 : 320); };
if (quick) requestAnimationFrame(hide); else setTimeout(hide, 420);
if (embedded) parent.postMessage({ type: 'n0.desktop.ready', version: VERSION }, location.origin);
if (qs.get('notice') === 'core') { const n = document.getElementById('notice'); if (n) { n.textContent = 'Core is desktop only. Open n0ise on a computer to play it.'; n.classList.add('show'); setTimeout(() => n.classList.remove('show'), 5000); } history.replaceState(null, '', location.pathname); }
