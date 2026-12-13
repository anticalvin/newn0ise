# Core realism: glass, hit physics, falling, builder characters

Branch `claude/core-realism`. Modules: `src/core/glass.js`, `src/core/hitphys.js`, `src/core/builderchars.js` (+ edits in `boxbatch.js`, `phys.js`, `actor.js`, `soma/fall.js`, `guns.js`, `weapons.js`, `combat.js`, `prefabs/interactive.js`). Tests: `node tools/core-smoke.mjs glass:`, `hit:`, `fall:`, `chars:` (`tools/core-smoke-realism.mjs`).

## 1. Glass

Every `glass`, `window` and `windowlit` box a district compiles (`boxbatch.js`) is a pane with an id; solid panes hand that id to their Rapier collider (`phys.setProps`). `GlassField` (`app.glass`) keeps the registry.

- A bullet (`guns.js`, `weapons.js`), a punch or kick (`combat.strike`), a car or a thrown body (contact-force events on glass colliders) breaks **the part of the pane that was hit**: a rectangular hole opens at the impact point, the rest of the pane stays as up to four smaller panes (each is breakable again). Small panes (under ~0.5 m) shatter whole.
- Colliders: the collider of a solid pane is removed at once and replaced by colliders for the remaining pieces. `phys.setProps` skips panes that are gone, so an entity change cannot bring back an invisible wall. Decorative window panes (non-solid) just disappear from the instanced mesh.
- Bullets pass through glass and continue (up to 3 panes); the first non-glass surface stops them. A decorative window sits 4 cm in front of its wall, so the shot is allowed that much slack.
- Shards: one pooled `InstancedMesh`, hard cap 220 (96 on phones). The nearest 24 are small Rapier bodies (floors, props and bodies stop them); the rest fall ballistically and rest on the first fixed surface. They fade after 5 to 9 s or 2.5 s at rest. Nothing is allocated per hit.
- Sound: `fx.play('glass')` plus a short tinkle tail (`glass2`), 3D positioned.
- Car glass: a shot at a car's greenhouse cracks the windscreen material (crack texture, opacity falls with hits) and throws shards. Car glass does not get a hole (the greenhouse is one mesh).
- Glass doors: `interact.door` has a `glass` parameter. The leaf becomes frame, kick plate and one breakable pane; the collider is frame and kick plate (plus the pane while whole), so a broken door can be walked through. About half the city's doors are glass.

Not done: sound of shards landing, glass in `buildkit` window openings, a hole in car glass, persistence of broken glass across save/load (panes are rebuilt whole).

## 2. Hit physics

`HitPhysics` (`app.hitphys`) receives every blow as contact point, direction and impulse (N·s) and sorts it by velocity change (impulse / mass): flinch (< 1.1 m/s), stagger (< 2.6), knockdown (>= 2.6, any KO, or a kill).

- Knockdown swaps the capsule for the articulated body (`soma/fall.js`, Rapier) and applies the impulse on the body part nearest the contact point. A KO stays a body (`fall.dead`) until the actor respawns. Bodies collide with terrain, buildings and props. Up to 5 at once; the oldest NPC body lies down the scripted way when the cap is reached.
- A body that is hit again takes another impulse at the new contact point.
- Bruises (fist, kick, prop) and blood (bullets) are small decals attached to the bone that was hit, so they follow the skin, for the block figure and for builder bodies. Cap 8 per actor, 96 in total, gone after 90 s.
- Melee impulse is derived from the attack's `kb`; bullets pass their own impulse and point; `extra.zone` picks head, chest or leg.

## 3. Falling

- Gravity, jump arcs and the character controller were already physical. Added: landing damage and tumble from the fall speed (thresholds follow gravity: 4 m free, over 8 m tumbles, over about 20 m kills), air steering reduced while falling fast, a roll still absorbs a hard landing, ragdoll bodies that end up below the ground are lifted back.
- Far pedestrians used an analytic ground follower that snapped anyone above the terrain (a roof, a stair, a fall) down onto it. It now only applies within 0.7 m of the terrain.

## 4. Builder characters

`BuilderChars` (`app.bchars`) loads the Character page's builder (`src/human.js`, MakeHuman mesh) once, builds one template per look in the background (a few hundred ms each), maps its skeleton onto Core's humanoid roles (`rigimport.js`) and dresses actors.
- The player wears the character sent from the Character page (`localStorage n0.core.character`, validated) and the reference character if none was sent.
- NPCs, pedestrians, enemies and fighters pick one of 10 looks (6 on phones) by a stable hash of the actor id: base, stature, age, build, skin, hair, suit, shoes vary.
- Budget: only the nearest 12 actors within 34 m (6 within 24 m on phones) wear a body; the rest keep the block figure and, beyond that, the city's far silhouettes. Templates are shared; materials are cloned per actor so hit flashes stay local.

## 5. City engine audit

Shared engine: `biomes.city` (`planCity`, `citygen.js`, `districtgen.js`, `prefabs/district.js`, `boxbatch.js`). The Blank/default scene uses it.

| Place | Status |
|---|---|
| Blank/default, city biome | The engine. Glass, hit physics, falls and builder bodies all apply. |
| MMA town, `world-modes.js` (starter, sandbox, proving, photowalk) | Same `district.*` prefabs and `boxbatch`, so glass works. No `planCity` planner or city perf layers. |
| First Light district | Own `buildRoom` builder. Not unified. |
| Open-world and Cape Town geo (OSM tiles, `buildings.js`, `roads.js`) | Separate pipeline. Not unified. Owned by the Cape Town session. |
| `mapimport.js` | Imports baked GLB layers. Not unified. |
| `buildkit` windows | Not breakable. |

Not done: item 5 (new CC0 models and textures). Nothing was added beyond what main has, so `docs/CORE_THIRD_PARTY.md` is unchanged.
