# First-person presentation: neutral prop, hand and camera R&D

**Source checkpoint:** `218f4a1087d8d35f9dec15497df0e9438ab9a735` (current main at audit). All 13 source blobs recorded in the companion JSON were independently compared to this commit. This is a **read-only** neutral cinematic authoring and QA handoff, not a gameplay patch. Use personal technology (phone, compact camera, tablet, portable radio), ordinary objects (cup, umbrella, parcel), and optionally a musical instrument prop. Do not implement combat, damage, weapons, targeting, real camera recording, purchases or mission mechanics in this track.

## What exists; extend, don't replace

| Existing source | What to preserve / reuse |
|---|---|
| `src/core/device.js:12–45, 72–91, 109–139` | Physical handset, screen texture, depth-cleared overlay, ray-cast screen input, fallback and actual-character hand. The viewport already has a parallel presentation scene with its own camera and lighting. Prop/body should not be replaced by a generic sprite. |
| `src/core/phone/grip.js:17–62` | Pulls visible skin/sleeve/nails from the character's skinned body, derives a hand frame from wrist/finger joints, bakes a static mesh. Uses actual triangle material spans, clones materials, and has a screen-clearance metric. Keep one owner of this character hand, protect working visual look. Its static pose is not a general animated-hand track. |
| `src/core/device.js:50–70, 88–89, 140–164` | Device and viewfinder already cooperate with session/input ownership and restore the original view. Preserve the phone's close/reopen, actual live screen, keyboard/controller/touch interaction and viewfinder transitions. |
| `src/core/interact.js:48–68, 158–163, 189–200`, `src/core/actor.js:280`, `src/core/character.js:71–85` | Core already commits actual carried entities, maintains interaction ownership and applies carry poses; ordinary object following is an existing world-space, fixed-step operation. Rendered neutral presentation should observe committed state, never re-parent or rewrite authoritative entities. |
| `projects/templates/open-world/umbrellas.js:23–40` | Concrete MZANZI example: umbrellas update from already drawn character limbs, choose a pose only when no other owner is active, release on LOD/leave. Same-frame transform and state ownership are good existing patterns. |
| `projects/templates/open-world/life.js:75–89, 220–228, 280+` | MZANZI owns its own world objects and carrying lifecycle, independent of ordinary Core interactions. Verify each adapter separately; do not route both through a second inventory system. |
| `src/poserig.js:59–63, 171–179`, `src/figure-motion.js:8–49`, `src/core/clipanim.js:12–35` | Named bone pose snapshots, cloned rig preview, rest-pose restoration, animation blending and disposal exist. Extend existing pose/keyframe/clip UX; do not build a second character builder or write to live bones. |
| `src/core/main.js:582,589–590,619,635–639` | More than one world render path. Phone overlay update/render occur in pre-present, streamed mode and ordinary camera paths. Integrate once per presentation frame in each path; preserve current shader/render ordering, phone ray projection and early returns. |
| `src/core/xmb/shell.js:36,193,660` | Motion policy already respects System / Full / Reduced preference. `Device.place` checks `app.reducedMotion`, but no assignment to that field found in the Core source audit. Use one shared policy instead of a new independent switch. |

## Reproduced findings (CPU/source, not a rendered comparison)

Run from a checkout with its normal dependencies installed:

```sh
node path/to/neutral-held-presentation-probe.mjs /path/to/newn0ise
```

The companion JSON is the observation from the baseline commit. Test fixture deliberately asserts the current defects, so a future patch should revise those assertions into expected **correct** behavior and retain baseline evidence separately. The script was run twice with byte-for-byte identical output. It reads only files/modules and constructs isolated Three objects; no browser, gameplay, storage, network, actual user character, audio, recording or production state is used.

### P1: a real-time phone motion differs substantially by refresh rate

The current `Device.update` accumulates a per-frame fractional target and `Device.place` applies smoothstep to it. Call the actual methods on a harmless, synthetic phone stub with a real Three camera, fixed viewport and decorative sway disabled. The phone centre is this far down the viewport **after identical elapsed time (0.2s)**:

