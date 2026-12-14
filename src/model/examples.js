// Ten worked examples for the modeling kit. Each one is a complete script that evaluates cleanly (tools/model-test.mjs checks that).
// Y is up. Everything is in metres unless the script says units("mm").
export const EXAMPLES = [
  { id: 'flange', title: 'Flange', about: 'A plate with a centre bore and four bolt holes, edges eased.', script:
`# A round-cornered plate with a centre bore and four bolt holes.
steel = material("brushed_steel", "#8da6c4", metallic=0.9, roughness=0.3)

flange = box(4, 0.4, 2)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4, -0.5), (-1.4, 0.5), (1.4, -0.5), (1.4, 0.5)])
  | bevel(0.03, top_rim)
  | mat(steel)
` },
  { id: 'bracket', title: 'Bracket', about: 'An L bracket with mounting holes on both legs.', script:
`# An L bracket: a foot and an upright sharing one back edge.
foot    = box(2, 0.2, 1.2) | ground()
upright = box(2, 1.4, 0.2) | ground() | align("z", "min", -0.6)

bracket = union(foot, upright)
  | drill(0.12, at=[(-0.6, 0.2), (0.6, 0.2)])
  | cut(cyl(0.12, 1) | rot(90, 0, 0), at=[(-0.5, 0.9, -0.5), (0.5, 0.9, -0.5)])
  | bevel(0.04, vertical)
  | mat("zinc", "#b7bcc2", metallic=0.8, roughness=0.4)
` },
  { id: 'table', title: 'Table', about: 'A wooden table: a top and four legs, each its own part.', script:
`# A table. Legs rest under the top with on(top, bottom).
oak = material("oak", "#a67c52", roughness=0.7)

top = box(1.6, 0.05, 0.9) | bevel(0.01, top_rim) | mat(oak) | move(0, 0.72, 0)
leg = box(0.07, 0.72, 0.07) | on(top, bottom) | mat(oak)

leg_a = leg | move(-0.72, 0, -0.38)
leg_b = leg | move( 0.72, 0, -0.38)
leg_c = leg | move(-0.72, 0,  0.38)
leg_d = leg | move( 0.72, 0,  0.38)
` },
  { id: 'lamp', title: 'Pendant lamp', about: 'A hanging lamp: a hollow shade, a bulb inside, a cord and a ceiling rose.', script:
`# A pendant lamp. The shade is a frustum with a smaller frustum cut out of it.
linen = material("linen", "#efe6d3", roughness=0.9)
black = material("black_metal", "#1c1c1e", metallic=1, roughness=0.35)

shade = cyl(0.17, 0.22, 48, r2=0.045)
  | cut(cyl(0.16, 0.21, 48, r2=0.036) | move(0, -0.006, 0))
  | mat(linen)
bulb = sphere(0.04, 24) | mat("bulb", "#fff1c9", emit=1.5) | align("y", "max", 0.099)
cord = cyl(0.004, 0.8, 12) | on(shade) | mat(black)
rose = cyl(0.045, 0.02, 32) | on(cord) | mat(black)
` },
  { id: 'crate', title: 'Crate', about: 'A slatted shipping crate: corner posts and boards, joined into one part.', script:
`# A slatted crate. join() keeps the boards as they are, no merging needed.
pine = material("pine", "#b98b55", roughness=0.85)

post = box(0.07, 0.6, 0.07) | move(0.365, 0.3, 0.365) | mat(pine)
posts = pattern_radial(post, 4, "y")

board_x = box(0.8, 0.1, 0.03) | mat(pine)
front = pattern_linear(board_x | move(0, 0.1, 0.4), 4, [0, 0.14, 0])
back  = mirror(front, "z", keep=false)
board_z = box(0.03, 0.1, 0.8) | mat(pine)
right = pattern_linear(board_z | move(0.4, 0.1, 0), 4, [0, 0.14, 0])
left  = mirror(right, "x", keep=false)

crate = join(posts, front, back, left, right)
` },
  { id: 'door', title: 'Door', about: 'A panel door in a frame, with a knob.', script:
`# A panel door in its frame. Panels are recessed from both faces.
wood  = material("door_wood", "#6b4a2f", roughness=0.6)
brass = material("brass", "#c9a24b", metallic=1, roughness=0.3)

slab = box(0.9, 2.0, 0.045) | ground() | mat(wood)
  | cut(box(0.58, 0.7, 0.04), at=[(0, 0.55, 0.0225), (0, 1.5, 0.0225), (0, 0.55, -0.0225), (0, 1.5, -0.0225)])
door = slab | bevel(0.004, vertical)

jamb  = box(0.06, 2.06, 0.12) | ground() | mat(wood)
head  = box(1.02, 0.06, 0.12) | on(slab) | mat(wood)
frame = join(jamb | move(-0.48, 0, 0), jamb | move(0.48, 0, 0), head)

knob = sphere(0.032, 16) | move(0.33, 1.0, 0.0545) | mat(brass)
` },
  { id: 'window', title: 'Window', about: 'A casement window: frame, glazing bars, glass and a sill.', script:
`# A window: frame with an opening, a cross of glazing bars, glass and a sill.
paint_white = material("white_paint", "#ece9e2", roughness=0.5)

frame = box(1.2, 1.4, 0.1) | cut(box(1.0, 1.2, 0.3)) | mat(paint_white)
bars  = join(box(1.0, 0.04, 0.05), box(0.04, 1.2, 0.05)) | mat(paint_white)
glass = box(1.0, 1.2, 0.012) | move(0, 0, 0.031) | mat("glass", "#bfe3ee", roughness=0.05, opacity=0.35)
sill  = box(1.4, 0.05, 0.2) | on(frame, bottom) | align("z", "min", 0) | mat(paint_white)
` },
  { id: 'pipe', title: 'Pipe', about: 'A hollow elbow pipe with a flange at each end.', script:
`# A hollow pipe: sweep an outer and an inner tube along a path, cut one from the other.
path_out = path([0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1], bend=0.35)
path_in  = path([0, -0.2, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1.2], bend=0.35)

tube = sweep(circle(0.1, 20), path_out)
  | cut(sweep(circle(0.08, 20), path_in))
  | mat("copper", "#b87333", metallic=1, roughness=0.35)

flange_a = cyl(0.2, 0.04, 32) | cut(cyl(0.08, 0.2, 20)) | move(0, -0.02, 0) | mat("copper")
flange_b = cyl(0.2, 0.04, 32) | cut(cyl(0.08, 0.2, 20)) | rot(90, 0, 0) | move(1, 1, 1.02) | mat("copper")
` },
  { id: 'gear', title: 'Gear', about: 'A spur gear with a bore and a keyway.', script:
`# A spur gear: tooth outline, extruded, bored, with a keyway.
gear = gear(20, 1, 0.18)
  | extrude(0.25)
  | cut(cyl(0.25, 1, 40))
  | cut(box(0.12, 1, 0.1) | move(0.28, 0, 0))
  | bevel(0.012, top_rim)
  | mat("steel", "#9aa7b4", metallic=1, roughness=0.35)
` },
  { id: 'building', title: 'Simple building', about: 'A small house: hollow walls, door and window openings, a gable roof, a chimney.', script:
`# A small house, 6 m by 4 m. Walls are hollow, openings are cut through them.
plaster = material("plaster", "#e8e2d6", roughness=0.9)
tile    = material("roof_tile", "#8a3f2f", roughness=0.8)

walls = box(6, 3, 4) | ground() | shell(0.2, open=bottom)
  | cut(box(1.0, 2.1, 0.8) | move(0, 1.05, 2))
  | cut(box(1.2, 1.0, 0.8), at=[(-1.9, 1.7, 2), (1.9, 1.7, 2)])
  | cut(box(0.8, 0.9, 0.8) | move(0, 1.7, -2))
  | mat(plaster)

slope = poly([[-3.4, 0], [3.4, 0], [0, -1.7]]) | extrude(4.8) | rot(90, 0, 0) | on(walls) | mat(tile)
chimney = box(0.5, 1.4, 0.5) | on(walls) | move(1.8, 0.4, -0.8) | mat("brick", "#a4523c", roughness=0.9)
roof = join(slope, chimney)
` },
];
