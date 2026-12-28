// Test-only harness: copy CLI source to a disposable checkout, replace only
// the verifier there with a fresh test credential, and run real subprocesses.
// Production entry points never accept a test flag or the fixture password.
import {cpSync,existsSync,mkdtempSync,rmSync,statSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,scryptSync} from 'node:crypto';
import {spawnSync} from 'node:child_process';

let fixture;
export function cliFixture() {
  if(fixture)return fixture;
  const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
  const dir=mkdtempSync(join(tmpdir(),'n0-cli-test-'));
  try {
    const tools=join(dir,'tools');
    cpSync(join(root,'tools'),tools,{recursive:true});
    // Only share read-only inputs used by command tests. Never link .git,
    // private files, env configuration, output directories or home storage.
    for(const name of ['src','studio-app','assets','node_modules','examples','data','package.json','package-lock.json']){
      const source=join(root,name);
      if(existsSync(source))symlinkSync(source,join(dir,name),statSync(source).isDirectory()?'junction':'file');
    }
    const password=randomBytes(32).toString('base64url');
    const salt=randomBytes(16).toString('hex');
    const digest=scryptSync(password,Buffer.from(salt,'hex'),32).toString('hex');
    writeFileSync(join(tools,'cli-verifier.mjs'),`export const CLI_VERIFIER = Object.freeze({ salt: '${salt}', digest: '${digest}' });\n`);
    fixture={dir,password};
    process.once('exit',()=>rmSync(dir,{recursive:true,force:true}));
    return fixture;
  } catch(error){rmSync(dir,{recursive:true,force:true});throw error;}
}

export function spawnFixtureCli(entry,args,options={}){
  const {dir,password}=cliFixture();
  if(!['n0.mjs','model.mjs','design/cli.mjs','film/cli.mjs'].includes(entry))throw Error('Unsupported fixture entry point');
  return spawnSync(process.execPath,[join(dir,'tools',entry),...args],{...options,env:{...process.env,...options.env,N0_CLI_PASSWORD:password}});
}
