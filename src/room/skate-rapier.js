// Separate entry so entering the room doesn't require the physics WASM.
import R from '@dimforge/rapier3d-compat';
export const ready=R.init().then(()=>R);
