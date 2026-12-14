// Reusable parts and larger scenes for the modeling kit. Parts are small recipes an agent copies and edits (the first lines hold the parameters);
// scenes are complete detailed models. tools/model-test.mjs builds every one under a time and triangle budget.
// Reusable parts.
export const PARTS = [
  { id: "stairs", title: "Stairs", about: "Six straight steps from one stepped outline. Change rise, run and width.", script:
`# Six straight steps. Change rise (height of one step), run (depth of one step) and width.
rise = 0.18
run = 0.28
width = 1.0
r2 = rise * 2
r3 = rise * 3
r4 = rise * 4
r5 = rise * 5
r6 = rise * 6
stairs = poly([(0, 0), (run * 6, 0), (run * 6, -r6), (run * 5, -r6), (run * 5, -r5), (run * 4, -r5), (run * 4, -r4), (run * 3, -r4), (run * 3, -r3), (run * 2, -r3), (run * 2, -r2), (run, -r2), (run, -rise), (0, -rise)])
  | extrude(width) | rot(90, 0, 0) | center() | ground()
` },
  { id: "bolt", title: "Hex bolt", about: "Hex head with a bevel and a round shank in one solid.", script:
`# A hex bolt: head and shank in one piece, with a bevelled head. Change size (shank radius) and length.
size = 0.05
length = 0.3
steel = material("bolt_steel", "#9aa3ad", metallic=1, roughness=0.35)
head = ngon(size * 1.8, 6) | extrude(size * 1.3) | bevel(size * 0.12, top_rim)
shank = cyl(size, length) | on(head, bottom)
bolt = union(head, shank) | mat(steel)
` },
  { id: "grille", title: "Vent grille", about: "A plate with evenly spaced slots cut in one batch.", script:
`# A vent grille: a plate with evenly spaced slots. Change slots, slot_w, gap and the plate size.
slots = 7
slot_w = 0.03
gap = 0.07
plate_w = 0.6
plate_h = 0.4
plate = box(plate_w, plate_h, 0.03)
  | cut(box(slot_w, plate_h * 0.7, 0.2), at=[(-3 * gap, 0, 0), (-2 * gap, 0, 0), (-gap, 0, 0), (0, 0, 0), (gap, 0, 0), (2 * gap, 0, 0), (3 * gap, 0, 0)])
  | bevel(0.004, vertical)
` },
  { id: "railing", title: "Railing", about: "Posts, top rail and mid rail merged into one solid.", script:
`# A railing: top rail and bottom rail on four posts, all one solid. Change length and height.
length = 2.0
height = 0.9
post = box(0.05, height, 0.05) | ground()
top = box(length, 0.05, 0.07) | on(post, top, dx=0)
rail = union(post | move(-length / 2 + 0.025, 0, 0), top | move(0, 0, 0))
rail2 = union(rail, post | move(length / 2 - 0.025, 0, 0))
mid = box(length, 0.03, 0.04) | move(0, height * 0.45, 0)
railing = union(rail2, mid)
` },
  { id: "window_frame", title: "Window frame", about: "Frame, glass pane and sill with materials. Glass is transparent.", script:
`# A window frame with a sill and a glass pane. Change w, h and the frame thickness t.
w = 1.2
h = 1.4
t = 0.08
wood = material("frame_wood", "#d9d4c7", roughness=0.7)
glass = material("glass", "#9fc4d6", roughness=0.05, opacity=0.35)
frame = box(w, h, 0.12) | cut(box(w - t * 2, h - t * 2, 0.5)) | bevel(0.006, vertical) | mat(wood)
pane = box(w - t * 2, h - t * 2, 0.012) | mat(glass)
sill = box(w + 0.16, 0.05, 0.2) | on(frame, bottom, dz=0.04) | mat(wood)
` },
  { id: "pipe_run", title: "Pipe run", about: "A round pipe swept along a path with two rounded bends.", script:
`# A pipe run with two bends and a flange at each end. Change r (pipe radius) and the points.
r = 0.06
steel = material("pipe_steel", "#7b8794", metallic=0.9, roughness=0.4)
route = path([0, 0, 0], [0, 1.2, 0], [1.0, 1.2, 0], [1.0, 1.2, 0.8], bend=0.25)
tube = circle(r, 24) | sweep(route) | mat(steel)
` },
  { id: "crate_detail", title: "Crate on skids", about: "A hollow open crate with bevelled corners and two skids.", script:
`# A slatted crate on two skids. Change s (size).
s = 0.8
wood = material("crate_wood", "#a8814f", roughness=0.8)
dark = material("crate_dark", "#6b4e2e", roughness=0.85)
body = box(s, s, s) | shell(0.04, open=top) | bevel(0.01, vertical) | mat(wood)
skid = box(0.1, 0.08, s) | on(body, bottom) | mat(dark)
skid_b = skid | move(s * 0.3, 0, 0)
skid_a = skid | move(-s * 0.3, 0, 0)
` },
  { id: "panel", title: "Wall panel", about: "A recessed panel with eased edges, for walls and doors.", script:
`# A raised wall panel with a recessed centre and a moulding. Change w, h, depth.
w = 1.0
h = 1.6
depth = 0.06
paint_c = material("panel_paint", "#e8e2d6", roughness=0.6)
panel = box(w, h, depth) | cut(box(w - 0.2, h - 0.2, depth), at=[(0, 0, depth * 0.45)]) | bevel(0.006, sharp) | mat(paint_c)
` },
  { id: "cable", title: "Hanging cable", about: "A thin round cable swept along a drooping path.", script:
`# A hanging cable with a gentle droop: a round profile swept along a path.
sag = 0.35
rubber = material("cable_black", "#1a1a1a", roughness=0.5)
route = path([0, 0, 0], [0.5, -sag, 0], [1.0, -sag * 1.2, 0], [1.5, -sag, 0], [2.0, 0, 0], bend=0.2)
cable = circle(0.012, 12) | sweep(route) | mat(rubber)
` },
  { id: "gear_train", title: "Gear train", about: "Two gears with bores, set so the teeth just touch.", script:
`# Two meshing gears with bores. Change the teeth counts; keep radius matched to teeth.
steel = material("gear_steel", "#8d99a6", metallic=0.9, roughness=0.35)
a = gear(20, 0.5, 0.06) | extrude(0.12) | cut(cyl(0.1, 1)) | mat(steel)
b = gear(12, 0.3, 0.06) | extrude(0.12) | cut(cyl(0.07, 1)) | move(0.86, 0, 0) | mat(steel)
` },
];

