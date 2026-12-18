# Original n0ise model studies

Open the model source to keep editing. GLB files are portable geometry and materials; use the native 3D projects for n0ise-only surface settings such as Dither.

| Model | Editable source | Preview or exchange |
| --- | --- | --- |
| Signal House / 01 | [Model recipe](signal-house/Signal-House.pipe) · [Recipe generator](signal-house/Generate-Signal-House.cjs) | [GLB](signal-house/Signal-House.glb) · [CLI views](signal-house/Signal-House-Views.png) |
| n0body / Reference Sculpt | [Native 3D project ZIP](n0body/n0body-Reference-Sculpt.n0ise.zip) · [Lab/model bundle](n0body/n0body-Reference-Sculpt.n0model.json) | [GLB](n0body/n0body-Reference-Sculpt.glb) · [Dither avatar preview](n0body/n0body-Reference-Sculpt-PFP.png) |
| n0body / Initial study | [Native 3D project ZIP](n0body/variants/n0body-3D-project.zip) | [GLB](n0body/variants/n0body.glb) |
| n0body / Specimen 004 | [Native 3D project ZIP](n0body/variants/n0body-004-3D-project.zip) | [Shared 004/005 GLB](n0body/variants/n0body-004.glb) |
| n0body / Specimen 005 | [Native 3D project ZIP](n0body/variants/n0body-005-3D-project.zip) | Uses the same geometry as 004 with different native surface settings. |

- **Signal House** is a 10.4 × 7.2 m apartment cutaway authored with the n0ise Model CLI: 247 named parts, 26,194 triangles. To edit it in 3D, open the recipe in Procedural Model. The GLB is the original build from `8d07cb5`.
- **Reference Sculpt** has seven modeled parts: the folded body, three eye caps, and three conforming plus inlays. In n0ise 3D, open the project ZIP directly; don't unzip it. The PNG was rendered offscreen with the production Dither shader and then composed into the circular avatar. The editable scene does not bake that circle into the object. The Lab bundle retains the original sketch and uses the working part identifiers from the native project. These are visual studies, not print-ready models.

From the repository root:

```sh
node tools/model.mjs examples/model-studies/signal-house/Signal-House.pipe --out /tmp/Signal-House.glb
node tools/model.mjs --from examples/model-studies/n0body/n0body-Reference-Sculpt.n0model.json --out /tmp/n0body.glb
```
