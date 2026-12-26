// Corners of a back yard built from the yard packs (waves 17 and 18): braais, garden rooms, pools, play, pets, food gardens, sheds. Plain data: yardkit.js places them, stage.js draws them.
// [name, [half width, half depth], [[model, x, z, yaw, y, chance], ...], [[x, z, yaw, pose, who], ...], more]. The back is on -z, against a wall.
const PI = Math.PI;
export const CORNERS = [
  ['braaiwall', [1.9, 1.5], [['BO05', -.6, -.95], ['BO30', .75, -.9], ['BO12', 1.3, .4, -1.9], ['BO12', -1.2, .75, 2.2], ['BO43', 1.45, -.95, 0, 0, .7]], [[-.6, .1, PI, 'hold']], { from: 11, to: 21, smoke: [-.6, -.95] }],
  ['plasterbraai', [1.9, 1.5], [['BO04', .5, -.95], ['BO32', -.9, -.9], ['BO16', -1.4, .5, 1.2], ['BO12', 1.3, .7, -2.4]], [[.5, .1, PI, 'hold']], { from: 11, to: 21, smoke: [.5, -.95] }],
  ['outkitchen', [2.1, 1.6], [['BO06', -.6, -1.1], ['BO31', 1.25, -1], ['BO12', -.9, .9, PI], ['BO12', .3, .9, PI], ['BO46', 0, 0]], [[-.7, -.2, PI, 'hold']], { from: 11, to: 22 }],
  ['stoeptable', [1.7, 1.5], [['BO27', 0, 0], ['BO45', 0, 0, 0, .77], ['BO12', -.55, -.85], ['BO12', .55, -.85], ['BO12', -.55, .85, PI], ['BO12', .55, .85, PI]], [[-.55, -.8, 0, 'sit'], [.55, .8, PI, 'sit']], { from: 12, to: 21 }],
  ['roundtable', [1.5, 1.5], [['BO26', 0, 0], ['BO13', -.95, 0, PI / 2], ['BO13', .95, 0, -PI / 2], ['BO13', 0, -.95], ['BO44', 0, 0, 0, .77, .7]], [[-.9, 0, PI / 2, 'sit']], { from: 9, to: 20 }],
  ['eggseat', [1.4, .9], [['BO24', -.6, -.2], ['BC44', .8, -.5], ['BO46', -.5, .75]]],
  ['patiosofa', [1.7, 1.2], [['BO25', -.2, -.7], ['BO29', -.2, .3], ['BO14', 1.2, .1, -1.4], ['BO49', -1.3, -.8]], [[-.5, -.6, 0, 'sit']], { from: 9, to: 21 }],
  ['gazebo', [1.6, 1.6], [['BO39', 0, 0], ['BO28', 0, 0], ['BO12', -.7, 0, PI / 2], ['BO12', .7, 0, -PI / 2]], [[-.65, 0, PI / 2, 'sit']], { flat: .6, from: 9, to: 20 }],
  ['pergola', [1.5, 1.5], [['BO37', 0, 0], ['BO25', 0, -.75], ['BO30', 0, .3]], [[.3, -.65, 0, 'sit']], { flat: .6, from: 9, to: 21 }],
  ['deckseats', [1.3, 1.1], [['BO17', -.6, -.3, .3], ['BO17', .6, -.3, -.3], ['BO30', 0, .2]], [[-.6, -.25, .3, 'sit']], { from: 9, to: 20 }],
  ['picnicspot', [1.2, 1.1], [['BO23', 0, 0], ['BO35', 0, -.1, 0, 0, .5]], [[0, -.5, 0, 'bench']], { from: 10, to: 20 }],
  ['swingset', [1.6, 1.1], [['BC02', 0, 0]], [], { flat: .7 }], ['tyreswing', [1.2, 1], [['BC03', 0, 0]], [], { flat: .7 }],
  ['deckslide', [1, 2.1], [['BC05', 0, 0]], [], { flat: .5 }], ['playhouse', [1.3, 1.3], [['BC06', -.3, -.2], ['BC48', .8, .8]], [], { flat: .5, hide: 1 }],
  ['trampoline', [1.4, 1.4], [['BC08', 0, 0]], [], { flat: .4 }], ['playcorner', [1.6, 1.2], [['BC12', -.9, -.5], ['BC11', .7, -.7], ['BC48', .2, .5], ['BC04', -.6, .4, 1.57, 0, .3]]],
  ['streetcricket', [.9, 1.5], [['BC15', 0, -1], ['BC20', 0, .4], ['BC49', .3, -.4, 0, 0, .4]]], ['yardhoop', [1.1, 1.2], [['BC14', 0, -.6], ['BC22', 0, .3]]],
  ['fountain', [1.3, 1.1], [['BC40', 0, -.2], ['G34', -.9, -.3], ['G35', .9, -.4]]], ['pond', [1.4, 1.1], [['BC39', 0, 0], ['G36', -.7, -.7], ['BC32', .9, .5, 2], ['BC31', .9, -.6, .5, 0, .6]]],
  ['birdcorner', [1.2, 1], [['BC23', 0, 0], ['BC28', -.8, -.6], ['G40', .7, -.5], ['PY46', .9, .3, 0, 0, .5]]],
  ['roundpool', [2.3, 2.6], [['PG08', 0, -.4], ['PG21', 0, 1.9, PI], ['PG30', 1.6, 2.2, 0, 0, .6]], [], { flat: .35 }],
  ['hottub', [1.6, 1.4], [['PG10', -.3, -.2], ['PG30', .7, 1, PI, 0, .6], ['PG36', 1.2, -.6]], [], { flat: .35 }],
  ['sunbeds', [1.5, 1.3], [['BO42', -.8, 0], ['BO42', .3, 0], ['BO35', -.25, -.7], ['PG31', 1.1, .7, 0, 0, .6]], [], { from: 8, to: 18 }],
  ['kennel', [1.2, 1.1], [['PW01', -.4, -.4], ['PW35', .7, -.5], ['PW19', .5, .5]]], ['kennel2', [1.2, 1.1], [['PW02', .3, -.4], ['PY42', -.6, -.3], ['PW20', -.5, .6]]], ['bigkennel', [1.3, 1.1], [['PW03', 0, -.4], ['PW35', -.8, .6], ['PW13', .5, .6]]],
  ['catcorner', [1.1, .8], [['PW07', -.5, -.3], ['PW09', .5, -.3]]],
  ['orangetree', [1.6, 1.6], [['E03', 0, 0], ['E45', 1, .9]], [], { flat: 1.4 }], ['lemontree', [2, 2], [['E02', 0, 0]], [], { flat: 1.4 }], ['appletree', [1.8, 1.8], [['E05', 0, 0], ['E46', 1.1, 1]], [], { flat: 1.4 }], ['figtree', [2.4, 2.1], [['E10', 0, 0]], [], { flat: 1.4 }],
  ['kitchengarden', [2, 1.3], [['E21', -1, -.6], ['E19', .5, -.7], ['E17', -1.1, .6], ['E27', .3, .5], ['GT39', 1.5, .1]], [[1.3, .8, PI, 'work', 'gardener']], { from: 7, to: 17 }],
  ['climbers', [1.6, .8], [['E31', -.8, 0], ['E35', .4, -.2], ['E30', 1, -.3, 0, 0, .5]]], ['pumpkins', [1.8, 1.1], [['E25', -.8, 0], ['E24', .9, 0]]], ['granadilla', [1.1, .7], [['E33', 0, 0]]], ['herbs', [1.2, .6], [['E38', -.8, -.1], ['E39', -.3, -.2], ['E44', .3, -.1], ['E42', .8, -.2], ['E43', 0, .4]]],
  ['pottery', [1.4, .9], [['PY19', -.4, -.4], ['PY22', .6, -.5], ['PY26', 1, 0], ['GT37', .4, .4]], [[-.4, .4, PI, 'work', 'gardener']], { from: 7, to: 17 }],
  ['toolrow', [1.3, .7], [['GT47', -.6, -.4], ['GT48', .5, -.4], ['GT45', .7, .3, 1.4, 0, .5]]], ['compostbay', [1.5, .8], [['PY29', -.8, -.2], ['PY31', .2, -.2], ['PY34', 1, -.2]]],
  ['washtrough', [1.6, 1.4], [['PY01', -.9, -.9], ['PY05', .6, 0], ['PY03', -1.2, .4, 1.57]], [[-.8, -.1, PI, 'work']], { from: 7, to: 16 }], ['hosecart', [1, .6], [['PY13', -.4, 0], ['PY14', .4, -.1]]], ['slimtank', [.9, .7], [['PY09', 0, -.1]], [], { flat: .5 }],
  ['shedpine', [1.3, 1.5], [['OB01', 0, 0]], [], { flat: .5, hide: 1 }], ['shedboard', [1.6, 1.4], [['OB02', 0, 0]], [], { flat: .5, hide: 1 }], ['shedsteel', [1.8, 1.5], [['OB03', 0, 0]], [], { flat: .5, hide: 1 }], ['shedresin', [1, 1], [['OB04', 0, 0]], [], { flat: .5, hide: 1 }],
  ['workroom', [2, 1.8], [['OB12', 0, 0]], [], { flat: .5, hide: 1 }], ['studio', [2.7, 2], [['OB10', 0, 0]], [], { flat: .5, hide: 1 }],
  ['numnum', [1.3, .7], [['G30', 0, 0]], [], { flat: 1.6, hide: 1 }], ['honeyhedge', [1.4, .7], [['G28', 0, 0]], [], { flat: 1.6, hide: 1 }], ['plumbago', [1.3, .8], [['G25', 0, 0]], [], { flat: 1.6, hide: 1 }], ['spekboom', [1.4, 1.4], [['G33', 0, 0]], [], { flat: 1.6, hide: 1 }],
  ['flowers', [1.8, 1], [['G37', -.6, -.2], ['G34', .8, -.1], ['G38', .9, .6]], [], { flat: 1.4 }], ['potdisplay', [1.3, .7], [['BC44', -.6, -.2], ['BC46', .3, -.1], ['BC45', 1, -.1]]],
  ['junkcorner', [1.5, 1], [['PY49', -.8, -.3], ['PY48', .1, -.4], ['PY50', .7, .2], ['PY39', 1, -.5]]],
];
/* What stands or hangs against a wall, for the narrow yards where nothing else goes, and for the bare backs of houses. [name, half width, how far it stands out, low enough to stand under a window, [[model, along, out, yaw, y, chance], ...]] */
export const SLIM = [
  ['brooms', .5, .5, 0, [['GT01', -.3, .1, 0, 0], ['GT22', .05, .08, 0, 0], ['YM28', .36, .24, 0, 0]]], ['mopspot', .45, .45, 0, [['GT11', -.2, .14], ['GT38', .18, .22]]],
  ['toolstand', .5, .5, 0, [['GT47', 0, .26]]], ['toolrack', .4, .4, 0, [['GT48', 0, .2]]], ['washtower', .45, .45, 1, [['PY03', -.1, .22], ['YM27', .42, .26, 0, 0, .6]]], ['hosebox', .4, .5, 1, [['PY15', 0, .2]]],
  ['tapbasin', .5, .7, 1, [['washbasin', 0, 0], ['YM29', .62, .2, 0, 0, .5]]], ['crates', .5, .4, 1, [['PY32', 0, .2]]], ['deckbox', .6, .6, 1, [['PY35', 0, .32]]], ['shelfpots', .5, .4, 0, [['PY37', 0, .21]]], ['steps', .35, .8, 0, [['PY48', 0, .4]]],
  ['gas', .55, .5, 1, [['gasbottles', 0, 0]]], ['wood', .8, .5, 1, [['firewood', 0, 0]]], ['potrow', .8, .4, 1, [['YM38', -.6, .12], ['terracotta-stoep-succulent', .1, .24], ['GT37', .55, .22, .4, 0, .7]]], ['potshelf', .8, .35, 0, [['wallpots', 0, 0]]],
  ['line', 1, .8, 0, [['wallline', 0, 0]]], ['boots', .4, .35, 1, [['YM44', 0, .18], ['YM47', -.1, .2, 0, .03]]], ['bin', .35, .8, 0, [['wheelie-bin', 0, .42]]], ['worms', .35, .5, 1, [['PY30', 0, .25]]], ['petbowl', .4, .5, 1, [['PY43', 0, .26]]],
];
/* what each kind of yard may now also have: [about, rest] */
export const ALSO = {
  poolside: [['roundpool', 'hottub'], ['sunbeds', 'patiosofa', 'gazebo', 'outkitchen', 'flowers', 'shedresin', 'plumbago']], braai: [['braaiwall', 'plasterbraai', 'outkitchen'], ['stoeptable', 'roundtable', 'deckseats', 'pergola', 'picnicspot', 'kennel', 'lemontree', 'flowers', 'potdisplay']],
  garden: [['kitchengarden', 'orangetree', 'pottery'], ['climbers', 'pumpkins', 'granadilla', 'herbs', 'toolrow', 'compostbay', 'hosecart', 'appletree', 'birdcorner', 'shedpine', 'figtree']], family: [['swingset', 'trampoline', 'deckslide', 'playhouse'], ['playcorner', 'streetcricket', 'yardhoop', 'kennel2', 'washtrough', 'tyreswing', 'picnicspot', 'catcorner']],
  mechanic: [['shedsteel'], ['junkcorner', 'bigkennel', 'slimtank', 'toolrow']], tenant: [['workroom', 'studio'], ['washtrough', 'deckseats', 'herbs', 'slimtank', 'potdisplay']], paved: [['washtrough', 'potdisplay', 'herbs'], ['kennel2', 'hosecart', 'roundtable', 'catcorner', 'slimtank', 'toolrow']],
  forgotten: [['junkcorner', 'spekboom'], ['numnum', 'plumbago', 'tyreswing', 'shedboard', 'compostbay']], tidy: [['fountain', 'pond', 'birdcorner', 'eggseat'], ['flowers', 'honeyhedge', 'patiosofa', 'potdisplay', 'shedresin', 'lemontree', 'numnum']], sociable: [['gazebo', 'stoeptable'], ['braaiwall', 'deckseats', 'patiosofa', 'eggseat', 'yardhoop']], skipper: [['shedboard'], ['toolrow', 'hosecart', 'bigkennel', 'junkcorner']],
};
export const FRONTS = ['flowers', 'potdisplay', 'fountain', 'birdcorner', 'lemontree', 'honeyhedge', 'deckseats', 'numnum'], COURTS = ['picnicspot', 'swingset', 'washtrough', 'roundtable', 'herbs', 'yardhoop', 'flowers', 'streetcricket'];
/* open frames: you walk between the posts */
const four = (a, b) => [[-a, -b], [a, -b], [-a, b], [a, b]];
export const FRAMES = { BO37: four(1.15, 1.15), BO39: four(1.3, 1.25), BC02: four(1.3, .65), BC03: four(.9, .55) };
/* low or thin: nothing you would bump into */
export const LOW = /^(BO(4[4-9]|35|50)|BC(20|22|25|32|39|48|15|46)|G(34|35|36|37|38|40|42)|E(19|2[0-9]|38|39|4[0-8])|PG(31|36)|PW(13|19|20|35)|PY(26|39|42|50)|GT(01|11|22|37|38|39)|YM(2[789]|38|44|47))$/;
export const USED = [...new Set([...CORNERS.flatMap(c => c[2].map(p => p[0])), ...SLIM.flatMap(c => c[4].map(p => p[0])).filter(m => /^[A-Z]+\d+$/.test(m))])];
