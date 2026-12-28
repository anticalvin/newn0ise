# Sculpted surfaces and baked cloth in Model

The same script functions are available in n0ise 3D → Model and the headless Model evaluator. They create actual triangle geometry; neither depends on a GPU, camera, image generator, or procedural shader surviving export. They do not change existing scenes or existing operations.

## Art-direct just the part that needs detail

```n0ise
# A 16 mm panel: coordinates are in metres and before placement.
panel = box(.8,.7,.016)
  | sculpt_stroke([[-.3,0,.008],[0,.02,.008],[.3,0,.008]], .04,-.004,profile="crease",facing=[0,0,1])
  | mat("sage enamel","#316967",metallic=.65,roughness=.29,coat=.85)
# A narrow raised rubber seam, panel crease, dent or pebbled emboss can use
# multiple connected brush points (positive raises, negative presses).
```

- The radius is the maximum distance from the **3D world-space** polyline at the time the operator runs; a single point is a stamp. Name/author the actual curve in the current part's coordinates. A sculpt stroke is not a projected UV path; move the part after detail, unless you write the points in its new coordinates.
- The smooth, compactly supported brush profile blends to zero at the edge. The crease profile has rolled shoulders around the center. Set the signed amount (maximum half the brush radius). facing is a nonzero direction, e.g. front `[0,0,1]` or top `[0,1,0]`. It blends based on surface normals and can protect an opposite-facing surface on thin sheet metal.
- The evaluator adaptively cuts shared triangle edges near the polyline, including neighbor stitches, rather than tessellating the entire object. Spacing defaults to radius/4; at most radius/2. It preserves per-face materials and old vertices outside the brush. It refuses an off-surface/over-budget result, a direct through-wall inward stroke detected by a ray, or a collapsed/reversed triangle. Inspect narrow concavities and repeated opposing strokes; these local guards are **not** a global self-intersection test or manufacturing thickness guarantee.
- This is a non-destructive recipe operation: edit points, depth, width and facing. Use one sculpted panel or seat at a time, before assembly and instancing. Put brushed metal texture and paint chips in material maps for submillimeter details; geometry for seams, rolled folds, pressed edges and the visible silhouette.

## Bake a drape instead of cutting triangles into decorative folds

```n0ise
support = sphere(.3,segs=48) | move(0,.3,0) | mat("black marble")
cover = drape_sheet(1.5,1.4,.86,nx=48,nz=48,steps=220,margin=.008,spheres=[[0,.3,0,.3]])
  | subdivide(1) | solidify(.002) | mat("linen")
layered("support","cover")
```

- Start with a horizontal sheet of chosen width/depth and height; Y is up. The support list is virtual collision spheres [x,y,z,radius]. Place corresponding visible models yourself. A flat floor and fixed 1/90-second steps are deterministic on the same runtime. The wrapper actually runs n0ise's shared cloth-distance constraint solver, not a sin-wave deformation.
- Pin any one compass edge or four corners; north = -Z, west = -X. Set the subdivisions and passes (2+ squares per side, max 4,225 nodes, 1–360 steps). For a close-up, use the tested 48×48 bake then one Loop subdivision before solidifying: the smoothed 2 mm fixture still has at least 5.91 mm of actual sphere clearance and 7.00 mm of floor clearance. Increasing bend compliance makes the cloth more flexible; lower values make it stiffer. Margin defaults to .002 × the smaller sheet dimension in current units, and gravity respects units().
- Output is an open sheet; if thickness is needed, use solidify() and leave enough collision margin for that thickness. The bake checks stretch, exact node clearance and actual triangle-to-sphere distance, rejecting the case where all nodes are outside but a triangle chord cuts through the support. This is a **bounded static prop simulation**, not a general cloth/garment solver: no self-collision, no arbitrary mesh supports, no dynamics after bake, and no guarantee that subsequent thickening/deformation keeps the clearance. Modelers should inspect section and silhouette.
- Invalid geometry, bad parameters, excessively stretched or penetrating cloth produce explicit errors; raise grid resolution or collision margin instead of hiding intersections.

## Inspect and export

```sh
node tools/n0.mjs model fn sculpt
node tools/n0.mjs model fn drape
node tools/n0.mjs model build tools/model-fixtures/surface-detail.pipe --out detail.glb
node tools/n0.mjs model view tools/model-fixtures/surface-detail.pipe --view hero --only panel --size 1600x1200 --out panel.png
node tools/n0.mjs model view tools/model-fixtures/surface-detail.pipe --view hero --hide panel --size 1200x900 --out cloth.png
node tools/n0.mjs model view tools/model-fixtures/surface-detail.pipe --section z=0 --mode wire --size 1200x900 --out section.png
```

The fixture is a two-part surface-study display with an additional spherical support, so the standalone sculpt sample may be called out as separate by the assembly linter. It is not gameplay asset placement. Real cloth under changing pose, arbitrary collider simulation and photo-real render evaluation are distinct next steps.
