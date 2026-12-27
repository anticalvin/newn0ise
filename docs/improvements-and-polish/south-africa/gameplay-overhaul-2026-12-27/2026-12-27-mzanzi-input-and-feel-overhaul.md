# MZANZI: Controller-first action and life UX overhaul

**Agent handoff · 27 Dec 2026 · documentation only.** Main inspected at `6cc0de9ec6edafbfec8a01fe89036070a7013085` (runtime marker `0e2c2b446c`). Open PR [#567](https://github.com/anticalvin/newn0ise/pull/567), head previously reported `541fb3c7742e3c3d8012a7376720c1d24ee0708c`, inspected independently via its `claude/leap-1` branch source; geo-pad blob `22a11fec93cc725ab2bf0f9e7af0fcea2aeb721d`. Reconcile before patching. Do not overwrite another agent's work. Keep existing gameplay feel and successful wheel fix.

## What exists now

- `src/core/input.js` 5, 172–195 reads semantic events, radial deadzone .14, trigger hysteresis, pad/keyboard activity, persistent `n0.gpcfg` swap sticks, invert Y, vibration. Editor and local Core inputs are distinct. There is already a geo input adapter, not a reason to rewrite the entire input engine.
- `src/core/geo-pad.mjs` 3–16 generates PS/Xbox labels but a single label can have multiple meanings. 44–154 prioritizes prompts, menus, equipment, maps, phone, KO, games and locomotion, then reports movement. Current wheel L1/LB hold-aim-release OR tap-open, R1/RB and Triangle/Y switch page; #560 lets D-pad left/right cycle variants on foot with carrying drop priority. #567 adds actual directional menu focus and inside-wheel D-pad variant cycling/up-down page switching. Preserve these. In main the wheel D-pad steps slots, not variants, so do not claim #567 is deployed.
- `projects/templates/open-world/wheel.js` has unit-testable angular geometry, two pages, pointer selection and click targets. Test page switches with no aim, same default slot, quick flick/release/cancel, several aspect ratios and mouse hover versus click. Do not introduce a second inventory.
- Current on-foot Square/X combines use and fallback punch, Triangle/Y handles entry, Circle/B has crouch/dismount/leave/prompt cancel, R3 recentres or torches. R1 takes cover if near a surface else reloads a virtual equipped item. D-pad right can open dispatch or change equipment; left toggles or drops food. These are legitimate contextual conventions, but their meaning must be displayed *before* acting and one action must own a press.
- Driving has true analog throttle and brake, X/A handbrake, L3/LS boost, Triangle/Y get out, D-pad radio and vehicle controls; keep the driving feel. Current keyboard has E/F, Q wheel, R, O phone, M map, semicolon radio, Esc pause; local editor commands must not leak into gameplay. Existing `tools/geo-pad-test.mjs` covers many of these pathways, including virtual pad polling and wheel regression.
- Current PR #567 proposes additional lenses (first-person view toggle T/R3, room furnishing context, directional navigation). Treat as source change still awaiting verified live playback, not an available release.

## Three reproducible adapter-level regressions

**P1 context-transition held state**. Both exact source methods: start active ready on foot with a valid interact target, hold Square/X + RT, press Options/Menu while both still held, then release them while paused. Life.holding=true and brawl.held=true remain latched when the modal adapter returns blocked. The tested adapter does not clear these fields on pause or other early return; `clearGeoPad` handles disconnect/deactivation and prompts on not-ready, not every owner transition. This establishes stale flags, **not** a confirmed in-world attack/reward, since downstream update paths may gate them. Equivalent stale cancel risk exists for radio/menu/phone/KO/interaction surfaces.

**P1 candidate #567 directional navigation confirmation mismatch.** Its `spatial.mjs:move` selects buttons, links, inputs and selects, while `geo-pad.mjs:focusMenu` computes *only button* index for confirm; with first button focused and a slider to its right, right D-pad focuses the slider, then A/Cross clicks first unrelated button. The exact-source mock reproduced that. Confirm must operate on the focused element in the same registry, never default to an unrelated action when focus is on a different element. Test mixed elements, inactive/aria-disabled/inert controls, hidden children, pointer selection and focus restoration. Main's button-only sequential nav has its own limitations but #567's direction algorithm helps; fix mismatch, not remove spatial navigation.

**P1 candidate #567 neutral-stick item navigation.** Separate independently run source-method fixture with real Wheel selection methods and instrumented rendering/equip (not physical hardware): start wheel open on Weapons/Fists, both sticks neutral; press/release R1/RB, press/release D-pad Right three times, then Cross/A. Main highlights Empty hands → Basketball → Spray can → Torch and commits equip:torch. Reviewed #567 head 541fb3c highlights Empty hands → Weapons/Fists on first Right, stays on Weapons and commits equip:hands. [Input router lines 66–75](https://github.com/anticalvin/newn0ise/blob/541fb3c7742e3c3d8012a7376720c1d24ee0708c/src/core/geo-pad.mjs#L66-L75) replace D-pad sector stepping with variant/page calls; [Wheel.kind lines 46–58](https://github.com/anticalvin/newn0ise/blob/541fb3c7742e3c3d8012a7376720c1d24ee0708c/projects/templates/open-world/wheel.js#L46-L58) switches away from most Items. The [test lines 34–36](https://github.com/anticalvin/newn0ise/blob/541fb3c7742e3c3d8012a7376720c1d24ee0708c/tools/geo-pad-test.mjs#L34-L36) mock kind(), masking wrong final selection. Restore neutral-stick digital access to every item, keep stick selection and R1 page cycle, separate multi-variant cycling and sector navigation; a failed variant request cannot change page. Prove actual equipped Torch, visible light in dark interior, reopen and page back, cancel and disconnect never commit, genuine multivariant selection separately. [Xbox Accessibility Guideline 107](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input) supports digital alternatives to analog. Preserve this before merging #567. Distinguish automated source proof from actual controller test.

Harness below is intentionally adapter-level, with synthetic mocks; no gameplay edits, no claims of physical device testing. Run against the exact revision involved with real browser automation too.

## Ownership contract (first release)

Define a single action dispatcher/owner resolver reusing geoPad, rather than multiple listeners each guessing context. Precedence: physical app focus and pointer lock lifecycle → existing menu owner (pause, phone, map, dialogue, computer, wheel) → recovery/custody/struggle/mission-bound minigame → inhabiting vehicle / swimming / traversal → on-foot / house interior → editor only when explicitly selected. A state transition requests `cancel(reason, oldOwner)`, zeros and releases every previous-owner hold, and latches directions/buttons until neutral before allowing the same input to the new owner. Clear pending fixed-step edges from old context, but keep movement rules predictable. A fresh press in new owner is the only action. Never cancel a world simulation because a benign UI panel temporarily opens. Local Core edit/play stays unaffected.

- Every mapped action: `{id, label, device, owner, triggerType, holdDuration, repeat, conflicts, eligibility, textFieldPolicy}`. Use this data for remapping UI, hints, tutorials, menu glyphs and acceptance. Distinguish press, release, hold, repeat and analog value; use one monotonic clock.
- Read only one primary physical pad; reconnect or profile change reapplies baseline without synthesizing presses for keys already held. Device glyphs switch on genuine intent, not repeated idle pointer events or drift. Unplug, blur, focus/text field, controller swap, device resume, and lost pointer lock must release all old holds. Keep one pad transition haptic; no haptic loops if toggled off.
- Analog: configurable deadzones 0.08–0.25, per-axis inversion, look sensitivity and response (linear/smooth), separate general/vehicle/camera menus, single handed remap, use existing preference keys and migrate without replacing settings. Validate user-chosen binds and implement duplicate detection per ownership context, not across mutually exclusive contexts. Preserve pointer lock conventions and controller wheel neutral behavior.
- UI: focused item visible, scroll within owner, no screen-wide fallback. Confirm always target exact focused eligible control. Sliders use Left/Right adjustment and optional separate edit mode. Menu switch/back never emits world action. Restore focus on close and return to prior tab, show keyboard shortcuts and PS/Xbox glyphs.
- Clock: input sample at render frame, semantic edges latched for fixed tick, analog values clamped, consumed once per input event id; hold/repeat continues only while same owner. Test 15/30/60/120 fps and irregular dt.

## Preferred default mapping (preserve defaults first, then optional overhaul preset)

| Context | PS | Xbox | Keyboard / mouse | Contract |
|---|---|---|---|---|
| All movement | Left stick | Left stick | WASD | camera-relative; no menu leak |
| Look | Right stick | Right stick | mouse | sensitivity/invert independently |
| Sprint | L3 | LS | Shift | hold or toggle option |
| Jump / traversal | Cross | A | Space | only when eligible, show exact verb |
| Use / contextual | Square | X | E | prompt with type and target; no accidental fallback in menus |
| Entry / exit / secondary | Triangle | Y | F | context target, one transition |
| Crouch / slide / back | Circle | B | C / Esc | cancel first in exclusive owner, locomotion otherwise |
| Equipment wheel | L1 | LB | Q | held select / tap persist, configurable toggle |
| Equipment page | R1 / Triangle | RB / Y | Z/X or tabs | no page flip if wheel closed |
| Variant | D-pad L/R | D-pad L/R | brackets [ ] | only when eligible; wheel slot via stick or keyboard arrows |
| Carry drop | D-pad L, context | D-pad L | Backspace | explicit visible drop, not silently consumed by category change |
| Equipped virtual action | R2 | RT | primary click | only context owns, no trigger following picker |
| Guard/aim virtual action | L2 | LT | right mouse | optional toggle/hold; release on owner change |
| Context reload | R1 | RB | R | preserve existing cover/virtual-item action, explicit contextual label |
| Camera / light | R3 | RS | T or separate torch key | distinguish first-person change vs torch, optional split remap |
| Pause | Options | Menu | Esc | authoritative owner; never old editor menu |
| Phone / map | D-pad up/down | D-pad up/down | O/M | tap to open, back returns exact previous owner |
| Radio | D-pad right in vehicle; mapped shortcut on foot | same | ; | real radio always available; default generated music stays disabled |
| Driving | RT/LT; LS steer | same | W/S; A/D | analog and vehicle-specific steering unchanged; no combat side effect |
| Handbrake / boost | Cross/L3 | A/LS | Space/Shift | independent of world traversal |
| Recovery | contextual confirm | contextual confirm | E/Space | only available when eligible; hospital versus KO versus custody distinct |
| Edit mode | existing touchpad/Create; explicit | View | Tab | disabled in exported player, game menu or current exclusive activity |
| Struggle | Square | X | configured key | tap, hold or single-action accessible alternative, same game result |

A dedicated alternate preset may separate interact from fallback punch and split camera/light; don't break existing muscle memory. Use remap conflict resolution and visibly show both current owner and target. On foot D-pad food/dispatch must not invisibly override player choice. User's R1 toggle, wheel clicks, D-pad cycling and cargo drop are hard regression gates.

## Feel and interaction polish: large noticeable releases

1. **Playable controls + fix pack:** owner lifecycle, focus registry, deterministic HUD hints and rebind menu; input routing regression matrix, no invisible button, bounded stable selection. R1 wheel and D-pad variants, move/drop/food, safehouse controller entry and item use.
2. **Traversal & movement:** analog walk/jog/sprint, buffered jump with eligible climb point (existing climb/parkour integration), readable contextual animation, no floor/furniture penetration; camera transitions, grounded feet, controller and KBM parity. Offer camera shake off/reduced, motion blur off, camera auto-centre adjustable, climbing alternate.
3. **Action-legibility pass:** contextual radio callouts, anticipation, action state feedback and unique animation variant playback for fictional action encounters. Preserve virtual combat fairness; no targeting through solid geometry or disappearing actors. Show cause of interruption (blocked / occupied / no eligible target), keep user in control when response animation completes. No real-life technique content. Reduce unnecessary HUD clutter; clear high-contrast prompt for next action.
4. **World play loops:** accessible contextual purchase, vehicle cargo transfer, real map destinations, phone messaging/select/filter; tie ATM and Cash Confusers to current urgent #565. Persistent NPC state and accepted missions; physical cargo, property and unique items remain consistent across indoor/outdoor, reload/travel. Reuse actor/store state from existing systems.
5. **Private co-op foundation:** no shared money/consequences until authoritative store and validation proven; account/lobby reconnect, per-player action context and camera, independent remap, one player's menu never pauses teammates. Shared interaction reservation shows when in use; clear host ownership and recovery rules; no double rewards.
6. **Release gates:** one full engaging end-to-end story/free-roam loop with controller + keyboard + clickable HUD; scoped changes, exact-head checks, repeatable viewport and timing, performance and live separate from CI; do not report simulated pad as physical testing.

## Acceptance matrix

- Open and cancel menu while movement, interact, analog trigger or virtual action is held, then release all; no movement or stale hold enters another owner. Test 64 pair transitions among gameplay/wheel/phone/map/computer/custody/pause/editor. Assert owner token and exactly-once action event.
- Disconnect, tab blur, reconnect while held, change focus to text fields and dialog, gamepad idle drift; zero actions until neutral and fresh press.
- Mix keyboard/mouse/gamepad rapidly; no last-input race, no dropped pointer release, no keyboard shortcuts while typing. On mobile support 390×844/844×390 and safe-area bounds, landscape HUD balance and menus must not overlap. Validate at 1280×720 and 1920×1080 too.
- 12-sector and 5-slot wheel (or actual current counts): both hold and toggle, every direction, sector boundaries, cancel, click/tap, locked/no inventory, repeat, R1 page from both pages; D-pad cycles only intended object and cargo drop once. Test visible highlight equals committed object.
- Each menu opens focused first enabled control, direction follows layout, slider change remains in focused control, disabled/inert excluded, confirm never clicks first unrelated control; right stick scroll without moving world. Back returns to opener; title and controls remain visible.
- Player enters an actual house by Triangle/Y, traverses next room, uses item from wheel, drops item, takes eligible object, leaves same way, stows in owned/temporarily claimed car; no phantom floor changes, no accidental editor switch. Repeat with ordinary house and hotel variant.
- Driving sequence analog zero/half/full, handbrake, exit, map/radio, pedal bike and water context; no action animation on exit or while panel open. Validate NPC collision/perception release alongside the separate authoritative gameplay brief.
- Accessibility: toggle/hold options, adjustable timing/assisted hold for repeated presses, reduced motion, subtitles/captions and mono haptic visual equivalent, control legend updates on remap; first-time player can identify primary interaction in 3 seconds; no mandatory rapid-mash.
- On physical DualSense, Xbox, and generic standard pad verification by creator, especially Safari/iOS/Chrome: record hardware mapping and exact input event logs; no physical claims before test. Keep no-access fallback keyboard.

## Source probe evidence (synthetic state, tested 27 Dec)

`main {"pausedHeld":{"holding":true,"actionHeld":true,"paused":true},"out":["use","trigger"]}`

`PR567 {"pausedHeld":{"holding":true,"actionHeld":true,"paused":true},"out":["use","trigger"]}`

`PR567 focused slider? true; PR567 confirm clicks ["first button"]`.

Reproduce exact methods by setting up a ready on-foot world, mocked Pause owner and valid interaction; pass frame(2,7) then frame(2,7,9), then frame() into geoPad. Observe life.holding/brawl.held. For #567 set document.activeElement to first eligible button, construct a sibling input to right, pass edge(15), then neutral then edge(0). Use real browser and fixed-step simulation to validate downstream behavior before declaring actual gameplay regression. **No gameplay edits performed.**
