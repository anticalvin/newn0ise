# Studio workspaces

One layout system for the Studio panels. Code: `studio-app/layout.js` (pure, versioned model and named workspaces, unit tested), `studio-app/workspace.js` (mounts the real panels, drag, splitters, menus). Tests: `studio-app/test/layout.test.cjs`, `studio-app/test/workspace.cjs`.

## Works today (desktop, 681px and wider)
- Panels: **Layers** and **Inspector**. They are the same DOM nodes as before (`#left`, `#right`), so selection, tool, zoom and the Inspector-to-Graph link are untouched by a move.
- Dock on the left or right edge, stack above or below another panel, stack as tabs, reorder tabs, pull a tab out. Drag the grip (⋮⋮) or a tab: the preview shows the exact result, Esc or a drop outside a target changes nothing.
- Same moves without a pointer: grip → Enter → **Move panel**, grip + Left/Right arrow (dock), tabs + arrow keys, splitters + arrow keys.
- Resize: edge splitters (clamped so the canvas keeps at least 360px) and splitters between stacked panels.
- Hide / reopen: the header toggles, panel menu, **Window → Panels**. A reopened panel returns to its previous spot (its tab group, or its slot in the column).
- **Window** menu and the header **workspace button** (always visible, also on phones) hold: Panels, Workspace, Lock layout, Reset workspace. Lock stops dragging, moving and resizing; it does not stop show/hide or tab switching.
- Workspaces: Studio Default, Tabbed, Canvas Focus (built in), plus your own: Save as, Update, Rename, Duplicate, Reset, Delete. The working arrangement is kept apart from presets: it is restored on reload, a preset changes only on Update, a dot on the button shows unsaved changes, and switching away from a changed workspace keeps your draft for when you come back.
- Storage: `localStorage` key `n0ise.studio.workspace.v1`, `{version:1, active, working:{desktop,phone}, presets, drafts}`. Not in the project file, not in undo, never marks the project dirty. Invalid, old or unknown data is repaired on load (unknown panels dropped, missing ones restored, sizes clamped); Reset workspace always works.

## Toolbar (desktop)
- The tool strip docks to the top, bottom, left or right of the canvas (vertical on left/right). Drag its handle (⋮⋮; the preview is the exact result), use the handle's arrow keys, or handle → **Move toolbar** / Window → Toolbar.
- **Customize tools…**: show/hide each tool and reorder with ↑ ↓. Select is always shown. **Restore default toolbar** resets edge, order and visibility.
- Hidden tools stay reachable: Window → Toolbar → **All tools**, and their shortcut keys.
- Stored inside each workspace layout (`toolbar:{edge,order,hidden}`), so presets, drafts, the changed marker, Lock layout and layout files all include it. Tool palettes (Shape, Brush…) open on the canvas side of the bar.
- Phones keep the strip in the footer; the stored edge is ignored there and never rewritten.
- **Layout files**: Window → Workspace → Export / Import layout file (`.n0layout.json`: arrangement and toolbar only, no artwork). Imports are validated and repaired; junk gets a message.

## Fixed on purpose
Header (brand, menus, workspace button, undo/redo, full screen), document bar (Canvas / Split / Graph, Export), the artboard and its tool strip, the phone dock. They are the essentials that must stay reachable if everything else is hidden. Exit full screen is always shown while in full screen.

## Phones
The phone keeps its existing Layers / Canvas / Inspector sheets. Zones and groups are `display:contents` there, so the desktop arrangement is stored and left alone; crossing the breakpoint writes nothing. The `phone` slot in a workspace is reserved for the phone arrangement.

## Left for later batches
1. Canvas + Graph as a resizable split / tab group (the Canvas / Split / Graph buttons stay as they are until then and do not touch layouts), dock Graph under the canvas, Spatial if its controls and renderer survive; Timeline as a panel. This changes how the stage hosts the renderer and graph SVG, so it needs its own batch.
2. Drag-to-reorder tools (reordering is ↑ ↓ buttons today).
3. Illustration and Graph Focus presets (need the Graph panel).
4. Phone: panel menu to reorder / hide / move sheets, stored in `phone`.
5. Floating in-app panels.
