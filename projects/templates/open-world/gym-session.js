// Fictional sport-match clock and points. It has no world/physics dependencies:
// Mzansi adapts its existing ring and actor events, and Core can use the same
// pure competition rules. Numbers are arcade balancing values, not training advice.
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export const FORMAT = Object.freeze({ rounds: 3, active: 40, rest: 7, countdown: 3.2 });
const sec = v => Number.isFinite(v) && v > 0 ? v : 0;
export function newBout(energy=100, wind=20) {
  const capacity = clamp(72 + wind*.28, 72, 100);
  return { phase:'countdown', round:1, left:FORMAT.countdown, rounds:[], hits:[0,0], change:[0,0], start:[1,1], capacity, stamina:capacity*clamp(.55+energy*.0045,.55,1), since:2, message:'Get ready' };
}
export function canPlay(s) { return s.phase==='active'; }
export function usePoint(s) {
  if(!canPlay(s)) return false;
  if(s.stamina<12) { s.message='Recover energy'; return false; }
  s.stamina-=12; s.since=0; s.message=''; return true;
}
// s.change is percentage of starting total health lost; repeated frames with
// unchanged health never count twice. Capture at the actual bell.
export function sample(s, me, them) {
  if (!canPlay(s)) return;
  for (const [i,v] of [me,them].entries()) {
    const n=clamp(Number.isFinite(v)?v:0,0,1), loss=s.start[i]-n;
    if(loss>.0001) { s.hits[1-i]++; s.change[1-i]+=loss; }
    s.start[i]=n;
  }
}
export function bell(s, shares=s.start) {
  s.phase='active'; s.left=FORMAT.active; s.start=shares.map(x=>clamp(x,0,1)); s.hits=[0,0]; s.change=[0,0]; s.message='';
}
export function closeRound(s) {
  const [a,b]=s.change, [x,y]=s.hits;
  const winner=Math.abs(a-b)>.025 ? (a>b?0:1) : x!==y ? (x>y?0:1) : -1;
  const points=winner<0?[10,10]:winner===0?[10,9]:[9,10];
  s.rounds.push({ round:s.round, points, hits:[...s.hits], change:[...s.change] });
  s.phase=s.round>=FORMAT.rounds?'decision':'rest'; s.left=s.phase==='rest'?FORMAT.rest:0; s.message=s.phase==='rest'?'Corner break':'Final decision';
}
export function totals(s) { return s.rounds.reduce((out,r)=>[out[0]+r.points[0],out[1]+r.points[1]], [0,0]); }
export function decision(s, me, them) {
  const [a,b]=totals(s); if(a!==b) return a>b;
  if(Math.abs(me-them)>.02) return me>them;
  const [x,y]=s.rounds.reduce((o,r)=>[o[0]+r.hits[0],o[1]+r.hits[1]],[0,0]); return x>y;
}
// Transitions return a single explicit event. A giant or invalid dt cannot
// skip a round or accumulate phantom points. The host advances its normal ticks.
export function advance(s, dt) {
  const d=Math.min(.25,sec(dt));
  if(s.phase==='decision'||s.phase==='finished') return '';
  s.since+=d; s.stamina=clamp(s.stamina+(s.phase==='rest'?28:s.since>.65?17:0)*d,0,s.capacity);
  if(s.phase==='active'&&s.message==='Recover energy'&&s.stamina>=12)s.message='';
  s.left=Math.max(0,s.left-d); if(s.left>1e-8) return '';
  if(s.phase==='countdown'||s.phase==='rest') { if(s.phase==='rest') s.round++; return 'bell'; }
  closeRound(s); return s.phase;
}
export function newTraining() { return { streak:0,best:0,perfect:0,good:0,miss:0 }; }
export function scoreTraining(s,q) {
  if(q>=.6) { s.streak++; s.best=Math.max(s.best,s.streak); if(q===1)s.perfect++;else s.good++; }
  else { s.streak=0; s.miss++; }
}
export function grade(q) { return q>=.9?'S':q>=.75?'A':q>=.6?'B':q>=.4?'C':'D'; }
