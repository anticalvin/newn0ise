// What Scout and Direct can do on each ROUTE, in one machine-readable table. The same table feeds the `capabilities` command, docs/CORE_CAPABILITIES.md and the AGENTS.md summary,
// so an agent never reads "works in the generated City" as "works in the streamed route". status: supported | experimental | unsupported. tested names the scenario step that proves it.
export const ROUTES = {
  'core.blank': { name: 'Core blank or built scene', how: 'core.html?start=blank, then Play', features: {
    'direction.authoring': ['supported', 'unit + browser'], 'capture.still': ['supported', 'scenario:scout:still'], 'capture.take': ['supported', 'scenario:scout:walk-take'],
    'sequence.play': ['supported', 'scenario:play:blank-scene-sequence-and-skip'], 'sequence.skip': ['supported', 'scenario:play:blank-scene-sequence-and-skip'], 'role.player': ['supported', 'scenario:play:blank-scene-sequence-and-skip'], 'role.entity': ['supported', 'scenario:play:blank-scene-sequence-and-skip'],
    'action.door': ['experimental', null], 'role.pedestrian': ['unsupported', null], 'audio.cue': ['supported', null], 'audio.ambience': ['experimental', null], 'agent.drafts': ['supported', 'scenario:agent:propose-three-shots'] } },
  'core.city': { name: 'Generated City', how: 'biome.build city', features: {
    'direction.authoring': ['supported', 'unit + browser'], 'capture.still': ['supported', null], 'capture.take': ['supported', null], 'sequence.play': ['experimental', null], 'sequence.skip': ['experimental', null],
    'role.player': ['supported', null], 'role.entity': ['experimental', null], 'role.pedestrian': ['unsupported', null], 'action.door': ['experimental', null], 'audio.cue': ['supported', null], 'agent.drafts': ['supported', 'scenario:agent:propose-three-shots'] } },
  'core.streamed': { name: 'Streamed South Africa (Cape Town)', how: 'core.html?start=world', features: {
    'direction.authoring': ['supported', 'unit'], 'capture.still': ['experimental', null], 'capture.take': ['experimental', null], 'sequence.play': ['unsupported', null], 'sequence.skip': ['unsupported', null],
    'role.player': ['unsupported', null], 'role.entity': ['unsupported', null], 'role.pedestrian': ['unsupported', null], 'action.door': ['unsupported', null], 'audio.cue': ['unsupported', null], 'agent.drafts': ['supported', 'unit'] } },
  'first-light': { name: "First Light (Tide Market closing time)", how: 'core.html?start=first-light&fldebug, then Begin', features: {
    'direction.authoring': ['supported', 'unit + browser'], 'capture.still': ['supported', 'scenario:scout:still'], 'capture.take': ['supported', 'scenario:scout:walk-take'], 'sequence.play': ['supported', 'scenario:play:trigger-key-runs-sequence'], 'sequence.skip': ['supported', 'scenario:play:trigger-key-runs-sequence'],
    'role.player': ['supported', 'scenario:play:trigger-key-runs-sequence'], 'role.pedestrian': ['supported', 'scenario:play:trigger-key-runs-sequence'], 'role.entity': ['unsupported', null], 'action.door': ['supported', 'scenario:play:trigger-key-runs-sequence'], 'audio.cue': ['supported', null], 'audio.ambience': ['supported', 'scenario:play:trigger-key-runs-sequence'], 'agent.drafts': ['supported', 'scenario:agent:propose-three-shots'] } },
};
export const routeOf = app => app.firstLight && app.firstLight.active ? 'first-light' : app.geo && app.geo.active ? 'core.streamed' : app.lv && app.lv.rt && app.lv.rt.cars && app.lv.rt.cars.length > 4 ? 'core.city' : 'core.blank';
export function capabilities(app, route) {
  const active = routeOf(app), pick = route ? { [route]: ROUTES[route] } : ROUTES; if (route && !ROUTES[route]) return { ok: false, code: 'capabilities.route', msg: 'Unknown route "' + route + '". Routes: ' + Object.keys(ROUTES).join(', '), path: 'route' };
  const routes = Object.fromEntries(Object.entries(pick).map(([k, r]) => [k, { name: r.name, how: r.how, features: Object.fromEntries(Object.entries(r.features).map(([f, [status, tested]]) => [f, { status, tested }])) }]));
  return { ok: true, msg: 'You are on "' + active + '".', active, routes, stages: app.sequence ? app.sequence.capabilities() : {}, note: 'status is per route. "supported" means a scenario step proves it; "experimental" means it exists and is not covered; "unsupported" means do not rely on it.' };
}
