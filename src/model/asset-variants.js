// Native, editable derivatives of the existing worked table, crate and window.
// A variant is an authored source recipe, not another copy of a binary asset.
// Physical game interaction, collision and rigging are intentionally not inferred.
const number = (key, value, min, max, step) => `${key} = ${value} # @param ${min} ${max} ${step}`;
const material = (slot, color, metallic, roughness) =>
  `${slot} = material("${slot}", "${color}", metallic=${metallic}, roughness=${roughness})`;
const entry = (family, id, title, about, sourceExample, source) => ({
  id: 'variant_' + id, title, about, variantFamily: family, sourceExample,
  script: `# N0ISE original model family: ${family} / ${id}\n# Native derivative of the "${sourceExample}" worked example. Static geometry; no gameplay behaviour inferred.\n` + source
});

// Preserve the table example's part names and top/leg contact when dimensions change.
// Finishes have separate slots so a workbench can use a steel base with a timber top.
function table(id, title, about, w, d, h, thick, leg, topColor, baseColor, metal, legStyle) {
  const legShape = legStyle === 'round' ? 'cyl(leg_width / 2, height - top_thickness, 24)'
    : legStyle === 'taper' ? 'box(leg_width, height - top_thickness, leg_width) | taper(0.65, 1)'
    : legStyle === 'eased' ? 'box(leg_width, height - top_thickness, leg_width) | bevel(0.004, vertical)'
    : 'box(leg_width, height - top_thickness, leg_width)';
  return entry('Tables', id, title, about, 'table', [
    number('width',w,.48,2.8,.02), number('depth',d,.42,1.25,.02),
    number('height',h,.38,1.12,.02), number('top_thickness',thick,.035,.09,.005),
    number('leg_width',leg,.035,.09,.005),
    material('top_finish',topColor,0,.68), material('base_finish',baseColor,metal,.5),
    'top = box(width, top_thickness, depth) | bevel(0.008, top_rim) | mat(top_finish) | move(0, height - top_thickness / 2, 0)',
    '_leg = '+legShape+' | on(top, bottom) | mat(base_finish)',
    'x = width / 2 - leg_width / 2 - 0.025',
    'z = depth / 2 - leg_width / 2 - 0.025',
    'leg_a = _leg | move(-x, 0, -z)',
    'leg_b = _leg | move(x, 0, -z)',
    'leg_c = _leg | move(-x, 0, z)',
    'leg_d = _leg | move(x, 0, z)'
  ].join('\n')+'\n');
}

// Same four-post, four-wall construction as the original crate, with independent
// material slots and slat spacing driven by the actual envelope and style.
function crate(id,title,about,w,d,h,rows,boardColor,postColor,metal) {
  return entry('Crates',id,title,about,'crate',[
    number('width',w,.4,1.2,.02), number('depth',d,.35,1.0,.02),
    number('height',h,.32,.9,.02), 'rows = '+rows, 'post_w = 0.055','board_t = 0.024',
    'step_y = height / rows','board_h = step_y - 0.018',
    material('boards_finish',boardColor,0,.8), material('posts_finish',postColor,metal,.55),
    '_post = box(post_w, height, post_w) | mat(posts_finish)',
    '_posts = join(_post | move(-width / 2 + post_w / 2, height / 2, -depth / 2 + post_w / 2), _post | move(width / 2 - post_w / 2, height / 2, -depth / 2 + post_w / 2), _post | move(-width / 2 + post_w / 2, height / 2, depth / 2 - post_w / 2), _post | move(width / 2 - post_w / 2, height / 2, depth / 2 - post_w / 2))',
    '_board_x = box(width, board_h, board_t) | mat(boards_finish)',
    '_board_z = box(board_t, board_h, depth - board_t * 2) | mat(boards_finish)',
    '_front = _board_x | move(0, step_y / 2, depth / 2) | pattern_linear(rows, [0, step_y, 0])',
    '_back = mirror(_front, "z", keep=false)',
    '_right = _board_z | move(width / 2, step_y / 2, 0) | pattern_linear(rows, [0, step_y, 0])',
    '_left = mirror(_right, "x", keep=false)',
    '_floor = box(width - board_t * 2, board_t, depth - board_t * 2) | ground() | mat(boards_finish)',
    'crate = join(_posts, _front, _back, _right, _left, _floor)'
  ].join('\n')+'\n');
}

