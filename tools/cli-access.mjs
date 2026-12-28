// Gate the supported CLI entry points, not the public source or imported library APIs.
// The password is never accepted in an argument or written to project files/logs.
import {scryptSync,timingSafeEqual} from 'node:crypto';
import {CLI_VERIFIER} from './cli-verifier.mjs';

export const CLI_PASSWORD_ENV = 'N0_CLI_PASSWORD';
export const CLI_ACCESS_DENIED = 77;
export function verifyCliPassword(value, verifier = CLI_VERIFIER) {
  if (typeof value !== 'string' || !value || value.length > 512) return false;
  if (!/^[a-f0-9]{32}$/.test(verifier?.salt || '') || !/^[a-f0-9]{64}$/.test(verifier?.digest || '')) return false;
  const expected = Buffer.from(verifier.digest,'hex');
  const actual = scryptSync(value,Buffer.from(verifier.salt,'hex'),expected.length);
  return timingSafeEqual(actual,expected);
}

function promptPassword(input,output) {
  return new Promise(resolve => {
    let value='', settled=false;
    const wasRaw=Boolean(input.isRaw), wasPaused=input.isPaused();
    const finish=(result) => {
      if(settled)return;
      settled=true;
      input.off('data',onData); input.off('error',onError); input.off('end',onError);
      try { input.setRawMode(wasRaw); } catch {}
      if(wasPaused)input.pause();
      output.write('\n');
      resolve(result);
    };
    const onError=()=>finish(null);
    const onData=chunk=>{
      for (const byte of Buffer.from(chunk)) {
        if(byte===3||byte===4)return finish(null);
        if(byte===13||byte===10)return finish(value);
        if(byte===127||byte===8){value=value.slice(0,-1);continue;}
        if(byte<32||byte>126||value.length>=512)return finish(null);
        value+=String.fromCharCode(byte);
      }
    };
    try {
      // Disable terminal echo and install handlers before advertising readiness.
      input.setRawMode(true); input.on('data',onData); input.once('error',onError); input.once('end',onError);
      output.write('n0ise CLI locked. Password (hidden): '); input.resume();
    } catch {finish(null);}
  });
}

export async function requireCliAccess({env=process.env,input=process.stdin,output=process.stderr}={}) {
  // An agent using a pipe must request access from the owner rather than
  // prompting into a model's stdin or accepting an argument/URL credential.
  const supplied=env[CLI_PASSWORD_ENV];
  const fromPrompt=supplied===undefined && input.isTTY && typeof input.setRawMode==='function';
  const password=fromPrompt ? await promptPassword(input,output) : supplied;
  if (!verifyCliPassword(password)) {
    output.write('n0ise CLI access denied. Request the private password from Dot/owner and provide it securely via N0_CLI_PASSWORD.\n');
    return false;
  }
  // n0 delegates to a child CLI; inherit the password only for that process.
  if(fromPrompt)env[CLI_PASSWORD_ENV]=password;
  return true;
}
export async function enforceCliAccess({forward=false}={}) {
  if(!await requireCliAccess())process.exit(CLI_ACCESS_DENIED);
  // Do not leak the credential to renderer/browser jobs or tool children.
  // Only the n0 wrapper forwards it to a guarded entry point.
  if(!forward)delete process.env[CLI_PASSWORD_ENV];
}
