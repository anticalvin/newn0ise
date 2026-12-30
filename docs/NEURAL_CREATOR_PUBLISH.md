# Creator publication pilot

The creator desk is one workflow for the existing n0ise account. The Atlas publishing desk and Orchid terminal use the same mount. Enter an exported Core/Film world (or an explicitly received native Core handoff), validate it and optionally visit the private notebook. No cloud submission happens until Submit revision for review and explicit confirmation.

## Supported and deliberately unsupported
- Publication v1 carries a small self-contained static Film scene, flat ground, bounded static forms/materials/lights and a gravity value; importer and database independently check the limits. Unknown fields, external URLs/assets, arbitrary scripts, dynamic physics, imported GLBs, large models, and custom capability execution are not supported. Continue using private Workshop for the broader local GLB notebook workflow.
- Signed-in users submit immutable versions. The server ignores client owner/author claims, generates a stable public-safe author UUID distinct from the private account and shared-line principal, and scopes private submissions to that owner. When the shared account username helper is installed, the display name is the existing canonical @username; a rename does not replace the author ID. Prior fallback aliases remain readable in deployments without that helper.
- Pending/rejected/withdrawn versions stay out of the approved catalog. Review is an explicit DB-owner-only operation; the client cannot approve itself. The catalog supports newest-60 exploration, author filtering and exact creator version addresses, signed-in only. A viewed approved version is presented in a **private local** realm using the existing Workshop; it does not grant shared-line admission or allow arbitrary public presence. Local copies can persist their source attribution, which is not a live approval check.
- Existing authored static Core worlds credit anticalvin. Existing engine worlds, private notebook format, ordinary shared-world routing and saves stay intact.

## Moderator procedure (deployment requires separate review)

Inspect the immutable payload in the private table and evaluate it using the local validation/preview tooling, rights and content checks before approval. Use the DB-owner-only function `neural_private.creator_review(version_uuid, 'approved'|'rejected'|'withdrawn')` for an explicit decision. No moderator operation was executed on production. The production environment must apply the reviewed migration, account username dependencies and security/database checks before the online UI is available. No public schema table grants and no guest access; the restricted authenticated RPC is the only app surface.

## Evidence

`PGLITE=/path/with/pglite node --test tools/neural-net-creator-publish-test.mjs tools/neural-net-workshop-test.mjs`: genuine disposable PostgreSQL checks anonymous denial, stable public identity, caller spoofing, malformed data, explicit confirmation, immutable retry, owner privacy, moderator privileges, approved read/filter, same-author rename, withdrawal, alongside local Workshop regressions.

`PGLITE=/path/with/pglite CHROME=/path/to/chrome-headless-shell node tools/neural-net-creator-publish-browser.mjs`: two independent Chromium contexts, actual portal controls and real disposable database. A submits; B sees no pending world; DB owner approves; B finds the credited world and opens a real Game/Realms private presentation, renders actual geometry, sees source authorization metadata, and returns to Sulphur Street. This is a local release fixture, never evidence of live public deployment or actual shared creator-world multiplayer.
