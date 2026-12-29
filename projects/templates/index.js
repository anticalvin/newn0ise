// Template modules shipped with n0ise. Each is a Module (see src/core/engine/module.js); the shell registers them with engine.use() in this order.
import openWorld from './open-world/module.js';
import firstLight from './first-light/module.js';
import horde from './horde/module.js';
import arcade from './arcade/module.js';
import platformer from './platformer.js';
import topdown from './topdown.js';
import sandbox from './sandbox.js';
import voxel from './voxel/module.js';
import ground from './voxel/ground.js';
import encounters from './encounters.js';
import mma from './mma/module.js';
import neuralNet from './neural-net/module.js';
export { neuralNet, openWorld, firstLight, horde, arcade, platformer, topdown, sandbox, voxel, ground, encounters, mma };
