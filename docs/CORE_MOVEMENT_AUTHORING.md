# Blank player controller — authored movement and camera

Core's existing shared native actor, SOMA gait/balance, contact motion, Rapier
capsule, traversal checks and unarmed WalkView are the runtime. This is not a
new game-specific controller.

## Create and test

1. Open **Core → Create → Blank level**, choose **Basic body** or your Human
   from Character Builder. Open **Build → Game → Player movement & camera**.
2. Pick **Balanced** (the shipped pace), **Responsive**, or **Deliberate**; adjust
   pace, acceleration, braking, air control, jump and gravity, coyote and
   buffer windows, initial third-person camera distance, damping, FOV and
   camera motion. **Apply controller** is a single undoable edit.
3. Choose the existing third-person/first-person mode. Use an empty loadout for
   unarmed first person. **Play from spawn** tests these values on the actual
   actor. Stop to author again; Apply does not mutate a running game.
4. Save the editable level or project. A new scene starts without an authored
   profile; existing pre-profile scenes still use the global Tune defaults.

The controller profile is a complete, validated JSON `movement` v1 value in a
Core scene and .n0level document (the project archive holds the same scene).
Values have numeric bounds and ordered walk/jog/sprint and jump gravity
constraints. Importing malformed profiles fails preflight, not midway through
scene replacement. API: `movement.get` reports profile, presets, bounds,
editability and active status; `movement.set` accepts one preset or full
versioned profile. `preset:'legacy'` removes the authored override. The normal
Tune panel remains a legacy runtime tuning tool, not project authoring.

## Input and scope

WASD jog, Z walk, Shift run, Space jumps, Ctrl crouches. A gamepad B held after
the existing third-person dodge returns to crouch; in the unarmed first-person
observer B holds crouch. Existing touch dodge hold similarly supports crouch
on local unarmed Blank. A lost-focus/hidden page or Edit/Play ownership change
clears local walking intent, held crouch, touch stick, pending jump and orbit
gesture; a controller held across the transition needs neutral before being
accepted again. This does not change mapped-world controller routing.

The authored profile is currently for **native, local, unarmed Blank**
locomotion and the existing interpolated first-person observer. Streaming
worlds, procedural city routes, combat/armed view, board, vehicles, AI,
swimming, proving-ground controller, and other runtime owners retain their
legacy settings. The camera distance is the Play start distance (zoom remains
available). Reduced-motion preference still removes native eye bob and impact.
The static Neural-Net draft refuses an authored movement profile because that
portable bridge cannot reproduce it. No claim of universal game-engine
controller portability yet.

## Proof

- `node --test tools/core-movement-profile-test.mjs tools/core-blank-walk-test.mjs`
- `CHROME=/path/to/chrome node tools/core-movement-profile-browser.mjs` uses
  the actual Core launcher, Blank Game panel, authoring history, Basic actor,
  physics and editable package. It checks profile effect, Play/Stop,
  save/reopen, focus release and unarmed first-person behavior. Browser/hardware
  limitations belong in release evidence rather than a simulated FPS claim.

Actual native Human builder proof on this movement source: Sienna, 166 cm, official current-main Human asset and native rig, actual SOMA and Actor/physics, measured 4.5/7 m/s target paces, one jump/landing and exact editable project archive/reopen. Human first-person FOV verified; Human first-person crouch still needs separate verification. Physical-device playtesting remains unverified.

Further work: physical-device tests,
controller settings remapping and complete end-to-end published standalone
profile proof; vehicle/world providers and other movement owners need explicit
authorable contracts, not silent shared tuning.
