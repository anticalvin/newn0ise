# Research notes: spring-bone hair and anatomical posing

Reading notes only. No third-party code is vendored in the repo; everything in `src/hx/hair-live.js` and `src/hx/joints.js` is written for this project. Only permissive or CC0 sources were consulted for approach. GPL and AGPL code was not read for implementation.

| Source | Licence | What we took from it |
|---|---|---|
| three-vrm spring bones (`@pixiv/three-vrm`, VRM `secondaryAnimation` / `VRMC_springBone`) | MIT | The model: chains of bones under a head bone, each with stiffness, drag (damping), gravity, a hit radius, and sphere/capsule colliders. We keep the same parameter names where it helps (stiffness, damping, gravity) and run a Verlet step per chain node. |
| PositionBasedDynamics (Bender et al.) | MIT | Distance constraints and bending constraints solved by position projection, with the shape-matching idea for "rest shape recovery". We use a small, fixed iteration count so cost stays flat on phones. |
| MPFB2 (MakeHuman plugin for Blender) | MPFB2 code is GPL/AGPL; the MakeHuman system assets are CC0 | Used only to understand how the shipped hair and clothes proxies are skinned to the default rig. No MPFB2 code was used. The CC0 hair assets are the ones already in `assets/human/`. |

## Design decisions that came out of this
- The authored hair mesh stays the visible hair. Living hair only adds extra bones under the head bone and re-weights vertices onto them, so with the sim at rest the skinning equals the authored skinning exactly.
- Chains come from the mesh itself (k-means on the hair that hangs free of the scalp), not from a generated hairstyle.
- Strategies per style are written to `assets/human/hair-live.json` by `tools/prep-hair-live.mjs`: skinned, structured (stiff, small motion), static (short or unreliable meshes stay still).
- Collision uses head, neck, shoulder, upper arm and chest proxies. Rule: a node is never pushed closer to a proxy than its own rest goal already is, so proxies that are a little too big cannot deform the authored shape.

## Not done
- No cloth-style hair-to-hair collision, no per-strand sim (the StrandHair layer follows the card skin).
- No GPU sim. All CPU, one pass per frame.
