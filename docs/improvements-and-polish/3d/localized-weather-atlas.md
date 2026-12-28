# Localized surface wear atlas

The default weather tools repeat a tile. A polished vehicle panel, door or furniture corner often needs one deliberate chip cluster rather than a repeated stain across every face. These two optional material fields turn the existing weather maps into part-local, non-repeating artwork without changing any previous material defaults:

    metal = material("corner paint", "#315e49", look="fleet paint",scale=.32,weather="chips",wear=.86,wear_seed=31,wear_color="#888c8d",wear_atlas=[.94,.68],wear_zones=[[.11,.84,.22,.25,1],[.90,.14,.19,.10,.8]])
    panel = rbox(.88,.62,.045,.018) | mat("fleet paint") | paint(front,metal)

Use this as one line for each statement in Model Script, or use the runnable fixture in tools/model-fixtures/weather-atlas.pipe.

## Position wear intentionally

- wear_atlas = [width,height], in scene units. The texture window is centered on the **local part bounding box**, projected onto the dominant face. Translation does not move the mark on the part.
- wear_zones = 1–16 rows [u,v,radiusU,radiusV,strength]. Normalized u,v and strength are 0–1; normalized radii are .005–1; omit strength for 1. V grows upward in front-facing artwork. Overlapping zones take the strongest mask rather than accumulating unpredictable intensity.
- Default localized grain is y, so the front projection uses X horizontally and Y vertically. Other selected projections follow the existing box UV rules. An explicit grain=x/y/z overrides orientation.
- Paint a selected face or use a separately named part to avoid putting the same mask on all projections of an entire object. This is not automatic unwrapping, curvature-based wear or real structural damage.
- The base pattern keeps the physical repeat size set by scale **inside** the atlas. Do not interpret atlas size as a new base pattern repeat. A square texture over a rectangular atlas has different texel density per axis. Use inspection to see actual local estimates. At most 32 base repeats per atlas dimension are accepted; favor a few repeats at 512 for fine art, or increase texture size when appropriate.
- A zone's influence fades toward its ellipse boundary. Chips/scuffs thin in **density** at the boundary instead of fading an exposed-metal colour through pristine paint; for dust and runoff a soft blend is appropriate.
- Atlas coverage is checked against real projected face vertices. An undersized atlas is an authoring error (enlarge width/height or paint only the appropriate face), never an implicit stretch or repeated texture.
- Explicit wear=0 still does not create any weather atlas, maintaining the existing clean-material fallback.

## Shared rendering/export

GLB emits a standard clamp-to-edge sampler for the weather atlas's baked base colour, metallic/roughness, normal and clearcoat texture maps. Tiled materials keep the repeating sampler. The Three model adapter binds those same maps and uses local UVs. The CPU photo renderer follows the local assembly mesh for rotated or mirrored instance artwork; regional/tiled diagnostics use identical samples. The CPU lighting/normal approximation is not a substitute for a GPU/device quality review. Ordinary ungrouped LOD meshes retain the source projection centre; separately review transformed assembly LOD UVs and runtime integration before shipping.

## Inspect an actual study

    node tools/n0.mjs model build tools/model-fixtures/weather-atlas.pipe --textures 512 --out /tmp/weather-atlas.glb
    node tools/n0.mjs model view tools/model-fixtures/weather-atlas.pipe --view front --size 1100x500 --out /tmp/weather.png
    node tools/n0.mjs model view tools/model-fixtures/weather-atlas.pipe --view front --mode roughness --size 1100x500 --out /tmp/rough.png
    node tools/n0.mjs model view tools/model-fixtures/weather-atlas.pipe --view front --only directed_patch --target .15,.55,.022 --span .31 --ortho --size 900x700 --out /tmp/corner.png
    node tools/n0.mjs model inspect tools/model-fixtures/weather-atlas.pipe --json
    node --test tools/model-weather-atlas-test.mjs

The left panel has repeated wear. The right has a large localized upper-left loss plus two small deliberately isolated marks. Both share the same clean side/back material. These are actual rendered model-study objects, not manually painted comparison images. Standard GLB textures embed the baked material result; --textures 0 retains the uniform clean fallback.
