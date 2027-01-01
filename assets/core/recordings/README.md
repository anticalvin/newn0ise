# Recorded ambience for Core / MZANZI

These are **real field recordings**, not generated music or synthesized ambience.
Each source page was checked on 2027-01-01 and displays Creative Commons 0
([CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)).
Credit is nevertheless preserved. The local compressed game assets are crops
of the publicly offered high-quality MP3 previews; no Freesound service is
contacted in play. The source recordings are not from South Africa: they are
generic outdoor textures, not a claimed geographically authentic soundscape.

| Local MP3 | Recording / author | Source (license on same page) | Preview used | Edit |
|---|---|---|---|---|
| rain.mp3 | 2025 04 22 13h07 Gergueil Rain XY — Sadiquecat, garden rain, Zoom H2n XY | https://freesound.org/people/Sadiquecat/sounds/801821/ | https://cdn.freesound.org/previews/801/801821_5287430-hq.mp3 | 12s–44s, 2s seam blend, 30s loop, stereo |
| wind.mp3 | Wind in trees 1.mp3 — alppdcjr12, park field recording | https://freesound.org/people/alppdcjr12/sounds/662575/ | https://cdn.freesound.org/previews/662/662575_14530623-hq.mp3 | 8s–42s, 2s seam blend, 32s loop, stereo |
| traffic.mp3 | traffic ambience at night.wav — soundofsong, suburban Australian traffic at night | https://freesound.org/people/soundofsong/sounds/640635/ | https://cdn.freesound.org/previews/640/640635_9782868-hq.mp3 | 8s–50s, 2s seam blend, 40s loop, mono |
| engine.mp3 | Engine Idle — microman502, 2006 Mazda 6A interior idle recording | https://freesound.org/people/microman502/sounds/818291/ | https://cdn.freesound.org/previews/818/818291_13610145-hq.mp3 | 0.45s–6.00s, 0.35s seam blend, 5.20s loop, mono |

Processing: resampled to 44.1 kHz, high-pass 85/110/45/30 Hz respectively to
limit handling rumble, DC removed, bounded RMS normalization/soft peak control,
seam crossfade of the original tail and head, and encoded 96 kbps stereo / 64
kbps mono MP3. These are authored audio samples, not new composition.

Runtime: shared Weather rain follows rain intensity and indoor/cabin
attenuation; CityAudio's ambient traffic and wind trade procedural noise for
the recordings asynchronously, while the live positional engine voices are
retained. The faint cabin idle texture is pitched within a bounded range and
fades at high RPM; it is **not** a recording of every vehicle or a new car
engine simulation. CityAudio fades on pause/leave, both paths obey the existing sound toggle and volume bus,
and synthetic fallback if a file is missing or cannot decode. Asset set is
approximately 1.1 MB, local/offline publish includes it. No dependency added.

## Integrity (SHA-256)
fdbf2bf93ac7242e4009ac184ddfada5bceda33134bf74b3a4692962d2d2cb5a  engine.mp3
4c04c12168f60a0eacc47b95bdc37c2ad4c0d2dfce74b2a0d25b2fcb4a93c068  rain.mp3
d27dd4482858995a427fa1d0fc5284ff872074e7c4308918bae721c75de5eb20  traffic.mp3
11bef847d724f87ae014dafe90d2387570c674cdebe593d351b85a9a27da64b8  wind.mp3

## Regression proof
- `node --test tools/leviathan-audio-test.mjs tools/penthouse-audio-test.mjs`:
  21 tests pass, including original city/radio/shelter/mute checks plus
  lazy decode, fallback, stale-request cancellation, and byte hashes.
- `CHROME=/path/to/chromium node tools/mzanzi-recorded-audio-browser.mjs`:
  real Chromium AudioContext with a user gesture and actual source modules;
  all four files decoded (30/32/40/5.20 seconds), loop seam jump below 0.05
  on the measured mono/first channel, decoded peaks below 0.91. Real graph
  fades old noise on ready, reduces outdoor rain/wind/traffic in the cabin,
  changes engine texture with gear RPM, restores near-silent wind/rain inside,
  mutes and disposes recorded buffers. No requests before the sound button;
  only the four local assets requested.
  This is a deterministic audio path fixture, not a full-map hardware listening
  session or a claim of automatic per-car recorded engine banks.

