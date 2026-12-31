# The Halls

The internet as a place: whole buildings for the things people do on it. Everything in them is real and has a source, and everything that changes, changes by the clock, so everybody sees the same thing without the server being told.

![The Terminal](hall-terminal.jpg)

![Two people watching the same film](hall-pictures.jpg)

You arrive in **the Terminal**. Every gate is a door you walk through.

| Hall | What is real | The one impossible thing |
| --- | --- | --- |
| The Terminal | each window is a different city with its own time and weather now (Open-Meteo); the panels between gates are the Wikipedia pages people are reading today, each a way in | every window faces a different part of the world |
| The Stacks | 67 whole books from Wikisource, one open on the stand in every room; the page you got to is remembered on your computer | the rooms do not end (48 each way) |
| Picture House | 74 public-domain films from Wikimedia Commons on four screens. A programme worked out from the clock, so a row of people watch the same frame. Any film can be put on in a private screening, which is an address you can give away | it is always just before the film |
| The Museum | works from the Met's open collection at their true size, rehung every day; look closely, keep the ones you like | the last room opens onto the first |
| The Pool | nothing: it is the quiet one. Eight tiles ring when anybody stands on them, so a few people can play a tune | it is always afternoon outside and always night in the water |
| Observatory | the Earth turning, with day and night where they are now, every earthquake over 2.5 since yesterday (USGS), and the space station (wheretheiss.at) | it is the real Earth, in a room on it |
| Homepage Lane | every house is something people are talking about on Hacker News now. Knock to read the talk | the lane does not get further away, it gets smaller |
| The Quiz | a question every 26 seconds, for everybody at once. Most are made from the films, books and art in the other halls. Wrong floors open | it was already going when you came |
| Listening Station | twelve rooms, each on the air in a different country (Radio Browser) | every window looks out of the city its radio is in |

**V** changes how any place is drawn: as it was made, cel shading, realistic, an engraving, newsprint, two kinds of pixels, a handheld, the structure. It stays as you left it.

## How they are built

- `hallmap.js` the plans: anchors, doors, seats, addresses. No drawing, so the server and the tests can read it.
- `hall.js` the builder every hall shares: solid walls, lamps, lettering, windows with their own sky, trees, prompts, panels.
- `hall-*.js` one building each, fetched when somebody goes there.
- `live.js` where the real things come from: films, the programme, books, weather, clocks.
- `assets/neural/films.json`, `books.json`, `art.json` the lists, with the date they were checked. The films, texts and pictures themselves stay with whoever keeps them and are fetched when they are needed.

A new hall is a manifest in `hallmap.js`, a class in `hall-<id>.js`, a line in `HALL` in `realms.js` and a gate in `GATES`. The Quiz's questions are in `quizbook.js`. The tests refuse a gate that goes nowhere and a hall with no way back.

## When something does not arrive

A dark screen says that the film list did not come. A film that fails is tried again. An empty museum says so. Weather falls back to a clear sky at the right hour. Wikisource asks people not to hurry, so a book is fetched a chapter at a time.

## Checked

`node --test tools/neural-net-halls-test.mjs` (no browser) and `node tools/neural-net-halls-play.mjs` (a real browser, two people, needs a connection). They passed in Chrome on a Mac on 2026-12-31. The older city play-through passed everything but its gliding check, which measures a distance that varies from run to run and gives the same numbers without these changes. They have not been run in Safari, Firefox or on Windows.

## Not true yet

- Films play from the 480p copies unless "Sharper picture" is on.
- Nobody has watched a whole film through, and more than two people in one auditorium has not been tried.
- What you choose on a radio is only what you hear. The person next to you may have chosen something else.
- The Quiz keeps your best run on your own computer. There is no shared table of winners.
- The programme does not know about daylight, holidays or what people want. It repeats.
- Only films that are in the public domain are here. Current films and television channels need rights we do not have.
