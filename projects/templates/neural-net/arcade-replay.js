// Shared ranked input codec and exact native arcade rule simulation. No canvas,
// browser storage, or client-submitted score in this protocol.
import {GAMES} from './arcade.js';
export const RANK_VERSION=1, RANK_HZ=60, RANK_MAX_TICKS=60*60*10, RANK_CHUNK=30, RANK_MAX_CHUNK=60;
export const rankedGame=id=>typeof id==='string'&&Object.hasOwn(GAMES,id);
const axis=v=>Number.isFinite(v)?Math.round(Math.max(-1,Math.min(1,v))*127):0;
export const packInput=i=>[axis(i.x),axis(i.y),(i.a?1:0)|(i.b?2:0)];
export const validInput=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isInteger)&&Math.abs(a[0])<=127&&Math.abs(a[1])<=127&&a[2]>=0&&a[2]<=3;
export const unpackInput=a=>({x:a[0]/127,y:a[1]/127,a:!!(a[2]&1),b:!!(a[2]&2)});
export class ArcadeReplay {
 constructor(game,seed){if(!rankedGame(game)||!Number.isInteger(seed)||seed<1||seed>0x7fffffff)throw Error('Invalid ranked replay');this.game=game;this.g=new GAMES[game].make(seed);this.tick=0;this.was=true;}
 step(a){if(this.g.over||this.tick>=RANK_MAX_TICKS||!validInput(a))return false;const q=unpackInput(a);q.ta=q.a&&!this.was;this.was=q.a;this.g.snd=null;this.g.step(1/RANK_HZ,q);this.tick++;return true;}
 get over(){return this.g.over===true;}
 get score(){return this.over&&Number.isSafeInteger(this.g.score)&&this.g.score>=0?this.g.score:null;}
}
