# Core: author an ordered checkpoint mission

No custom runtime, no scripting or new scene format. Core already has Trigger zone objects, Missions, an event-driven RuleWorld, objective HUD, PlaySession undo and portable project export. This adds a guided editor over that existing system, with one matching authoring command.

1. Start an editable Blank level or open an existing authored Core scene. In Build → Game / Gameplay place two or more **Trigger zone** objects, name and size them in the Inspector, and place a **Mission** and player start. Zones become invisible while playing, so use ordinary scenery to communicate each checkpoint's location.
2. Select the Mission in Scene. Under **Ordered checkpoint course**, choose existing zones, edit player-facing labels, reorder/remove steps, then **Apply course**. Each apply is one reversible edit. The existing Mission title, time limit and Start with Play fields keep their original semantics. The advanced raw Rules JSON remains available; the guided editor refuses to replace hand-written or modified rules.
3. Press Play. Enter zones in sequence. Wrong order and NPC entries do not count; each step advances once. The original mission HUD displays objectives and completion. Stop returns to the authored scene. Save or export the project as normal; exact generated rule JSON is preserved with its referenced zone IDs.

The same command works for user/agent authoring through Core's existing command interface:

```js
n0.exec({cmd:'mission.checkpoints',id:'course',steps:[
  {zone:'zone-a',text:'Visit the first marker'},
  {zone:'zone-b',text:'Reach the far gate'}
]});
```

Zone ID refers to the existing `logic.zone` entity, not the display label. Use existing `entity.create` or editor to place mission/zone entities first. No arbitrary JS or new rule language is executed. `rules.check` still validates generated ordinary JSON. Missing/duplicate zones and empty objectives are refused before an edit; custom rule sets are not replaced. Apply only in Edit, stopped. Exact authored project IDs persist through `.n0project`; copying a mission alone to a different scene or making its prefab without associated zones is not a portable course. Author new links for the new scene. Current Neural-Net static publication still does **not** preserve this runtime interaction. Mid-play mission save restoration was not implemented; this is authored project portability, not a save-slot progress promise.

Tests: `node --test tools/checkpoint-authoring-test.mjs`, then actual browser fixture `node tools/core-smoke.mjs creator-course:` using current built Core bundle and local Chrome. Browser fixture uses real Inspector click, actual RuleWorld zone movement and completion, Undo/Redo, Stop, portable project ZIP reopen and component-add/remove history. Physical mobile device not certified.
