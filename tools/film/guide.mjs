/* The whole film format on one page, made from the same tables the compiler uses, so it cannot go out of date. */
import {GROUPS, PLACES, MATERIALS, TIMES, WEATHER, LOOKS, SIZES, QUALITY, FRAMES, MOVES, GROUNDS} from '../../src/film/film.js';
const say = (o, f = (k, v) => `${k}: ${v.about}`) => Object.entries(o).map(([k, v]) => '  ' + f(k, v)).join('\n'), spec = s => typeof s[0] === 'number' ? `${s[1]} to ${s[2]}, usually ${s[0]}` : typeof s[0] === 'boolean' ? `${s[0] ? 'true' : 'false'}` : s.length > 1 ? s.slice(0, 14).join(' | ') : `"${s[0]}"`;
export const filmGuide = () => `n0 film: one JSON file becomes a detailed 3D scene, pictures of it, and a movie. No modeling needed; everything below is ready to place.

START WITH A PLACE, then add what your story needs:
{"name":"Rain chase","place":{"is":"street"},"time":"night","weather":"rain","look":"blockbuster","size":"2.39:1",
 "things":[{"id":"hero","kit":"car","model":"sports","color":"#b3121d","at":[1.8,30],"turn":180,"move":{"to":[1.8,-40],"speed":14}},
           {"id":"witness","kit":"person","pose":"phone","at":[6,4],"turn":-90}],
 "shots":[{"name":"opening","frame":"establishing","move":"crane down","seconds":4},
          {"name":"car","on":"hero","frame":"full","from":25,"move":"follow","seconds":3},
          {"name":"face","on":"witness","frame":"close","fstop":2,"move":"push","seconds":3}]}

COMMANDS
  n0 film new street --out scene.json         a place with its shots, ready to edit
  n0 film check scene.json                    mistakes in plain words, sizes, names you can point a camera at (no rendering)
  n0 film render scene.json --draft           one sheet with every shot, quick. Look at it, fix, repeat
  n0 film render scene.json --shot car --quality high --out car.png
  n0 film render scene.json --out film.mp4    all shots cut together, with motion blur
  n0 film export scene.json --out scene.glb   the scene as a model with cameras, for any 3D program; --compact and --size 256 make it smaller
  n0 film list [materials|places|kit|car|...] everything there is, and the settings of one piece

RULES
  Metres. Y is up. The ground is y 0 or the land's own height. "at":[x,z] stands a thing on the land; "at":[x,y,z] lifts it y above the land.
  "turn" is degrees; 0 faces +z (towards the default camera), 90 faces +x. A list is [x,y,z].
  Things may have: id, at, turn, scale, seed (another variation), color, material, materials {"old":"new"}, and one of
    row {count,gap,along,jitter}  grid {count:[4,4],gap:[3,3],jitter,clear}  ring {count,radius,face}  scatter {count,radius|area,scale,clear,cluster,slope,above,below}
  Copies are nearly free: a forest of 20000 trees costs little more than one tree.
  Moving: move {to|path,speed,delay,loop,ease}, spin degrees per second, bob {by,every}. Wheels roll by themselves.
  Things that are not in the kit: {"model":"torus(1,0.3) | rot(x=90)"} (n0 model), {"glb":"file.glb","size":2}, {"text":"HELLO","height":1.2,"depth":0.3}, {"shape":"box","size":[1,2,1],"material":"oak"}
  Pictures: "pictures":{"poster":"art.png","wall":{"sketch":"flow"},"sign":{"text":"OPEN"}} then "material":{"color":"#fff","map":"poster"} (add "glowmap" and "glow":"#fff" for a screen).

IMPOSSIBLE LIGHT
  "shadow" or "mirror" on a thing: its shadow or its reflection is something else. {"kit":"car","shadow":"statue","mirror":{"shape":"torus"}}. A name, a whole thing with turn, scale and at, or false for none.
  It stands on the same spot and is as large as the body unless it has a scale. The look of a shadow shows best with a low sun (time "golden hour").
  "light":{"print":0.08}    sunlight lands as print dots this many metres apart
  "light":{"late":0.5}      mirrors show things half a second ago.   "early":0.5  shadows move half a second before their bodies
  "clock":{"by":"rows","seconds":2}    every row of the picture looks at another moment, so moving and spinning things bend.
    by: rows, columns, rings, around, picture (with "picture":"name": dark is earlier, bright is later).   turns: waves instead of one sweep.   phase
  Clock, late and early need something that moves: move, spin or bob.

SHOTS (each is a cut in the movie)
  on: a thing's id, or id.mark, or [x,y,z]. Leave out to see everything.   frame: ${Object.keys(FRAMES).join(', ')}
  from: degrees around the subject, 0 is its front.   height: of the camera.   lens: 14 wide, 35 natural, 85 portrait.   fstop: 1.4 blurs the background, leave out for all sharp
  move: ${MOVES.join(', ')}   amount: 1 is normal
  Or place the camera yourself: at:[x,y,z], look:[x,y,z] or a thing. path:[[x,y,z],...] flies through points.
  seconds, fade, shake, roll, focus (a thing or metres), exposure (stops), grade (a look for this shot)

FILM SETTINGS
  size: ${Object.keys(SIZES).join(', ')} or [w,h].   quality: ${Object.keys(QUALITY).join(', ')}.   fps, bars (true for black bars), seed, exposure
  time: ${Object.keys(TIMES).join(', ')}, or an hour 0 to 24.   weather: ${Object.keys(WEATHER).join(', ')}
  ground: a name or {shape,material,height,size}. Shapes: ${Object.keys(GROUNDS).join(', ')}.   water: a height in metres.   lamps: [{at,color,power,aim,cone}]
  look:
${say(LOOKS)}

PLACES (use {"is":"street", ...settings})
${say(PLACES, (k, v) => `${k}: ${v.about}${Object.keys(v.params).length ? '  Settings: ' + Object.keys(v.params).join(', ') : ''}`)}

KIT ("kit":"name"; see n0 film list name for its settings)
${Object.entries(GROUPS).map(([g, o]) => `  ${g}: ${Object.keys(o).join(', ')}`).join('\n')}

MATERIALS ("name", "name #hexcolour", or {"from":"name","color":"#...","rough":0.2,"wear":0.5})
  ${Object.keys(MATERIALS).join(', ')}

MAKING IT LOOK REAL
  1. Something near, something in the middle, something far. Put a branch, a car or a person near the lens.
  2. Low sun or lamps beat noon: golden hour, dusk, night in the rain. Put the light behind or beside the subject.
  3. Vary: use scatter and different seeds, turn cars and people a little, never line things up perfectly.
  4. Long lens and fstop 2 for faces and details; 20 to 28 for places. Keep moves slow and short: 3 to 5 seconds.
  5. Render --draft, look at every shot, then change one thing at a time.
`;
export function filmList(q) {
  const all = Object.assign({}, ...Object.values(GROUPS)), key = (q || '').toLowerCase(); if (all[key]) { const k = all[key]; return `${key}: ${k.about}\n${Object.entries(k.params || {}).map(([n, s]) => `  ${n}: ${spec(s)}`).join('\n') || '  no settings'}`; } if (PLACES[key]) { const p = PLACES[key]; return `${key}: ${p.about}\n${Object.entries(p.params).map(([n, s]) => `  ${n}: ${spec(s)}`).join('\n')}`; }
  if (key === 'materials') return Object.entries(MATERIALS).map(([k, m]) => `${k}${m.color ? ' ' + m.color : ''}`).join('\n'); if (key === 'places') return say(PLACES).replace(/^ {2}/gm, ''); if (key === 'looks') return say(LOOKS).replace(/^ {2}/gm, '');
  const rows = Object.entries(GROUPS).flatMap(([g, o]) => Object.entries(o).filter(([k, v]) => !key || key === 'kit' || `${k} ${g} ${v.about}`.toLowerCase().includes(key)).map(([k, v]) => `${k.padEnd(14)} ${v.about}`)).concat(Object.entries(PLACES).filter(([k, v]) => key && key !== 'kit' && `${k} ${v.about}`.toLowerCase().includes(key)).map(([k, v]) => `${k.padEnd(14)} place: ${v.about}`), key && key !== 'kit' ? Object.keys(MATERIALS).filter(k => k.includes(key)).map(k => `${k.padEnd(14)} material`) : []); return rows.join('\n') || `Nothing matches "${q}". Try: n0 film list`;
}
