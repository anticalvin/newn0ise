// The living Atlas describes authored destinations, not promised game modes.
// No simulated population counters, and no hidden private addresses.
export const ATLAS = Object.freeze([
  {id:'civilization',name:'Civilization',line:'Somewhere to belong',places:['terminal','homes','quiz','wireless','pool','street','market','bar','elm','east','laundry','records','club','roofs']},
  {id:'frontier',name:'Frontier',line:'Explore the edge of what is known',places:['moon','deep','flood','aster-basin','aster-ridge']},
  {id:'motion',name:'Motion',line:'Let the journey be the destination',places:['railway','road','unsent','~liminal:passage:0','~forest:drive']},
  {id:'dream',name:'Dream',line:'Geography follows feeling',places:['garden','still','over','hotel','small','reservoir','tvs']},
  {id:'play',name:'Play',line:'Gather, compete, and spectate',places:['ring','arcade']},
  {id:'archive',name:'Archive',line:'Experiences worth keeping',places:['stacks','museum','pictures','globe','archive','memory','cinema','long','broadcast']},
  {id:'substrate',name:'Substrate',line:'The underside of the network',places:['undernet','exchange','main']},
].map(f=>Object.freeze({...f,places:Object.freeze(f.places)})));
