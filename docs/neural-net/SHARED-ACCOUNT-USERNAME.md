# Shared n0ise account username

The same verified n0ise Auth account now owns a server-side shared username for
Neural-Net and MZANZI Online. It is a **public game label**, not email, Auth UID,
device secret, room membership key, editable character, or Story save name.
Guests retain separate local identities and saved state; signing into an
account does not bind, erase or merge a guest identity.

Choose or edit it in Manage n0ise account > Shared username > Save username.
It must be 3–17 ASCII letters/digits/dots/underscores/hyphens, start and end
with a letter or number, and not use a reserved system name or consecutive
punctuation. It is case-insensitively unique; previous handles are reserved
to the same account so another user cannot silently adopt the old name.
A maximum of ten claimed handles per account bounds name-reservation churn.
The visible @username distinguishes an actual account handle from a legacy
or guest display label. The client never invents a saved username from email,
metadata, or local storage.

In Neural-Net, authenticated account mode reads the canonical profile and
uses it over a character/device display name. The username is displayed in
the title only while account mode is selected; unchecking restores the guest
name. Backend account principal, friends, home, invitations and party IDs are
unchanged. The server enforces the canonical label even if the client sends a
different name; ordinary guests cannot reserve or masquerade as @handles.
An existing account without a shared profile can continue with a temporary
visit label until it chooses a username. The user still needs valid
closed-alpha admission for online Neural-Net.

In MZANZI Online, the lobby and shared world member label uses @username,
while character selection/name, private membership authorization, invitations,
Story saves, mission state and avatar data are unchanged. Profile edits update
display labels only in existing members and Neural-Net account presence;
party/chat history preserves the label at the time it was sent. A previously
admitted guest and an account with the same visible bare name remain separate
principals.

Migration 20261230224000_n0ise_shared_usernames.sql is additive and follows the
existing MZANZI session and Neural-Net shared-network/account migrations. It
creates private RLS-protected profile/claim tables, authenticated own-account
RPCs, a narrow member display-label trigger, and the canonical Neural-Net
account payload translation. The optional private server helper
n0ise_private.username_for(uuid) is for authorized server-side creator
attribution, never public directory or UID lookup. The creator's randomly
generated public author ID stays distinct from Auth UID.

Neither anonymous role nor anonymously authenticated Auth users can read or
write account profiles. A client's expected account is verified at RPC call
time, so a profile dialog from a previous session cannot write another
account. The username is never treated as a permission or identity key.
No production migration or real account sign-in was performed by this work.

Tests:
- `node --test tools/account-test.mjs tools/mzanzi-online-test.mjs`
  exercises old guest, sign in/signup and lobby flows plus profile status and
  changed-account handling.
- `PGLITE=/path/to/pglite/project node --test tools/n0ise-shared-username-test.mjs`
  runs actual MZANZI and Neural-Net migrations in disposable Postgres, verifies
  unique case-insensitive name/old-handle reservation, denied roles and other
  account access, guest independence, server-authoritative labels, persistent
  friends/party and account rejoin, same lobby/member/character on rename.
- `PGLITE=/path/to/project PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_BIN=/path/to/chrome node tools/n0ise-username-browser.mjs`
  uses real native account/identity components with disposable SQL across
  independent desktop and phone-sized browser sessions. The Auth session
  itself is a signed-in fixture, not real email/signup or physical iPhone.
