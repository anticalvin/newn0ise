# Official authored-world credit handles

The account username namespace reserves `anticalvin` and `calvin` in every
letter case. Before operator binding, neither can be claimed by any account.
This prevents a general user from adopting the official authored-world credit
as a verified social handle. Static credit text itself is not an account login
or grant of privileges.

No owner email, Auth ID, or credential is embedded in source. An authorized
database operator who has independently verified the actual owner account may
bind an alias by calling the private function
`n0ise_private.bind_reserved_username(p_alias, p_account)` in an authenticated
operator-only SQL context, using the correct Auth UUID from that context.
Do not run this as a general authenticated/anonymous user, expose it as an RPC,
or add the owner's UUID to the repository. Binding only allows that account
to claim the reserved alias via the ordinary shared username flow; it does
not automatically rename an account, allocate an account, or grant gameplay,
creator or administrative permissions. A binding cannot transfer to a
different account by accident. Account deletion clears its binding, but the
name remains reserved.

The migration fails safely if either reserved handle was already claimed
before deployment; the operator must examine that situation rather than
silently transferring the claim. In the intended staged initial release
the profile and reservation migrations are applied before public claims.
No real operator binding or live migration was performed in this work.

Test: `PGLITE=/path/to/project node --test tools/n0ise-official-username-test.mjs`.
