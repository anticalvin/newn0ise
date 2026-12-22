// Photographed CC0 props from Poly Haven that already ship with n0ise for the home-page room (assets/room-props), offered to every Core level too. Loaded only when one is placed or previewed. The four heaviest scans (40 000 to 176 000 triangles) are left out: one of them costs more than a whole level.
const LIST = [
  ['alarm_clock_01', 'Alarm clock', ['clock', 'bedroom']], ['american_football', 'American football', ['ball', 'sport']], ['binder_notebook', 'Ring binder', ['book', 'office']],
  ['boombox', 'Boombox', ['music', 'radio', 'retro']], ['cassette_player', 'Cassette player', ['music', 'retro']],
  ['ceramic_vase_01', 'Ceramic vase', ['vase', 'decor']], ['filmstrip_projector_8mm', 'Film projector', ['cinema', 'retro']], ['gamepad', 'Game controller', ['game', 'console']],
  ['metal_trash_can', 'Metal bin', ['trash', 'rubbish']], ['portable_cassette_player', 'Portable cassette player', ['music', 'retro']],
  ['security_camera_01', 'CCTV camera', ['security', 'heist']], ['spray_paint_bottles', 'Spray cans', ['paint', 'graffiti']],
  ['spray_paint_bottles_02', 'Spray cans, used', ['paint', 'graffiti']], ['throw_pillows_01', 'Cushions', ['pillow', 'sofa', 'living']],
  ['vintage_video_camera', 'Video camera', ['film', 'retro']], ['wicker_basket_01', 'Wicker basket', ['basket', 'home']], ['wooden_stool_01', 'Wooden stool', ['stool', 'seat']],
];
export function addRoomProps(assets) {
  for (const [id, name, tags] of LIST) assets.register({ id: 'photo.' + id, kit: true, name, category: 'photoreal', tags: ['photoreal', ...tags], url: `assets/room-props/${id}/model.gltf`, collider: 'bbox', kind: 'none', source: 'Poly Haven', license: 'CC0 1.0 (Poly Haven)', licenseEvidence: `https://polyhaven.com/a/${id}` });
}
