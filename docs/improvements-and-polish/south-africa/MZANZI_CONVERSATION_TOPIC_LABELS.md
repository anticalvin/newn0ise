# Street conversation topic continuity

The old overhead thought sprite recalculated an icon from a time bucket and the
actor's mutable random seed every frame. It alternated who showed it, selected
unrelated idle needs, changed material, and bobbed even if an actual conversation
had not begun. Pool positions could swap when nearer people arrived.

The existing two-person street encounter now assigns one immutable topic to the
shared meeting, at the moment it is scheduled. A compact solid near-black pill
with legible white text appears between the two heads only once both sim
participants have arrived, are calm, alive, still reciprocally engaged and
actually drawn. The label is attached to the conversation identity, with a
bounded seven-slot pool, 18m enter/22m retain distance, and no timer-based change.
The render anchor uses the current frame's rig or instanced pose (with umbrella
clearance and streamed origin) rather than a stale simulation position.
Interruptions, expiration, world changes and paused overlays clear it. These
are authored topic categories for an ambient meeting, not a claim of recorded
speech or a generated transcript.

The interactive NPC dialogue card, its choices and actual relationship/needs
rules remain intact. Explicit timed reactions such as Amused remain possible
only during the matching active player conversation. Idle needs no longer
masquerade as conversation overhead.

Proof:
- node --test tools/habits-test.mjs tools/mzanzi-overhaul-test.mjs tools/folk-test.mjs
  (25 passed: actual meeting start/end, seed mutation, reciprocal identity and
  bounded sticky-slot selection, existing dialogue and NPC movement).
- CHROME=/path/to/chromium node tools/mzanzi-conversation-label-browser.mjs
  (actual native WebGL production Minds + Habits module fixture). Zero label
  while approaching, one opaque 255-alpha topic after arrival; same sprite,
  material and topic across 120 frames of seed changes/near-order changes and
  threshold oscillation; bounded hide/re-enter/rebase/interruption; no idle
  label or stale player reaction. 390px narrow viewport: projected label about
  27.5 CSS px tall. No full mapped city/hardware or multiplayer playtest claimed.
