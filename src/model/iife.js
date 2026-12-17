// Entry for assets/modelkit.js: the modeling kit as one classic script (global N0Kit) that Lab inlines into a sketch's sandboxed iframe,
// so a p5 sketch can call buildModel('box(1,1,1) | bevel(0.1)') synchronously. Nothing here touches the DOM or the network.
import { evaluate } from './eval.js';
import { fromResult, toPayload, validateMeshMessage } from './p5bridge.js';
globalThis.N0Kit = { evaluate, fromResult, toPayload, validateMeshMessage };
