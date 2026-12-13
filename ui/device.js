/* Shared device check (classic script, load it in <head> before anything heavy). See docs/PARKED.md and AGENTS.md "Mobile".
   Phones and narrow screens get the launcher only (desktop.html): no room, no intro, no Core.
   Desktop: ?desktop=1 forces desktop, ?mobile=1 forces mobile (kept for the tab in sessionStorage); ?device=auto clears it.
   Exposes window.n0Device = { mobile, desktop, forced, coreHref() }.
   <script src="ui/device.js" data-gate></script> on a desktop-only page sends phones to the launcher with a "Core is desktop only" note. */
(function () {
  var KEY = 'n0-device', q = location.search, f = null, s = null;
  try { s = sessionStorage; } catch (e) {}
  var m = /[?&](desktop|mobile)=1\b/.exec(q);
  if (m) { f = m[1]; try { s && s.setItem(KEY, f); } catch (e) {} }
  else if (/[?&]device=auto\b/.test(q)) { try { s && s.removeItem(KEY); } catch (e) {} }
  else { try { f = s && s.getItem(KEY); } catch (e) {} }
  var mobile;
  if (!f && navigator.webdriver) mobile = false; /* automation (Playwright, smoke tests) is desktop unless ?mobile=1 */
  else if (f === 'mobile') mobile = true;
  else if (f === 'desktop') mobile = false;
  else {
    var w = Math.min(innerWidth || 9999, screen && screen.width ? Math.max(screen.width, innerWidth || 0) : 9999);
    var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    mobile = (innerWidth || 9999) < 700 || (coarse && w < 1100);
  }
  var d = window.n0Device = { mobile: mobile, desktop: !mobile, forced: f };
  document.documentElement.setAttribute('data-device', mobile ? 'mobile' : 'desktop');
  d.launcher = 'desktop.html' + (f ? (f === 'mobile' ? '?mobile=1' : '?desktop=1') : '');
  var cs = document.currentScript;
  if (mobile && cs && cs.hasAttribute('data-gate') && !/[?&]parked=1\b/.test(q)) location.replace('desktop.html?notice=core');
})();
