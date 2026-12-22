# Blackwater · The Quay Job

Open Core on desktop and choose **Play → Blackwater**. Choose **Create → Edit Blackwater** to move the shop fittings, actors, vehicles and exit arch. This original harbour block is a Blank level, independent of the streamed South Africa world.

- Fight the first guard with J and K. C dodges.
- Draw the pistol with 1 or hold Q, point at its circle and release. Hold the right mouse button to aim, click left to fire, R to reload and X to holster.
- Walk up to the turquoise diamond on the gold display and hold E. F beside the orange car starts the entry animation. Drive through the blue arch using WASD.
- Return to Edit and Play again to reset the job.

The scene uses the tags `quay-job` on the spawn, `security` and `marksman` on the two actors, `getaway` and `patrol` on the cars, and `diamond` and `refuge` on the display piece and exit arch. Keep one of each. The first patrol waypoint in `src/core/quayjob.js` is specific to this storefront. The theft hides the display piece during Play. Security, gunfire and pursuit are mission behaviours. There is no citywide dispatch or persistent inventory.

To try a different car, import a GLB in Assets. In Build → Game → Drive an imported GLB, select the car and body, then Play. Use a model facing +Z with separate named door and wheel meshes. Merged doors cannot swing independently. The editor shows the stock proxy. Save the project to preserve imported assets.

Run `node tools/projects-index.mjs` after replacing the level file. Run `node tools/core-smoke.mjs blackwater:` and `node tools/soma-walk-test.mjs` for regression checks.
