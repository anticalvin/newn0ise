# The room (n0ise home page)

`index.html` is a 3D bedroom (`src/room/*`, bundled to `assets/room.js`, three vendored, no new dependency). The old doors page lives on at `hub.html`. Pages opened inside the monitor that link to `index.html` land on the hub (the room redirects when embedded).

| Feature | Status |
|---|---|
| Monitor click → zoom with bezel visible → launcher + real pages (Camera, Studio, Effects, Lab, 3D, Character, Nodes, Core, After Hours, Physics, Hub) in an iframe, ⏻ back to the room, Esc | Working |
| CRT look (scanlines, RGB mask, vignette, glass reflection, roll bar, flicker, chromatic fringe, power-on/off) and CRT on/off toggle (flat full-viewport view), saved in `localStorage` | Working (Approximated: curvature is a rounded mask plus a bulged glass overlay, because a cross-document iframe cannot be rendered to a texture or warped per pixel; chromatic fringe is an SVG filter, desktop only) |
| "fit" expands the screen to the viewport (readable on phones) | Working |
| Lighting: PBR materials with bump/roughness, soft shadows, environment light, baked-look contact AO decals, bloom, ACES | Working (AO is decals, not a bake) |
| Props: Poly Haven CC0 models fetched lazily (boombox, plant, bin, basket, clock, radio, pillows, spray cans, stool), 1k textures, scaled to real metres, procedural stand-ins on failure | Working; props need network. Engine's Core catalogue is procedural, so Poly Haven (already used by 3D "Browse models") is the source |
| Day/night from local time, smooth dusk/dawn, sun/moon direction and colour, sky shader, stars, city lights, window spill, time scrubber (`time` button, `?hour=14`) | Working |
| Poster swap (click a poster, saved locally) | Working |
| Spray wall (colours, size, drips, undo, clear, saved as replayable strokes) | Working |
| Skate diorama: ollie, kickflip, shove-it, manuals, push/brake, rails and ledges grinds, ramps, camera follow, keyboard, gamepad, touch | Working (Approximated: custom kinematic controller, not Rapier; skater is a low-poly figure; no bowl/vert) |
| Start screen: enter the room or skip to the apps (hub), graphics Fast/High, sound, remember my choice (`n0ise-entry`, `?room` overrides) | Working |
| Lighting v3: image-based light captured from the room itself (refreshed as the hour changes), GTAO ambient occlusion (High), soft shadows, blinds cast slat shadows, lens grade (vignette, edge fringe, grain) | Working |
| Outside: physical sky with clouds (three Sky), stars and moon at night, a 3D street three floors down (road, cars driving, street lamps, trees, buildings with lit windows, skyline), Window view | Working |
| Materials: oak plank floor, plaster walls, brick spray wall with wheat-paste posters, woven rug | Working |
| Spray v2: soft aerosol build-up, overspray, pooling drips, flow and cap size, 3D can with mist | Working |
| Pick up and inspect (spray cans, skateboard, mug, cassette, polaroid), drawer, lift keyboard, light switch + ceiling light, blacklight, blinds | Working |
| Secrets (5, saved locally) and typing n0ise | Working |
| Boombox: n0ise FM (generative, offline), SomaFM stations, NTS, BBC World Service, any stream or podcast link | Working (streams need network) |
| Wall TV: YouTube, Vimeo, Twitch or direct video, as a CSS3D iframe in the room | Working (some videos block embedding) |
| Ambience: room tone, city, passing cars (panned), birds by day, crickets at night, clock, CRT whine | Working |
| Monitor apps render at a larger virtual size and without the SVG chroma filter (it froze WebGL apps like Effects) | Working |
| Rapier skater, more park pieces, bail ragdoll, shared leaderboard | Planned |
