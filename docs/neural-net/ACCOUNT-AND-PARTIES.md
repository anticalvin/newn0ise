# Neural-Net account identity and private parties

The existing n0ise signup/signin dialog is available on the identity/title
screen. Sign in, then explicitly select **Use signed-in account on shared line**
before connecting. The online account needs its own one-use private-alpha
invitation initially; guest device identities retain their prior admissions.
The account has a server-owned random principal (never returned to browsers).
A newly signed-in device can reconnect to the same account identity, friends,
online progress and saved shared-home furnishings (fetched before local uploads). Local-only home-door destinations are not synchronized. No email, auth UID or device key is sent to peers.
Existing guest progress is not silently merged or destroyed. Character Builder
looks remain selectable through the existing Character Chest; usernames
already render above visible avatars, with occlusion and distance checks.

This uses the production n0ise auth endpoint only. Bearer credentials are never
sent to a custom network URL. Guest/solo remains possible with no account.
Account sign-out or identity change closes the game rather than falling
back to a different identity; re-enter explicitly. Private local
Workshop preview stays isolated. Local avatar preferences remain local, and
account/guest home save namespaces stay separate. A pending email verification
is not a completed signup. Existing email delivery and actual physical-device
signup must still be verified before public launch.

In a shared party, Enter opens the regular chat composer. Select **Private
party** instead of **This room**. Private text appears in a small corner
overlay only to members who were eligible at send and are still in the same
party when delivered. The content never enters same-sector speech, NPCs, or
overhead public speech bubbles. New members cannot read earlier messages.
Blocking cuts delivery; leaving a party clears its local ephemeral preview.
Messages are limited, expire after 10 minutes in the database on future calls,
and are not a permanent inbox. No voice/microphone or encrypted E2E claim.
The owner can still moderate the closed alpha; no public stranger access.

The four additive migrations (activity, party messages, account identity, nearby friendships) follow closed-alpha SQL; apply only after that
gate, leaving guest/admitted access intact. The authenticated account mapping
references auth.users; original device endpoints are replaced by narrow
wrappers that translate a verified auth.uid() privately, including the cooperative activity. New friendship requests require fresh presence in the same sector, within 12 horizontal metres and 4 vertical metres; existing relationships persist. Legacy underlying
wrappers are revoked from both public browser roles. Only explicit account
mode can create a mapping by consuming a valid alpha invite. A client-supplied
account ID does not grant another identity. Disposable tests stub auth.uid()
from JWT claims; no real accounts, production database writes, or email
delivery tests were performed.

Run `PGLITE=/path/to/project node --test tools/neural-net-identity-test.mjs`.
The existing independent desktop/mobile-sized browser fixture supports
`NEURAL_ALPHA=1 NEURAL_PARTY=1` to test genuine guest parties and private text.
