/* Loads Studio's own document/adjustment/font code into a vm context so the design server compiles with the real constructors and validation. */
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)),'..','..');
const read = n => readFileSync(join(root,'studio-app',n+'.js'),'utf8');
export const Design = runInNewContext(
  ['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document','fonts','design-spec'].map(read).join('\n')+'\n;StudioDesign',
  {crypto:webcrypto,structuredClone,Buffer,document:{},console});
/* the tool registry (studio-app/registry.js) loaded the same way: pure project-JSON editing, no DOM */
export const Registry = runInNewContext(
  ['graph-model','curves','adjust','looks','lutlib','blend','layerfx','procgraph','anim','document','fonts','registry','registry-layout','registry-compose','effect-catalog','registry-motion'].map(read).join('\n')+'\n;StudioRegistry',
  {crypto:webcrypto,structuredClone,Buffer,document:{},console});
export const repoRoot = root;
