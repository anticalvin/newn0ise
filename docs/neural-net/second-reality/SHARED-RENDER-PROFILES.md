# Shared render capability profile

Core high/ultra desktop now defaults to a calibrated cinematic finish; `?renderProfile=legacy` reproduces the previous route for controlled comparisons. Existing quality settings remain authoritative and are not rewritten. The route policy is shared, but the artistic rendering pipelines are not collapsed.

- Blank Core: existing half-resolution depth-aware AmbientPass now adds bounded nearby colour bounce and sun contact shadow, a tighter contact radius, restrained bloom/sharpening, slight atmospheric distance depth, and the existing Film highlight shoulder. It keeps source geometry/materials and authored/special module looks unchanged.
- MZANZI: the streamed world retains its precise existing regional grade, weather/sky, distance haze, sun shadows, lens intent and eye adaptation. At draw time the capability policy restrains the excessive screen-space glare/grain/sharpening, caps shafts and portrait lens intensity, and uses tighter contact shading. It does not change driving, collision, materials, exposure adaptation, local light positions, or region colors. The adaptive profile keeps cheap atmosphere/grade/glow and disables expensive AO/mirror/lens/clouds; existing SunShadow's near map stays crisp while its wide-map update rate/resolution follows a bounded shared budget; coarse/mobile Core still uses the existing direct draw rather than allocating a full post stack.
- Neural-Net: native Paint retains its authored style palette/quantization/ink, transitions and separate Light renderer. Natural styles gain constrained contact light and glow; console/console2/etching/print/handheld style values are not changed. Phone-sized/adaptive rendering can omit the expensive broad outer bloom chain. Reduced-motion preferences suppress animated warp/grain without changing gameplay.
- Renderer state: temporary settings and tone mapping are restored even after failures, small-target AO size is guarded, malformed atmosphere/lens/light values are bounded on the new streamed profile, and composer-owned passes are disposed. No new network or persistence behavior.

## Local evidence

`node --test tools/core-render-profile-test.mjs tools/filmtone-test.mjs` checks non-destructive policy, finite parameters, mobile/adaptive capability gates, and exact restoration of prior settings even when rendering throws.

`CHROME=/path/to/chrome-headless-shell node tools/core-render-profile-browser.mjs` compiles actual Core post/Film output and Neural-Net Paint, draws the same original car and geometric desert benchmark at a fixed camera with both route profiles, checks frame coverage/HDR finite values, restoration, GL errors and identical console2 pixel hash. It is a controlled renderer benchmark (not a new map or proof of production frame rate); original benchmark scene stays unchanged between profiles.

The same fixture with `--phone` checks the actual phone-sized Paint path (broad bloom omitted, reduced motion respected, finite entire HDR buffer). The built Blank route also booted, accepted editable entities and switched profiles without browser errors; software adaptive fallback was active so this is compatibility evidence, not an upgraded visual frame claim.

Full exact release rebuild requires normal integration/CI, and calibrated performance on real devices remains separate.
