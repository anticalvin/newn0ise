# Character hand silhouette: native closed and pointing fingers intersect

28 Dec 2026; current-main source measured before gameplay #657. Synthetic adult fixtures only, isolated real CPU skinning; no user avatar, gameplay, equipment, or full GPU render. Reproduce with `node docs/character-quality-2026-12-27/hand-overlap-probe.mjs <repo-root> <packed-human-fixture-root> <repo-root>/docs/character-quality-2026-12-27/ear-jewel-fit-probe.mjs`. Reuses committed canonical frame and packed-body setup, with six neutral adult variants (male/female base at ages 25/45/65). Output alongside this note has independent byte-identical repeat SHA-256 `f6a99982f4a8a6486790523f29fcdfd927ebdeb25df54e44f597347a80617ef1`.

## Measured result

Each triangle belongs to a single digit with all vertices having at least 200/255 summed bone weights for that digit. Actual posed triangle edge/triangle intersections are counted if crossing segment exceeds 0.3 mm. Segment length is not penetration depth, unique defects, or proof of visibility. Shared webs and mixed ownership are excluded.

| Fixture | Native fist, both hands | Native point, both hands | Actual Hero | Actual Point, R hand |
|---|---:|---:|---:|---:|
| Male 25 | 274 | 154 | 274 | 77 |
| Male 45 | 236 | 144 | 236 | 72 |
| Male 65 | 176 | 124 | 176 | 62 |
| Female 25 | 190 | 144 | 190 | 72 |
| Female 45 | 182 | 130 | 182 | 65 |
| Female 65 | 168 | 106 | 168 | 53 |

Middle and ring intersect in both shapes; male fist also includes index/middle. Maximum crossing lengths 3.304–4.039 mm in fist and 4.349–6.526 mm in point. Normal, Bind, open, flat, relaxed, soft, grip, peace and grace have zero qualifying cross-digit pairs in all six. This is ordinary body pose quality, not a prop issue.

`src/hx/hands.js` removes the natural digit fan with `-an*(1-s.s)` at the base joint; fist/point use s=0. Controlled spread-only ablation preserves curls, opposition and rig, with partial improvement at .25 and .5 and zero qualifying crossings across the six fixtures at .75 and 1. This establishes a cause but does not certify any fixed scalar as beautiful or anatomically correct. A tighter pose can be closed without hard intersections if each digit retains its own minimum spread and offsets.

## Acceptance for implementation agent

- Retain controlled native pose intent, original hand geometry, anatomical knuckle alignment and thumb opposition. Solve per-digit spread/curvature and hand shape locally; don't globally widen every hand or change other pose definitions.
- Compare actual skin surface in front, back, palm and side close-ups across varied body/hand sizes and ages, plus in motion between poses. Check adjacent fingers/palm, avoiding internal fingertips and conspicuous open gaps. Strict ownership test excludes coplanar and fully contained triangles; add broader clearance and visual review.
- Verify Normal and the eight controls unchanged, Hero/Point across larger synthetic cohort, continuity under mirror and across animation. Preserve neutral phone or camera held-prop presentation as an independent check.
- No runtime fix in this handoff; do not change gameplay or user saves.
