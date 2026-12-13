/* PARKED features: frozen, hidden, code kept. Read docs/PARKED.md before touching anything behind a flag here.
   Classic script: window.PARKED = { buildAGame: true, ... }. true = parked (hidden). Re-enable: set the flag to false, or open any page with ?parked=1 (dev only, kept for the tab). */
(function () {
  var P = window.PARKED = { buildAGame: true };
  var on = false;
  try { if (/[?&]parked=1\b/.test(location.search)) sessionStorage.setItem('n0-parked', '1'); on = sessionStorage.getItem('n0-parked') === '1'; } catch (e) { on = /[?&]parked=1\b/.test(location.search); }
  if (on) for (var k in P) P[k] = false;
  P.enabled = function (k) { return !P[k]; };
})();
