# RigLogic (OpenRigLogic) in n0ise

Status: **groundwork, dev-only.** A JS port of the RigLogic evaluator, a JSON DNA loader, a bridge into the face layer with a clean fallback, tests and a demo. It is **not** a MetaHuman face in n0ise: no MetaHuman data is bundled and nothing here has been run against a real MetaHuman DNA.

## What was verified (2026-12-16)
- `github.com/EpicGames/OpenRigLogic` exists (maintained by Epic Games, last push 2026-12-08). The GitHub API reports `MIT`, and the repo `LICENSE` is the standard MIT text, "Copyright (c) 2026 Epic Games, Inc." The README describes it as the RigLogic and DNA libraries (C++, Python bindings) for loading a MetaHuman with the same runtime rig evaluation as Unreal.
- The licence covers the **code**. The README says sample assets and the Faceboard control rig are separate (Fab Standard License), and MetaHuman characters come from MetaHuman Creator under Epic's own terms. **Do not bundle MetaHuman DNA, meshes or textures** unless a licence clearly allows it. `THIRD_PARTY.md` records this. `TRADEMARKS.md` in the repo also applies: do not present n0ise as an Epic product.
- The reel's claim (MetaHuman rig logic runs outside Unreal under MIT) is true for the libraries. It does not mean MetaHuman characters are free to ship.

## What was built
| File | Role |
|---|---|
| `src/hx/riglogic.js` | Evaluator: GUI controls → raw controls (conditional table, first matching interval per chain, clamp 0..1) → PSD products → blendshape weights, animated maps (conditional table), joint deltas (block matrices, rows = joint attribute index `joint*9+attr`). Validates a DNA and throws a readable error on bad data. `loadRigLogic(url)` resolves `null` instead of throwing. |
| `src/hx/riglogic-face.js` | Bridge. Reduces the AU state to `smile, blink, browUp, jaw`, writes the rig's GUI controls (`GUI_MAP`), reads blendshape channels back onto n0ise morph names (`CHANNEL_MAP`). |
| `src/hx/face.js` | `createFaceDriver({H, rigBridge})`. With no bridge, or a bridge that fails, the AU morph maths is used unchanged (tested to be identical). The rest of the morphs always stay on AUs. |
| `src/hx/lab.js` | Dev hook: `human.html?dna=/path/to/rig.dna.json` (same-origin paths only). |
| `data/riglogic/demo.dna.json` | **Synthetic** 8-channel rig written by `tools/riglogic-fixture.mjs`. Not MetaHuman data. |
| `riglogic-demo.html` | Dev demo (not linked from anywhere): sliders, a drawn face, rig on/off, a benchmark button. |
| `tools/riglogic-test.mjs` | `npm run test:riglogic` (14 tests). |
| `tools/riglogic-bench.mjs` | Perf on a synthetic MetaHuman-scale rig. |

## Why JS and not WASM
Compiling the C++ needs emscripten (not installed here, and the toolchain is large). The evaluator's maths is small and readable, so it was ported. The C++ build remains the reference for exactness (SIMD, half floats, LOD, twist/swing and ML/RBF joint behaviours are not ported).

## What is NOT done
- **Binary `.dna` files are not read.** Real MetaHuman exports are binary DNA (Epic's terse format). The loader only reads a JSON form. Next step: write the DNA JSON from OpenRigLogic's Python bindings or `JSONStreamWriter` and feed that, or port `src/dna/stream/FilteredBinaryInputArchive.cpp`.
- **The JSON key layout is inferred** from the serializer labels in `src/dna/DNA.h` (`definition`, `behavior.controls.{psdCount,conditionals,psds}`, `behavior.joints.jointGroups[]`, `behavior.blendShapeChannels`, `behavior.animatedMaps`). It matches my fixture, which I wrote. It has **not** been checked against a file written by Epic's tools.
- **Not ported:** ML behaviour (neural net corrections), RBF solvers, twist/swing, LOD selection (LOD0 only), joint rotation conventions (`rotationSequence`, units), and the rig-to-mesh step. Joint deltas are computed and tested but nothing in n0ise applies them to bones.
- **`GUI_MAP` / `CHANNEL_MAP` names** are MetaHuman-style guesses (`CTRL_L_mouth_cornerPull`, `CTRL_L_eye_blink`, `CTRL_L_brow_raiseOut`, `CTRL_C_jaw_open`) and must be checked against a real DNA's `guiControlNames`.
- **The n0ise face mesh** (MakeHuman, 16 morph targets) has no MetaHuman topology, so a DNA's blendshapes cannot deform it directly. Today the rig only *drives the weights* of four existing morph groups, which proves the plumbing and no more. Real DNA facial animation needs the matching mesh (Epic's licence terms apply to it).
- Rest-lid offset is not applied to rig-driven eye closure.

## Numbers (measured)
- Demo page, mobile viewport emulation (390x844, Chrome headless, software GL, **desktop CPU, no throttling**): 0.0015 ms per bridge evaluation (5000 runs).
- `tools/riglogic-bench.mjs`, Node 22, synthetic rig (270 GUI, 970 controls, 700 blendshapes, 1000 animated maps, 400 joints): face-only (no joints) 0.016 ms/eval; with 1.5M joint nonzeros 1.56 ms/eval (0.70 ms at 0.4M). Real phone CPUs are several times slower; **not measured on a device**.

## Screenshots
`docs/riglogic/neutral.png`, `smile-rig.png`, `blink-rig.png` (demo page, 390x844, dark theme).

## Run
```bash
npm run test:riglogic
node tools/riglogic-bench.mjs
```
Open `riglogic-demo.html` from a local server. `?dna=<url>` loads another rig.
