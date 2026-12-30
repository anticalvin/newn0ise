# Orchid / OS — apartment creator terminal

The repository did not contain a separately identifiable Orchid OS implementation, so this is an original scoped Orchid terminal built into Neural-Net rather than a claim to have imported an external operating system. It uses N0ISE's own world-making tools.

In the original Sulphur apartment, approach the existing desk behind the bookshelf at **x=-3.4, z=2.2** (interaction reach 2.2 m). A real CRT boot display, keyboard, monitor stand and mouse fit the existing desk footprint. Press the ordinary Use action to open Orchid. The terminal doesn't change the home layout, guest permissions, furnishings, identity or existing home entrance. Owners can still open **Arrange the rooms** in Orchid.

## Creator workflow

- **Core editor** opens the actual `/core.html` workspace in a same-origin new tab, so the current Neural-Net visit remains open. Core's native world/Film formats remain the authoring source.
- **3D modelling** opens the actual `/3d.html` workbench for model creation. Static GLBs can be imported into the local Workshop; public review has narrower capabilities.
- **World notebook** is the same real private Workshop: create from a blank world, add and edit forms, tune picture/gravity/arrival, import Core/Film and compatible GLBs, save to IndexedDB, export portable notebook, or compile and visit privately.
- **Review this notebook** explicitly stages a clone of the current local notebook in the real Creator Publishing Desk. It validates the compatible static revision; no upload or approval happens automatically. The ordinary **Creator review** route also opens the shared creator service and can receive the Core handoff.
- The publishing desk reads the existing N0ISE account session; there is no Orchid-specific account. Signing out/offline/no deployment does not prevent local drafting. Shared submission requires the existing account, supported manifest, explicit submission and moderator review. Approved catalog visits are private presentations in this milestone, not public multiplayer worlds.

Power off returns to the same apartment position. The panel blocks ordinary movement while open, keeps unsaved local notebook state in the existing Workshop object, and closes before a private visit. Guests cannot use Orchid to edit somebody else's furnishings.

## Verification

`tools/neural-net-orchid-test.mjs` confirms the actual apartment spec compiles finite geometry and has a single Orchid terminal; existing home boundary, doors and furnishing/identity controls remain. Direct server room use of the desk does not mutate home storage.

`tools/neural-net-orchid-browser.mjs` runs the ordinary Game.touch/Game.use/Hud route locally. Desktop opens the actual Film-built apartment (1,993,968 triangles) and boot screen. Both 1280×800 and 390×844 dialogs fit without horizontal overflow. The actual private notebook creates a torus, compiles a 3,464-triangle Film/Rapier scene, and saves the notebook in real browser IndexedDB. Power off/reopen preserves the draft and exact home furniture record, and the existing Arrange action remains accessible. No live account credentials, cloud writes or public-world status are simulated by the test.
