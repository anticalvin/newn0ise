# Looks

Open **Sky and sea** in a level and tap a look. It sets the time, clouds, haze, rain and colour together, as one undo step: Clear day, Golden hour, Misty dawn, Overcast, Rainy evening, Moonlight, Horror, Black and white, Dream, Desert heat, Cold north, Old film.

A look is a starting point. The sliders under it change one thing at a time: haze, rain, brightness, warmth, tint, colour, contrast, edges. Double-click a slider to reset it.

**Time passes while playing** is on by default: a full day takes 8 minutes. Horror and Black and white turn it off, so the mood holds.

In a story, **Change the look** moves to another look over as many seconds as you choose. Start it from a zone to give one part of a level its own mood. Stop puts the level back as it was.

## For code

`{"cmd": "environment.look", "look": "horror"}`, or `environment.set` with any of `haze rain bright warmth tint colour contrast edges clock`. The story step is `{"look": "horror", "over": 4}`.

The numbers live in `env.p` with the rest of the environment, so saving, undo and export need nothing extra. Older levels have none of them and look as they did. `looks.js` holds the data and maths, `lookui.js` the panel. The colour is applied in the existing grading pass in `post.js`.
