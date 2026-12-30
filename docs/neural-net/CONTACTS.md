# Neural-Net: meeting people, contacts and parties

A visit can become a real social connection without requiring a quest or a
public profile. Open the dial > People while in a shared sector. Ask someone
you meet to be friends; they must independently accept. Both retain a contact
when they leave. Incoming requests can be declined, outgoing requests cancelled,
and a friendship removed. Nobody is tracked in a private home by this feature.

Friends can meet in a publicly visible sector or ask to travel together with
the existing party system. Parties remain consensual and separate from
friendship; physical peer presence and same-sector text speech use the existing
network. A friendship does not unlock a home. The People panel offers a
home invite only when the owner explicitly opened the home; to travel to a
closed home together, use a mutually accepted party instead. The original raw
legacy invite RPC opens a home globally; its behavior has not been changed in
this migration for compatibility. It is not a private invitation API.

Contacts persist under the existing anonymous device identity (secret and
active tab), not a n0ise account. They survive normal reload/rejoin on the same
browser but aren't synced across devices. Forgetting the identity or expiry of
the visitor deletes its contacts; blocking or reporting severs both directions,
and unblocking does not restore friendship. Pending requests expire after seven
days. Closed requests have a one-hour cooldown to prevent immediate re-request.
Accepted contacts see an online bit but no sector, key, coordinates, party ID,
private profile look, last-seen timestamp or home location from the contact
RPC. Friends cannot bypass the existing block and home access rules. Contact
RPC polling is separate from gameplay, and the UI reports missing migration,
offline state and local/solo rather than fabricating relationships.

Controller: with dial open, D-pad navigates visible controls, A activates,
B/start/back closes and shoulder buttons switch tabs; movement is held while
the menu is open. Keyboard and touch use the same buttons.

## Validation (disposable database, not live)

- `PGLITE=/path/to/project-containing-pglite node --test tools/neural-net-contacts-test.mjs`
  runs the exact original shared-network SQL and new contacts SQL in disposable
  PostgreSQL via PGlite. Verifies role isolation, same-place request, mutual
  acceptance and ownership checks, persistence, privacy, expiry/cancellation,
  block/report/forget, rate limiting, and continued shared chat/party travel.
- `PGLITE=/path/to/project-containing-pglite THREE_ROOT=/path/to/three/build PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_BIN=/path/to/chromium node tools/neural-net-contacts-browser.mjs`
  uses real browser modules and PGlite over a loopback-only RPC fixture, not fake
  social responses. Desktop and phone-sized independent clients, invitation,
  party travel, speech, disconnect/reload, reciprocal block, missing RPC and
  controller input. No production writes, physical phone or GPU certification,
  public abuse load testing, or concurrent database stress testing.

## Before deploying online

The base migration 20261230200000_neural_net_shared_network.sql and
20261230213000_neural_net_contacts.sql are additive, exclusive to Neural-Net;
neither changes MZANZI or n0ise accounts. Apply both together only after
review/approval; the existence of a script or successful local tests does not
prove a live endpoint is installed. Verify the linked project's schema and
functions, not an unrelated Supabase project. Both schema tables have RLS and
direct table access is denied to anon/authenticated. Review public invoker
wrappers and narrowly granted private definer functions. Test two distinct real
identities using a controlled test environment before opening public access.

**Closed alpha required:** the original ungated base RPC deliberately accepted anyone
with a syntactically valid device key, and its caps are not a substitute for
admission control. Before a public launch, add an actual server-side enrollment
gate: high-entropy, one-use invite code hashed at rest and bound to the
existing device hash; enforce authorization in both RPCs, preferably before
roster or other data access, support per-device revocation and neutral
unavailable errors; keep code out of URLs, repository, logs and telemetry.
Disable or neutralize unauthenticated peek. The client should have a private
activation form without a public fallback. Use a small invited group with an
explicit report triage owner, concise retention and privacy policy, and abuse
controls before expanding. The third migration below installs enrollment, not
moderator tooling, or claim internet-scale protection. Existing arbitrary
sector strings and client-reported location cannot provide cheat-proof physical
proof; private local workspaces should never publish their sector or geometry.
Existing reports retain speech excerpts under the base design; set and enforce
a retention policy before public launch. No public access or production
database write is required for this work.

### Closed alpha implementation (20261230214000)

The third migration implements that enrollment gate. The first two migrations
now intentionally grant neither browser role access to the raw RPCs. The final
migration installs gated public wrappers, revokes every private-schema grant,
and only then grants the two public endpoints. Apply all three in chronological
order; combine into a single transaction on a first deployment if migration
tooling supports this (remove only the standalone outer begin/commit markers;
do not strip PL/pgSQL block boundaries). Even between migrations, anonymous and
authenticated browsers cannot call the raw implementation. Do not deploy a
previous copy of the base migration with old standalone grants.

The owner generates a cryptographically random code locally (at least 24 bytes,
base64url), computes SHA-256 over the exact UTF-8 code string, and gives only the
64-character lowercase hex digest to
`select neural_private.alpha_issue('<digest>', 24);` in the owner SQL editor.
Never commit or print an actual invitation code in a terminal transcript or
submit it as SQL. Codes expire after 1–168 hours, can be used once and are bound
to the device identity. Share the original code privately with exactly the
intended guest after authorization. For each additional browser/device, issue a
fresh code. The guest opens Dial > People > Private alpha invitation, enters the
code and taps Join shared line; they may explore alone without entering a code.
The input clears on submit; neither code nor hash is saved by the browser.

Revoke by public visitor ID with `select neural_private.alpha_revoke('<id>');`
(owner SQL editor only). Revoked identities are denied on both RPCs, immediately
marked offline, and cannot reuse a fresh code. The Forget action also revokes
that identity. Anonymous readiness reveals no live population or private
details. Do not claim full moderation: invitees can still abuse text chat,
client-reported physics, or the legacy public-home invitation operation.
Use a small known group first, clean up reports/codes and set up moderation
before wider access. Admission is per browser, not an internet-scale identity
provider or bandwidth DDoS protection.

Run `PGLITE=/path/to/project-containing-pglite node --test tools/neural-net-alpha-test.mjs`
and the browser fixture above with `NEURAL_ALPHA=1` to exercise the gated
route. No actual invitation code is stored in source or printed by the tests.
