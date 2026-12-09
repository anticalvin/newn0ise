# Living world: people, activities, progression

Second slice of the Living World work, on the existing Cape Town block (First Light). Built on the encounter slice ([ENCOUNTERS.md](ENCOUNTERS.md)): same pattern, same rules.

## What a designer can do

| I want to | Where | Same thing for an agent |
|---|---|---|
| Change how a person answers a greeting, crowding, bumping, rain | Pause menu → **People and activities** → Reactions | `reaction.*` |
| Give someone a name, a task, a profile, a memory length | … → People | `person.*` |
| Add a workout or game (marker, rules, cost, what it trains) | … → Activities → **Add here** | `activity.*` |
| Tune energy, recovery, gains, decay | … → Progression | `progression.*` |
| See your progress | The mirror at home, or pause menu → **My progress** | `activity.summary` |
| Find out why someone did (not) react | People tab, "Why each rule does or does not apply" | `people.explain`, `people.preview` |

Every editor button runs the same command an agent can run (`execLiving` in `projects/templates/first-light/living-ui.js`). List them with `describe`.

## Authored vs saved

* **Authored** (the designer's): reaction profiles, people, activities, progression tuning. Each is a `DefSet` (`src/core/defset.js`): versioned, whole-set validation on every change, one undo step per command, stable ids that are retired and never reused, saved under their own `localStorage` key (`n0ise.<kind>.first-light.v1`). Play never writes them.
* **Saved progress** (the player's), inside the normal First Light save: per-person memory, which line each rule said last, cooldowns, greet counts (`people`); run counters, granted run ids, best scores, history, energy/fatigue/conditioning/day (`activities`). Older saves without these open with fresh progress. A save from a newer version is refused whole.

## People

`src/core/people.js`. A person = `{id, name, profile, task, relations, memoryLimit, memoryTtl}`; a reaction profile = ordered rules `{when:{event, near, task, weather, memory, greets, crowd}, do, lines, gesture, cooldown}` plus a fallback. First match wins. Events: `greet` (the player pressed F next to them), `approach`, `crowd`, `bump`, `weather`. `do`: `ignore | greet | make_room | object | disengage`.

* Shipped: Nomsa (shopkeeper, professional), Sipho (regular, friendly), Lindiwe (jogger, busy). The same greeting gets three different answers; Lindiwe will not stop mid-lap.
* **Memory**: when an encounter ends, everyone within 25 m (and anyone named in it) remembers the outcome, up to `memoryLimit`, for `memoryTtl` seconds of play. Rules can require a memory (`when.memory`), so the delayed-delivery outcome changes what Sipho and Nomsa say afterwards, including after reopening the save.
* **Context**: nobody reacts while you are in a conversation or an activity, or while they are reserved by an encounter. Lines rotate so barks do not repeat; a global 2.5 s gap stops pile-ups.
* **Why**: every decision records which rule won and why each other rule did not.

## Activity Kit

`src/core/activities.js`. One lifecycle for every hobby: **discover** (marker + prompt in range) → **eligibility** (time, energy, in a car, busy; plain reasons) → **enter** (movement input is captured, camera eases to the activity's distance) → **input** (Space/Enter, gamepad A or the on-screen button all map to one action `act`; Esc cancels) → **resolve** → **grant once** → **result** (Again / Done) → **exit**.

* The rules of an activity live in a **ruleset** (`registerRuleset(name, {init,input,tick,done,result,view,params})`). Shipped: `rhythm` (reps on the beat: gym strength), `pace` (steady cadence: treadmill), `meter` (stop in the band: pool). A new ruleset plugs in without touching the lifecycle (`tools/people-test.mjs` does exactly that).
* **Gym** (bench press: strength, treadmill: endurance) and **pool** are authored data in `living.js`; no shared runtime code knows about them.
* **Rewards are idempotent**: a run has a stable id (`act.bench-press#3`); the grant is recorded against it, so replaying or restoring cannot pay it twice. Cancel or walking away grants nothing.

## Progression

* **Temporary**: energy (spent per run, recovers with time and sleep) and fatigue (reduces recovery and gains, fades with rest).
* **Lasting**: conditioning per stat, with diminishing returns near the cap and **decay** after idle days beyond a grace period. Sleep in the bed restores energy, ends the day.
* **Body**: conditioning scales the player model's width (a whole-model scale, not per-bone yet). The mirror shows the numbers.

## Run the checks

```bash
node --test tools/people-test.mjs          # 17 headless tests against the real Session
node tools/core-smoke.mjs people:           # browser: keys, overlay, mirror, editor, reopen
npm run test:people                         # both
```

## Honest limits

* Gestures (`wave`, `nod`, `shrug`, `point`, `step_back`) are published as `people.gesture` events and shown as the person's line; the procedural pedestrian models do not animate them yet. `make_room` and `disengage` do move the person.
* Body change is a width scale of the whole model.
* The editor covers the common fields. Activity time windows (`when.time`), `facts` conditions and `relations` are available through commands but not yet as editor widgets.
* Phone, garage/ownership and the radio station editor are the next pull request.
