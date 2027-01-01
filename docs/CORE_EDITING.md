# Editing a level

Select something and a bar appears under the scene: Duplicate, Repeat, Drop, Lock, Hide, Delete.

- **Move:** drag an object. It follows the ground and sits on top of other things. Hold **Option** to drag a copy.
- **Select several:** Shift-click, or hold **Cmd** (Ctrl on Windows) and drag a box. The gizmo then moves, turns or resizes all of them round their middle.
- **Repeat:** copies in a line, circle or grid. Outlines show where they will go before you make them.
- **Drop (P):** puts things down on whatever is below them.
- **Lock (L):** a locked object cannot be dragged or deleted, and clicks pass over it. Choose it in the Scene list to unlock it.
- **Hide (H), show all (Shift H):** only while you edit. Hidden things still appear in Play.
- **Find (Cmd K):** type the name of an action, a piece to place, a workspace or an object in the level.

| Key | Does |
| --- | --- |
| Cmd C, X, V | Copy, cut, paste where the pointer is |
| Cmd D, Cmd A | Duplicate, select everything |
| Arrows, Shift, Option | Nudge by one grid step, by five, or up and down |
| G, R, T | Move, turn, resize |

Every one of these is a single undo step.

The code is `edittools.js` (what the tools do) and `editbar.js` (the bar, Repeat and the finder). Both end in ordinary `entity.create`, `entity.set` and `entity.remove` commands inside `core.batch`.
