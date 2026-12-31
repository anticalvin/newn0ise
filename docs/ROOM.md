# The room (n0ise home page)

`index.html` is a 3D bedroom (`src/room/*`, bundled to `assets/room.js`, three vendored, no new dependency). The old doors page lives on at `hub.html`. Pages opened inside the monitor that link to `index.html` land on the hub (the room redirects when embedded).

| Feature | Status |
|---|---|
| Monitor click (one click) → zoom with bezel visible → Orchard OS (`desktop.html`, see `docs/DESKTOP.md`): windows, dock and a curated set of sandboxed apps (Studio, Effects, Camera, Lab, 3D, Character, Nodes, Core, After Hours, Files, Notes). ⏻ back to the room, Esc | Working |
| CRT look (scanlines, RGB mask, vignette, glass reflection, roll bar, flicker, chromatic fringe, power-on/off) and CRT on/off toggle (flat full-viewport view), saved in `localStorage` | Working (Approximated: curvature is a rounded mask plus a bulged glass overlay, because a cross-document iframe cannot be rendered to a texture or warped per pixel; chromatic fringe is an SVG filter, desktop only) |
| "fit" expands the screen to the viewport (readable on phones) | Working |
| Props from Poly Haven (CC0), including both plants, bin, analog gear and gamepad | Working. 21 local glTFs in `assets/room-props`, with reduced JPEG textures. Each folder name matches the [Poly Haven](https://polyhaven.com/models) asset ID. |
| Day/night from local time, smooth dusk/dawn, sun/moon direction and colour, sky shader, stars, city lights, window spill, time scrubber (`time` button, `?hour=14`) | Working |
| Poster swap (click a poster, saved locally) | Working |
| Spray wall (soft mist, fat cap, chisel, colours, size, drips, undo, redo, clear, saved as replayable strokes) | Working |
| Start screen: enter the room or skip to the apps (hub), graphics Fast/High, sound, remember my choice (`n0ise-entry`, `?room` overrides) | Working |
| Outside: physical sky with clouds (three Sky), stars and moon at night, a 3D street three floors down (road, cars driving, street lamps, trees, buildings with lit windows, skyline), Window view | Working |
| Spray v2: soft aerosol build-up, overspray, pooling drips, flow and cap size, 3D can with mist | Working |
| Pick up and inspect (spray cans, skateboard, mug, cassette, polaroid), drawer, lift keyboard, light switch + ceiling light, blacklight, blinds | Working |
| Secrets (11, saved locally) and typing n0ise | Working |
| Boombox: n0ise FM (generative, offline), SomaFM stations, NTS, BBC World Service, any stream or podcast link | Working (streams need network) |
| Wall TV: YouTube, Vimeo, Twitch or direct video, as a CSS3D iframe in the room | Working (some videos block embedding) |
| Ambience: room tone, city, passing cars (panned), birds by day, crickets at night, clock, CRT whine | Working |
| The desktop is preloaded while the room idles; the monitor opens onto a finished screen. Monitor apps render at a larger virtual size and without the SVG chroma filter (it froze WebGL apps like Effects) | Working |
| Table Mountain mesh and sunset render from Core elevation tiles. Rebuild using `node tools/room-cape.mjs`. Interiors are shallow retail and balcony sets. | Approximated |
| N0BODY (the Studio ghost) lives in the room: drifts between spots, talks, sleeps at night, hides (catch it 3 times), follows you while you skate | Working |
| Things to read (zine, sketchbook with the trick list), record crate (4 records, each a different n0ise FM mix), headphones, tennis ball you can throw | Working |
| Street: pedestrians walking, some with dogs or umbrellas | Working |
| Sit at the desk: click the chair, drag or use arrow keys to look around, click the monitor to lock onto it (Esc stands up) | Working |
| Wall TV is a 1 m flat screen | Working |
| Personal desk things, saved locally: photo frame (your own picture), notepad (write on it), film camera (snaps the room into the frame), cube puzzle, pencil cup, succulent | Working |
| Street v2: lamps on both sides, leaf-card trees swaying in the wind, shopfronts that light up at night, cornices and fire escapes; static street merged into a few draw calls | Working (procedural, no downloaded models) |
| Light: every lamp path traced on its own (direct and bounced) by the engine's Rust tracer, then added up live. Any lamp can switch, dim or change colour and the whole room answers | Working |
| Cinematic: Core's film pipeline (contact shading, floor reflections, depth of field, bloom, film tone). Fast: the same baked light, drawn straight to the screen | Working |
| Walking in: the room starts dark and wakes one lamp at a time. Skipped with `?skip` or reduced motion | Working |
| Furniture: simulated duvet, throw and curtains; moulded chair, cornice, radiator, panelled door, combed rug, bent-tube neon (click it) | Working |
| Skating: see [ROOM-SKATE.md](ROOM-SKATE.md) | Working |

## The light

`src/room/glow.js` holds twelve layers. Each has a picture for flat surfaces (`map-*`), a grid of light in the air (`air-*`, `dir-*`) and a peak in `light.json`. The page sums `layer × colour × level` into three small textures whenever a lamp changes, and every material reads those. The desk lamp, park lamp and sun are also drawn live with shadow maps, so their layers hold only the bounce. Levels and the wake-up order are in `src/room/levels.js`.

If the pictures cannot load, the old live lamps stay on.

Rebuild (about an hour on two cores) after moving furniture, walls or the skate level. Lamp colours and levels need no bake:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs CHROME=/path/to/chrome node tools/room-bake.mjs --spp=112 --probe=192
node tools/room-surfaces.mjs   # wall, floor, wood, concrete and cloth, from the engine's procedural materials
node tools/room-cloth.mjs      # duvet, throw and curtains
```

`?steady` holds full resolution whatever the frame rate, for stills. Limits: the bake has the room as it was exported, so an open drawer, a moved chair or the skater do not cast baked shadows; small things take their light from a 12 cm grid.

What is left to do: [ROOM-NEXT.md](ROOM-NEXT.md).
