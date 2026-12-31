# MZANZI — directed story & safehouse arrival

Design brief, 2026-12-31. Source baseline: main `e7079a8` (PR #733). This is a production direction and acceptance checklist, not a claimed inventory of shipped missions.

## Film grammar, not borrowed scenes

- [Robert Richardson, ASC, on collaborating with Quentin Tarantino](https://theasc.com/article/django-unchained-richardson-tarantino/): deliberate actor blocking and motivated camera movement. The article documents an interior tracking scene that ends on a wide composition; use that principle for spatial clarity, not the film's staging or dialogue.
- [Dante Spinotti on Michael Mann's Heat](https://theasc.com/article/hot-set-shooting-heat/): the image combines lens, camera movement, production design, props and lighting; the terrace's city panorama and profile compositions are useful references for MZANZI's high-rise views. Give the existing city depth and meaning rather than globally brightening it.
- [Akin Omotoso on Vaya](https://demandafrica.com/entertainment/movies/exclusive-interview-akin-omotoso-director-of-vaya/) and [Berlinale programme](https://www.berlinale.de/en/2017/programme/201710545.html): individual expectations, small human encounters and the real city shape a narrative. Build original people with distinct motivations, humor, work and dignity; don't reduce regions to violence or landmarks.
- [Gavin Hood, Tsotsi production material](https://www.tsotsimovie.com/): location and actor involvement matter as much as camera movement. Let dialogue and observable behavior carry the story.

## Five original story concepts

1. **East of the Rain / Sienna:** Goudrif Court in Johannesburg. Exterior approach, reception with Bongani, a real lift to floor five, quiet first moments in the flat. Establish place with a wide shot, follow with a deliberate shoulder composition at reception and return control for the lift. The city view is the emotional closing beat. Honor existing access, no mandatory reward or lockout.
2. **Salt on the Rail / Jules:** a distinct welcome at Salt Air Court, Durban. Auntie Rookaya, floor seven, home and coastal setting. Warm local dialogue and a calm opening; no reference to Sienna or her story.
3. **A Car with a Past / Sienna:** extend Bra Vusi's Newtown car introduction. A close detail of the car's worn trim, a two-shot about what the car means, actual vehicle controls and a playable drive through existing roads. The return conversation should change based on completing the trip, not a forced camera montage.
4. **Still Warm / Jules:** extend the Quarter Mutton delivery framework. Ordered real stops, conversations with different people, a genuine final handover. Each stage must connect to an actual entrance and gameplay event, rather than a marker floating over geometry.
5. **The First Flower / optional:** Oom Dawid's existing story as a quiet journey, talk, travel, flower seller, viewpoint; emphasize ordinary details and a distinct optional ending. Keep protagonist choices independent.

## Runtime contract

`homeplan.js` and `homes.js` define the physical reference, lobby, caretaker, lift and flats. `talkcam.js` has exterior shoulder/portrait/two-shot framing but historically excludes interiors. `src/core/stage.js` distinguishes core sequences from the streamed open world; do not claim generic sequence support until verified.

Each directed beat needs a stable ID, real trigger, authored text, subject and world anchor, legal camera path or ordinary gameplay fallback, skip path, focus/input restoration, persisted phase and no duplicate completion. No forced cutscene in Roam or Online. No invented playable door, trip, activity or venue. Respect existing saved story missions and physical world interactions. Use captions and keep accessibility modes. Keep cinematic shots optional; a blocked camera should leave gameplay fully usable.

Core follow-through: extract this validated flow into a reusable event/camera/behavior contract in Blank, with editable actor, location, anchor, timing, dialogue, shot choice, fallback, objective, transition and stop. Save/reopen, actual play, portable export, reliable camera release and observable mission state are the acceptance gates; a timeline facade alone doesn't count.
