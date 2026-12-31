# Portable checkpoint missions in Core

A `.n0mission` is a reusable **authored mission file**, rather than a saved game or a scene. It carries one ordered checkpoint course, including title, objective labels, time limit, start-with-Play setting, and named trigger anchors. It contains no entity IDs from the source world, executable code, scene files, network URLs, player state, or rewards. It is compiled into the existing `logic.mission` record and RuleWorld JSON using the canonical checkpoint authoring compiler, not a second interpreter.

## Creator workflow

1. Start in Blank. Place named Trigger zones and a Player start. Under **Build → Game → Checkpoint course**, order the trigger zones and create a course. The Scene inspector for the created Mission also allows objective labels, reorder, add/remove, and explicit Apply.
2. Under **Build → Game → Mission files**, choose that Mission and **Export mission file**. The exported asset is only the authored definition. Source entities and history are unchanged.
3. Open a separate Blank project, place its own Trigger zones and player start, then load the file in the same **Mission files** section. Each checkpoint suggests a target only if the destination zone's name matches uniquely. Missing or ambiguous names disable Import; pick a distinct actual zone for each row. Renamed zones are valid when selected explicitly. Recheck anchors if the scene changes.
4. **Import mapped mission** creates one real Mission entity with new local references in one undoable edit. Importing the identical already-bound course reuses it. No other mission is silently changed. Select **Play scene to test selected mission** to execute the normal Core Play path and walk the checkpoints in order. It tests this entire scene (including any other auto-start missions), not a fake isolated runtime; for an independent mission test use an empty Blank scene and just this imported mission. A non-autostart asset retains that setting and can be started using `mission.start` in Play, or enable Start with Play in its inspector.
5. Stop restores the authoring record. Save a `.n0project` or publish the scene using Core's existing project workflow. Both contain the imported ordinary mission definition and local zone references, not a dependency on the original mission file. Checkpoint progress in a save slot remains the distinct existing mission-state format.

## Supported v1 data

```json
{
  "format": "n0ise.core.mission",
  "version": 1,
  "type": "ordered-checkpoints",
  "title": "Courtyard",
  "limit": 90,
  "autostart": true,
  "checkpoints": [
    {"anchor": "Reception", "text": "Reach reception"},
    {"anchor": "Courtyard", "text": "Reach the courtyard"}
  ]
}
```

Maximum 64 KiB file, 1–24 checkpoints, title 1–120 characters, target zone names 1–32 characters and objective text 1–120 characters, time limit 0–3600 seconds (0 unlimited). Unknown fields, versions, malformed input, missing anchors, duplicate destination bindings and non-zone targets fail before any edit. Canonical authored courses only: advanced/custom or legacy rules are explicitly unsupported and are not converted or overwritten. The existing quick builder now produces the canonical format; legacy courses remain intact and require explicit repair or authoring a new course with the Scene inspector. An asset doesn't copy geography, models, materials, dialogue, cameras, combat or game-specific scripts.

The file picker is in Game → Mission files, separate from the whole project/scene open file action. Export uses the existing Core file delivery path. A target project is never overwritten by a failed import.

## Shared command boundary

- `mission.asset.export {id}`: return the versioned asset for the canonical mission; no edit.
- `mission.asset.check {asset, bindings?}`: validate and return per-step anchor candidates, target IDs and precise issues; no edit. Without bindings, uniquely named local trigger zones are suggested. An explicit ordered array of zone IDs can override names.
- `mission.asset.import {asset, bindings?, target?}`: install after the same preflight. With no target, return an existing exact bound course or create one. An explicit target may update only an empty or canonical Mission record (used by the existing quick builder); custom/legacy rules are refused.

Test: `node --test tools/checkpoint-authoring-test.mjs tools/mission-asset-test.mjs` and `CHROME=/path/to/chrome node tools/core-mission-asset-browser.mjs`.
