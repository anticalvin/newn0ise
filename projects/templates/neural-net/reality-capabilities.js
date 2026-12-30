// Data-only compatibility contract, not an authorization or execution registry.
// The version speaks to the importer; no capability name lets a caller run code.
export const CAPABILITY_FORMAT = 'n0.reality-capabilities/1';
export const REALITY_FAMILIES = Object.freeze(['civilization','frontier','motion','dream','play','archive','substrate']);
const caps = {
  staticScene: 'rendered static scene; supported',
  staticGLB: 'validated model asset; not accepted by this Core document adapter',
  gravity: 'world gravity law; supported through manifest options',
  staticTransforms: 'flattened TRS hierarchy; sheared transforms cannot be expressed',
  materials: 'base material and roughness/metal; procedural patterns and opacity approximated',
  spawn: 'horizontal spawn anchor and heading; supported',
  lights: 'point/spot geometry and color; approximations',
  physics: 'dynamic physics state is not imported',
  vehicles: 'static representation only; no driving',
  interactions: 'interactive rules and actions are not imported',
  npc: 'static actors only; no behavior',
  activity: 'activity sessions are not imported',
  terrain: 'flat ground/environment only for .n0world',
  residence: 'property ownership and state are not imported',
};
export const REALITY_CAPABILITIES = Object.freeze(caps);
const supported = new Set(['staticScene','gravity','staticTransforms','materials','spawn','lights']);
export function checkRealityCapabilities(version, requested) {
  const issues = [];
  if (version !== CAPABILITY_FORMAT) issues.push('Unknown capability contract version');
  if (!Array.isArray(requested) || requested.length > 32) issues.push('Capabilities must be a bounded array');
  else for (const key of requested) {
    if (typeof key !== 'string' || !Object.hasOwn(caps,key)) issues.push('Unknown capability');
    else if (!supported.has(key)) issues.push(key + ': ' + caps[key]);
  }
  return { ok: !issues.length, issues };
}
export function importAssessment(source) {
  const issues = []; const seen = new Set();
  return { add(path, capability, status, reason) {
    if (issues.length >= 2048) return;
    const key = [path,capability,status,reason].join('|');
    if (!seen.has(key)) { seen.add(key); issues.push({path, capability, status, reason}); }
  }, finish() { return {format:CAPABILITY_FORMAT, source, supports:[...supported], issues:issues.slice(), lossless:issues.length===0}; } };
}
export function formatImportAssessment(report) {
  if (!report.issues.length) return 'Core compatibility: no known conversion losses (static scene only).';
  return 'Core compatibility: '+report.issues.length+' conversion notices (static scene only).\n'+report.issues.map(x=>'  '+x.path+' — '+x.status+': '+x.reason).join('\n');
}
