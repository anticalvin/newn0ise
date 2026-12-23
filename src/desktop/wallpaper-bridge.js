// The Room preview and Orchard use the same finite wallpaper catalog and saved
// desktop record. The host protocol carries an index, never URLs or window data.
import {WALLS} from './icons.js';
import {KEY,load} from './store.js';
export const WALLPAPER_MESSAGE='n0.desktop.wallpaper';
export const DESKTOP_STORAGE_KEY=KEY;
export const validWallpaper=i=>Number.isInteger(i)&&i>=0&&i<WALLS.length;
export function savedWallpaper(storage){
  const i=load(storage).state.wall;
  return validWallpaper(i)?i:0;
}
