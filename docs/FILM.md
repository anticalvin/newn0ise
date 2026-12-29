# n0 film: scenes, shots and movies from one file

`n0 film` turns one JSON file into a detailed 3D world, pictures of it and a movie. It has its own path tracer (Rust, compiled to WebAssembly), so light, glass, wet streets, fog and depth of field behave as they do in front of a real camera. It needs Node 22 and no graphics card. Nothing is uploaded.

```sh
node tools/n0.mjs film new street --out scene.json     # a place with ready shots
node tools/n0.mjs film render scene.json --draft       # one sheet with every shot
node tools/n0.mjs film render scene.json --shot 2 --quality high --out shot.png
node tools/n0.mjs film render scene.json --out film.mp4
node tools/n0.mjs film export scene.json --out scene.glb
node tools/n0.mjs film guide                           # the whole format on one page
```

![A red sports car at night in the rain, neon shop signs behind it](media/film/rain-chase-hero.jpg)

The picture above is this file, [`examples/film/rain-chase.json`](../examples/film/rain-chase.json), with nothing modeled by hand:

```json
{"place": {"is": "street", "style": "brick", "people": 60}, "time": "night", "weather": "rain", "look": "blockbuster",
 "things": [{"id": "hero", "kit": "car", "model": "sports", "color": "#b3121d", "at": [1.8, 14], "turn": 180,
             "move": {"to": [1.8, -50], "speed": 13}}],
 "shots": [{"name": "hero", "on": "hero", "frame": "full", "from": 28, "height": 0.7, "lens": 40, "move": "follow", "seconds": 3}]}
```

## What is in it

- **Places** that are complete on their own: street, downtown, forest, meadow, desert, mountains, coast, canyon, village, suburb, harbour, space station, moon base, room, studio. Each has settings and its own set of shots.
- **A kit** of buildings, vehicles, trees, plants, props, sci-fi parts, animals and posed people. `film list` shows it, `film list car` shows the settings of one piece.
- **Your own things**: a `.glb`, a [model script](MODELING_AGENT.md), solid 3D text in any installed font, Lab sketches and picture files as materials.
- **Copies are nearly free.** `scatter`, `grid`, `row` and `ring` place thousands of copies of one stored mesh, following the land. `tint` gives each copy its own colour.
- **Shots** are described the way a film crew would: what the camera looks at, how tight, which lens, which move. Moving subjects are followed.
- **Time, weather and look** are one word each. The sky, sun, fog, wet ground, street lamps and exposure follow.

## How it stays fast

Every mesh is stored once and placed by a two-level tree, rays are tested four boxes at a time with SIMD, passes stop early where the picture is already calm, and a denoiser guided by surface colour, normal and distance cleans up the rest. `--draft` is meant for looking and fixing; use `--quality high` or `final` once the shot is right.

## Impossible light

The path tracer lets you separate a thing from its shadow, its reflection and its moment. Everything else in the picture stays physically lit.

| Write | What happens |
| --- | --- |
| `"shadow": "person"` on a thing | It casts another thing's shadow. `false` for none |
| `"mirror": {"kit": "cherry"}` on a thing | Mirrors and water show another thing. `false` for none |
| `"light": {"print": 0.08}` | Sunlight lands as print dots, 8 cm apart, on every surface |
| `"light": {"late": 0.5}` | Mirrors show things half a second ago |
| `"light": {"early": 0.5}` | Shadows move half a second before their bodies |
| `"clock": {"by": "rows", "seconds": 1}` | Every row of the picture sees another moment. Also `columns`, `rings`, `around`, or a picture |

Four finished examples are in `examples/impossible/`. In the 3D page, select an object and open **Shadow and reflection** in the inspector; the print dots are under Render → Light.

Limits: the 3D page's live view shows the borrowed shadow but not the borrowed reflection, which appears in Render only. Late, early and clock need something that moves. GLB export leaves the stand-ins out.

A picture can be a life: `"pictures": {"life": {"live": {"rule": "coral", "seed": 3, "moment": 2600}, "palette": "coral"}}`, or `"live": "piece.n0live"`. It gives `life` and `life.normal`. Empty places are clear, so with `"cut": 0.2` a body is made of the living thing alone. `examples/impossible/living-reflection.json` is a chrome dancer whose reflection is alive.

## Honest limits

- People are good at a medium distance. Faces are simple in close-ups.
- `film export` writes procedural surfaces as repeating pictures, so land and brick can show a repeat from far away.
- MP4 uses `ffmpeg` when it works, and otherwise the H.264 encoder in your installed Chrome. GIF needs `ffmpeg`.
- Words, Lab sketches and JPEG or WebP pictures also use your installed Chrome. Everything else runs in Node alone.

## In the 3D page

3D → **World** (also Scene → Add → World) opens the same scenes live, on phones too. **World** picks the place, time, weather and its settings. **Things** adds pieces from the kit: tap one, tap the ground to move it, set colour, size, rows and scatters. **Shots** edits the cameras. **File** shows the JSON, saves it, or writes a GLB with real textures. **Render picture** uses the path tracer; **Save movie** records the live view in a moment.

The live view is approximate: the strongest lamps light the scene, far plants have fewer leaves, and reflections come from the sky only. The render has none of these limits.

## In Core

| Command | What it does |
| --- | --- |
| `film.guide` | This format, or one piece with `about` |
| `film.world` `{spec}` | Builds the scene as a level: ground, solid walls, rocks and trunks, sky, sun, fog, lamps. Saved with the project |
| `film.place` `{name, keep?}` | Opens a ready-made place: forest, mountains, coast, desert, meadow, harbour, downtown, rain-chase, moonbase or room. `keep:true` puts it around the pieces already in the level. By hand: Core → **Create**, or **Places** in the menu of a blank level |
| `film.edit` `{things, set, remove}` | Changes the running world |
| `film.play`, `film.look`, `film.stop` | Runs the shots as a cutscene, holds one moment, gives the camera back |
| `film.still` `{shot?, width, quality}` | A path-traced picture of the scene, the player and cars included. Works in every Core scene |

The walkable part is Core's own 256 m square. The view goes on beyond it, but you cannot walk there.
