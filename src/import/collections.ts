import type { Entry, Progress, CollectionProgress, SystemsProgress } from '../schema';
import catalog from '../data/alchemy-construction.json';
import planning from '../data/planning-catalog.json';
import index from '../data/toolbox-index.json';
import { list, record, normalize, level } from './values';
import { statueIndex } from '../statue-index';

export function importStampsAndStatues(raw:Record<string,any>,progress:Progress,entries:Entry[],slots:number[]){
 let stamps=0,statues=0;
 const stampRows=list(raw.StampLv??raw.StampLevel);
 for(const entry of entries.filter(e=>e.kind==='stamp')){
  const pos=(index.stampIndex as Record<string,{group:number;index:number}>)[normalize(entry.name)];
  const row=pos?list(stampRows[pos.group]):[];
  if(pos&&row[pos.index]!==undefined){progress.levels[entry.id]=level(row[pos.index]);stamps++;}
 }
 const grades=list(raw.StuG??raw.StatueG);
 const rows=slots.map(i=>list(raw['StatueLevels_'+i]));
 for(const entry of entries.filter(e=>e.kind==='statue')){
  const ix=statueIndex(entry.name);
  if(ix===undefined)continue;
  const values=rows.filter(row=>row[ix]!==undefined).map(row=>list(row[ix])[0]).filter(v=>v!==undefined);
  if(values.length){progress.levels[entry.id]=Math.max(...values.map(level));statues++;}
  if(grades[ix]!==undefined)progress.tiers[entry.id]=level(grades[ix])>=3?'Zenith':level(grades[ix])===2?'Onyx':level(grades[ix])===1?'Gold':'Normal';
 }
 return {stamps,statues};
}

export function importAlchemy(raw:Record<string,any>,systems:SystemsProgress,collections:CollectionProgress){
 let bubbles=0,vials=0,upgrades=0;
 const rows=list(raw.CauldronInfo);
 for(const entry of catalog.bubbles){
  const group=['Orange','Green','Purple','Yellow'].indexOf(entry.category);
  const pos=(index.bubbleIndex as Record<string,{group:number;index:number}>)[normalize(entry.name)+'-'+group];
  const row=pos?list(rows[pos.group]):[];
  if(pos&&row[pos.index]!==undefined){systems.bubbles[entry.id]=level(row[pos.index]);bubbles++;}
 }
 const vialRow=list(rows[4]);
 for(const entry of catalog.vials){
  const ix=(index.vialIndex as Record<string,number>)[normalize(entry.name.split(/[\[(]/)[0])];
  if(ix!==undefined&&vialRow[ix]!==undefined){systems.vials[entry.id]=level(vialRow[ix]);vials++;}
 }
 const p2w=list(raw.CauldronP2W);
 const groups=[...Array.from({length:4},(_,i)=>({key:'cauldron-'+i,row:list(p2w[0]),offset:i*3,count:3})),
  ...Array.from({length:4},(_,i)=>({key:'liquid-'+i,row:list(p2w[1]),offset:i*2,count:2})),
  {key:'vial',row:list(p2w[2]),offset:0,count:2},{key:'player',row:list(p2w[3]),offset:0,count:2}];
 for(const group of groups)for(let j=0;j<group.count;j++)if(group.row[group.offset+j]!==undefined){
  collections.alchemyUpgrades[group.key+'-'+j]=level(group.row[group.offset+j]);upgrades++;
 }
 return {bubbles,vials,upgrades};
}

export function importAccountCollections(raw:Record<string,any>,envelope:Record<string,any>,c:CollectionProgress){
 let vault=0,fund=0,sets=0,pets=0;
 const vaultRow=list(raw.UpgVault);
 for(const u of planning.vault)if(vaultRow[u.index]!==undefined){c.vault[u.index]=level(vaultRow[u.index]);vault++;}
 const fundRows=list(raw.ResFund);
 for(const tab of planning.resourceFund){const row=list(fundRows[tab.tab]);
  for(const u of tab.upgrades)if(row[u.index]!==undefined){c.resourceFund[u.id]=level(row[u.index])>0;fund++;}
 }
 const options=list(raw.OptLacc??raw.OptionsListAccount??raw.AccountOptions);
 if(options[379]!==undefined){const handed=new Set(String(options[379]).split(','));
  for(const set of planning.sets){c.armorSets[set.id]=handed.has(set.id);sets++;}
 }
 const companion=record(envelope.companion??raw.Companions??raw.Companion);
 if(companion.l!==undefined){c.pets={};for(const copy of list(companion.l)){
  const ix=String(copy).split(',')[0];if(/^\d+$/.test(ix)&&planning.pets.some(p=>p.index===Number(ix))){c.pets[ix]=(c.pets[ix]||0)+1;pets++;}
 }}
 return {vault,fund,sets,pets,hasPets:companion.l!==undefined};
}
