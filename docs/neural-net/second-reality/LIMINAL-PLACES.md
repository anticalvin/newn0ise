# Dream Field / The Unsent Line
Original, authored spatial-social environments. This is a small coherent network, not a claim to infinite or fully generative architecture. The intended hierarchy is an identifiable place, quiet human-scale use, a recognizable ritual of departure, then additional worlds.

## Unsent Concourse — DR 01
A ceramic and aged-bronze vaulted transit nave with mirrored violet/indigo geometric inlays. The rhythm of ribs and inset wayfinding floor panels is its identity; a dark petrol shell, warm lamp pockets, and slits of cooler exterior light separate it from the Bay Line. The floor is continuous and the paths remain open. End screens have actual apertures: the two glowing address tokens are places to cross, not images of a fake door. Six bench seats support ordinary explicit sitting and server-side seat occupancy. There is no reward, quest, currency, or hidden data recording. People can accompany each other under the existing party rules, converse through existing presence, or leave.

**Route:** Bay Line's token at x=0,z=26.8 → arrival x=0,z=17.6. North token x=0,z=-20 leads to First Light; south token x=0,z=21 returns to Bay Line at x=0,z=30. Existing stations and anchors remain intact. Ordinary avatar-scale motion and scene time remain; the difference is that a link is a threshold people can stand beside and choose to cross.

## First Light Reservoir — DR 02
An open horizon with pale porcelain/bronze, blue-green shallow sea, two folded-light sails, a real segmented circular deck and continuous central crossing. It is intentionally visually distinct from the patterned Unsent interior. The surface is not an opaque painted water square: the actual sea material sits below the raised deck and above recessed ground. Main route and ring are unblocked, with two quiet seats. No drowning hazard or forced swim law; quiet visit and return are the activity. Water is shallow and bounded; the crossway joins the ring. Return token x=0,z=18 leads to Unsent at x=0,z=-17.

## A literal address, instead of word-soup
Three tested narrow aliases use versioned IDs:
- “the kitchen at night” → `~v2:kitchen-night`: kitchen cabinetry/hardware, working-scale stove rings, modeled kettle and warm table light, a seat.
- “an old laptop” → `~v2:desk-laptop`: actual low-poly laptop, lid, hinge, key grid and touchpad, a desk and seat.
- “a concert under rain” → `~v2:concert-rain`: covered modeled bandstand, speakers and lights, weather rain, ordinary gravity and seating; not an underwater concert or an automatic music track.

They are deliberate original combinations, not arbitrary text-to-3D. Explicit saved `~words` addresses still call the original seeded generator unchanged. New exact aliases resolve to the new version only; any unknown `~v2:` address is rejected, not silently remapped. All recipes have an explicit route back to Unsent. Existing generated addresses, homes, publications, and original area definitions are retained.

## Evidence and limitations
`node --test tools/neural-net-liminal-test.mjs` tests two local room clients crossing all reciprocal links, rejecting remote use, preventing double seat occupancy, deterministic finite Film compiled meshes, continuous center route at three lateral offsets, 72 ring floor probes, shallow water separation, explicit legacy IDs and versioned recipe return routing. It found two real authored failures before acceptance (ground-relative reservoir placement and lanterns blocking the center path), both corrected. The floor probe is a source-geometry diagnostic, not a GPU or physical-controller certification. No proprietary episode assets, textures, soundtrack, or gated modeling CLI were used. The work adds no account model, hidden tracking, camera capture or public upload. Browser GPU visual review and online deployment are separate integration gates; no claim that local unit tests prove a public multiplayer service.

## Extension: The Interline — a walk-through sequence of liminal rooms
The physical side threshold marked THE INTERLINE in Unsent Concourse (x=7,z=7) now connects to a long, reversible network. Instead of typing a new dial prompt each time, walk through the numbered forward aperture and enter the following room. Turn around and the same numbered architecture leads backward. The next and previous mouths have the existing directional, automatic door-crossing trigger; the player spawns beyond its activation radius. Both arrival ends also have a narrow STEP OUT doorway directly back to Unsent. All are existing server-validated links and party travel, not a global teleport key.

The Interline rotates five original authored palettes and silhouettes, with four independent corridor lengths in its rhythm:
- The empty gallery: violet/bronze inset floor geometry, ribbed warm paneled nave.
- Under the glass: cool green framed openings and airy, open roof ribs.
- The service passage: lower, compact warm industrial ceiling and squared-off arches.
- The long blue hour: deep blue patterned columns and vaulted roof.
- Room for the horizon: pale, quiet bowed arches and side vistas.

Occasional paired benches face each other, providing a place to stop, meet, speak, return or just watch the repeating architecture. The design makes longer visits feel like rhythmic discovery rather than a checklist. There are no mandatory rewards or hidden tracking. Rooms are generated deterministically by a shared integer address and loaded through the existing bounded realm cache. This sequence contains **256** rooms, after which the last forward doorway exits to Unsent. It is meant to feel very long, not to claim infinite geometry, a physically seamless scene, or a new networking implementation. The world load remains a portal transition. An unrelated visitor is not shown which generated sector a traveler inhabits.

New exact natural-language aliases: “The Interline”, “between rooms”, “endless passage”. Stable indexed identifiers use `~liminal:passage:0` through `~liminal:passage:255`. Invalid or leading-zero indices are rejected; explicit old `~words` still resolve unchanged.

**Verification:** all five focused tests pass. Two mutually consenting party visitors entered from Unsent, exchanged progressive real movement messages across 15 consecutive forward doorways, then traversed the same 15 backward and used the close opt-out. Unrelated roster masking, all 256 resolved destination anchors, terminal return, rejection of shortcut/invalid address, and five authored shape families were checked. Actual compiled floor paths at three offsets and head/body-height segment intersections were probed across the first fifteen distinct rooms and their two step-out approaches. These are local protocol and source-mesh checks, not physical controller, live server deployment, or GPU certification.
