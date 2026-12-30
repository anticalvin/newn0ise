// Original recurring signs in two different dreams. Stable data, not generated
// dialogue, stored personal memories, rewards, quests or hidden progression.
export const JOURNEY_MOTIFS=Object.freeze([
 Object.freeze({id:'clock',name:'The waiting clock',tone:'#e6c496',note:'The hands have lost their hour. You can stop without falling behind.'}),
 Object.freeze({id:'letters',name:'The unsent letters',tone:'#ecb8a1',note:'A small row of sealed envelopes. None has an address, and none has to be opened.'}),
 Object.freeze({id:'ring',name:'The hollow horizon',tone:'#9fced4',note:'The same ring looks different from every angle. Look through it, then look back.'}),
 Object.freeze({id:'lamp',name:'The folded light',tone:'#e1d5a7',note:'A little light is waiting on the other side. The way back is still there.'}),
]);
export const INTERLINE_CHAPTERS=Object.freeze([
 'Departure','A place to wait','Rooms without owners','Borrowed daylight','The long evening','Familiar things','A quieter distance','The return'
]);
const mod=(n,k)=>((n%k)+k)%k;
export const motifAt=n=>JOURNEY_MOTIFS[mod(n,JOURNEY_MOTIFS.length)];
export function interlineWaymark(n,half,width){
 const chapter=Math.floor(n/32),station=n%8===0||n===255,ordinal=Math.floor(n/8);
 const side=mod(ordinal+chapter,2)?1:-1,z=(side>0?-1:1)*half*.30,motif=motifAt(ordinal+chapter);
 return {chapter,chapterName:INTERLINE_CHAPTERS[chapter],station,side,z,x:side*(width-1.18),stand:side*(width-2.25),motif,
  next:n===255?null:Math.min(255,Math.floor(n/8+1)*8),phase:chapter/7};
}
export function forestMood(z){
 // Continuous even across rebases, direction changes and chunk boundaries.
 const light=.5+.5*Math.sin(z*.0023+.24),mist=.5+.5*Math.cos(z*.0016+.9);
 return {light,mist};
}
