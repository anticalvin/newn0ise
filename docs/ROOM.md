# The room (n0ise home page)

`index.html` is a 3D bedroom (`src/room/*`, bundled to `assets/room.js`, three vendored, no new dependency). The old doors page lives on at `hub.html`. Pages opened inside the monitor that link to `index.html` land on the hub (the room redirects when embedded).

| Feature | Status |
|---|---|
| Monitor click (one click) → zoom with bezel visible → Orchard OS (`desktop.html`, see `docs/DESKTOP.md`): windows, dock and a curated set of sandboxed apps (Studio, Effects, Camera, Lab, 3D, Character, Nodes, Core, After Hours, Files, Notes). ⏻ back to the room, Esc | Working |
| CRT look (scanlines, RGB mask, vignette, glass reflection, roll bar, flicker, chromatic fringe, power-on/off) and CRT on/off toggle (flat full-viewport view), saved in `localStorage` | Working (Approximated: curvature is a rounded mask plus a bulged glass overlay, because a cross-document iframe cannot be rendered to a texture or warped per pixel; chromatic fringe is an SVG filter, desktop only) |
| "fit" expands the screen to the viewport (readable on phones) | Working |
| Lighting: PBR materials with bump/roughness, soft shadows, environment light, baked-look contact AO decals, bloom, ACES | Working (AO is decals, not a bake) |
| Props from Poly Haven (CC0), including both plants, bin, analog gear and gamepad | Working. 21 local glTFs in `assets/room-props`, with reduced JPEG textures. Each folder name matches the [Poly Haven](https://polyhaven.com/models) asset ID. |
| Day/night from local time, smooth dusk/dawn, sun/moon direction and colour, sky shader, stars, city lights, window spill, time scrubber (`time` button, `?hour=14`) | Working |
| Poster swap (click a poster, saved locally) | Working |
| Spray wall (soft mist, fat cap, chisel, colours, size, drips, undo, redo, clear, saved as replayable strokes) | Working |
| Start screen: enter the room or skip to the apps (hub), graphics Fast/High, sound, remember my choice (`n0ise-entry`, `?room` overrides) | Working |
| Lighting v3: image-based light captured from the room itself (refreshed as the hour changes), GTAO ambient occlusion (High), soft shadows, blinds cast slat shadows, lens grade (vignette, edge fringe, grain) | Working |
| Outside: physical sky with clouds (three Sky), stars and moon at night, a 3D street three floors down (road, cars driving, street lamps, trees, buildings with lit windows, skyline), Window view | Working |
| Materials: oak plank floor, plaster walls, brick spray wall with wheat-paste posters, woven rug | Working |
| Spray v2: soft aerosol build-up, overspray, pooling drips, flow and cap size, 3D can with mist | Working |
| Pick up and inspect (spray cans, skateboard, mug, cassette, polaroid), drawer, lift keyboard, light switch + ceiling light, blacklight, blinds | Working |
| Secrets (11, saved locally) and typing n0ise | Working |
| Boombox: n0ise FM (generative, offline), SomaFM stations, NTS, BBC World Service, any stream or podcast link | Working (streams need network) |
| Wall TV: YouTube, Vimeo, Twitch or direct video, as a CSS3D iframe in the room | Working (some videos block embedding) |
| Ambience: room tone, city, passing cars (panned), birds by day, crickets at night, clock, CRT whine | Working |
| The desktop is preloaded while the room idles; the monitor opens onto a finished screen. Monitor apps render at a larger virtual size and without the SVG chroma filter (it froze WebGL apps like Effects) | Working |
| Hold Ollie and swipe left or right for kickflip or heelflip, up for tre flip, down for varial. On a standard gamepad pull the right stick down, then flick left, right or up. Brake and steer to powerslide. | Working |
| Speed, charge and best line on this browser. Test with `node tools/room-skate-test.mjs` at 20, 60 and 120 Hz. | Working |
| Skate opens Table park, Free skate or Mega ramp. Coast from the top to clear the gap. Restart with R or ↻. The ball can be knocked off the run-in. | Working |
| Table Mountain mesh and sunset render from Core elevation tiles. Rebuild using `node tools/room-cape.mjs`. Interiors are shallow retail and balcony sets. | Approximated |
| Skate: hold to crouch and release to pop (higher with a longer hold), flips and grabs by direction, spins, manuals with a balance bar, grinds that catch automatically and follow curves (50-50, 5-0, nose, board, crooked, smith), combo multiplier, bails | Working (custom kinematic controller, not Rapier) |
| Park on the desk: bowl with coping, three quarter pipes with vert airs, funbox, ledge, manual pad, kicker, rails | Working |
| Free skate: the whole room is the level (floor, rug, plank up to the desk, floor quarter pipe, kicker, book ledge, rail, desk edge), hidden N 0 I S E letters | Working |
| Controller: A ollie, X flip, B grab, Y manual, LB/RB spin, RT push, LT brake, Back reset, Start exit, rumble. Keyboard: Space, J/F, K, Shift/L, Q/E, R. Touch: Ollie, Flip, Grab, Manual, Push | Working |
| N0BODY (the Studio ghost) lives in the room: drifts between spots, talks, sleeps at night, hides (catch it 3 times), follows you while you skate | Working |
| Things to read (zine, sketchbook with the trick list), record crate (4 records, each a different n0ise FM mix), headphones, tennis ball you can throw | Working |
| Night practicals: fairy lights over the spray wall and a clamp lamp over the park switch on after dark (click to toggle), stronger moon and ambient so everything stays readable | Working |
| Street: pedestrians walking, some with dogs or umbrellas | Working |
| Sit at the desk: click the chair, drag or use arrow keys to look around, click the monitor to lock onto it (Esc stands up) | Working |
| Wall TV is a 1 m flat screen | Working |
| Personal desk things, saved locally: photo frame (your own picture), notepad (write on it), film camera (snaps the room into the frame), cube puzzle, pencil cup, succulent | Working |
| Street v2: lamps on both sides, leaf-card trees swaying in the wind, shopfronts that light up at night, cornices and fire escapes; static street merged into a few draw calls | Working (procedural, no downloaded models) |
| Performance: shadows refresh every 2nd frame (every 4th on Fast, every frame while skating), Fast renders at 1x | Working |
| Rapier skater, bail ragdoll, shared leaderboard | Planned |
