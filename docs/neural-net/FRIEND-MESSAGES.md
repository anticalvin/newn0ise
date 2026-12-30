# Friend messages — actual private Orchard conversation

A native Orchard Messages app can mount `mountFriendMessages(game, host)` from
`projects/templates/neural-net/friend-messages.js`. It returns a cleanup
function; call that function whenever the app/window closes. There is no
automatic host message, public posting, or simulation. The panel uses the real
`game.net.friendMessages` service attached to the shared database Line and
the existing reciprocal Contacts list; solo, custom WebSocket, missing RPC
and disconnected states are honestly unavailable.

Choose an accepted mutual friend, open the conversation, and send a message.
Recipients can be offline and see the stored history when they return with
their same admitted account or device identity. A private conversation is
separate from public room speech and private party chat. Leaving a party
does not terminate friendship or DM. Removing or blocking a friend closes
the conversation and purges shared history; a later renewed friendship must
start a new empty conversation. Forgetting an identity cascades through
contacts and messages. Both sides must remain admitted, non-blocked and
mutual friends. A user may remove only their own sent messages, for both
participants. The UI never repeats an unconfirmed send automatically.

Messages are bounded to 280 characters, the most recent 50 per pair, and a
seven-day visible history. Existing server text cleaning/moderation applies.
A sender bucket and send-rate limit constrain spam; nonces prevent a
duplicate submission while its message exists. Expiry is enforced on every
read/write plus an opportunistic dormant-row sweep; physical cleanup of
idle rows waits for calls (not a guaranteed wall-clock deletion scheduler).
No public or third-party inbox, read receipt, global push notification,
search by strangers, voice communication, or end-to-end encryption is
claimed. The app holds only the selected conversation in memory; closing
it or disconnecting clears the local view and unsent draft.

The additive migration 20261230225000_neural_net_friend_messages.sql follows
closed-alpha, account principal and contacts migrations. The gated API
translates a verified account or guest device principal, requires the active
visitor tab and accepted reciprocal relationship, checks both block directions,
and returns only the selected thread. It does not expose private table access,
Auth IDs, secrets or real-world addresses. No production migration or actual
friend messaging has been performed.

Tests:
- `PGLITE=/path/to/project node --test tools/neural-net-friend-messages-test.mjs`
- `PGLITE=/path/to/project THREE_ROOT=/path/to/three/build PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_BIN=/path/to/chrome node tools/neural-net-friend-messages-browser.mjs`

The browser fixture uses the actual Line, reciprocal contact UI and friend
message app mount in independent desktop and phone-sized contexts, with
disposable PostgreSQL. It verifies offline sender/recipient behavior, reply,
delete, close and reciprocal block, not a real Orchard account or public
network. Actual Orchard shell integration is a separate host mount and
should be tested end-to-end with this same backend before rollout.
