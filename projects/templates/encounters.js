// Encounters as an always-on module: the authoring commands (encounter.list, .create, .set, .move, .outcome.add, .undo ...) work whether or not First Light is running,
// on the same stored set the game reads. While First Light runs, its own host answers the runtime commands (.explain, .state, .start, .choose).
import { defineModule } from '../../src/core/engine/module.js';
import { sharedSet } from './first-light/encounters.js';
import { execEncounter, ENCOUNTER_COMMANDS } from './first-light/encounter-ui.js';
export default defineModule({
  name: 'encounters', prefix: 'encounter.', commands: ENCOUNTER_COMMANDS,
  setup: () => ({ get active() { return false; }, set: sharedSet() }),
  exec: (host, c) => execEncounter(null, c),
});
