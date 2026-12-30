# Neural-Net: the internet you can inhabit
**Creative north star and launch wedge • 30 December 2026**

This is not a miniature MZANZI, a first-person shooter with social features, or an infinite AI-generated city. Neural-Net is a small, complete, intentionally authored social and meditative virtual world in which ordinary digital actions become places, gestures and objects. The product is what happens between people and their creations: arriving, choosing how to appear, encountering someone, showing them something, following a link, spending a quiet moment, making a room, and coming back. A game loop exists alongside these activities, not above them.

## What the original reference actually offers

Ralph Bakshi's *Spicy City*, S1E1, *Love Is a Download* (1997), imagines a multi-user virtual world as an alternative social reality. Alice seeks refuge from a controlling relationship; people meet through avatars that can express an identity different from their physical appearance. The narrative also establishes public social venues, private rooms, virtual investigation, network sectors and a central mainframe, a data-cleanup space, and the notion that the network itself has rules that can become tangible. Its creator described the larger anthology as cyberpunk colliding with stories of people living on society's margins. Those are design principles, not plot beats to reproduce.

- [HBO episode listing](https://www.hbomax.com/ad/en/show/dfd6c8aa-baec-4fbc-b30c-cd7097eff562/s1/e1-love-is-a-download/c7c8a7ac-2749-48cc-b353-21723072883e)
- [Contemporary Animation World Magazine, September 1997 pp. 58–59](https://www.awn.com/mag/issue2.6/AWMissue2.6.pdf#page=58) relates the concept to emerging multi-user 3D/avatar environments.
- [Bakshi Studio series page](https://www.bakshistudio.com/projects-1/spicy-city)
- [Creator interview](https://magazine.trollbreath.com/an-interview-with-legendary-filmmaker-ralph-bakshi-on-pioneering-adult-oriented-animated-sci-fi-fantasy-films-in-america/)
- [Illustrated retrospective recap](https://unobtainium13.com/2015/12/20/sci-fi-tv-review-spicy-city-ep-1-love-is-a-download-1997-dir-john-kafka/)

The reference was researched through available descriptions, production research and recaps, not a verified full episode viewing. Do not recreate characters, dialogue, named venues, story or footage; use original expression. Existing names that literally overlap the episode should be renamed before broad public release. Fictional permanent consciousness upload is not a product capability or an aspiration. An explicit logout/exit belongs in every view.

## Why the present build is promising — and why it feels unfinished

The existing [Neural-Net docs](https://github.com/anticalvin/newn0ise/blob/main/docs/NEURAL_NET.md) describe authored districts, meaningful physical differences between worlds, multiple rendering styles, resident actors, 60+ expressive bodies, gifts, linked doors/TVs/phones, time-based co-operative blackout repairs, parcels, personal rooms and the world-publishing pipeline. Keep those systems. The root route in Core is already useful. The shortcomings are not an absence of substance; they are a weak relationship between the systems, physical objects and the player's immediate point of view, and an authoring pipeline that does not yet let everybody create within the network.

Source evidence:
- `projects/templates/neural-net/districts.js` uses box construction at 161 source call sites, versus 22 cylinders; `worlds.js` uses 95 boxes versus six cylinders. These are source call counts, not rendered object counts. Cubes are fine for structural occluders, but too many visible objects share the same rectangular silhouette.
- `symbols.js` has custom shaped meshes, lathe/revolve and swept tubes. Extend those methods or use original GLB assets. The missing practice is constructive and parametric modelling: profiles, lofts, sweeps, bevelled extrusions, shaped openings, curved panel surfaces, inset trim and controlled tessellation. Do not substitute polygon count for authored form.
- `fromcore.js` converts an exported `.n0world` into a restricted manifest with bounded primitives and materials. Unsupported types can collapse into a box; arbitrary mesh geometry and scripts do not become a functional scene. `tools/neural-net/publish.mjs` is a server-owner/CLI publication route, not an ordinary visitor tool.
- `worlds.js` falls back to hash-selected unrelated motifs for unknown words. A generated room may be deterministic yet visually unrelated to its input. Represent unknown concepts honestly with a neutral, designed placeholder or ask for a meaningful motif.
- The current world does not need another 24 abstract districts before one exemplary street has meaningful modeled frontage, human-scale props, distinctive rooms, intentional camera compositions and interactions where the shapes tell you what you can do.
- The documentation identifies limits: public deployment and multi-device validation are not yet demonstrated by the documented local tests; moderation review is not staffed. Do not call a public stranger-facing service ready until these are solved.

## Four equal verbs

**Be:** Choose an avatar without requiring it to resemble your offline body. Be a sculptural object, animal, person or a point of light. Change deliberately with a visible transition and an optional remembered wardrobe. Character Builder identity remains compatible. Preferences such as reduced motion, camera sensitivity, color contrast, text size and quiet mode must not prevent participation.

**Meet:** Walk through a door and encounter people in a specific context, rather than infinite algorithmic scroll. Offer proximity chat with obvious scope, explicitly private invitations, nonverbal actions that matter (wave, nod, sit beside, show an object, offer a seat), and opt-in mutual contact. Make real players, residents and pre-recorded echoes unmistakably distinct; never imply a person is online if they are not. Avoid forced chat, hidden tracking, unsolicited invasions of home, dark engagement counters and popularity ranking as the main progression.

**Make:** A world/room is an authored address. Place an object, bring a GLB, edit lighting and arrange furniture; pin a small note, photo, work or doorway to another authorized room. View/download your editable project, duplicate your private room, share an invitation, and revise a version without destroying the version other people are visiting. A shareable portal is a link with a physical affordance, but it must carry a readable destination, preview and privacy scope. Reject active or external code.

**Wander:** Quiet water, a moving sky, surreal transit, slow interactive sculpture, a place where sound or light changes when you move. A visit may give the player no currency, checklist or badge. Add optional authored challenges and co-operative events, with physical means to perform them and an unmistakable outcome. Play can mean helping the lights come back, delivering a parcel, or simply participating in a shared ritual.

## Demonstrate one neighborhood with care

1. An arrival concourse: warm sign, exact map, simple name/body, visible real network status, one obvious route to a quiet/moody destination, accessible exit. Show the address, not a demo list.
2. A dense walkable social street: recognizable cultural differences among doors and spaces, bespoke windows, fitted door geometry, window layers, drainage/cables and surface wear where useful. Human-scale route loops; structured thresholds reveal inhabited interiors rather than flat facade strips.
3. A main social lounge: seating that actually seats, separate low-noise and active tables, dance or performance area, readable nearby presence, a tangible way to exchange/display a created object. No forced mission.
4. A market / workshop: individual storefront personalities, objects visibly arranged in use, drawers/doors/terminals with believable interaction targets, real shelves rather than solid blocks, an understandable route for importing a personal item.
5. A quiet destination: a focused composition like the existing Held Moon (strong example of intentional horizon, water and surreal scale). It has subtle interactive wonder that does not require activity metrics.
6. A personal room: first-time arrangement with three meaningful movable items, saving, revisiting and explicit publication/invite, a portal with visible destination. It is a small webpage in space.
7. A single meaningful cooperative world event: preserve the blackout foundation, add rich sensory anticipation and physically modeled controls, make the change visible to both visitors, verify a disconnected participant cannot corrupt progress.

The other districts remain reachable and can receive upgrades in later passes. No endless stitched road or sweeping global tint to hide missing design work.

## Art system — detail is a behavior, not a texture

One coherent 2D-animation-inspired stylized palette of cream, carbon, dusty rust, petrol/teal and one locally motivated accent. Ground the scene in believable physical materials, then let the impossible things stand out. Keep looking for expressive silhouettes from near, far and side, controlled bevels, one or two deliberate tones per material, intentional edges and wear, not unbounded noise. Light from a sign/fixture should have a designed functional source; bright areas need texture and contrast, not giant bloom. Give each room a unique compositional motif. A neon gradient is not a universal brand.

Asset contract: native units meters; correct up-axis via glTF; centered floor pivot; clear front direction; named parts/materials; low-detail silhouette captured before fine details; explicit collision and sit/interaction anchor candidates; two LOD tiers where relevant; bounded unique materials and texture memory; no embedded scripts or externally referenced resources. Render front/oblique/profile/back plus one actual in-world composition. Preserve user-authored mesh/material identity on import. Default fallback is a clearly marked missing asset, not a silent cube. Supply a separate collision proxy when detailed topology cannot produce smooth movement. Doors must not become blocked by decorative panels. Interactions are not inferred solely by mesh names.

## The creation and publication contract

A small browser-accessible GLB import/placement pipeline should be a first-class part of Neural-Net:
1. Choose a file locally. Inspect magic/version, buffer lengths, included texture dimensions, finite transforms, node counts, triangle counts and shared geometry limits; refuse unknown active extensions, external URI references and unbounded expansion. Loading/importing is not publication. Show a truthful thumbnail, material names, dimensions and estimated budget.
2. Select orientation/scale, preview an isolated scene and adjust a floor placement ghost. Let the user edit transform and label with undo; include camera, safe position and collision. Do not allow mixed asset imports to corrupt their room or their current avatar.
3. Keep native local asset references by content hash; room manifests reference immutable versions with position, rotation, scale, simple collision shapes and optional whitelisted affordances. Imported data is treated as inert, not executable. New objects initially support view/move/delete, not arbitrary code.
4. Save privately, reopen/reload and export a portable project. If local disk/storage quota fails, preserve the previous valid version. Offer a byte-accurate exported GLB as original and editable room manifest separately. Duplicates do not incur repeated decode or material memory.
5. Public publishing/inviting is a separate explicit step. Shared runtime needs authenticated or scoped ownership, immutable content references, file and room size quotas, policy-enforced access, revoke/unpublish/export/delete, reporting and moderation. Test owner, invited friend, stranger, blocked user and expired/revoked invite. Prevent published links escalating the viewer's privileges. Don't publish unlicensed or private files without consent.
6. Only after this works should an optional richer extension support animation, user-built modular shapes, drag-and-drop portals, authored visual rules or imported Core worlds. Preserve the current `.n0world` interpreter's data-only security boundaries; no untrusted executable scripts in shared worlds.

## The first shipping bar

- A first-time visitor enters Home street, uses a door, sits, changes avatar, opens an object, crosses a quiet area, and returns without getting stuck. Keyboard, controller and touch parity. Show accurate presence status.
- One authored walkable route with visually coherent density, purposeful use of curves/cutouts and readable door geometry. Inspect actual rendered close-ups and a wide view, including multiple avatars, daylight/night and mobile-sized viewport. Save fixed camera shots before/after. No regressions to existing worlds, body shapes or Core saves.
- Own imported GLB can be privately placed, moved, deleted, saved, reopened and exported. Invalid and oversized files are rejected without altering prior room state. Reload preserves transform and material.
- Two real browser sessions with separate identities can see each other and deliberately meet, share an authorized invitation, use a visible shared object, complete a cooperative event and depart. A locked room, disconnected session, uninvited user and blocked user are handled correctly. Demo and resident actors always clearly marked.
- 30/60 fps tiers with measured memory and render cost; avoid promises of AAA photorealism. Meaningful silhouettes and art direction are the target, including usable mobile controls and no stale/blank loading screens. Track errors and profile resource use on real hardware separately.
- Before open stranger-facing public launch: moderation owner/log workflow, report/block verification, content rights and user safety, real-device testing, crash/recovery, and public deployment byte and actual browser checks. A private alpha can prove the loop without falsely promising public readiness.

**Do not add to MZANZI scope.** Treat Neural-Net as the focused research product whose genuinely useful reusable tools — stable GLB import, scene editing, social presence, navigation, authored procedural modeling, collision and scene performance — can later inform MZANZI without degrading its separate AAA objective.

## Immediate implementation handoff

The owner specifically clarified that the balance must be equal parts serious social software and gaming: actual ways to meet people, add friends reciprocally, form and join parties, see and speak to one another, and exist together without a compulsory quest. Social interactions need real identities, truthfully labeled presence, optional contact requests and consent, party invite/accept/leave, shared arrival, chat/mute/block/report, accessible controls and no leakage of private locations. Existing parties and co-presence are a foundation, not a claim that a complete friend system and public moderation already work.

[Visual and engineering audit](VISUAL-AUDIT.md) records the confirmed solo-discovery bug, compact-avatar menu overflow, incorrect semantic examples, and documentation of the private creator boundary. The [AFTER / LINE art library](../../../assets/neural/after-line/README.md) provides an editable, measured asset foundation. It is not itself an in-game deployment. Use assets to compose a coherent walkable place and validate the actual integration; don't simply scatter props.
