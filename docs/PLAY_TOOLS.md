# 3D play tools

On the 3D page, when you press Play as character (or Play from a world):

| Control | What it does |
|---|---|
| Go to character (World and Scene panes, person button while playing, `C`) | Editing: flies the view to your character (adds one if there is none). Playing: puts the camera back behind it. |
| View (eye button, `V`) | First person or over the shoulder. The character is hidden in first person. |
| Checkpoints (flag button; World pane; `K` saves, `N` next) | Saved places (position and facing), stored in the project. Playing: jump there. Editing: the view flies there and Play starts there. |
| Camera (PHOTO) | The existing viewfinder, lenses and frame shapes, now with a **Body** row (Clean, iPhone, 35mm film, Disposable, Polaroid, DSLR, Cinema, VHS, CCTV, Action cam; `B` cycles) and a **VIDEO** button next to the shutter. A body sets the lens, the frame shape and the look. |
| Play as this (selected model with a skeleton) | Makes an imported rigged model the player: about 1.75 m tall, feet on the ground, with the loose skeleton walk. |

Agents: `window.__play` has `goToCharacter`, `add(name,{pos,yaw})`, `go(nameOrIndex)`, `next`, `remove`, `rename`, `all`; `window.__ingame` has `setBody`, `toggleRec`.

## Status

| Working | Approximated | Planned |
|---|---|---|
| Go to character, first and third person, checkpoints with save and reopen (tested in `studio-app/test/play-tools.cjs`) | Camera bodies are a cheap 2D look (colour filter, tint, grain, vignette, scanlines, low resolution, border), not a physical sensor model. Safari without canvas filters skips the colour filter. | Camera bodies from the Camera app's full sensor shader, depth of field |
| Photos and videos from play through a body, cropped to the frame shape; the crop now follows the canvas, not the window | Video is recorded from a redrawn copy at up to 1280 px and 30 fps | Video with the game audio, timelapse, burst |
| Looser built-in rig: arms hang down, pelvis twists and rolls against the shoulders, hip sway, breathing | Shader rig only moves the mesh by position (no real bones) | Crouch, turn-in-place, hand IK |
| Skeleton rig for any humanoid (mannequin, Character page export, Mixamo or VRM style names), found by bone name, arms turned to hang from T or A pose | Assumes the model faces +Z with +Y up and its left on +X; models without legs fall back to sliding | Retargeting from FBX animations, facing and axis auto-detect |
| Play as this: scale, feet and centring of an imported model, player excluded from collision | Clothes and hair on imported models are not checked for poke-through | Per-layer poke-through checks |
