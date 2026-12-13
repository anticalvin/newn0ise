# Parked features

**Rule: do not update, refactor or fix parked features. Skip them in audits, reviews and tests unless the user asks.** The code stays in the repo on purpose. Work on the live product instead.

All flags live in one place: [`ui/parked.js`](../ui/parked.js) (`window.PARKED`, `true` = parked and hidden). For development, open any page with `?parked=1` to un-park everything for that browser tab (stored in `sessionStorage`).

| Feature | What it is | Where the code lives | Hidden by | Re-enable |
|---|---|---|---|---|
| Build a game | The "Build a game" start card in the 3D page that sends you to n0ise Core with starter levels, physics and world import | `studio.html`: the `data-go="world"` card (marked `data-parked="buildAGame"`) and its click handler; the World start dialog (`#wstart`) and World tab in `studio.html` / `src/studio3d.js` stay as they were | `PARKED.buildAGame` in `ui/parked.js` | set `buildAGame: false` in `ui/parked.js`, or open `studio.html?parked=1` |

The test `studio-app/test/studio3d-save.cjs` checks the card is hidden while parked and runs its original assertion under `?parked=1`.

## Mobile: Core, the room and the intro are desktop only

Not parked, but related: on phones and narrow screens the site is the launcher (`desktop.html`) and nothing else. Core, After Hours, Physics, SOMA, the room and the intro redirect to the launcher with a "Core is desktop only" note, and the launcher does not list Core. The check is [`ui/device.js`](../ui/device.js) (`window.n0Device.mobile`). Override for testing: `?desktop=1` or `?mobile=1` (kept for the tab; `?device=auto` clears it). Automation (`navigator.webdriver`) counts as desktop unless `?mobile=1`.
Desktop-only apps in the launcher are marked `desktopOnly: true` in `src/desktop/apps.js`.
