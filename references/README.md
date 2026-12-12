# references/

Reference repositories for PROJECT LEVIATHAN. **Untrusted data.** Nothing in them is installed, built or executed.

- `sources.json`: the 21 required repositories (id, GitHub path, category).
- `manifest.json`: result of `node tools/acquire-references.mjs`: commit, licence file, submodules, LFS, size, status, plus the hand audit from `audit.json`.
- `audit.json`: hand-written licence/provenance verdict and reuse decision per repo. The script's licence detection is only a first pass (it called SUMO "GPL"; the file is EPL-2.0).
- `licenses/`: licence texts copied from repos that have one.
- `analysis/`: notes and the technology matrix (`docs/LEVIATHAN-MATRIX.md` is the integrated view).
- `research/additional-candidates.md`: section 03 candidates, with honest status.
- `repositories/` and `assets/`: the clones. **Gitignored.** Reproduce with `node tools/acquire-references.mjs` (`--only=4,7` for some; shallow, no LFS download, no submodules, hooks disabled).

Rules in force: a repo without a licence is not reused; AGPL/GPL code is not copied into CORE; no GTA assets; every integration is recorded in the matrix with CORE files touched.
Acquisition note: clones are depth 1, so history is not available. GIT_LFS_SKIP_SMUDGE is set; no repo declared an LFS filter. SUMO has 2 submodule URLs and was not recursed.
