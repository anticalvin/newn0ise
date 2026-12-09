// Effective bulk densities include empty space in an ordinary prop's bounding volume.
export const MATERIALS = Object.freeze({
  plastic:   { density: 62,   friction: .51, bounce: .26, sound: 'block' },
  steel:     { density: 590,  friction: .46, bounce: .10, sound: 'stepHard' },
  glass:     { density: 480,  friction: .48, bounce: .04, sound: 'click' },
  wood:      { density: 240,  friction: .75, bounce: .12, sound: 'heavy' },
  rubber:    { density: 390,  friction: 1.1, bounce: .45, sound: 'punch' },
  concrete:  { density: 1800, friction: .91, bounce: .07, sound: 'heavy' },
  cardboard: { density: 24,   friction: .70, bounce: .06, sound: 'step' },
  fabric:    { density: 38,   friction: .85, bounce: .03, sound: 'step' },
});

export const hasMaterial = name => Object.hasOwn(MATERIALS, name);
export function assetCollider(meta) {
  if (meta.collider === 'none' || meta.rig || meta.tags?.includes('skinned')) return undefined;
  if (meta.physics) return { ...meta.physics };
  const label = [meta.id, meta.name, ...(meta.tags || [])].join(' ').toLowerCase().replace(/[_-]/g, ' ');
  if (/\b(?:trash|rubbish|waste|wheelie) bin\b/.test(label)) return { type: 'dynamic', material: 'plastic' };
  if (/\b(?:crate|wooden barrel)\b/.test(label)) return { type: 'dynamic', material: 'wood' };
  if (/\bcardboard box\b/.test(label)) return { type: 'dynamic', material: 'cardboard' };
}
