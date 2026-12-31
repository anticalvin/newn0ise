# Dead Pixel native room ranked scores

Seven existing games remain the actual games (Street Trash, Wrong Number,
Redline, Signal Break, Falling Up, Ghost Circuit, After Hours). No replacement
game, client-submitted score or fake population. Local Start still runs the
existing Cabinet and keeps its original browser-local best. The optional
Ranked Start is available only after a native WebSocket server advertises the
capability for a remembered visitor; a completed ranked game also keeps the
ordinary local best, independently of server verification.

## Protocol and privacy
- An explicitly opted-in start requests the **original cabinet ID**, not a
  client-selected arbitrary game. The server verifies the player's sector and
  the existing cabinet reach, remembers the native room epoch, issues a
  cryptographically random token/seed, then creates the same GAMES rule class.
- Quantized signed axes and A/B bits use the exact Cabinet's 60 Hz fixed tick;
  the native verifier derives A press edges itself. Input chunks are at most
  60 frames, strictly sequential, with a bounded 90-tick arrival allowance
  and a 10-minute tick cap. No score/end-state claims are accepted. A valid
  finished native simulation is required; malformed, repeated, accelerated,
  expired, moved-away, disconnected or cancelled runs cannot publish. This
  prevents submitting forged scores but does not prevent bot-assisted inputs
  or prove human skill.
- Start explicitly consents to display the visitor's current sanitized
  pseudonym and verified score. Native visitor names are not verified
  cross-account handles. Only one best per hashed visitor key per game, top
  twenty, stable ties. Owner hash, seed and token never appear on the public
  board. Server stores no input history. Forget deletes all ranked rows for
  that visitor and broadcasts the updated board. Server files use the existing
  private store; persistent scores need native server `--data` and its
  normal file durability/backup, never a browser-local fake board.
- Board requests are scoped to original cabinet reach. Updates go to the
  arcade sector and contain only consented aliases/scores. Room protocol
  capability is additive; no schema changes to saves, existing solo, or
  private Workshop. Protocol namespace is versioned; if arcade game rules
  change incompatibly, increment the ranked version and keep the old board
  separately rather than comparing scores across incompatible rules.

## Hosted Line limitation
The current Supabase hosted private-alpha Line uses local room simulation for
the arcade, not this native server. It deliberately offers local scores only.
A future hosted ranked service needs a real server-authoritative bounded
simulation endpoint, account authorization, data deletion, and independent
deployment tests. Do not advertise this leaderboard as available on the
static public site without a working native room server or tested equivalent.

## Controls
Start is ordinary local play. Ranked Start publishes the disclosed pseudonym
and completed score. Keyboard Tab can focus Ranked Start and Enter activates
the focused button; arcade B / controller Y selects Ranked Start when the game is not
playing and A starts it. Ordinary controls and Escape/Leave are unchanged.

## Evidence
`node --test tools/neural-net-ranked-arcade-test.mjs tools/neural-net-test.mjs`
compares all seven real rule classes against the existing Cabinet fixed step,
negative cases (wrong sector, reach, missing consent, score injection,
malformed input, repeated tick, timing, expiry, leaving), solo isolation,
and two independent native WebSocket visitors who actually dial/walk to the
Falling Up cabinet. The real 148-tick run yielded server-derived score 29,
another visitor read it, reconnected, read the same persisted score, and
Forget removed it from the private store. No real user or hosted data touched.
The browser fixture `CHROME=... node tools/neural-net-ranked-arcade-browser.mjs DIR`
uses actual native Hud/Cabinet controls and two independent native WebSocket
browser contexts; it is an interaction fixture, not a rendered-world capture.
