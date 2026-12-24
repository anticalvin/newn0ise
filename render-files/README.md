# Render files

Everything behind the pictures in the main README, ready for other projects. All of it was made by n0ise; the only outside piece is the CC0 wooden bench in `n0ise.json` (see
[THIRD_PARTY.md](../THIRD_PARTY.md)).

- **Picture**: the full-size PNG.
- **Scene file**: one short JSON. Open it in [3D](https://n0ise.art/3d) under **World, File**, or change it and render again.
- **3D model**: a GLB with surfaces and the shot cameras, for Blender, Unreal, Unity, Godot or three.js. The models are on the
  [`render-models`](https://github.com/anticalvin/newn0ise/tree/render-models/models) branch, because together they are too big for the published site.

| Scene | What it is | Picture | Scene file | 3D model |
| --- | --- | --- | --- | --- |
| n0ise | Gold letters, chrome and glass | [n0ise.png](n0ise.png) | [n0ise.json](n0ise.json) | [n0ise.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/n0ise.glb), 2 MB |
| rain-chase | City street at night in the rain, cars and people | [rain-chase-opening.png](rain-chase-opening.png) | [rain-chase.json](rain-chase.json) | [rain-chase.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/rain-chase.glb), 68 MB |
| moonbase | Landing pad, dome, ship and crew | [moonbase-landing.png](moonbase-landing.png) | [moonbase.json](moonbase.json) | [moonbase.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/moonbase.glb), 23 MB |
| downtown | City blocks and towers | [downtown.png](downtown.png) | [downtown.json](downtown.json) | [downtown.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/downtown.glb), 102 MB |
| forest | Autumn forest | [forest.png](forest.png) | [forest.json](forest.json) | [forest.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/forest.glb), 30 MB |
| mountains | Snowy mountains | [mountains.png](mountains.png) | [mountains.json](mountains.json) | [mountains.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/mountains.glb), 25 MB |
| harbour | Docks, boats and containers | [harbour.png](harbour.png) | [harbour.json](harbour.json) | [harbour.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/harbour.glb), 12 MB |
| coast | Rocky coast | [coast.png](coast.png) | [coast.json](coast.json) | [coast.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/coast.glb), 13 MB |
| desert | Dunes | [desert.png](desert.png) | [desert.json](desert.json) | [desert.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/desert.glb), 9 MB |
| room | Living room | [room.png](room.png) | [room.json](room.json) | [room.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/room.glb), 11 MB |
| meadow | Meadow with flowers | [meadow.png](meadow.png) | [meadow.json](meadow.json) | [meadow.glb](https://github.com/anticalvin/newn0ise/raw/render-models/models/meadow.glb), 23 MB |

More shots: [rain-chase-hero.png](rain-chase-hero.png), [moonbase-crew.png](moonbase-crew.png).

```bash
node tools/n0.mjs film render render-files/forest.json --shot 1 --width 1600 --out forest.png
node tools/n0.mjs film export render-files/forest.json --compact --out forest.glb
```

`--compact` stores directions in one byte each and `--size 256` makes smaller surface pictures; both make smaller files. The models need a sky or environment picture for metal and glass to
have something to reflect. `downtown` has 43 million triangles in view: use parts of it, or a program that handles copies well.
