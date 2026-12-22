# Blackwater · The Quay Job

Open Core on desktop, unlock **Development** and choose **Blackwater**. **Edit Blackwater** opens the same level in the editor. It is a Blank level: 350 plain entities, no streamed world.

## The job

You start on Quay Street beside an orange car. Your phone rings (O answers it) and Mara explains the job.

1. Drive or walk to Kloof Gold at the top of the street. F gets in and out of the car.
2. Look through the window, then choose:
   - **Quietly.** Hold E at the alarm box in the alley on the right. That also opens the back door. A guard who hasn't seen you goes down in one hit from behind. Take the case key from the back office and open the case.
   - **Loudly.** Walk in the front, fight both guards and smash the case. The alarm brings two patrol cars.
3. Get back to the car. If a patrol is after you, stay out of its sight until the bar empties. Stopping beside one for five seconds ends the run.
4. Drive to Boathouse 07 at the end of Dock Road and hand Mara the diamond.

Four extra stones in the shop pay more. The card at the end shows pay, time, hits taken and a rank. **Try again** restarts from the shop, or from the car once you have the diamond. The best score is kept in this browser.

Guards only mind you once you are on the premises. They see about 12 m ahead of them and hear running and gunfire.

## Changing it

The level is generated: edit `tools/blackwater-level.mjs`, then run

    node tools/blackwater-level.mjs
    node tools/projects-index.mjs
    node tools/build.mjs

You can also edit it in Core and export it. The mission (`src/core/quayjob.js`) finds its parts by tag: `quay-job`, `security`, `marksman`, `fixer`, `getaway`, `patrol`, `diamond`, `refuge`, `alarm-box`, `back-door`, `case-key`, `front` and any number of `loot`. If one is missing, Play says which.

The guards' rounds and the streets the patrols know are written in `src/core/quayjob.js` for this layout. The patrols, guards and score belong to this mission. They are not a citywide police system.

Check it with `node tools/core-smoke.mjs blackwater:`.
