# The private Workshop (first reality-authoring vertical)

This is an isolated, browser-local reality notebook and explicit offline visit, not public world hosting. Workshop is reachable from Dial. New worlds start empty; import a supported static Core/Film world, make forms, or add static GLB models. Each model has position, yaw and uniform scale; edit and preview a new revision, then save to the private IndexedDB. Export .n0workshop to carry editable geometry, original embedded model bytes and materials across browsers. Import opens a new notebook with independent identity. Return to network reconnects through the existing line to Sulphur Street; saved social profile and room contents stay in their original persistence layer.

## v1 boundary

- `n0.neural-workshop/1` contains identity, revision, scene (`n0.neural-place/1`), models and an approved capability list (staticScene, staticGLB, gravity). An unknown capability requires a newer reader, rather than executing arbitrary code. The UI exposes the local private address via the place name and PRIVATE/offline label.
- Film scenes must be explicit finite static geometry under a strict budget; authored procedural presets, motion, remote assets, embedded scripts and camera timelines are not supported. Core's static primitive and certain prefab conversion is intentionally not a general renderer interchange. Unsupported parts fail rather than becoming boxes.
- Static GLB 2.0 only (triangles, embedded ordinary PBR/unlit material and PNG/JPEG textures, no external URI, animation, skin, cameras, compression, or executable extensions). 4 MB and 100k triangles per model; per-world 10 MB and 250k model triangles. Model positions use floor pivot; real transformed triangles feed existing Rapier static collision.
- Private worlds do not enter the public address resolver through normal room join or online dial. Private visits are an ephemeral room with no network key or store. Separate local notebook saves are atomic IndexedDB transactions; a failed write must leave the last saved notebook intact. Leaving browser or clearing site data can discard local drafts, so export backups before clearing data. No shared world publication in this slice.
- The future shared reality-family runtime should use a versioned approved capability registry and explicit adapter reports; storage/cloud moderation/ownership and actual collaborative editing will require separate authenticated design and migration, not a flag that enables public access.

## Acceptance

Run `node --test tools/neural-net-workshop-test.mjs tools/neural-net-test.mjs`. Build exact generated bundles with `node tools/build.mjs`, then use `CHROME=... node tools/neural-net-workshop-browser.mjs` against the locally served build; the latter exercises the narrow-browser editor, preview/return and reopen. Controller text entry/focus and physical mobile Safari require further validation.
