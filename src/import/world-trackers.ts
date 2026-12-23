import catalog from '../data/world-trackers.json';
import { worldTrackersSchema, type Progress } from '../schema';
import { list, level } from './values';

// Tome quantity IDs and their account-option indices in the game save.
const optionQuantities:Record<number,number>={
 8:198,9:208,12:201,14:172,18:200,20:203,25:199,27:204,28:205,29:206,
 31:211,32:212,33:213,34:214,35:215,36:209,44:224,54:217,63:210,79:222,
 84:262,85:279,89:356,95:369,100:445,101:446,106:443,113:498,117:594
};
export function importWorldTrackers(raw:Record<string,any>,slots:number[],progress:Progress){
 const tracker=worldTrackersSchema.parse(progress.worldTrackers||{});
 const kills=slots.map(i=>list(raw['KLA_'+i]));
 let count=0;
 for(const mob of catalog.death){
  // Toolbox derives kills from the first portal requirement minus the remaining kills.
  if(!kills.length)continue;
  const remaining=kills.map(row=>list(row[mob.map])[0]);
  if(remaining.some(v=>v===undefined||v===null||!Number.isFinite(Number(v))))continue;
  tracker.deathKills[mob.id]=remaining.reduce((sum,v)=>sum+Math.max(0,mob.goal-Number(v)),0);
  count++;
 }
 const sum=(values:unknown[])=>values.reduce<number>((n,v)=>n+level(v),0);
 if(slots.length){
  progress.accountLevel=slots.reduce((n,i)=>n+level(list(raw['Lv0_'+i])[0]),0);
  tracker.tomeQuantities['5']=progress.accountLevel;
  const levels=slots.map(i=>list(raw['Lv0_'+i]));
  if(levels.every(row=>row.length>1))tracker.tomeQuantities['11']=levels.reduce((n,row)=>n+sum(row.slice(1,20)),0);
 }
 const stamps=list(raw.StampLv??raw.StampLevel);
 if(stamps.length)tracker.tomeQuantities['0']=stamps.reduce((n,row)=>n+sum(list(row)),0);
 const cauldrons=list(raw.CauldronInfo);
 if(cauldrons.length>=5){
  tracker.tomeQuantities['22']=cauldrons.slice(0,4).reduce((n,row)=>n+sum(list(row)),0);
  tracker.tomeQuantities['23']=sum(list(cauldrons[4]));
 }
 const options=list(raw.OptLacc??raw.OptionsListAccount??raw.AccountOptions);
 const option=(i:number)=>options[i]!==undefined&&Number.isFinite(Number(options[i]))?Number(options[i]):undefined;
 for(const [id,index] of Object.entries(optionQuantities)){
  const value=option(index);if(value!==undefined)tracker.tomeQuantities[id]=Math.max(0,value);
 }
 for(const [id,index] of [[30,207],[47,220],[56,218]]){
  const value=option(index);if(value!==undefined)tracker.tomeQuantities[String(id)]=Math.max(0,1000-value);
 }
 const crystal=option(202);if(crystal!==undefined&&crystal>0)tracker.tomeQuantities['16']=1/crystal;
 const crop=option(219);if(crop!==undefined&&crop>=0&&crop<1024)tracker.tomeQuantities['67']=Math.pow(2,crop);
 const memory=option(353);if(memory!==undefined)tracker.tomeQuantities['94']=Math.round(Math.min(12,Math.max(0,memory))+1);
 const bean=option(221);if(bean!==undefined)tracker.tomeQuantities['78']=Math.max(0,bean);
 if(options[196]!==undefined)tracker.tomePages.second=Number(options[196])===1;
 if(options[197]!==undefined)tracker.tomePages.third=Number(options[197])===1;
 if(count&&count===catalog.death.length){
  tracker.tomeQuantities['38']=catalog.death.reduce((n,m)=>n+Math.ceil(Math.log(Math.max(tracker.deathKills[m.id]||0,1))/2.30259),0);
 }
 progress.worldTrackers=tracker;
 return count;
}
