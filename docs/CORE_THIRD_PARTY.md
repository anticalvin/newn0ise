# Core: third-party assets added for weapons

All models are CC0 1.0 (public domain dedication), downloaded 2026-12-11 from Poly Pizza (poly.pizza) as glTF binaries and used unmodified in `assets/core/weapons/`.
Per-model licence was read from each model page (`"Licence":"CC0 1.0"`). Attribution is not required; it is given anyway.

| File | Model | Author | Source page |
|---|---|---|---|
| `pistol.glb` | Pistol | Quaternius | https://poly.pizza/m/Jyn9qex4ba |
| `revolver.glb` | Revolver | Quaternius | https://poly.pizza/m/E7IaG9TptR |
| `smg.glb` | Submachine Gun | Quaternius | https://poly.pizza/m/7ehatxr7FY |
| `rifle.glb` | Assault Rifle | Quaternius | https://poly.pizza/m/Bgvuu4CUMV |
| `repeater.glb` | Assault Rifle | Quaternius | https://poly.pizza/m/fpLucho45C |
| `shotgun.glb` | Shotgun | Quaternius | https://poly.pizza/m/DcNE0HVdW8 |
| `machete.glb` | Machete | Pichuliru | https://poly.pizza/m/HF3HezwXzT |

Sizes are 30-134 KB each (700-1900 triangles, flat colour materials, no textures). `src/core/gunmodels.js` normalises them at load (orientation, real-world length, grip origin, muzzle and hand anchors, moving parts cut out by region).
