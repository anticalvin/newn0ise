# Standalone neutral prop studies (authoring foundation)

This is a small **visual authoring / QA API**, not a new gameplay state machine. It follows the neutral-presentation investigation (#619). No changes to Device, Character Builder, player camera, controls, runtime game loops, saves, inventory, sessions or networking. The allowed study kinds are ordinary **phone, compact camera and parcel**. The supplied runnable example is a deliberately stylized articulated sleeve and phone with decorative static screen graphics; it is not a photoreal character, full anatomical hand, screen recorder or live device.

## Versioned data

Schema `n0ise.neutral-prop-study.v1` stores one neutral prop identity, one explicitly matched rig identity, metre-space prop placement snapshots, named prop markers, and existing poserig bone snapshots. Example:

```json
{
  "schema": "n0ise.neutral-prop-study.v1",
  "rigId": "neutral-arm-v1",
  "prop": {
    "kind": "phone",
    "id": "neutral-phone-v1",
    "anchors": [
      {"id": "grip.right", "position_m": [0,-0.042,-0.006], "quaternion": [0,0,0,1]},
      {"id": "surface.screen", "position_m": [0,0,0.0072], "quaternion": [0,0,0,1]}
    ]
  },
  "keys": [
    {
      "time_ms": 0,
      "prop": {"position_m": [0,-0.15,0.02], "quaternion": [0,0,0,1]},
      "pose": {"wrist.R": [0,0,0,1,0,-0.19,0]}
    },
    {
      "time_ms": 400,
      "prop": {"position_m": [0,0.04,0.16], "quaternion": [0,0,0,1]},
      "pose": {"wrist.R": [0,0,0,1,0,-0.19,0]}
    }
  ],
  "contacts": [
    {"id":"palm-support","anchor":"grip.right","bone":"wrist.R","offset_local":[0,-0.035,0.013],"max_error_m":0.005}
  ]
}
```

The example above illustrates format only; run the fixture demo for the physically matched authored keys. Bone pose arrays are `[qx,qy,qz,qw,px,py,pz]`, compatible with named snapshots from `src/poserig.js:poseData`. Bone translations and support offsets are in the source rig's **local bone coordinates**, not assumed metres before parent transforms. Prop positions and marker offsets are in the isolated prop-placement frame in metres. The supplied rig/prop should use the same local metre-space scene convention; external parent transforms are not copied. A new rig needs its own authored snapshots and identity; there is no automatic rig retargeting.

Key times are strictly ascending integer milliseconds, start at exactly zero and end at clip duration (max 120 seconds, 240 snapshots, 256 authored bones). Every key contains exactly the same named bone set, with finite unit quaternions and positions. Untracked bones retain their cloned initial pose. The available marker ids depend on neutral kind: `grip.right`, `grip.left`, and `surface.screen`, `surface.lens`, or `parcel.base`. Contacts pair distinct existing grip markers with explicitly named bone-local support points. Missing/ambiguous named bones, duplicate/missing anchors, invalid types and identity mismatch are rejected; no source edit on failure.

## API

```js
import {
  validateNeutralStudy, compileNeutralStudy, putNeutralKey,
  createNeutralPreview, createNeutralTransport
} from './src/neutral-study.js';

const clean = validateNeutralStudy(document);
const clip = compileNeutralStudy(clean);
const sample = clip.sample(350); // absolute milliseconds, clamped to end points
const revised = putNeutralKey(clean, {time_ms: 350, prop: sample.prop, pose: sample.pose});

const preview = createNeutralPreview(revised, {
  rig: existingRigSource, prop: existingNeutralPropSource,
  rigId: revised.rigId, propId: revised.prop.id
});
// Add preview.root only to an isolated authoring scene (never to the live player).
const at = preview.seek(350);
const clock = preview.transport;
clock.play(performance.now());
// In a preview draw loop: preview.seek(clock.read(performance.now()));
clock.pause(performance.now());
preview.dispose();
```

The compiler uses existing Three vector and quaternion keyframe tracks and their linear/shortest-arc interpolants, with normal Float32 track storage. More expressive motion is authored by adding snapshots; no hidden frame-rate-dependent damping or random movement. `stockClip` is a serializable Three clip with a deterministic alias binding map for the prop and bones; to use with a stock mixer, only bind those aliases onto **cloned** authoring objects. The built-in preview directly samples the interpolants and applies them by the unmodified canonical bone names. It uses absolute time, so reverse seeks and repeated seeks return the same sample. The transport derives phase from an absolute caller clock, supports pause, seek, positive/reverse rate and loop, and clamps endpoint presentation without advancing game time. A suspended caller can resume at the elapsed clip phase; this is not a world update.

The preview uses `SkeletonUtils.clone` and independent owned geometry/material clones, preserving material groups, source skeleton, source geometry and transforms. Texture/image contents are shared strictly read-only and not disposed by the preview. Only manipulate this separate preview; do not write through shared textures or attach it to gameplay. `dispose()` releases owned clones, is idempotent, and invalidates later seeks.

Each seek reports the distance between the prop grip anchor and the specified transformed bone-local support point in the isolated metre-space scene, with authored tolerance. That is a **marker diagnostic**, not IK, mesh collision, real grasp validation, or proof of anatomically correct skin deformation. Moving a grip key to an invalid place reports error without silently solving it. Review actual geometry visually and measure the specific clearance separately.

## Real, reproducible neutral fixture

```sh
node --test tools/neutral-study-test.mjs
node tools/neutral-study-demo.mjs --out neutral-review
node tools/neutral-study-demo.mjs --from neutral-review/neutral-phone.study.json --out repeated-review
```

The demo accepts only its supplied exact neutral rig/phone identities. It authors an illustrative 1.8s lift–hold–lower clip with 27 snapshots; samples 121 absolute times, audits marker error, independently counts sleeve/palm vertices crossing the screen's visible front plane, and renders the actual posed indexed, multi-material skinned mesh and phone via the existing CPU photo renderer at six times from two locked physical views. It writes editable study JSON, stock clip JSON plus alias mapping, review sheet and report (including frame pixel hashes, source unchanged checks, and exact reverse-scrub verification). Existing output paths are refused, report written last. A fixture vertex probe is not triangle collision proof; the actual fixed-angle sheet matters. Use this together with the #619 character/lighting/real-browser acceptance matrix before extending to full user rigs.

This is a standalone headless proof; no claim of GPU shader parity, real-user skin fit, physical grasp, legacy GLB recovery, integrated editor UI, live Device timing, or successful game deployment.

## Optional browser authoring bench

Open the explicitly separate [neutral-study page](../neutral-study.html) on a built local checkout. See [browser bench guide](NEUTRAL_STUDY_BROWSER.md) for actual cloned fixture previews, timeline and local JSON editing. It is not linked into production navigation or a saved project/game.
