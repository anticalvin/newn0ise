# Interaction foundation (affordances)

Status: **working vertical slice**, one runtime for doors, chairs, drinks and parcels, usable by the player, any fighter/NPC `Actor`, and Core commands. Experimental parts are marked.

## The idea
An *affordance* says what an entity permits an actor to do. Prefabs declare them as data; `src/core/interact.js` is the only code that executes them. There is no door code, chair code or cup code in the engine, only a hinged part + `open`, a seat anchor + `sit`, a grip profile + `carry`, a `consume`.

```js
// src/core/prefabs/interactive.js
affordances: r => [{ type: 'sit', anchor: [0, 0.45, 0], reach: 1.4, facing: 0, exit: [0, 0, 0.85] }]
```

| type | does | availability | reserves |
|---|---|---|---|
| `open` | toggles a hinged `part`; swings away from the actor; collider off while moving | always | no |
| `sit` / `stand` | seats the actor at the anchor, frees them at the exit point | free chair, empty hands | yes, until stand |
| `carry` / `place` | holds the object at hip (1 hand) or chest (2 hands); slows by mass (5% per kg, max 40%); `place` ray-casts onto the surface in front (table, floor) | empty hands, not taken | yes, until place |
| `consume` | one sip of `sips` (default 3), only while held | not empty | no |

## Lifecycle
discover → availability (with a human reason) → reserve → execute → animate in `tick` → finish/release. Events on `app.events`: `interaction.started | refused | failed | opened | closed | settled | sat | stood | picked | placed | consumed`.
Not yet built from the full list in the directive: approach, alignment, animation sync, mid-interaction interruption by physics.

## State split
- **Authored**: `rec.state` (`open`, `left`) and `rec.transform`. Never written during Play.
- **Runtime**: `InteractWorld` (created by the level `Runtime`, disposed on Stop). Stop restores positions, door angle and drink level from the records. Tested by comparing the serialized records before Play and after Stop.

## Entry points
- Player: **F** (and the gamepad Use button), through `app.interact()` → `lv.interact()`. A prompt shows the verb, or why it is unavailable.
- Commands (same path, so MCP gets it): `interact.discover {actor?}` and `interact.perform {entity, type, actor?}`. `actor` is `"player"` or a fighter id. Errors: `interact.idle` (not in Play), `interact.range`, `interact.busy`, `interact.actor`.
- Authoring: *Interactive* category in the level palette (Door, Chair, Drink, Parcel); the details panel is generated from each prefab's schema. `level.sample` includes the set.

## Adding a new interactive object
1. Register a prefab with `components: [..., 'interaction']`, geometry, and `affordances(rec)`.
2. Return `parts` from `build` if something moves, and `setLevel` if something visibly depletes.
That is all. A new *type* (e.g. `push`) goes in `TYPES` in `interact.js` with `verb`, `can`, `run`, optional `tick`.

## Tests
`tools/core-smoke-interact.mjs` (`node tools/core-smoke.mjs interact:`): door swing direction, collider state, Stop isolation; chair reservation between player and a fighter; carry profiles, hands-full refusal, sips, surface placement on a table; the F key path.

## Known limitations
- **Poses, not animations.** Sitting and carrying use held poses (`sit`, `carry1`, `carry2` in `character.js`): the character sits on the seat with thighs level and holds a cup or a parcel with its arms. There are no transition animations (sitting down, picking up, opening a door), and carried objects follow fixed offsets, not the hand bones.
- Carried objects are kinematic, not Rapier bodies; placing does not drop or collide, and `upright`/`fragile` are stored but do not yet change physics.
- Fighters can be *driven* through `interact.perform`, but no AI chooses interactions yet.
- The retail store still has its own door (`store.door`, `interact.use`) that writes `rec.state.doorOpen` into the saved record. Migrating it onto `open` is the next consolidation.
- Interactions run only in the level Play runtime, not in First Light or the streamed world.
- Missions and triggers now exist (see below), but only the level Play runtime hosts them.

## Missions and triggers (rules.js)
A mission is data: a `logic.mission` entity (title, optional time limit, autostart, and a JSON rule list). A `logic.zone` entity is a named box. `src/core/rules.js` is the only interpreter, an event-condition-action loop over the same `app.events` bus the interactions publish on.

```json
{ "id": "delivered", "when": { "event": "interaction.placed", "entity": "tag:parcel" },
  "if": [ { "inZone": "dropoff", "entity": "tag:parcel" }, { "objective": "open", "done": true } ],
  "then": [ { "done": "drop" }, { "complete": "Delivered" } ] }
```

