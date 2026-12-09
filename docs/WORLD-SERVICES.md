# World services: ownership, garage, phone, radio

Third slice of the Living World work, on the existing Cape Town block (First Light). Same rules as [ENCOUNTERS.md](ENCOUNTERS.md) and [LIVING.md](LIVING.md): pure kernels in `src/core`, First Light supplies data and a host, editor and agent run the same commands, authored data is separate from saved progress, ids are stable and never reused.

| Kernel | Authored (DefSet) | Saved with the game |
|---|---|---|
| `src/core/ownership.js` Garage | `carpart` (paint / wheels / interior options), `garageplace` (where the garage and bay are) | owned instances (`own.N`), their look, repairs, recoveries, log |
| `src/core/handset.js` Handset | `message` rules | inbox, read flags, which causes already fired, pending |
| `src/core/station.js` Radio + Mixer | `station`, `cue` (mission score), `mix` | tuned station, power |

(`src/core/phone.js` is the Core smartphone for other templates, a different device. First Light's is the Handset.)

## Ownership and the garage

* The player owns the Vela at the start as instance `own.1`. An instance id is stable: it is never reused after a release, and it survives save and reopen. `garage.claim {scene}` takes ownership of a scene vehicle once; asking again returns the same instance.
* **Customise** (`garage.customize {id, change:{paint,wheels,interior}, preview?}`): works only when you and the car are at the garage; the reason is stated when not. Parts are validated against the catalogue (a wheel part is not paint). `preview` changes nothing. `garage.revert` goes one step back.
* **Repair** (`garage.repair`): at the garage, only when there is damage. **Recover** (`garage.recover`): brings the car to the garage bay from anywhere; refuses while you are driving it or when another vehicle sits in the bay; idempotent.
* In game: **F at the repair bay** (west house, by the garage) opens the garage panel; the phone's Vehicles tab runs the same commands.
* What shows: paint colour, rim colour and size, and seat/dash colour on the 3D car (`visuals.js`). The interior is simple seat and dash blocks seen through the glass, not a modelled cabin.

## Phone (Handset)

`I` or the Phone button. Three views over state other systems own: **Messages**, **Fitness** (activity summary and history from the Activity Kit), **Vehicles** (the garage). Message rules fire on an encounter outcome, rain starting, an activity result, a customised or recovered car, after a delay, **once per cause** (a rain start, a run id, an outcome), so reload or replay cannot resend. Shipped: Tide Market thanks you (courier redirected), Courier dispatch (courier lost), rain delays deliveries, workout result, new paint.

## Stations, radio, mix, score

* **One clock**: what plays is a pure function of the station and the session clock (`noteAt`, `stepAt`). The car radio, a placed speaker, the offline exporter and the tests call the same function, so they agree.
* A station with a `source` is a **speaker in the world** heard by distance (the Tide Market speaker carries 16 m); one without is a **car radio station** (Breakwater FM, Harbour Night) tuned with R (power) and B (next).
* **Mission score**: a `cue` maps a mission step to a station and overrides the tuning while the step applies (the delivery run, arrival).
* **Buses and ducking**: music, voice, sfx. While anyone speaks (an encounter conversation, a person's line, a phone message, the DJ) the music ducks by the authored amount and recovers smoothly (attack, release).
* **Export**: Pause menu > Stations and world > **Export pack** (JSON: stations, cues, mix) or **Export WAV** for one station. `station.pack.import` restores a pack; `station.render {id, seconds}` renders offline (deterministic).
* Designer: add a station or a speaker (`Add speaker here` uses your position), edit tempo, scale, sound, melody and bass steps, DJ lines, cues, mix, message rules and car parts, listen to a station, with the same commands for an agent.

## Run the checks

```bash
node --test tools/world-test.mjs        # 14 headless tests
node tools/core-smoke.mjs worldsvc:     # browser: F at the bay, I for the phone, the editor, reopen
npm run test:worldsvc                    # both
```

## Honest limits

* The garage's interior customisation is a colour on seat/dash blocks. Nothing is bought: there is no economy, so options are free.
* Radio is synthesised notes (tone sequences), not recorded music; the DJ is text lines (shown, ducking the music), not voice audio.
* Procedural audio could not be heard in the automated tests; they assert the notes, gains and ducking the audio layer would play.
* One garage and one bay; a second garage is more `garageplace` data plus a host change.
* Not in this PR: a recovery delay or cost, damage-state recovery (overturned car), per-car radio presets.
