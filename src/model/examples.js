// Worked examples and editable asset-family variants for the modeling kit. Each one is a complete script that evaluates cleanly (tools/model-test.mjs checks that).
// Y is up. Everything is in metres unless the script says units("mm").
import { ASSET_VARIANTS } from './asset-variants.js';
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
  { id: 'chair', title: 'Dining chair', about: 'A parametric chair: tapered legs, rails, a slatted back and a rounded, dished seat, all one oak part.', script:
`# A dining chair, detailed. Everything hangs off the first lines: change w, d, seat_h and the whole chair follows.
w = 0.46
d = 0.44
seat_h = 0.46
back_h = 0.42
oak = material("oak", "#b07d4f", 0, 0.65)
fabric = material("linen", "#cfc6b4", 0, 0.95)
brass = material("brass", "#c9a24a", 1, 0.35)

# legs: tapered toward the floor, front and back pairs. A function makes one corner, map places all four.
fn leg(x, z, h) = box(0.045, h, 0.045) | refine(0.06) | taper(0.7, 1) | move(x, h / 2, z)
_front_legs = join(leg(-w / 2 + 0.03, d / 2 - 0.03, seat_h), leg(w / 2 - 0.03, d / 2 - 0.03, seat_h)) | mat(oak)
_back_posts = join(
  leg(-w / 2 + 0.03, -d / 2 + 0.03, seat_h + back_h),
  leg(w / 2 - 0.03, -d / 2 + 0.03, seat_h + back_h)) | mat(oak)

# seat frame with a recessed upholstered pad
_frame = box(w, 0.05, d) | bevel(0.008, rim) | inset(top, 0.05, -0.02) | move(0, seat_h + 0.005, 0) | mat(oak)
_pad = box(w - 0.12, 0.04, d - 0.12) | refine(0.04) | bevel(0.012, rim) | move(0, seat_h + 0.005, 0) | mat(fabric)

# aprons and stretchers under the seat
_apron_f = box(w - 0.1, 0.06, 0.02) | move(0, seat_h - 0.08, d / 2 - 0.03) | mat(oak)
_apron_b = box(w - 0.1, 0.06, 0.02) | move(0, seat_h - 0.08, -d / 2 + 0.03) | mat(oak)
_stretcher = box(0.02, 0.025, d - 0.1) | move(-w / 2 + 0.03, 0.16, 0) | mat(oak)
_stretcher_2 = box(0.02, 0.025, d - 0.1) | move(w / 2 - 0.03, 0.16, 0) | mat(oak)

# slatted back: five slats on a curve, a top rail with a brass inlay
fn slat(i) = box(0.05, back_h - 0.1, 0.014) | move(-0.16 + i * 0.08, seat_h + back_h / 2 + 0.02, -d / 2 + 0.03)
_slats = join(map(range(5), slat)) | mat(oak)
_top_rail = box(w - 0.04, 0.07, 0.03) | bevel(0.01, rim) | move(0, seat_h + back_h - 0.02, -d / 2 + 0.03) | mat(oak)
_inlay = box(w * 0.5, 0.012, 0.006) | move(0, seat_h + back_h - 0.02, -d / 2 + 0.046) | mat(brass)

chair = join(_front_legs, _back_posts, _frame, _pad, _apron_f, _apron_b, _stretcher, _stretcher_2, _slats, _top_rail, _inlay) | ground()
` },
  { id: 'desk_lamp', title: 'Desk lamp', about: 'A lamp with a turned base, a bent arm, a flared shade and a lit bulb. Smooth revolves from splines.', script:
`# A desk lamp with a turned base, a bent arm, a flared shade and a lit bulb. Round things use spline + smooth= so nothing is faceted.
brass = material("brass", "#c9a24a", 1, 0.3)
enamel = material("enamel", "#2f3a46", 0.1, 0.35)
cream = material("shade_cream", "#efe6d0", 0, 0.8)
rubber = material("cable", "#1a1a1a", 0, 0.6)
bulb_glass = material("bulb", "#fff2c4", 0, 0.2, emit=0.9)

# turned base: radius, height pairs, rounded through the points
base = revolve([[0.0, 0.0], [0.11, 0.0], [0.115, 0.012], [0.1, 0.03], [0.045, 0.05], [0.03, 0.09]], 64, smooth=6)
  | mat(enamel)
collar = cyl(0.026, 0.02, 48) | move(0, 0.1, 0) | mat(brass)

# arm: a tube that rises, bends and reaches out; a ring joint at each bend
arm_path = path([0, 0.1, 0], [0, 0.42, 0], [0.12, 0.54, 0], [0.26, 0.54, 0], bend=0.09)
arm = circle(0.011, 24) | sweep(arm_path) | mat(brass)
joint_1 = sphere(0.02, 24) | move(0, 0.42, 0) | mat(brass)
joint_2 = sphere(0.018, 24) | move(0.26, 0.54, 0) | mat(brass)

# shade: a hollow cone-ish bell, wall thickness 3 mm, hung from the arm tip and tilted down
shade = revolve([[0.03, 0.0], [0.05, -0.02], [0.095, -0.12], [0.1, -0.13], [0.084, -0.146], [0.032, -0.04], [0.016, -0.014]], 64, ring=true, smooth=4)
  | rot(0, 0, 0) | mat(cream)
shade = shade | rot(18, 0, 0) | move(0.26, 0.47, 0)
bulb = sphere(0.032, 32) | move(0.26, 0.44, 0.01) | mat(bulb_glass)
cap = cyl(0.014, 0.025, 32) | move(0.26, 0.51, 0.0) | mat(brass)

# cable: a thin round tube from the base across the desk, with gentle bends
cable = circle(0.004, 12) | sweep(path([0, 0.012, 0.1], [0.05, 0.004, 0.2], [0.2, 0.004, 0.26], [0.4, 0.004, 0.2], bend=0.05)) | mat(rubber)

# switch knob and base rim detail
switch = cyl(0.008, 0.016, 32) | rot(0, 0, 90) | move(0.028, 0.065, 0) | mat(brass)
rim_groove = torus(0.098, 0.003, 64, 10) | move(0, 0.02, 0) | mat(brass)

lamp = join(base, collar, arm, joint_1, joint_2, shade, bulb, cap, cable, switch, rim_groove)
` },
  { id: 'gear_set', title: 'Gear train', about: 'A compound gear train: one function makes a gear from its tooth count, so the whole train re-spaces.', script:
`# A compound gear train on a base plate. One function makes a gear from its tooth count, so changing m or a count re-spaces the whole train.
m = 0.005                # module: pitch diameter = teeth * m
thick = 0.012
steel = material("steel", "#9aa7b4", 1, 0.35)
bronze = material("bronze", "#b0763c", 1, 0.4)
plate_mat = material("plate", "#2b3036", 0.2, 0.5)
pin_mat = material("pin", "#d8dde2", 1, 0.25)

fn pitch(n) = n * m / 2
# six hole centres on a circle of radius r (cut(at=...) takes a list, which is much faster than six chained cuts)
fn hole_ring(r) = [(r, 0, 0), (r * cos(60), 0, r * sin(60)), (r * cos(120), 0, r * sin(120)), (-r, 0, 0), (r * cos(240), 0, r * sin(240)), (r * cos(300), 0, r * sin(300))]
# a gear: toothed disc, six lightening holes, a hub that stands proud of the disc
fn make_gear(n, mt) = join(
    gear(n, pitch(n), 0.0105) | extrude(thick)
      | cut(cyl(pitch(n) * 0.13, thick * 3, 24), at=hole_ring(pitch(n) * 0.58)),
    cyl(0.011, thick * 1.7, 40) | move(0, thick * 0.35, 0)) | mat(mt)

# layout: g1 drives g2; g3 sits on g2's shaft one layer up and drives g4
d12 = pitch(24) + pitch(40)
d34 = pitch(16) + pitch(48)
a = 40                                          # angle of g4 around g2's shaft, degrees
y0 = 0.024                                      # height of the lower gears' mid-plane above the floor
g1 = make_gear(24, steel) | move(0, y0, 0)
g2 = make_gear(40, bronze) | rot(0, 180 / 40, 0) | move(d12, y0, 0)
g3 = make_gear(16, steel) | move(d12, y0 + thick + 0.006, 0)
g4 = make_gear(48, bronze) | rot(0, 180 / 48, 0) | move(d12 + d34 * cos(a), y0 + thick + 0.006, d34 * sin(a))

# base plate with mounting holes, four feet and a shaft through every bore (shafts are joined into the train, so they fuse with the hubs)
plate = box(0.5, 0.012, 0.36) | bevel(0.004, vertical) | move(0.17, 0.006, 0.07)
  | drill(0.0022, at=[(-0.06, -0.09), (0.40, -0.09), (-0.06, 0.23), (0.40, 0.23)])
  | mat(plate_mat)
fn shaft(x, z, h) = cyl(0.0045, h, 24) | move(x, 0.012 + h / 2, z) | mat(pin_mat)
_shafts = join(shaft(0, 0, 0.034), shaft(d12, 0, 0.055), shaft(d12 + d34 * cos(a), d34 * sin(a), 0.034))
feet = cyl(0.01, 0.01, 24) | grid(2, 2, 0.44, 0.3) | move(0.17, -0.005, 0.07) | mat(plate_mat)

train = join(g1, g2, g3, g4, _shafts)
` },
  { id: 'tower', title: 'Stylised tower', about: 'A six-storey building: windows cut on a grid, a recessed door, a balcony with balusters, a hip roof and a water tank.', script:
`# A stylised corner tower: windows on a grid, a stepped cornice, a recessed door with an awning, a balcony with turned balusters, a pitched roof and a water tank.
w = 8
d = 6
floors = 6
fh = 3                      # floor height
h = floors * fh
plaster = material("plaster", "#e4d9c4", 0, 0.9)
brick = material("brick", "#a4523c", 0, 0.9)
glass = material("glass", "#9ccfe0", 0.1, 0.1, opacity=0.55)
tile = material("tile", "#5a4a44", 0, 0.8)
iron = material("iron", "#2c2f33", 0.8, 0.5)
timber = material("timber", "#7a5233", 0, 0.7)

body = box(w, h, d) | ground()

# windows: one pocket tool repeated on a grid, cut in one batch. The grid lies in X/Z, so it is turned to face front.
pocket = box(1.1, 1.0, 1.7) | grid(4, floors - 1, 1.9, fh) | rot(90, 0, 0)
front_cut = pocket | move(0, h / 2 + fh / 2, d / 2)
side_pocket = box(1.0, 1.0, 1.6) | grid(3, floors - 1, 1.7, fh) | rot(90, 0, 0) | rot(0, 90, 0)
side_cut = side_pocket | move(w / 2, h / 2 + fh / 2, 0)
_shell = body | cut(front_cut) | cut(side_cut)

fn panes() = box(0.96, 0.08, 1.5) | grid(4, floors - 1, 1.9, fh) | rot(90, 0, 0) | move(0, h / 2 + fh / 2, d / 2 - 0.46)

# ground floor: a brick plinth band and a recessed door with an awning
_plinth = box(w + 0.2, 0.9, d + 0.2) | ground() | bevel(0.05, top_rim) 
_door_frame = box(1.8, 2.6, 0.3) | on(_plinth, top, dy=-0.9) | move(0, 0, d / 2 + 0.05)
_door = box(1.4, 2.4, 0.12) | inset(front, 0.18, -0.04) | on(_plinth, top, dy=-0.9) | move(0, 0, d / 2 + 0.2)
_awning = box(2.6, 0.12, 1.2) | bevel(0.04, rim) | move(0, 3.2, d / 2 + 0.6) | rot(0, 0, 0)

# stepped cornice under the roof
_cornice_1 = box(w + 0.5, 0.3, d + 0.5) | on(_shell, top, dy=-0.1)
_cornice_2 = box(w + 1.0, 0.25, d + 1.0) | on(_cornice_1, top) | bevel(0.04, rim)

# balcony on the second floor: slab, rail, and 14 balusters spaced along the front edge
_balcony_slab = box(5, 0.2, 1.4) | bevel(0.04, rim) | move(0, 1.0 + fh, d / 2 + 0.7)
_baluster = cyl(0.04, 0.9, 12) | on(_balcony_slab, top) | along(14, path([-2.4, 0, d / 2 + 1.3], [2.4, 0, d / 2 + 1.3]), upright=false)
_rail = box(5, 0.08, 0.1) | on(_balcony_slab, top, dy=0.9, dz=0.6)
_balusters = _baluster | move(0, 0, 0)

# roof: a hip roof that tapers to a ridge, plus a chimney and a round tank on legs
_roof = rect(w + 1.0, d + 1.0) | extrude(2.4, scale=0.35) | on(_cornice_2, top)
_chimney = box(0.8, 2.2, 0.8) | on(_roof, top, dx=-1.6, dy=-1.6)
_tank = cyl(0.8, 1.4, 32) | on(_roof, top, dx=1.5, dy=1.0) | bevel(0.05, top_rim)
_tank_cap = cone(0.85, 0.5, 32) | on(_tank, top)

fn doorway() = join(_door_frame, _door)
base = join(_plinth, _chimney) | cut(doorway()) | mat(brick)
walls = join(_shell, _cornice_1, _cornice_2) | cut(_plinth) | cut(doorway()) | mat(plaster)
metalwork = join(_awning, _balcony_slab, _rail, _balusters, _tank, _tank_cap) | mat(iron)
roofing = _roof | cut(_chimney) | mat(tile)
glass_panes = panes() | mat(glass)
door_set = doorway() | mat(timber)
` },
  { id: 'kitchen', title: 'Kitchen from assemblies', about: 'An island with a recessed sink and a brass tap, three stools and four chairs, built from assemblies: anchors place everything, instances share geometry.', script:
`# A kitchen from assemblies. Each assembly has its own origin and named anchors; parts attach to anchors, and the sink and tap live inside the island, so moving the island moves them.
# Instances share their geometry: the four chairs are one definition, and so are the three stools.
walnut = material("walnut", "#6b4a2f", 0, 0.55)
brass = material("brass", "#c9a24a", 1, 0.3)
steel = material("steel", "#aab2ba", 1, 0.35)
oak = material("oak", "#b88a5a", 0, 0.7)
linen = material("linen", "#d8d0c0", 0, 0.9)

assembly basin(w = 0.56, d = 0.46, depth = 0.2)
  bowl = box(w, depth, d) | shell(0.012, open=top) | mat(steel)
  anchor("rim", bowl, "top")
end

assembly tap(h = 0.28, reach = 0.2)
  base = cyl(0.03, 0.025, 32) | mat(brass)
  stem = cyl(0.012, h, 24) | on(base) | mat(brass)
  spout = circle(0.01, 16) | sweep(path([0, 0, 0], [0, 0.07, 0], [0, 0.1, reach * 0.4], [0, 0.04, reach], bend = 0.05)) | move(0, 0.025 + h - 0.01, 0)
  neck = join(stem, spout) | mat(brass)
  anchor("base", [0, 0, 0])
end

assembly island(w = 2.2, d = 0.95, h = 0.9)
  worktop = box(w, 0.05, d) | cut(box(0.5, 0.3, 0.4), at=[(0.45, 0, 0)]) | move(0, h - 0.025, 0) | mat(walnut)
  carcass = box(w - 0.1, h - 0.05, d - 0.15) | ground() | mat(walnut)
  n_ribs = floor((w - 0.2) / 0.1)
  ribs = box(0.04, h - 0.06, 0.05) | pattern_linear(n_ribs, [0.1, 0, 0]) | ground() | move(-(n_ribs - 1) * 0.05, 0, d / 2 - 0.075 + 0.025) | mat(oak)
  rim = anchor("sink_rim", [0.45, h - 0.05, 0])
  tap_spot = anchor("tap_base", [0.45, h, -0.3])
  anchor("front", [0, 0, d / 2])
  sink = basin() | attach(rim, from="rim")            # sub-assemblies inside the island: moving the island moves them
  faucet = tap() | attach(tap_spot)
end

assembly stool(h = 0.66)
  seat = cyl(0.17, 0.04, 32) | move(0, h - 0.02, 0) | mat(oak)
  legs = join(box(0.035, h - 0.04, 0.035) | move(0.1, (h - 0.04) / 2, 0.1), box(0.035, h - 0.04, 0.035) | move(-0.1, (h - 0.04) / 2, 0.1), box(0.035, h - 0.04, 0.035) | move(0.1, (h - 0.04) / 2, -0.1), box(0.035, h - 0.04, 0.035) | move(-0.1, (h - 0.04) / 2, -0.1)) | mat(walnut)
  anchor("base", [0, 0, 0])
end

assembly chair(width = 0.44, leg = 0.04, seat_h = 0.45)
  seat = box(width, 0.04, width) | move(0, seat_h + 0.02, 0) | mat(linen)
  post = box(leg, seat_h, leg)
  frame = join(post | move(width / 2 - leg / 2, seat_h / 2, width / 2 - leg / 2), post | move(-width / 2 + leg / 2, seat_h / 2, width / 2 - leg / 2), post | move(width / 2 - leg / 2, seat_h / 2, -width / 2 + leg / 2), post | move(-width / 2 + leg / 2, seat_h / 2, -width / 2 + leg / 2), box(leg, 0.4, leg) | move(width / 2 - leg / 2, seat_h + 0.04 + 0.2, width / 2 - leg / 2), box(leg, 0.4, leg) | move(-width / 2 + leg / 2, seat_h + 0.04 + 0.2, width / 2 - leg / 2), box(width, 0.08, leg) | move(0, seat_h + 0.04 + 0.34, width / 2 - leg / 2)) | mat(oak)
  anchor("base", [0, 0, 0])
  anchor("seat_top", seat, "top")
end

assembly table(w = 1.2, d = 0.8, h = 0.74)
  top = box(w, 0.04, d) | move(0, h - 0.02, 0) | mat(oak)
  legs = join(box(0.06, h - 0.04, 0.06) | move(w / 2 - 0.06, (h - 0.04) / 2, d / 2 - 0.06), box(0.06, h - 0.04, 0.06) | move(-w / 2 + 0.06, (h - 0.04) / 2, d / 2 - 0.06), box(0.06, h - 0.04, 0.06) | move(w / 2 - 0.06, (h - 0.04) / 2, -d / 2 + 0.06), box(0.06, h - 0.04, 0.06) | move(-w / 2 + 0.06, (h - 0.04) / 2, -d / 2 + 0.06)) | mat(walnut)
  anchor("seat_1", [0, 0, d / 2 + 0.2])
  anchor("seat_2", [w / 2 + 0.2, 0, 0], rot=[0, 90, 0])
  anchor("seat_3", [0, 0, -d / 2 - 0.2], rot=[0, 180, 0])
  anchor("seat_4", [-w / 2 - 0.2, 0, 0], rot=[0, 270, 0])
end

island = island()

fn place_stool(i) = stool() | attach(island.front, dz = 0.35, dx = -0.6 + 0.6 * i)
stools = map(range(3), place_stool)

dining = table() | move(4, 0, 0)
# four chairs, one definition: each one turns to match its seat anchor on the table
chair_1 = chair() | attach(dining.seat_1, orient=true)
chair_2 = chair() | attach(dining.seat_2, orient=true)
chair_3 = chair() | attach(dining.seat_3, orient=true)
chair_4 = chair() | attach(dining.seat_4, orient=true)
` },
  { id: 'decorative_status_panel', title: 'Decorative status panel', about: 'An editable static coastal sign using shared SVG layout, raised words, materials and an engraved geometric mark.', script:
`# Original decorative coastal transit/kiosk sign. Its visual status is static artwork.
# SVG coordinates share the same canvas. The rear-facing sign uses the same user-facing orientation.
slate = material("slate body", "#202528", metallic=0.35, roughness=0.54)
sea = material("teal card", "#285755", metallic=0.18, roughness=0.42)
ink = material("dark card", "#323c41", roughness=0.64)
gold = material("ochre indicator", "#e3a744", metallic=0.26, roughness=0.38)
type_color = material("warm ivory", "#eee5d2", roughness=0.48)
muted = material("pale blue", "#86b5b7", roughness=0.48)
# Actual front face with shallow rim; graphics are colored closed mesh layers.
_blank = rbox(0.67,0.43,0.055,0.016,8)
# Recessed decorative geometric signature on the top edge, not a printed illusion.
_etch = svg_solid("M0 4 L4 0 L8 4 L4 8 Z M3 4 L4 3 L5 4 L4 5 Z",0.019,0.002)
plate = _blank | cut(_etch | face_art(_blank,face="top",at=[0.21,0],mode="engrave",depth=0.003)) | mat(slate)
# Canvas deliberately uses margins. Multiple closed SVG loops can form compound silhouettes and true holes.
graphics = svg_panel([0,0,400,250], [
  ["M8 8 H392 V52 H8 Z",sea],
  ["M8 64 H175 V135 H8 Z M185 64 H392 V135 H185 Z",ink],
  ["M8 149 H392 V193 H8 Z",ink],
  ["M8 209 H392 V237 H8 Z",sea],
  ["M184 161 H380 V166 H184 Z",muted,0.0028],
  ["M184 161 H297 V166 H184 Z",gold,0.0056],
  ["M358 17 L376 30 L358 43 L340 30 Z M350 30 L358 24 L366 30 L358 36 Z",type_color,0.0028]
  ],0.6,0.0028) | face_art(plate,lift=0)
# Edit typography in the same Model script; place directly on the actual face, above the vector layers.
heading = text3d("COAST LINE",0.038,0.0024) | face_art(plate,at=[-0.065,0.140],lift=0.0028) | mat(type_color)
day_label = text3d("TODAY",0.016,0.002) | face_art(plate,at=[-0.165,0.069],lift=0.0028) | mat(muted)
day_number = text3d("07:20",0.032,0.0024) | face_art(plate,at=[-0.165,0.024],lift=0.0028) | mat(type_color)
name = text3d("HARBOUR",0.023,0.0024) | face_art(plate,at=[0.134,0.058],lift=0.0028) | mat(type_color)
name_small = text3d("MARKET WALK",0.015,0.002) | face_art(plate,at=[0.134,0.025],lift=0.0028) | mat(muted)
footer_label = text3d("OPEN",0.024,0.0024) | face_art(plate,at=[-0.17,-0.060],lift=0.0028) | mat(type_color)
bottom_copy = text3d("LOCAL SHUTTLE / WALK",0.018,0.002) | face_art(plate,at=[0,-0.145],lift=0.0028) | mat(type_color)
# The graphics and words intentionally share the same face, like raised enamel printing.
layered("plate","graphics")
layered("graphics",["heading","day_label","day_number","name","name_small","footer_label","bottom_copy"])
layered("plate",["heading","day_label","day_number","name","name_small","footer_label","bottom_copy"])
` },
  { id: 'adjustable_display_block', title: 'Adjustable display block', about: 'A display block with explicit numeric recipe controls for its dimensions and corner rounding.', script:
`# Change these in Recipe parameters, or headlessly via param-set.
width = 0.20 # @param 0.12 0.40 0.01
height = 0.12 # @param 0.08 0.30 0.01
depth = 0.05 # @param 0.04 0.12 0.005
corner = 0.008 # @param 0.002 0.018 0.001
body = rbox(width, height, depth, corner) | ground() | mat("paint", "#218275", metallic=0.12, roughness=0.42)
` },
  { id: 'orrery_weave', title: 'Orrery weave', about: 'Six twisted gold wires around a midnight enamel trefoil.', script:
`core = filament(2, 0.82, 0.125, steps=432, sides=20) | mat("ink", "#184968", metallic=0.65, roughness=0.18)
lace = filament(2, 0.82, 0.032, strands=6, spread=0.171, turns=24, steps=576, sides=10) | mat("gold_wire", "#ffc071", metallic=0.9, roughness=0.23)
` },
  ...ASSET_VARIANTS,
];