// Detailed scenes.
export const SCENES = [
  { id: "car", title: "Small car", about: "Body, cabin, glass, four wheels and lights. Wheels sit outside the body so nothing overlaps.", script:
`# A small car: body with a cabin, wheels with hubs, windows, lights. Y is up, the nose points +X.
paint = material("car_paint", "#b3262e", metallic=0.6, roughness=0.3)
glass = material("car_glass", "#10202b", roughness=0.05, opacity=0.7)
rubber = material("tyre", "#1b1b1b", roughness=0.9)
chrome = material("chrome", "#d8dde2", metallic=1, roughness=0.15)
lamp = material("lamp", "#fff2c2", roughness=0.2, emit=1)

body = box(4.2, 0.7, 1.8) | bevel(0.12, vertical) | bevel(0.06, top_rim) | mat(paint)
cabin = box(2.1, 0.62, 1.6) | bevel(0.15, vertical) | move(-0.2, 0, 0) | on(body) | mat(paint)
glassband = box(1.9, 0.36, 1.64) | move(-0.2, 0, 0) | on(body, top, dy=0.12) | mat(glass)
wheel = cyl(0.36, 0.26, 40) | rot(90, 0, 0) | mat(rubber)
hub = cyl(0.2, 0.27, 24) | rot(90, 0, 0) | mat(chrome)
wheel_fl = join(wheel, hub) | move(1.35, -0.18, 1.04)
wheel_fr = join(wheel, hub) | move(1.35, -0.18, -1.04)
wheel_rl = join(wheel, hub) | move(-1.35, -0.18, 1.04)
wheel_rr = join(wheel, hub) | move(-1.35, -0.18, -1.04)
lights = join(box(0.06, 0.16, 0.42) | move(2.11, 0.1, 0.6), box(0.06, 0.16, 0.42) | move(2.11, 0.1, -0.6)) | mat(lamp)
shell_car = join(body, cabin, glassband, lights)
` },
  { id: "pistol", title: "Pistol", about: "Slide with serrations and a bore, frame, angled grip and trigger guard.", script:
`# A pistol, barrel pointing +X, grip down. Slide with serrations and a muzzle bore, frame, grip, trigger guard.
metal = material("gun_metal", "#2c2f33", metallic=0.9, roughness=0.35)
poly_ = material("gun_grip", "#1b1d1f", roughness=0.7)

slide = box(0.2, 0.035, 0.026) | cut(cyl(0.007, 0.3) | rot(0, 0, 90) | move(0.1, 0, 0)) | cut(box(0.006, 0.02, 0.04), at=[(-0.06, 0.012, 0), (-0.07, 0.012, 0), (-0.08, 0.012, 0), (-0.09, 0.012, 0)]) | bevel(0.002, top_rim) | mat(metal)
_frame = box(0.17, 0.022, 0.024) | on(slide, bottom, dx=-0.01) | mat(metal)
_grip = box(0.05, 0.1, 0.028) | rot(0, 0, 12) | on(_frame, bottom, dx=-0.055, dy=0.012) | bevel(0.004, vertical) | mat(poly_)
_guard = box(0.05, 0.006, 0.02) | on(_frame, bottom, dx=0.035, dy=0.003) | mat(metal)
lower = join(_frame, _grip, _guard)
` },
  { id: "room", title: "Furnished room", about: "Floor, three walls with a window opening, table, chair, shelf and lamp, each its own named part.", script:
`# A prop-filled room: floor, three walls with a window opening, table, two chairs, a shelf and a lamp. Metres.
plaster = material("plaster", "#dcd6c9", roughness=0.9)
floor_m = material("floor_wood", "#8a6a47", roughness=0.7)
wood = material("furniture_wood", "#6e4d31", roughness=0.65)
cloth = material("cloth", "#3d5a80", roughness=0.9)
brass = material("brass", "#c9a24b", metallic=1, roughness=0.3)

floor = box(5, 0.1, 4) | ground() | mat(floor_m)
back = box(5, 2.6, 0.12) | on(floor, top, dz=-1.94) | cut(box(1.4, 1.1, 0.5) | move(0.9, 1.5, -1.94)) | mat(plaster)
left = box(0.12, 2.6, 3.76) | on(floor, top, dx=-2.44) | mat(plaster)
right = box(0.12, 2.6, 3.76) | on(floor, top, dx=2.44) | mat(plaster)

table = box(1.2, 0.05, 0.7) | on(floor, top, dy=0.7) | bevel(0.01, top_rim) | mat(wood)
leg = box(0.06, 0.7, 0.06) | on(floor, top)
legs = join(leg | move(-0.55, 0, -0.3), leg | move(0.55, 0, -0.3), leg | move(-0.55, 0, 0.3), leg | move(0.55, 0, 0.3)) | mat(wood)

seat = box(0.42, 0.05, 0.42) | on(floor, top, dx=-0.9, dz=0.1, dy=0.42) | mat(cloth)
back_rest = box(0.42, 0.45, 0.05) | on(seat, top, dz=-0.185) | mat(cloth)
chair_leg = box(0.04, 0.42, 0.04) | on(floor, top)
chair_legs = join(chair_leg | move(-1.07, 0, -0.08), chair_leg | move(-0.73, 0, -0.08), chair_leg | move(-1.07, 0, 0.28), chair_leg | move(-0.73, 0, 0.28)) | mat(wood)

shelf_a = box(1.0, 0.03, 0.3) | on(floor, top, dx=-0.9, dz=-1.72, dy=1.3) | mat(wood)
lamp_base = cyl(0.07, 0.04) | on(table, top, dx=0.3) | mat(brass)
lamp_stem = cyl(0.012, 0.3) | on(lamp_base, top) | mat(brass)
lamp_shade = cone(0.13, 0.18) | on(lamp_stem, top) | mat(plaster)
` },
];

export const REGISTRY = [...PARTS.map(p => ({ ...p, kind: 'part' })), ...SCENES.map(p => ({ ...p, kind: 'scene' }))];
