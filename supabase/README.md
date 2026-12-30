# Mzanzi Online alpha backend

This first checkpoint is **private, authenticated lobby membership**, not shared game simulation. The original single-player world and creative tools stay local; this database has no wallet, inventory, creative project, combat, position or personal account-email tables.

The two migration files mirror the exact applied project versions. On a fresh linked Supabase project apply them in order; do not reapply them to the current project. Browser code uses the public publishable key only. Never put a secret/service-role key in a web asset.

- Exposed RPC: `mzanzi_host(p_name,p_city,p_character)`, `mzanzi_join(p_code,p_name,p_character)`, `mzanzi_lobby(p_session)`, `mzanzi_heartbeat(p_session)`, `mzanzi_leave(p_session)`.
- Private namespace `mzanzi_private`: no direct browser table permissions, RLS enabled; authenticated invoker wrappers call explicit Auth-UID-checked private functions. Anonymous and Supabase anonymous users are denied. No use of user-editable auth metadata.
- Four members maximum, private 32-character invite, host-only invite visibility, 8-hour absolute session expiry, 10-minute host inactivity expiry, stale guest slots expire after 2 minutes; explicit host leave closes the lobby. Only display name and a small preset/custom-kind indicator are shared. Never send passwords, emails, character upload files or personal creative projects.
- The frontend polls validated RPCs; no public Realtime topic is required. Do not add unrestricted Broadcast or Presence authorization. Client messages must not become game rewards or trusted shared state.

## Auth configuration before a public signup launch

Dashboard Authentication > URL Configuration: set Site URL and exact redirect URL to `https://n0ise.art/`. Keep email confirmations enabled and test a real verification, then a sign-in on a second browser. Supabase's built-in mailer is development-only and sends to pre-authorized addresses at low rate. Configure an authorized SMTP provider before inviting the public; an unconfigured public signup can fail. See [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) and [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). No mail credentials are included here. Account creation in this checkpoint is an early-access preview; do not disable confirmation just to pass a test.

## Tests

Run `node --test tools/account-test.mjs tools/mzanzi-launcher-test.mjs tools/mzanzi-online-test.mjs` for deterministic no-network client tests. `tests/mzanzi-authorization.sql` is an admin-only synthetic transactional fixture; all fake user/lobby rows roll back. It proves host/join/check/capacity/duplicate/leave and rejection of unrelated and anonymous users, direct-table restriction and extraneous character fields. It does not prove email deliverability or full authenticated browser transport. Actual anonymous REST call returned 401 permission denied. The live project was independently verified empty after rollback.

## Next release gate

Two actual accounts in isolated browser profiles: successful signup/email verification (after SMTP setup), host private room, copy invite to second user, member list reflected on both, unauthorized account cannot read, rejoin after disconnect, leave and close. Then implement a *separate online preview save scope* and authenticated co-presence on the existing game world, no shared combat or economy until authoritative state and security are designed. Do not use local Story/Roam save data or route an account session into a second game without explicit character/region consent.

### Shared walking preview transport (not connected to gameplay yet)

The third migration, `20261226185208_mzanzi_private_presence_preview.sql`, adds private, current virtual position samples only. The verified SQL fixture `tests/mzanzi-presence-authorization.sql` passed cross-user denial, build matching, finite/bounded position, replay, visible-write rate, coordinate quantization, hide and host departure; test rows were rolled back. Host starts a preview with a matching 10-character build marker. Signed-in room members only, nominal 1Hz client, one accepted visible update per 500ms, stale samples disappear after 5 seconds. Explicit hidden updates are allowed immediately so pauses do not leave visible markers. No real-world coordinates, history, shared quests/combat/rewards or public channel. The standalone `ui/mzanzi-presence.js` module and `tools/mzanzi-presence-test.mjs` are transport foundations, not a game entry. Use only after a separate isolated gameplay storage adapter and explicit preview consent are proven. Do not treat these samples as authoritative movement.

Security advisor: the three private tables deliberately have default-deny RLS and no direct client permissions; the INFO warnings for no policies are expected. The unrelated existing `public.rls_auto_enable()` advisory points to a registered event-trigger helper and was not changed. No exposed Mzanzi RPC is SECURITY DEFINER or anonymous-executable. Unused-index INFO is expected on the empty test database.

## Neural-Net shared network

`20261230200000_neural_net_shared_network.sql` is separate from Mzanzi and from accounts. One function is exposed, `public.neural_beat(jsonb)`, callable without signing in; everything it touches is in `neural_private`, which browsers cannot read or write. A visitor is a random key kept in their browser and only its hash is stored: no email, account or address. No Realtime topic is used, and nothing a client sends becomes a reward. `people` rows go after 90 days unused, `events` after ten minutes.

The inner function is SECURITY DEFINER on purpose, with an empty search path, because visitors have no rights on the tables; it lives in the private schema, and the exposed wrapper is an invoker function. The owner's two jobs are the list of words in `neural_private.words` (empty at first) and the reports in `neural_private.reports`. To close the network at once: `revoke execute on function public.neural_beat(jsonb) from anon, authenticated;` and every page goes back to playing alone and says so.
