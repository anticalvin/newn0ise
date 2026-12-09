# Scene Direction (editable previs)

Code: `src/core/direction.js`. Commands: `direction.*` (listed in `describe`). Pure data and sampling, so UI and MCP share one model; every edit validates first (errors carry a `path`) and is undoable. `direction.batch` is one undo step and applies nothing if any command is invalid.

- **Roles**: stable ids (`hero`, `car`). `direction.swap` changes only what the role is bound to; anchors, shots and tracks use the role id, so a swap keeps them.
- **Anchors**: named places (pos, yaw). An anchor a shot uses cannot be removed.
- **Shots**: camera move anchor to anchor, optional `look` role, fov, ease. Cuts are at shot ends (`cuts`).
- **Takes**: `direction.take start/sample/stop`. Stop bakes the dense recording to sparse keys (Ramer-Douglas-Peucker, tolerance `eps` m). Keys stay editable with `direction.key`.
- **Handoff**: `direction.handoff {t}` returns pose and velocity per role; `apply` moves the player role and bound entities there.
- **Export**: `direction.export` returns `project` (the only editable file; data only) plus separate `camera` keys, `plate`, `preview` and `frames` descriptors derived from it. The project is saved in the scene as `direction`; scenes without it open empty.

Tests: `node tools/core-smoke.mjs direction:` (4).

## Not done
- No timeline UI; commands only.
- The host-side renders behind `plate`, `preview` and `frames` are descriptors, not rendered media. Camera data is real.
- Handoff `apply` moves entities by position/yaw only, and the apply path is not covered by a test (pose/velocity are).
- Takes are fed by `direction.take sample`; live capture from play input is not wired.
- Headless only: no real controller or phone, no 60 FPS numbers on named hardware, no clips.
