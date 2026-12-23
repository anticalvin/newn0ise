# Room skate controls and verification

The Room contains an original miniature skate simulation. Its input is inspired by the separate steering, weight shift and right-stick flick gestures in [EA Skate 3](https://www.ea.com/en-ca/games/skate/skate-3) and [EA's skate controls overview](https://www.ea.com/games/skate/skate/news/get-control). It is not a port of EA's game or physics. The Room keeps keyboard, touch and controller interfaces to the same simulation.

## In the Room

Select **Skate**, then choose **Table park**, **Free skate**, or **Mega ramp**. Restart a line or exit without leaving the Room.

| Action | Keyboard | Controller | Touch |
|---|---|---|---|
| Push / brake | W / S | A or X / B or left-stick down | Push / down on direction pad |
| Steer | A / D | Left stick | Direction pad |
| Ollie | Hold and release Space | Load right stick down, flick straight up | Hold and release Ollie |
| Kickflip / heelflip | J or F and a direction | Load right stick down, flick upper-left/right | Directional swipe on Ollie or Flip |
| Varial / tre flip | J or F and a direction | Load down, lateral scoop left/right | Directional swipe |
| Grab | K and a direction | LT/RT in the air | Grab |
| Manual | Shift or L | Half-right-stick up/down or Y | Manual |
| Pump transition | Hold/release C | LT/RT on ground or L3 | Pump |
| Spin | Q / E | LB/RB or left stick in air | Direction pad |
| Restart / leave | R / Escape | Back / Start | Restart / Exit |

Returning a loaded right stick to neutral without a deliberate flick cancels the gesture. A pure ollie does not trigger a flip. Pumping gives a timed downhill speed gain rather than free speed on flat ground. The automatic bail sequence lets the board roll separately from the rider, then the rider rises, retrieves the board and remounts; Reset remains available on an inaccessible perch.

Current limits: supported tricks are not the complete Skate 3 trick library; native nollie/shuvits, walk-anywhere player locomotion, fully simulated muscles, and physical controller/iPhone testing remain separate work. The ragdoll is physics-driven; recovery is assisted animation.

## Checks

Run from the repository root:

- `node tools/room-skate-test.mjs` — actual simulation traversal, rail/grind, stance contact, downhill pump, chained flips, oblique landing and staged bail recovery at 20/60/120 Hz.
- `node tools/room-ramp-contact-test.mjs` — angled four-direction approaches and actual raycasts against ramp mesh vs collision height.
- `node tools/room-skate-camera-test.mjs` — portrait/landscape camera trajectories and collision at multiple simulation rates.
- `node tools/room-skate-input-test.mjs` — real simulation controller neutral cancel, ollie, diagonal flip and scoop paths at 20/60/120 Hz.
- `node tools/room-ui-layout.mjs` — responsive HTML/CSS control checks (set CHROME if needed). This does not certify touch gameplay on real hardware.

## Artist direction

Do not make paper flyers part of the brick material. Independent paper uses its own color, roughness, contact cues, mounting geometry and subtle curl; the wall remains a separate spray canvas. Preserve an editable and locally replaceable poster workflow.

## After-hours room activities

- **Posters** takes the camera to the right-wall collection of original paper artwork; the four original customizable posters still work.
- **Hoop** or clicking the miniature basketball/backboard enters a fixed shooting view. Aim at the rim and click; adjust Power for harder or softer shots. Shoot straight is the keyboard-accessible alternative. The ball uses gravity, rim/backboard/desk/wall/floor contact, and counts only a descending pass through the rim. Reset score and Exit are separate.
- Pick up any inspectable object, drag to rotate, scroll to zoom, and click the canvas to put it down. The click is consumed and does not activate another object.
- In Orchard Desktop, changing the wallpaper updates the distant CRT preview. This reflects the chosen wallpaper, not a capture of app contents.

Desktop Room checks: `npm run test:room`, and `CHROME=/path/to/chrome PLAYWRIGHT_MODULE=/path/to/playwright node tools/room-flex-browser.cjs`. No physical GPU or controller benchmark is implied.
