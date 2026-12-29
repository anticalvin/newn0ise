# From a Studio texture to a Core scene

![Dusk kiosk with a blue scooter and warm counter lights](kiosk.png)

[Watch the camera move](kiosk.mp4) · [Scene](../../examples/studio-stage/kiosk.json) · [Terrazzo recipe](../../examples/studio-stage/terrazzo.json)

Use the [authorized n0 CLI](../../AGENTS.md#private-cli-access) from the checkout root. Run npm ci first. Chrome is needed for Studio rendering. Movie output uses FFmpeg when available or Chrome's H.264 encoder. The model path tracer uses the bundled Rust/Wasm engine on CPU.

## Reproduce the kiosk

Copy the recipes to a new working folder. The scene looks up its pack relative to the JSON file.

```sh
mkdir kiosk-demo
cp examples/studio-stage/*.json kiosk-demo/
node tools/n0.mjs studio texture kiosk-demo/terrazzo.json --out kiosk-demo/terrazzo --size 512 --roughness 0.44 --relief 0.55 --tile
node tools/n0.mjs model stage kiosk-demo/kiosk.json --out kiosk-demo/kiosk.glb --json
node tools/n0.mjs model stage kiosk-demo/kiosk.json --out kiosk-demo/kiosk.png --size 864 --height 648 --samples 24 --light Dusk --exposure -0.42 --az 24 --el 23 --zoom 1.36 --glow
node tools/n0.mjs model stage kiosk-demo/kiosk.json --out kiosk-demo/kiosk.mp4 --size 400 --height 300 --samples 5 --light Dusk --exposure -0.42 --az 38 --el 23 --zoom 1.36 --glow --seconds 2.5 --fps 12 --orbit -52 --end-el 16 --shutter 0.3
node tools/studio-stage-browser.mjs kiosk-demo/kiosk.glb kiosk-demo/kiosk.mp4
```

Import the GLB through Core's model loader or drop it into 3D. The browser check reopens this example with Core, counts its 11 meshes and decodes frames from both ends of the movie. The GLB carries geometry, hierarchy, colours and materials. Camera, environment and local lights are render settings in the JSON.

## Studio for agents

- Run `node tools/n0.mjs studio help`, `studio tools` for the JSON catalogue or `studio guide` for recipes. The Studio commands share the existing design service. `studio templates`, `studio make`, `studio revise`, `studio list` and `studio serve` have the same arguments as the design CLI.
- Use `studio render artwork.n0studio.json --out art.png` for an editable Studio file. Recipes can combine seeded Lab sketches, models, PNG/JPEG/WebP picture steps, effects and layout. Keep source pictures beside the recipe or use relative paths.
- Use `studio texture art.png --out enamel --size 1024 --height-map ridges.json --rough-map rough.png --metal-map mask.n0studio.json`. Each input can be an 8-bit non-interlaced PNG, Studio project or still recipe. Use square art. Inputs are scaled to a square and transparent areas are composited on black. A pack requires a new folder.
- A pack contains sRGB color, OpenGL normal, ORM (red occlusion, green roughness, blue metalness), height PNGs and a manifest. Sizes are powers of two from 64 through 2048. Use --tile for mirrored repeats, which also mirror type. Omit it for lettering.
- Without masks, the baker estimates height from luminance, computes wrapped height gradients and approximates cavity shading at three radii. Use --relief 0 to flatten the normal map. --roughness, --metal and --variation accept 0–1. Supply explicit grayscale maps for independent control. Height does not displace geometry.
- Apply one pack to a model with `node tools/n0.mjs model trace orrery_weave --surface enamel --meters 0.25 --out weave.glb`. Output can also be PNG or MP4. Model trace and stage refuse existing files unless --force is supplied.

## Stage format

Search with `node tools/n0.mjs model core-assets bench --json`. The result includes native bounds, full and far triangle counts. Use the returned core: identifier in a scene. The checked-in world kit currently contains 1,490 models. This reads the packed meshes and colours, including foliage processing. It doesn't simulate streamed roads, citizens or gameplay.

Each entry in assets has a unique name and a model. Use a Core identifier, built-in model name, relative .pipe path or inline model script. For Core select lod full or far. Apply materials by name or use * as a wildcard. A pack replaces previous maps, including vertex colour on a remapped Core object. Planar face projection uses meters per repeat. Curved assets can show seams.

Set at, rotate and scale on each asset or supply an instances array of placements instead. Coordinates are metres, Y up, rotations in XYZ degrees, scales positive. Instances share the source mesh. The exporter accepts up to 128 assets, 4096 placements and 12 million placed triangles. A scene can have a target point and up to 128 finite lights. Each light has an at point, linear RGB color, power and radius in metres.

## Direct the render

Start small and increase samples before committing to a long render. --size is width, --height defaults to width. Use even dimensions for video. Light choices include Studio, Jewelry, Soft, Sky, Sunset, Night, Day, "Golden hour", Overcast, Dusk and Starlight. Atmosphere exposure is metered on the opening frame and held for the shot. --glow adds highlight bloom. --zoom moves the camera closer or farther, so values above one can crop the subject.

MP4 moves a camera around static geometry. Use --orbit for signed degrees, --end-el for elevation and --end-focus for a focus pull with --aperture. --shutter 0–1 adds motion blur from camera travel. A full loop omits its duplicate final frame. Defaults are 4 seconds and 24 fps. Limits are 2–3600 frames, 1–60 fps and 9 megapixels per frame. The output is silent. Use the separate n0 film workflow for moving actors and multi-shot films.
