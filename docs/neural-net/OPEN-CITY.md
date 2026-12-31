# The Open City

You arrive in a town on a bay. Every building in it is a page on Wikipedia that a lot of people opened on the latest day Wikimedia has counted, and you can walk into all of them. `CH 00`, or dial `city`. Files: `citybowl.js` (the ground), `citybuild.js` (the town), `matter.js` (its materials and sky), `folio.js` (the inside of a page), `web.js` (where it all comes from), `lookup.js` (search).

## What stands for what

| In the town | What it is |
| --- | --- |
| A building | one page. The most read stand nearest the water. What the page is about decides the building: a person has a house, a place has a hall, a film has a theatre |
| Somebody walking with a lit page | a number of readers, said when you arrive. They are drawn, not people: nobody is presented as a player who is not one |
| A sheet of paper in the air | one change somebody made to a page in the last few minutes. Press E near one to walk into that page |
| The ribbon on the tower | the same changes, as they arrive. Each also sounds one note: long additions are low, small corrections are high |
| The pictures on the walls | from the page itself, on Wikimedia Commons, with the maker and licence beside them |
| The hour | a day lasts 24 minutes and is the same for everybody |

## Getting about

Space off any edge, held, glides: look down for speed, up to climb. The open middle of the tower is a column of rising air. `/` or Look up finds any page. A looked-up page takes over one of the least read buildings, so there is a door to come back out of.

## Inside a page

Each section is a room, up to six. The words are on the left, the pictures on the right, and the side doors are links in that section, open on the page they lead to. A red thread shows where you have walked. The door behind you always goes back the way you came. Two people in the same page are in the same rooms.

## The older places

Seven of them were rebuilt around what was already there, so every address, seat, parcel and door is where it was. `rework.js`.

| Place | What it is now |
| --- | --- |
| Night Market | a covered street with an iron roof. The cloths overhead are today's most read pages |
| Television District | a round square with a wall of forty channels, each one a page you can step into |
| The Mainframe | a round reading room. Real changes fall through the eye of the dome and are written up on the boards; press E at one to go to that page |
| The Flooded City | a drowned nave along the pier |
| Bay Line | a departures board of where people are going today; E takes the next train there. Another train goes to the Open City |
| Afterimage Cinema | the programme is the pictures from today's pages, with their makers named, until you come close enough to see into the film |
| Rooftops | chimneys, glasshouses, washing, and the Open City's tower on the horizon |

A signpost at the near end of Sulphur Street leads back to the city.

![The Mainframe](mainframe.jpg)

![The Bay Line](bay-line.jpg)

## State of it

| | |
| --- | --- |
| Working | the town from live figures, 182 plots, walk-in pages of six building types, link doors, gliding, live changes, look-up, shared presence, a saved day when the line is down |
| Approximated | page text is cut to what fits a wall, with the whole page one press away; the people walking are a proportion, not positions; a page's kind is guessed from its short description |
| Planned | other languages, leaving notes on a page's wall |

## Where your requests go

Opening the town, a page or a search asks Wikipedia and Wikimedia from your own browser, as visiting them would. Nothing about you or your n0ise account is added to those requests. The shared line hides which page somebody is reading from everybody who is not in it.

Text is from Wikipedia under CC BY-SA 4.0, and each wall and picture says so. The saved day in `assets/neural/web-day.json` is under the same licence. Tests: `node --test tools/neural-net-city-test.mjs`, `node tools/neural-net-city-play.mjs`.
