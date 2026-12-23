import catalog from './data/world-trackers.json';
import { worldTrackersSchema, type Progress, type WorldTrackers } from './schema';

export const worldCatalog=catalog;
export const skullRanks:[[number,number],...[number,number][]]=[[25000,1],[100000,2],[250000,3],[500000,4],[1000000,5],[5000000,7],[100000000,10],[1000000001,20]];
export function skullProgress(kills:number,eclipse:boolean){
 const ranks=eclipse?skullRanks:skullRanks.slice(0,-1);
 const current=ranks.reduce((rank,[threshold,value])=>kills>=threshold?value:rank,0);
 const next=ranks.find(([threshold])=>kills<threshold);
 const previous=[...ranks].reverse().find(([threshold])=>kills>=threshold)?.[0]||0;
 return {rank:current,next:next?{kills:next[0],rank:next[1],remaining:next[0]-kills}:undefined,
  percent:next?Math.max(0,Math.min(100,100*(kills-previous)/(next[0]-previous))):100};
}
export function tomeScore(stat:typeof catalog.tome[number],quantity:number){
 const q=Math.max(0,quantity),x=stat.scale,log=Math.log(Math.max(q,1))/2.30259;
 const fraction=stat.curve===0?Math.pow(1.7*q/(q+x),.7):
  stat.curve===1?2.4*log/(2*log+x):
  stat.curve===2?Math.min(1,q/x):
  stat.curve===3?(q>5*x?0:Math.pow(1.2*(6*x-q)/(7*x-q),5)):
  stat.curve===4?Math.pow(2*Math.min(x,q)/(Math.min(x,q)+x),.7):0;
 const maxFraction=[Math.pow(1.7,.7),1.2,1,1.1512569953,1][stat.curve]||1;
 return {points:Math.ceil(fraction*stat.points),max:Math.ceil(maxFraction*stat.points),fraction,
  color:fraction>=.999?'blue':fraction>=.75?'gold':fraction>=.4?'silver':'bronze'};
}
export function trackersFor(progress:Progress):WorldTrackers{return worldTrackersSchema.parse(progress.worldTrackers||{});}
