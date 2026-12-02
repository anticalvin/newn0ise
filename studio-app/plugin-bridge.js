/* Loads the pure plugin checks (shared with the Effects app and tools/n0fx-validate.mjs) for Studio's classic scripts.
   Runs before studio-app/plugins.js because module and defer scripts execute in document order. */
import {validatePlugin,hashPlugin,API_VERSION,LIMITS} from '../src/plugins.js';
import {build,parse,VARIABLES,FUNCTIONS} from '../src/adjexpr.js';
window.StudioPluginCore = {validatePlugin,hashPlugin,API_VERSION,LIMITS,build,parse,VARIABLES,FUNCTIONS};