| Rate | 1320×900 | 390×844 |
|---|---:|---:|
| 30 Hz | 529.20 px | 496.28 px |
| 60 Hz | 552.85 px | 518.45 px |
| 120 Hz | 564.61 px | 529.47 px |
| Difference | **35.40 px** | **33.20 px** |

A neutral analytic eased value in the fixture produces exactly the same rounded fraction (`0.75340304`) at 0.2 s at all rates; closing after raising gives identical reversed value (`0.18578690`) at 0.4 s. This demonstrates an implementation direction, not a shipped change. For authored animation with exact endpoint semantics prefer clip-phase time sampling; handle interruption by starting from the sampled displayed pose, not rest; bound invalid or suspended-tab clock changes. Sample once for both view and touch. Never apply cinema motion to the authoritative camera/input/physics state.

### P1: lost material groups can make an otherwise valid held-hand/sleeve invisible

A synthetic two-material skinned sleeve/glove has 2 triangles, 2 material groups. The shared neutral arm-mesh extraction helper in `src/core/fparms.js:38` retains both triangle indices but clears group spans, while keeping a material array. Three's installed `WebGLRenderer.js` render-list branch (array material, around lines 1952–1964) enumerates `geometry.groups`; no groups means zero eligible draw groups. The actual Phone `gripHand` extractor on the same test retains 2 spans and 2 eligible groups. Source remains unchanged.

| Fixture | Triangles | Groups | Eligible render-list groups |
|---|---:|---:|---:|
| Original synthetic sleeve/glove | 2 | 2 | 2 |
| Shared arm extraction | 2 | 0 | 0 |
| Existing Phone grip extraction | 2 | 2 | 2 |

Do not assume every character is affected, and this is not proof that a particular deployed hand is invisible on GPU. Treat material-span fidelity as a **neutral art-pipeline** quality contract: retained triangles must retain the corresponding material slots/ranges; one-material and multi-material meshes, unsupported/missing material and deliberately cut-out details need separate fixtures. Verify copied UVs, skin/sleeve/morph surfaces, alpha handling, normals, and no double drawing; don't change the player's saved character, underlying geometry, or other views. Review separately in a neutral stand-alone authoring preview; leave the gameplay runtime unchanged here.

## Proposed authoring workflow

Build one small **Held prop study** in the existing 3D pose/clip environment, rather than a new game or another full timeline. Start with a neutral phone model. Let the artist:

1. Select a cloned existing character and prop, inspect front/side/top/hand detail, show/hide the overlay, isolate materials and see a real preview.
2. Render reusable named empty-node anchors in metres, stable and unique in the prop's coordinate space: e.g. `grip.right`, `grip.left` (only where applicable), `surface.screen`, `lens` (visual camera landmark), `palm.contact`. The present Device exposes JS anchor keys but the empty nodes themselves have no `Object3D.name`; assign stable IDs in future asset schema and validate them on import. Existing grip keys can have an adapter, not a destructive rename. Contact points describe neutral object support, not gameplay targeting.
3. Keyframe ergonomic neutral states (at rest, raise phone to read, hold, put away; cup/parcel, umbrella; two hands for a larger tablet). Reuse bone naming and editable snapshots. Offer time scrubbing, loop, slow-mo preview, add/update key, deterministic review time and reversible edits. A versioned clip records neutral prop identity, stable named anchors, project-unit transform tracks and pose references only. No live player bindings, input capture or save interaction required for authoring.
4. Show pose and prop in same cloned view. Markers should help identify hand contact/passthrough across morphs and body scales. Pose should not appear to slide unconstrained, hover, intersect visibly, or use identical rigid hands for incompatible props. Inspect sleeve fringing, interpenetration, wrist silhouette and individual material slots in close-up; use fixed lighting variants and same framing. Never promise real contact solely because the abstract marker aligns.
5. Camera choices should be presentation-only and accessibility-controlled: stable neutral baseline, optional soft sway/settle and modest framing change, without camera shake as the default. No forced roll, sudden zoom, repeated strobing, or hiding necessary UI. System/Full/Reduced uses existing n0ise preference; Reduced removes decorative sway and camera displacement and uses immediate/quiet transition when feasible. Core and MZANZI must retain ordinary camera control and phone's existing physical screen/input relationship, with camera restored exactly after closing.

