# CORE resource model

How a CORE project names, finds and protects the things it is made of. Implemented in milestone 1: `src/core/resources.js` (registry), `src/core/resourcecmd.js` (commands), `src/core/contentbrowser.js` (panel), manifest version 3 in `src/core/projectstore.js`. Tests: `tools/resources-test.mjs` (node), `tools/core-smoke-resources.mjs` (real Chrome, group `resources:`).

## Vocabulary

| Term | Meaning |
|---|---|
| Resource | Anything a project owns or depends on: a scene, an imported model, a file (sound, image), a built-in catalog asset. Prefabs, definitions and world layers join in later phases. |
| guid | Stable identity, `g_` plus 16 hex digits. Never changes when the resource is renamed, moved or re-imported. |
| ref | The string a document already uses to point at the resource (`parameters.assetId`, a scene name, a file path). Documents keep holding refs. |
| path | Where it appears in the Content browser, like `Assets/Models/chair.glb`. A label, unique per project ignoring case. |
| origin | `authored`, `imported`, `builtin` (ships with the engine, cannot be renamed or deleted), `generated` (a cache, dropped from exports). |
| deps | The guids a resource uses. A scene lists the models, catalog assets and files its entities, weapons and player model point at. |
| rev | Goes up when the content hash changes. |

## Record

```json
{ "guid": "g_596998dd1a90c39c", "kind": "model", "ref": "chair", "path": "Assets/Models/Chair.glb",
  "origin": "imported", "hash": "ab…", "bytes": 656, "ext": "glb", "license": "own", "rev": 1, "deps": [] }
```
A scene record has `deps`; a `missing: true` flag appears when a registered resource's file is no longer present.

## Rules

1. **Identity is the guid, the label is the path.** `resource.rename` and `resource.move` only edit `path`. No document is rewritten, so nothing can break. Verified in `resources-test.mjs` (the scene JSON is byte-identical before and after) and in the browser (`resources:` smoke).
2. **Legacy refs get deterministic guids.** `guid = g_ + hash64(kind + ":" + ref)`. Projects made before the registry open as before, two browsers agree on every guid, and the first sync registers everything. Randomly generated guids (`randomGuid`) are for resources a creator makes from scratch in later slices.
3. **Dependencies are derived, not authored.** `scanDoc` reads `parameters.assetId`, parameters whose schema type is `asset` (new in `schema.js`), `weapons[].asset`, `assetsUsed`, `characters.player.asset` and `assets/*.png|ogg|…` strings. A prefab that declares an `asset` field is tracked with no other code.
4. **Nothing is deleted while in use.** `resource.delete` returns `resource.inuse` and lists the users. `resource.replace {from,to}` retargets entities in the open scene as one undo step and reports where `from` is still used (other scenes, weapons, the player).
5. **Missing is remembered.** A resource whose file disappears stays in the registry with `missing: true`, scenes keep their reference, `resource.check` explains it, importing the file again clears the flag.
6. **A project owns what it imported or uses.** The model importer is browser-wide. The registry adopts a model if it is already registered, a scene uses it, or it was imported while this project was open (`Registry.pending`). So exports carry unused-but-imported models and do not carry everything the browser has ever seen.
7. **Builtins are references, not copies.** A catalog asset appears as a `builtin` record only while something uses it.

## Where it is stored

| Place | What | Status |
|---|---|---|
| `manifest.resources` in the project (IndexedDB `project:<id>`) | the registry | done |
| `.n0project` zip, `project.n0project.json` | the same list, version 3. Older files (v1, v2) open and get an empty list; the first sync fills it. | done, round trip verified in a wiped browser |
| Scene documents | unchanged (refs) | unchanged |
| OPFS (`navigator.storage.getDirectory`) for large binaries | planned slice 2b. Not built: nothing needs it until projects carry large meshes and textures. Safari support for `createWritable` is not reliable (see CORE_TECHNOLOGY_ASSESSMENT.md), so the plan is a worker with `createSyncAccessHandle` and an IndexedDB fallback. |
| File System Access directory (Chromium) | planned slice 2c: the same registry written as real files (`Levels/`, `Assets/`) next to `project.n0project.json`. The existing save picker links one file today (`files.js`). |

## Commands

`resource.list`, `resource.inspect`, `resource.rename`, `resource.move`, `resource.replace`, `resource.delete`, `resource.check`, `resource.sync`. All return `{ok}` or `{ok:false, code, msg}`; rename, move, replace and delete are undoable. They appear in `{"cmd":"describe"}`.

## Folder convention (virtual, from the roadmap layout)

`Levels/`, `Assets/Models/`, `Assets/Files/`, `Assets/Catalog/` today. The brief's fuller layout (`Worlds/`, `Prefabs/`, `Systems/`, `Gameplay/`, `Sequences/`, `Generated/`, `Builds/`) is reserved: each is added as its resource kind lands, with a migration that moves existing records only if a creator accepts it.

## Prefabs

A prefab is a resource of kind `prefab` at `Prefabs/<name>.n0prefab`. Its definition (`{ref, name, rev, entities[], base?, overrides?}`) lives in the scene document as `prefabs`. Instances are ordinary entity records: a root `prefab.instance` with `parameters.source = ref`, and children with ids `<root>.<local>` carrying `link:{inst, local}`. Overrides are never stored: they are the diff between a part and its definition, computed when asked. A scene depends on every prefab it instances; a variant depends on its base, and a prefab that is used cannot be deleted.

## Not covered yet

Revision history (only `rev` and `hash` exist), cross-project asset sharing, per-resource thumbnails, rename of the underlying `ref` string (a `resource.replace` is the supported way to point things elsewhere), dependency tracking for rules, DefSets and Direction sequences (they are scenes' content, not references to resources, so no edge is recorded yet).
