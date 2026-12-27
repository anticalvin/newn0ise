// Route gameplay progress (not account or settings) into an isolated per-tab,
// in-memory store for a private online preview. Set before game constructors;
// the mode stays isolated through the entire document lifetime, including exit.
let ephemeral=false;
const memory=new Map();
export function useEphemeralGameStorage(){ephemeral=true;memory.clear();}
export function isEphemeralGame(){return ephemeral;}
export const gameStorage=Object.freeze({
  getItem(key){return ephemeral?(memory.get(String(key))??null):globalThis.localStorage.getItem(key);},
  setItem(key,value){if(ephemeral)memory.set(String(key),String(value));else globalThis.localStorage.setItem(key,value);},
  removeItem(key){if(ephemeral)memory.delete(String(key));else globalThis.localStorage.removeItem(key);}
});
