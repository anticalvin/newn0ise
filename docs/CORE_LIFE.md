# Bring it to life

Select an object, open **Scene**, and tap a tile. Tap it again to take it off. Each tap is one undo step.

- **Movement:** spin, slide, hover, swing, circle. It plays once in the editor so you can see it, then the object goes back. In Play it repeats.
- **Particles:** fire, smoke, steam, sparks, fountain, fireflies, magic, falling leaves, snow. They show while you edit.
- **Sound:** fire, water, wind, electric hum, engine, crickets. A short part plays when you choose it. In Play it loops and fades with distance.

Each has a few settings further down the panel. Only the ones that matter for the chosen movement are shown. Use an **Effect point** (Gameplay) for particles or sound with no object.

Moving things push what is in the way, and people ride on them. This also holds for the Moving platform piece and for objects moved by a story.

Stories can use **Turn on** and **Turn off** for an object's movement, particles and sound. Clear "On from the start" to have it wait for a rule.

## For code

Three components on any entity: `motion`, `emitter`, `sound`. Settings are in `components.js`, the running part is `life.js`, the tiles are `lifeui.js`.

```json
{"cmd": "entity.set", "id": "raft", "components": {"motion": {"kind": "slide", "by": [6, 0, 0], "seconds": 3, "pause": 1}}}
```

## Limits

- At most 60 emitters near the camera are drawn, and none beyond 140 m.
- Particles are not lit by the scene and do not light it.
- People and cars cannot be given a movement; use a story walk or a path for them.
- Where a movement has got to is not kept in a save: it starts again.
- Sounds are made by the app, with no recorded audio.
