// Mzansi simulation time only. The ordinary play day is one real hour;
// the world editor deliberately retains its 90-second inspection cycle.
export const MZ_DAY_SECONDS=3600;
export const MZ_DAY_RATE=1/MZ_DAY_SECONDS;
export const MZ_EDIT_DAY_RATE=1/90;
const wrap=h=>(h%24+24)%24;

// Natural progression uses the actual frame delta; do not quantise sun
// motion to the much slower shop, lamp and window-occupancy work.
export function tickDayClock(world,dt) {
  if(world.startupPending||!(dt>0)||!Number.isFinite(dt))return;
  if(world.dayRate>0){
    const env=world.a.env;
    env.set({time:wrap(env.p.time+24*dt*world.dayRate)},{clock:true});
  }
  world.t.env+=dt;
  if(world.t.env>=2){world.t.env%=2;world.nightfall();}
}