- **Events**: `interaction.*`, `zone.enter` / `zone.exit` (`{zone, actor}` or `{zone, entity}`), `mission.started|complete|failed`, `mission.objective(.done)`, `timer`, and anything sent with `rules.emit`. Entity values can be an id or `tag:name`; actor `player` means the player.
- **Conditions**: `flag`, `count` (gte/lte/eq), `mission`, `objective`, `inZone`, `not`.
- **Actions**: `set`, `add`, `say`, `objective`, `done`, `complete`, `fail`, `emit`, `timer`, `lock` / `unlock` (a locked entity refuses every affordance, with the message as the reason).
- `once: true` makes a rule fire a single time; otherwise it fires whenever it matches. Emit loops stop at depth 8.
- Bad rules are refused when the mission is created or edited, with a plain reason (`rules.check` does the same without saving).
- State split as before: flags, counters, objectives and status live in the runtime and are discarded on Stop; the records are never written. The mission panel (top left, glass) shows title, time left and objectives.
- Commands: `mission.list`, `mission.start`, `rules.emit`, `rules.check`. `level.sample` includes a Delivery mission: pick up the parcel (unlocks the door), open the door, put the parcel in the dropoff zone, 180 s limit.
- Tests: `node tools/core-smoke.mjs rules:` (validation; the full delivery from real interactions in order, with the door locked and a shut-door delivery refused; time limit and restart).
- Not built: AI that chooses missions, vehicle-seat events, branching/failure objectives beyond `fail`, saving mission progress, editing rules visually (only the JSON text field).

## NPCs (npc.js)
Every fighter placed from the level palette (not the dummy) gets a `Social` in Play. It reads the same affordance world as the player.
- **Choosing**: needs (thirst, rest, mischief) grow over time. `think()` asks `InteractWorld.discover(actor, wide)` for everything that is available anywhere, scores it (rest -> a free chair, thirst -> a drink, mischief -> an unopened door, or a parcel when the player is far away), walks there, and performs it through `interact.perform`. Chairs are used for 6-12 s, a drink is sipped dry and dropped where the NPC stands, a door is opened and left open, a parcel is carried off and dropped. Because it is the same world, an NPC in the chair makes the player's `sit` fail with "Someone is sitting there."
- **Manner**: rude by default. Within 4 m of the player it turns to stare and sneers now and then; a greeting gets a bad answer ("Keep walking.").
- **Mood**: `rude` or `hostile`. Hostile when the player bumps into it (close and moving into it), insults it, says a third hello, or hurts it. A hostile NPC drops what it holds and stands up; the existing combat brain does the fighting. After about 20 s (heavies 40 s) with the player away it calms back to rude.
- **Talking**: key **G** greets, **V** insults the nearest NPC in front (within 6 m). Commands `npc.greet`, `npc.insult`, `npc.state` do the same for MCP. Speech shows as a bubble above the head.
- **Events** for rules: `npc.goal`, `npc.said`, `npc.greeted`, `npc.insulted`, `npc.hostile {why}`, `npc.calmed`.
- Tests: `node tools/core-smoke.mjs npc:`.
- Not built: NPC-to-NPC social behaviour, NPCs using vehicles, remembering the player across Play sessions, touch buttons for greet and insult, voice.

## Held poses
`character.js` has `sit`, `carry1` and `carry2` (hold actions). `interact.js` sets `actor.poseOverride` while seated and `actor.carryPose` while carrying; both are cleared on stand or place.

## Added with After Hours
- **Carrying physics props.** `prop.crate` and `prop.barrel` declare `carry` (two hands). In Play the prop's Rapier body is `rt.liveBody`; carrying makes it a kinematic sensor that follows the hands (so it cannot shove the player), putting down or **throwing** (left click while carrying) returns it to a dynamic body with the player's velocity. Placement ray-casts onto the surface and ignores the carried body.
- **Anchors on moving parts.** An affordance can set `of: 'cabin'` so its anchor rides a named part (the lift cabin).
- **More types** (`interactx.js`): `enter` (car seat contract), `call` and `ride` (lift), `sleep`, `toggle`, `slide`. Prefabs: `home.bed`, `home.tv`, `home.wardrobe`, `home.sofa`, `home.shutter`, `home.lift`. Stop resets slides, toggles, the lift and sleeping state.