// Same frame, bars, glass and sill names as the window example; all dimensions
// follow one clear opening, with alternative grid arrangement authored per style.
function windowModel(id,title,about,w,h,t,grid,frameColor,metal,glassColor) {
  const bars=grid==='wide'
    ? 'join(box(iw, 0.04, 0.05), box(0.04, ih / 2 - 0.02, 0.05) | move(-iw / 4, ih / 4 + 0.01, 0), box(0.04, ih / 2 - 0.02, 0.05) | move(iw / 4, ih / 4 + 0.01, 0))'
    : grid==='tall'
    ? 'join(box(iw, 0.04, 0.05), box(iw, 0.04, 0.05) | move(0, ih / 3, 0), box(iw, 0.04, 0.05) | move(0, -ih / 3, 0))'
    : 'join(box(iw, 0.04, 0.05), box(0.04, ih, 0.05))';
  return entry('Windows',id,title,about,'window',[
    number('width',w,.55,2.4,.02),number('height',h,.65,2.2,.02),
    number('trim',t,.045,.12,.005),
    'iw = width - trim * 2','ih = height - trim * 2',
    material('frame_finish',frameColor,metal,.47),
    `glazing_finish = material("glazing_finish", "${glassColor}", roughness=0.08, opacity=0.35)`,
    'frame = box(width, height, 0.10) | cut(box(iw, ih, 0.3)) | mat(frame_finish)',
    'bars = '+bars+' | mat(frame_finish)',
    'glass = box(iw, ih, 0.012) | move(0, 0, 0.031) | mat(glazing_finish)',
    'sill = box(width + 0.18, 0.05, 0.22) | on(frame, bottom) | align("z", "min", 0) | mat(frame_finish)'
  ].join('\n')+'\n');
}

export const ASSET_VARIANTS = [
  table('cafe_table','Bistro table','Compact square café table, round steel posts and warm timber.',.72,.72,.74,.04,.045,'#c49c71','#39434a',.85,'round'),
  table('communal_table','Communal table','Six-to-eight-seat long dining table, pale oak and eased graphite posts.',2.4,.96,.76,.06,.075,'#bd9a6b','#33373b',.7,'eased'),
  table('low_table','Low lounge table','Low, broad walnut coffee table with tapering bronze-brown supports.',1.2,.68,.44,.06,.065,'#805539','#73503b',.3,'taper'),
  table('work_table','Standing work table','Tall utility work surface with robust square grey steel legs.',1.7,.75,.94,.07,.08,'#a68f76','#59676e',.9,'square'),
  crate('produce_crate','Produce crate','Shallow market tray with bright timber boards and dark corner posts.',.62,.45,.34,3,'#bd985e','#624834',0),
  crate('warehouse_crate','Warehouse crate','Deep shipping crate, worn timber and muted steel corners.',.92,.78,.78,5,'#8a6b43','#6e777b',.78),
  crate('retail_crate','Retail display crate','Narrow painted display crate for shop interiors.',.46,.42,.48,4,'#76928b','#4c645c',.1),
  crate('wide_crate','Wide harvest crate','Long transport crate, untreated timber and warm brown posts.',1.14,.72,.5,4,'#c0a478','#866845',0),
  windowModel('cottage_window','Cottage casement','Ivory cross-bar casement with clear blue glazing.',1.2,1.4,.1,'cross','#dfd9c7',0,'#abd6e2'),
  windowModel('workshop_window','Workshop clerestory','Wide dark-steel glazing with a divided upper light.',2.1,1.05,.07,'wide','#39464b',.85,'#a8c9cf'),
  windowModel('stair_window','Stairwell window','Tall vertical opening with three horizontal divisions.',.82,1.98,.075,'tall','#696d65',.15,'#b6ced7'),
  windowModel('shop_window','Shop display window','Wide warm-bronze display glazing with upper division.',2.25,1.65,.09,'wide','#8b7057',.65,'#c2d5de')
];
