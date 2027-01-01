# Stories in Core

Open a level, choose **Story** in the sidebar. Two tabs:

- **Rules.** Each card is one rule: *When* something happens, *Only if* these hold, *Then* do these in order. Tap a coloured word to change it. Things can be picked by clicking them in the scene. Orange means something is still to be chosen; an unfinished step does nothing in Play.
- **Conversations.** Lines, answers and where each answer leads. "Said by" gives the conversation to a person or an object, and the player gets a Talk prompt near it.

Eight ready-made rules cover common openings, gates, collections, ambushes, choices, countdowns, a change of mood and an ending.

## Cutscenes

Open **Story > Cutscenes** and press **New cutscene**. The picture on screen is the shot.

1. Drag to look, W A S D to move, Q and E for down and up, `[` and `]` for the lens. Press **Add shot**.
2. For a moving shot, fly to where it should finish and press **Set end**.
3. Drag the edge of a shot to change its length, or the shot itself to move it. Captions and steps stay with their shot.
4. Move the white line to a moment and add a **Caption** or a **Step** (open a door, walk someone over, play a sound).
5. Press **Choose when** to make the rule that plays it. **Watch it in the level** plays the level and starts the film at once.

Rules wait for a cutscene to end. Skipping one lands everything where it would have ended. People stop fighting while a film runs.

A cutscene is one `logic.cutscene` entity. Its `data` is JSON: `shots` (`dur`, `a` and optional `b` views, `look`, `ease`, `shake`, `cut`) and `cues` (`t` with `text` and `by`, or `do` with one story step). Steps that wait or start something else, such as `wait` and `talk`, cannot go inside a film.

## What it is made of

Nothing new is stored. Rules live in the `rules` JSON of an ordinary `logic.mission`, conversations in `lines` on an ordinary `logic.talk`. Undo, saving, the JSON view, commands and Play all read the same records.

| File | Job |
| --- | --- |
| `src/core/storydata.js` | Which conditions and actions exist, and their checks |
| `src/core/storykit.js` | The blocks the editor offers: sentence, slots, icon, group, ready-made rules |
| `src/core/storyui.js` | The Story panel |
| `src/core/rules.js` | The interpreter, now with steps that wait |
| `src/core/storyworld.js` | Does the steps in Play and puts everything back at Stop |
| `src/core/cutdata.js` | What a cutscene is, its checks, and turning it into a Direction |
| `src/core/cutscene.js` | Plays a cutscene through the sequence player |
| `src/core/cutui.js`, `src/core/flycam.js` | The timeline and the free camera |
| `src/core/talk.js` | The conversation on screen: keyboard, mouse and controller |

To add a step, add its check to `MORE_ACT` in `storydata.js`, do it in `StoryWorld.act`, and describe it in `THEN` in `storykit.js`. `tools/story-test.mjs` fails if a block and its check disagree.

## Rules by hand

```json
[{"once": true,
  "when": {"event": "interaction.used", "entity": "button"},
  "if":   [{"flag": "agreed"}],
  "then": [{"sound": "door"}, {"move": "gate", "by": [0, -3, 0], "over": 2}, {"wait": 2}, {"walk": "mara", "to": "gate"}]}]
```

A reference is an entity id, `tag:name`, `player`, `it` (the thing that set the rule off) or `who` (the one who did it).

Steps run in order. `wait`, `talk` and `cutscene` hold back the steps after them; moves and fades start and let the next step run.

## Limits

- Moving things are kinematic: they push loose objects, and a person in the way is pushed rather than crushed.
- A walking person takes the navigation path when the level has one and a straight line when it does not.
- A save in the middle of a story keeps flags, counters, objectives, waits and the places of moved things. It does not reopen a conversation half-way; that conversation can be started again.
- A cutscene camera can pass through walls. There are no focus, voice or character animation tracks yet.
- Needs a desktop, like the rest of Core.

## Tests

`npm run test:story` runs the checks without a browser, then scenes in the real page, including an exported player.
