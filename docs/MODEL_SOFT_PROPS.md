# Sewn soft props: relaxed panel and ring

Two new shared Model/CLI tools produce closed, deeply editable prop geometry. They use an iterative, bounded visual membrane relaxation with zero bulge at sewn boundaries; the normalized result then receives an artist-specified thickness, a separate raised seam bead and seed-controlled gathered folds. These are **static visual modeling recipes**, not real-world clothing patterns, fluid/air pressure simulations, safety-rated flotation devices, material engineering, or runtime physics.

## Cushion / bag / sewn soft panel

```n0ise
cushion = soft_panel(.85,.7,.22,nx=112,nz=96,rounding=.28,seam=.021,edge=.003,gather=.095,pleats=22,seed=37)
  | mat("ocean cushion","#2f7c82",look="velvet",roughness=.56)
  | ground()
```

- Width and depth lie in X/Z; height in Y is the **total** extent. The prop is centered at the origin before placement; the sampled extents precisely match w,d,h.
- Rounding 0…0.45 continuously warps the planar grid toward rounder corners. The logical grid is concentrated near edges to resolve the small seam bead, not uniformly subdivided everywhere.
- `seam` is the width of the edge zone in scene units (default 3.5% of the smaller planar dimension). The real lip/bead sits just inside that zone, then dips before the full skin rises. `edge` is the shared boundary's actual total thickness (default min(4% of height, 0.4% smaller dimension)). Neither is merely a procedural shader.
- `gather=0` produces a calm smooth prop, otherwise 0…0.22 is a dimensionless wrinkle-strength control; `pleats` and signed 32-bit `seed` vary gather rhythm and phase. `fullness` from 0.65…1.8 shapes the relaxed bulge. Lower exponents make a fuller shoulder. All versions retain requested extents; the periodic wrinkle coordinate is continuous at corners (no nearest-edge phase jump).
- Default grid 64×64, steps 500. Increase even counts for close-ups. A seam too thin for the selected grid or pleats undersampled by it are rejected with a hint, rather than returning a jagged artifact.

## Annular sewn ring

```n0ise
float = soft_ring(.8,.39,.25,around=240,across=64,seam=.015,edge=.003,gather=.095,pleats=28,seed=19)
  | mat("hibiscus vinyl","#d24b99",roughness=.24,coat=.76,coat_rough=.10)
  | ground()
```

- `outer` and `inner` are sampled planar radii; height is the total vertical thickness. The center is a real annular opening, not a black disk or alpha cutout. Both inner and outer sewn rims are modeled and connected.
- The center's minimum polygonal clearance is `inner × cos(π / around)`; for the 240-segment, .39 m inner-radius study, clearance is 0.38996658775 m. Specify more angular resolution if a tight visual fit calls for it.
- Default 160 around × 48 across, 20 pleats; around must be divisible by four, across even. Distinct gather phases near the two rims give wrinkles without changing actual inner/outer seam radii.
- Limitations common to both: 18,000 logical nodes maximum, 32…1,200 relaxation passes, bounded aspect ratio, evaluator triangle and clock budgets. No live/physical pressure, force, fabric self-collision, loading, or buoyancy claims. The meshes are useful as visual prop shells; they do **not** encode structural wall thickness for actual fabrication. Post-bake general-purpose deformations may invalidate the guaranteed bounds or center opening, so inspect afterward.

## Verification and inspection

The final two-part [editable recipe](../tools/model-fixtures/soft-props.pipe) produces 106,240 triangles: a 43,840-triangle soft panel and 62,400-triangle ring. Both are connected and watertight, with no reversed or zero-area faces. Their top/bottom coordinate graphs share the same projected tessellation and positive separation everywhere. The complete annulus has genus one and a through-ray through the center hits nothing. Explicit tests verify the 3 mm shared sewn-edge thickness, seam bead crest and trough, differentiated wrinkle positions with identical dimensions, deterministic same-seed results, safe input limits, and real GLB/STL/PNG output. Unit-scale conversion (m/mm) is tested.

```sh
node tools/n0.mjs model fn soft
node tools/n0.mjs model build tools/model-fixtures/soft-props.pipe --out soft-props.glb
node tools/n0.mjs model view tools/model-fixtures/soft-props.pipe --view hero,top --size 1600x1000 --out props.png
node tools/n0.mjs model view tools/model-fixtures/soft-props.pipe --only pool_float --az 28 --el 15 --mode clay --size 1400x1000 --out rim.png
node --test tools/model-soft-props-test.mjs
```

The actual CPU renders of these study props demonstrate geometry and visual materials, not GPU runtime shading quality or MZANZI placement. The assembly linter may note the two samples are standalone parts; that is intentional for the inspection study.
