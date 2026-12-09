// Urban surface classes: one byte per 0.5 m paint cell on the terrain (terrain.js owns the raster and the shader). 0 = natural ground.
export const SURF = { NATURAL: 0, ASPHALT: 1, CURB: 2, SIDEWALK: 3, FOUNDATION: 4, COURTYARD: 5, PARKING: 6, DRIVEWAY: 7, PLAZA: 8, PATH: 9, LANDSCAPED: 10, PARK: 11, LAWN: 12, SOIL: 13, CONSTRUCTION: 14, BEACH: 15 };
export const SURF_NAMES = Object.keys(SURF).map(k => k.toLowerCase());
