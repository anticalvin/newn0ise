# Connected surface normals for authored hard surfaces

A sculpted mesh can have a correct outline but an incorrect-looking reflection. Existing n0ise area-weighted normals average all nearby triangle normals at a vertex, even faces that share only a vertex. Uneven triangle density can skew normal directions and make polished objects appear to have raised ridges between otherwise continuous curved sections. The original method remains the default.

`surface_normals` is an **opt-in shading policy for finished native solids**:

```pipe
body = revolve([[0,-.14],[.10,-.12],[.13,-.08],[.15,0],[.13,.08],[.10,.12],[0,.14]],96) | mat("glazed ceramic","#275e68",roughness=.22,coat=.8) | surface_normals("angle",crease=38)
```

* `weight="angle"` (default when the operation is present): angle-weight each triangle normal by its interior corner angle in the connected smoothing fan. This reduces the influence of giant adjacent triangles on small ones.
* `weight="area"`: keep the face-area weighting, but form edge-connected smoothing fans instead of averaging every triangle that happens to touch the vertex. Useful if flat panels need the stronger influence of their big planar faces.
* `weight="flat"`: each triangle uses its own face normal, independent of crease setting. Useful for deliberately faceted art or diagnostic comparisons.
* `weight="legacy"`: remove the new shading policy and return to the original default.
* `crease=38`: maximum dihedral angle (0–180 degrees) across a shared manifold edge while forming a smoothing fan. Sharp box edges stay sharp at the default. `material_seams=true` also stops sharing normals between different material IDs along an edge. A fan may connect around a vertex through other smooth edges, so this is an automatic edge-based grouping rule rather than arbitrary individually painted crease selection.

The new shared routine connects triangle corners only across actual consistently wound two-face edges; boundaries, nonmanifold edges and vertex-only contacts do not form new smoothing connections. An accumulated fan that points behind a source face falls back to that face's own normal rather than exporting a reversed interpolated normal. Degenerate geometry still needs repair; shading is not a topology fix. Rendering, actual headless pictures, and GLB share the normal policy. The GLB may duplicate render vertices where shading or texture boundaries demand them, but the source mesh positions, triangle indices, materials, collision and volume are unchanged. No textures, UV edits, tessellation, physical fillets or sculpting are introduced by this command.

Apply after Boolean operations, remeshing, simplification and other topology changes. Move, rotate, scale, mirror, paint, material assignment, instances and joins of meshes with identical policies retain the setting. Mixed-policy joins and newly built topology should use one final explicit policy. Native source preserves the operation, and the GLB contains computed normals; imported static meshes or geometry-only exports do not recreate the editable policy. Generated collision/decimated extras are not guaranteed to use the authored shading policy. Non-uniform scaling of a whole instanced assembly can differ between the flattened geometry preview (which recomputes) and a renderer applying an inverse-transpose to original local normals; if this matters, apply scale to the finished individual solid before authoring its normal policy.

## Matched, measurable glazed-object proof

`tools/model-fixtures/normal-policy-glaze.pipe` is an original geometric ceramic globe. Its deliberately nonuniform latitude sections lie on a sphere, so a known ideal normal is available at every vertex. Testing the legacy and angle-weighted source with identical 2,496 triangles/1,250 welded vertices gives:

| Error from analytic sphere surface normal | Legacy | Connected angle |
|---|---:|---:|
| Mean | 6.168° | 2.928° |
| 95th percentile | 12.171° | 6.111° |
| Worst | 12.171° | 6.111° |

The actual same-camera shaded macro shows the false bright ridge and pinched specular spot become a much more natural round highlight. Its deliberately coarse silhouette remains **identical**; a normal policy is not a substitute for adding geometry where the contour needs it. Angle weighting does not universally improve every mesh: on the regular rounded-box probe, original area weighting measured slightly lower mean angular error (0.525° versus 0.575°). The policy is therefore opt-in, not a blanket quality change. Both settings have their uses.

```sh
node tools/n0.mjs model fn surface_normals
node tools/n0.mjs model view tools/model-fixtures/normal-policy-glaze.pipe --view hero --size 1200x1000 --aa 2 --out glaze.png
node tools/n0.mjs model view tools/model-fixtures/normal-policy-glaze.pipe --view hero --target .04,.235,.12 --span .20 --ortho --size 1000x750 --aa 2 --out macro.png
node tools/n0.mjs model view tools/model-fixtures/normal-policy-glaze.pipe --view hero --target .04,.235,.12 --span .20 --ortho --size 1000x750 --aa 1 --mode normal --out normals.png
node --test tools/model-surface-normals-test.mjs
```

Tests exercise analytically sampled curves, hard cube edges, separate material seams, vertex-only and nonmanifold contacts, stable source metadata, GLB and preview normal agreement, texture UV preservation, exact legacy defaults and finite proper corner normals on a 203,212-triangle open grille. The headless macro is real shaded geometry, not a retouched photograph or a substitute for a runtime GPU/browser check.