## Loaded-engine family textures

The existing idle sample remains unchanged. Four further **real CC0 vehicle
field-recording crops**, checked 2027-01-02, support the live procedural RPM
engine under throttle. These are representative sound families rather than
brand-exact recordings of the fictional fleet. No music, speech sample,
network playback, or synthetic recording is represented as field audio.

| File | Original / author | CC0 source | Public high-quality preview | Crop |
|---|---|---|---|---|
| accel-saloon.mp3 | Car acceleration inside — billgrip; recorded within moving car | https://freesound.org/people/billgrip/sounds/490849/ | https://cdn.freesound.org/previews/490/490849_2147090-hq.mp3 | 7.20–10.70s, 0.20s seam |
| accel-sports.mp3 | Car Engine Contact Recording-Mini Cooper S 2019_Gunning_it — TheLittleCrow; contact mics on chassis and engine block | https://freesound.org/people/TheLittleCrow/sounds/669622/ | https://cdn.freesound.org/previews/669/669622_5672786-hq.mp3 | 11.65–13.45s, 0.16s seam |
| accel-bakkie.mp3 | Diesel engine idle and gas — Iridiuss; Mercedes diesel representative | https://freesound.org/people/Iridiuss/sounds/399773/ | https://cdn.freesound.org/previews/399/399773_1871523-hq.mp3 | 5.95–7.10s, 0.14s seam |
| accel-van.mp3 | Motor Loop 2 — soundjoao; diesel van recorded on Zoom H2 | https://freesound.org/people/soundjoao/sounds/325810/ | https://cdn.freesound.org/previews/325/325810_5606411-hq.mp3 | 0.10–3.45s, 0.181s seam |

Edits: mono 44.1 kHz, 35 or 45 Hz high-pass, DC removal, RMS normalization
with soft saturation below 0.87, equal-cosine seam crossfade, 96 kbps MP3.
Crops are small sustained textures, not replayed whole acceleration/gear
events. The procedural firing engine retains continuous live gear/RPM
response. Accelerator input controls the record layer (not just longitudinal
acceleration), so high-speed throttle does not become silent. Class-specific
pitch, cylinder count, and real recording vary; the van source is a steady
motor loop and not an actual Quantum taxi recording. All four samples total
approximately 113 KB and are included in the existing local publish asset
manifest. The existing four ambience samples are unchanged.

### Integrity (SHA-256)
bd104f903a4afc98cea4a3b1646b61dceb0a05425b6b73c58c706cfc2390ec25  accel-saloon.mp3
7357e2dfa48bbf0f39ce97bb032b9fff663937c03770d049364d355a33877d71  accel-sports.mp3
7b99690afc7bd1dc6ddf3e691d853a17a0f28c92fd2ce2a874238eba8960c49a  accel-bakkie.mp3
cfc189c3cd9bf8a6183ccbf37d9503648066670575981ff038ee7f47d75dbd48  accel-van.mp3

Native Chromium proof: `tools/mzanzi-engine-acceleration-browser.mjs` uses
the real kinematic Car and CityAudio graph on a controlled flat road. Sedan,
sports, double-cab and taxi decode their four different loops only on
acceleration. Decoded RMS approximately 0.20–0.21, peak below 0.79, seam jump
below 0.04. Loaded graph RMS 0.13–0.24, peak below 0.48; high-speed throttle
stays audible at measured acceleration 0.66–1.48 m/s². Radio priority cuts the
recording gains by the existing 0.34 multiplier; coast, ignition-off, mute,
class-switch and disposal pass. This is a controlled audio fixture, not a
claim of subjective listening quality or recordings of each actual model.
