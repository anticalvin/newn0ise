// Fixed, local-only app catalog shared by the Orchard desktop and the Mzansi
// host. App IDs request a native game panel; they never carry arbitrary data.
export const MZ_DESKTOP_APPS=Object.freeze([
 ['home','Bree','Account overview','finder'],['missions','Dispatch','Work and missions','note'],
 ['operations','Depot','Local owned storage and dispatch','folder'],['things','Vault','Inventory','folder'],['market','Stoep Market','List · sell · track','board'],
 ['wardrobe','Closet','Outfits','person'],['map','Atlas','City map','nodes'],
 ['music','Needle','Record player','living'],['save','Save','Keep your progress','disk'],
 ['messages','Messages','Your in-world phone conversations','note'],['weather','Weather','Live local game conditions','moon'],
 ['wallet','EishBank','Available balance and recent game activity','disk'],
].map(Object.freeze));
export const MZ_DESKTOP_IDS=new Set(MZ_DESKTOP_APPS.map(([id])=>'mz-'+id));
