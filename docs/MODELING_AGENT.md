# Modeling for agents: the short guide

Write a script, build it, look at it, fix what it tells you. No browser, no GPU, no human UI needed. Same language everywhere (reference: [MODELING.md](MODELING.md), gallery: [model-gallery/index.html](model-gallery/index.html)).

## The loop (do this)

```
node tools/model.mjs part.pipe --render part.png --svg part.svg --out part.glb --report
```
1. Build. Exit 0 = clean, 1 = script error, 2 = findings with `--strict`.
2. Read the errors: each has `line:col`, the source line with a caret, `expected`, and often `fix: replace "bx" with "box"`. Apply the fix, rebuild.
3. Open `part.png` (front | side / top | iso, one scale for all four) and `part.svg` (dimensioned outlines). Check proportions against what you meant.
4. Read the findings (THIN_WALL, FLOATING, INTERSECTING, ...). Each carries a `fix:` line. Repeat until clean.

From code: `import { check, model } from './src/model/agent.js'`; `check(script)` returns `{ ok, clean, errors, findings, summary, report, sheet:{png}, svg }` (everything in one call); `model(script)` returns `{ ok, meshes:[{name, positions, indices, bbox}], materials, report, errors }`. In a page console: `N0Model.check(...)`, `N0Model.place(script, {name})`. In Core: `n0.exec({cmd:'modelscript.build', id, script, place:[x,z]})`. Deterministic: same script, same bytes.

## Cheat sheet (token-cheap)

```
# units: metres, Y up. one statement per line; a line starting with | continues the line above
name = expr                       # named solids that nothing else uses become parts; _name hides
box(w,h,d) cyl(r,h) cone(r,h) sphere(r) torus(R,r) plane(w,d)
rect circle ngon star rrect gear poly(points)      # 2D profiles
profile | extrude(h)   loft(h, p1, p2)   revolve([[r,y],...])   circle(r) | sweep(path(p1,p2,..., bend=0.2))
a | cut(b)  cut(tool, at=[(x,z),...])  union(a,b)  intersect(a,b)  join(a,b)  # join = one part, overlap allowed
a | bevel(0.02, top_rim)  shell(0.05, open=top)  solidify(0.05)  mirror("x")  pattern_linear(n,(dx,dy,dz))  pattern_radial(n)
a | move(x,y,z) rot(x,y,z) scale(s) center() ground()  on(base, top|bottom|left|right|front|back, dx,dy,dz)  align("y","min",0)
selectors: top bottom sides front back left right up down all | sharp vertical horizontal top_rim bottom_rim rim   (join with +)
shape | mat("name","#rrggbb",metallic,roughness)   # paints a shape
m = material("name","#rrggbb",metallic,roughness)   # a reusable material, used as shape | paint(top, m)
```

## Ten rules

1. Name every part; let names carry meaning (`leg_fl`, `door_slab`).
2. Put parameters in the first lines (`w = 1.2`) and derive the rest from them.
3. Build one thing at a time and check it; do not write 80 lines before the first build.
4. Place with `on(...)`, `align(...)` and selectors, never by guessing coordinates when you can avoid it.
5. Cut tools must be longer than what they cut (`cyl(0.2, 2)` through a 0.4 plate).
6. Use `join(...)` for assemblies where overlap is intended (a wheel and its hub). Parts that merely touch are fine; parts that overlap by accident are a bug.
7. Bevel last, after cuts. `bevel(size, edges)`: size must be smaller than the faces next to the edge.
8. Use `at=[...]` to cut many holes in one batch instead of chaining cuts.
9. Keep round shapes at 24 to 48 segments; more rarely helps and slows booleans.
10. Read the Checks lines. Walls under 1 mm, floating parts and accidental overlaps are the usual problems.

## Common mistakes

| You wrote | Problem | Do this |
| --- | --- | --- |
| `cut(box(1,1,1))` flush with a face | The tool shares a face; strict mode refuses or nudges | Make the tool bigger than the part on that side |
| `a + b` | No operators on shapes | `union(a, b)` or `join(a, b)` |
| `box(1,1,1) \| box(2,2,2)` | A pipe feeds the left shape into the next call | Name each: `a = box(...)`, `b = box(...)` |
| `cut(...)` on a `plane` | Planes are open surfaces | `solidify(0.05)` first |
| Tool placed at z=0 but the part is at z=-2 | `cut` uses world coordinates after `on(...)` | Move the tool to where the part really is |
| `bevel(0.5, rim)` on a thin plate | Larger than the neighbouring face | Smaller size, or pick edges |
| Hundreds of tiny pieces | Slow and noisy | Use `pattern_linear`, `pattern_radial` or one cutter with `at=` |
| Angle arguments in radians | Trig and `rot` use degrees | `sin(90)` is 1 |

## Reusable parts

`node tools/model.mjs --parts` lists 23 ready scripts: ten worked examples, ten small parts (stairs, bolt, grille, railing, window frame, pipe run, crate, wall panel, cable, gear train) and three scenes (car, pistol, furnished room). `--part stairs` prints one. Copy, edit the parameters in the first lines, rename, build. Compose by pasting several into one script and moving them with `move`/`on`; give each a distinct name.

## Limits (be honest in your plan)

No `text3d`, no subdivision surfaces, no noise displacement, no UV unwrap or procedural wear textures, no automatic LODs or collision shapes (Core uses the mesh or box collider you pick in `modelscript.build`), no user-defined functions or constraint solver yet. Booleans are strict: if a cut cannot be made cleanly you get an error instead of a damaged mesh.
