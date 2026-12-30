export const FOREST_ID='~forest:drive';
export function attachForest(worlds,make,sym){
 const road=worlds.road,reservoir=worlds.reservoir;
 road.anchors.forest=[4,29,0];road.links.forest=sym(7.5,29,[FOREST_ID,'start'],'Drive into the Green Distance',{reach:2});
 road.signs=[...(road.signs||[]),['THE GREEN DISTANCE · LOCAL DRIVE',7.5,2.4,29,0,.22]];
 reservoir.links.forest=sym(1.6,15.5,[FOREST_ID,'start'],'Return to the parked forest car',{reach:1.7});
 reservoir.signs=[...(reservoir.signs||[]),['RETURN TO FOREST CAR',1.6,1.9,15.5,0,.20]];
 worlds[FOREST_ID]=make(FOREST_ID,{name:'The Green Distance',address:'MO 01',about:'A continuous winding drive through woodland, scrub and desert',layer:'Motion',private:true,made:true,syms:[],forestDrive:true,bounds:[-3,3,-3,3],high:4,anchors:{start:[0,0,0]},links:{},sound:'field',
  look:{style:'film',ink:'#101f24',gain:[.92,1.04,1.01],vig:[.14,.20,.34],light:.56,haze:.0012,air:.004,fog:.85},
  spec:()=>({name:'The Green Distance',ground:{shape:'flat',material:'asphalt',size:4,flat:[[0,0,3,-.18]]},things:[],time:'blue hour',weather:'haze',fog:.010})});
}
