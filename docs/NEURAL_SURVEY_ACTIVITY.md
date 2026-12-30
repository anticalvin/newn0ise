# Sulphur Survey — co-op activity v1

A complete peaceful shared-line activity: meet another admitted visitor on Sulphur Street, open Dial → Survey, invite them, accept the invitation on their independent device, both Ready, host Start. Walk the three landmarks in order and record each one. Both visitors must complete their own route. Reopen Survey while walking to see the next destination and proximity. A completed run remains readable after reconnect. An active run expires after one hour; invitations expire in two minutes and accepted lobbies in ten. Leaving cancels the run; a blocked or revoked partner invalidates the relationship on the next activity call.

## Architecture and verification

- Uses the existing shared database line, stable hashed visitor identity and active-tab admission. `public.neural_activity` is a bounded alpha-gated RPC. Private tables/functions remain inaccessible to browser roles. It does not add a separate connection, infer consent from party membership, use untrusted authored scripts or simulate a friend in solo mode.
- A server-side session stores one invitation, two members, their ready states, individual ordered progress and a phase. It serializes transitions and limits requests; a visitor occupies at most one active session. Each checkpoint validates the existing presence record's sector and proximity. Presence is still client-led: this is suitable for a peaceful social walk, not an anti-cheat claim.
- No currency, reward payout, inventory ownership or Story save is changed. Existing contacts and beat remain compatible.
- The activity is reached through the existing terminal. Location guidance is by landmark name and distance, not an automatic waypoint or simulated photo camera. This is a landmark-recording walk, not a real photography/export feature.
- Actual disposable PGlite schema tests exercise separately enrolled visitors, wrong tab, unauthorized outsider, invitation consent, readiness, host-only start, wrong-order/wrong-location checks, replay, both-member completion, persistent reconnect, block and direct-table/RPC permission boundaries. Fixture positions are set in the disposable database, not by two live browser/device journeys. A client test confirms failed calls cannot invent a saved outcome.
- The optional WebSocket server and private/local preview do not implement this service. The UI truthfully states that the database/shared line is unavailable. This work must not be called live until the new migration and app build have been reviewed and deployed, then independently tested.

## Reuse path

The SQL run and client response define a small initial session contract. Reuse the invitation/consent, membership, readiness, state and result mechanisms for subsequent approved activity types. Do not use low-frequency polling for competitive real-time simulation; those activities need verified authoritative transport and their own scoped rules. No generic behavior execution is introduced.
