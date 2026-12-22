# Lantern Relay

A two-scene, third-person game made from the editable **Third person** starter. You are the night watch at a tidal signal station. Cross the amber stripe, take the stairs to the moving platform and reach the orange arch; in the lantern room, pass through the brass, sea-green and ivory gates in order. Crossing the last gate early does not finish the shift.

## Open, play, publish

1. With the repository's normal npm dependencies installed, run `node examples/core/lantern-relay/build.mjs Lantern-Relay.n0project`.
2. In Core, choose **Projects → Open file** and select the archive. The quay is the declared start scene, even though the lantern room is listed first. All the stairs, platforms, coloured gates, zones and rules are editable.
3. Click **Play**. Walk with the movement keys; stop Play before editing. After finishing the quay, enter **Pause → Play → lantern** in the published game to start the second scene. Each scene starts fresh. The crossing is not a saved mid-mission checkpoint.
4. **Projects → Export saved project as HTML** publishes the saved copy. The public command `n0.exec({cmd:'project.exportPlayer'})` publishes every local scene, overlays current changes on the open scene and does **not** write those changes back to storage. Pass an explicit `id` for the stored version or `scope:'scene'` to publish only the level on screen. With no stored project, the default publishes the open scene.
5. Open the downloaded HTML in a fresh browser while offline. No hosted map or installation is required.

The source reads the actual Third person seed commands and uses Core's portable project writer and rule interpreter. No custom gameplay script runs in the exported game.

**Regression:** `node --test tools/core-lantern-relay-test.mjs`; `node tools/core-test-paired-player.mjs`. These check the portable format, mission order, export scopes and existing player packaging; they do not measure real-device performance.
