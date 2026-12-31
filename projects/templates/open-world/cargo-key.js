// Identity is not model, paint, plate text, position, or garage-array index.
export const validCargoId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
export const cargoAt=id=>validCargoId(id)?'car:'+id:null;
export const isCargoAt=at=>at==='car'||typeof at==='string'&&at.startsWith('car:');
export const cargoIdOf=at=>isCargoAt(at)&&validCargoId(at.slice(4))?at.slice(4):null;
export const newCargoId=()=>globalThis.crypto?.randomUUID?.()||null;
