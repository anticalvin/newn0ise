// LEVIATHAN: a flagship configuration of the shared CORE open-world runtime (same geo manager, streamer, sim, vehicles and character as South Africa and Blank).
// It is data plus a few runtime knobs, not a second engine. Everything it reads is the real Cape Town import (OSM roads and buildings, Terrarium DEM); nothing here claims survey accuracy.
export const LEVIATHAN = {
  id: 'leviathan',
  name: 'LEVIATHAN',
  // Salt River / Woodstock / Observatory, Cape Town. Chosen from the import's densest tiles (tile 0_5 and 1_5 hold 1,226 and 2,169 buildings, 472 and 488 road ways)
  // because it mixes main roads (Victoria Rd, Main Rd), residential grid, light industry and the rail line. Coordinates are a spawn hint, not a surveyed landmark.
  spawn: { lat: -33.9272, lon: 18.4466, region: 'capetown' },
  time: 17.3,                                   // late afternoon light
  population: { density: 2.6, maxCarsPerTile: 30, maxPedsPerTile: 40, maxActors: 1100 },   // vs 1.0, 14, 18, 700 for plain South Africa
  hint: 'LEVIATHAN · Salt River, Cape Town · F drives a car · V changes vehicle · K street run · M for the map',
};

export function leviathanOpts() { return { ...LEVIATHAN.spawn, profile: 'leviathan' }; }