**Proof of the authoring foundation:** the companion script creates a neutral isolated prop scene and named anchor markers, serializes a version-1 stock Three position/quaternion clip to JSON, parses it into the cloned preview, seeks 0.1/0.2/0.5/0.9 then back to 0.5/0.2/0.1 seconds. All repeated pose samples are identical, the source transform is unchanged, and marker contact is zero metres. This proves a deterministic, serializable neutral transform preview with stock dependencies; it does **not** prove anatomical skin pose, IK, whole-character animation, exported GLB round trip, or in-browser quality. For actual feature, drive cloned rig bone pose with existing `poserig` and inspect contact against mesh, not just debug markers.

## Acceptance contract

**A. Authoring foundation before game integration**
- Real 3D UI fixture and headless fixture must open a neutral object study using the real character clone and actual materials. Orbit front, side, rear, wrist close-up, use Detail/Back and wire or isolation for inspection. Verify saved character and source mesh/material hashes unchanged.
- A neutral phone/tablet, a hand-held radio or camera, a cup and a parcel: inspect open/hold/close sequences, ordinary left/right hand preference where feasible and two-hand support where authored. Character matrix: Sienna/Jules plus at least two distinct body/hand proportions and skin/sleeve looks. Stationary and ordinary walking visuals. No claim for all assets until authored.
- Same absolute timestamp produces the same sampled transform across 30/60/120Hz, variable frame chunks, reverse seeks, interruption and reopening. Target contact error for authored support markers ≤5 mm in the static test, plus actual casing/hand clearance and readable screen checks; adjust by asset if physical shape demands a different authored contact. Don't infer successful skin pose solely from markers. UI reads same authoritative scrub time.
- Imported neutral clip with duplicate/missing anchors or unsupported rig refuses cleanly without modifying saved document; previous preview restored. Export/import JSON retains version, stable IDs and keys. Only then consider a GLB-compatible mapping; no claims that generic mesh formats preserve editable data.
- Multi-material clothing and skin passes the retained-triangle groups test; actual rendered before/after on both portrait and landscape, neutral daylight and dim studio. Close-up should distinguish skin, nails, fabric, case and screen without overgloss. Run existing `tools/core-smoke-phone.mjs` (actual handset controls, viewfinder, screen clearance and saving), existing pose/character/3D regression suite and appropriate end-to-end tests.

**B. Separate safe runtime experiment after A**
- A presentation-only adapter reads committed neutral prop state, with a single display owner; original world entity, interaction, persistence and inventory remain authoritative. No duplicated prop or hand, no added save keys or changes to story/multiplayer state. No actor speed, collision, targeting or input changes. Hide/restore only the specific view representation it owns. Replacement must be generation-aware: discard outdated load/bake callback when prop, character, outfit, viewport or session changes. Current `Device.realHand` caches body identity; verify if material/garment modifications can occur in-place while open before changing invalidation.
- Cover pre-present, streamed MZANZI and ordinary draw loops (main.js cited above). Compare scripted input, avatar/world position, inventory/local storage and session state before/after; presentation should add no different authoritative state or save writes. Never create a network session or synchronize this neutral preview until shared modes explicitly own it.
- Close, viewfinder, mode change, pause, resize, orientation change, disconnect, respawn/home and returning to editor: cleanly relinquish view, cloned resources and input ownership; exact prior pose/view and ray framing, no stale tap or invisible prop. Reduced-motion tests compare frame-to-frame camera/transform; no decorative drift when disabled. Camera transforms remain visual and do not affect world interactions.
- Measure p50/p95 frame time and allocation/GC under identical neutral scene and settings. Report real mobile browser/physical device separately. No new dependency required; cache immutable props and avoid per-frame cloning or full body regeneration. Existing Phone hand bake already avoids a second active skeleton each frame; any alternative real rig preview must show its actual measurable cost.

**Limitations:** no production changes, PR, merge, live deployment, browser GPU, actual customer saved character, or game-control test in this R&D. The synthetic fixture isolates source behavior and demonstrates a stock Three neutral preview contract. It is not a bodycam recording, near-photoreal guarantee, or gameplay feature. Inspect the visual acceptance matrix in a real browser before shipping.
