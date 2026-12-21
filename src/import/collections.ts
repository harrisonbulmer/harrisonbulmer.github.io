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
 if(options[437]!==undefined)c.vaultDarts=level(options[437]);
 const sushi=list(raw.Sushi);
 if(sushi.length){
  const discovered=list(sushi[5]);
  let unique=0;
  while(unique<64&&discovered[unique]!==undefined&&Number(discovered[unique])>=0)unique++;
  // Toolbox's sushi bonuses 38 and 47 unlock at 39 and 48 unique sushi.
  c.vaultDiscount=unique>47?50:unique>38?25:0;
 }
 const companion=record(envelope.companion??envelope.companions??raw.Companions??raw.Companion);
 const copies=companion.l??companion.list;
 const hasPets=copies!==undefined;
 if(hasPets){
  const counts:Record<string,number>={},upgraded:Record<string,boolean>={};
  for(const copy of list(copies)){
   const obj=record(copy);
   const fields=typeof copy==='string'?copy.split(','):[];
   const ix=String(fields[0]??obj.index??'');
   if(!/^\d+$/.test(ix)||!planning.pets.some(p=>p.index===Number(ix)))continue;
   const count=fields.length?1:level(obj.copies??obj.count??(obj.acquired?1:0));
   if(!count)continue;
   counts[ix]=(counts[ix]||0)+count;pets+=count;
   if(level(fields[4]??obj.level)>0)upgraded[ix]=true;
  }
  c.pets=counts;c.petUpgraded=upgraded;
  const snake=planning.pets.find(p=>p.index===99);
  const tokensOwned=[605,615,674].reduce((n,i)=>n+Math.min(1,level(options[i])),0);
  const tokenText=String(options[606]??'');
  const tokens=tokenText&&tokenText!=='0'?tokenText.split(','):[];
  const snakeToken=tokens.length<=tokensOwned&&tokens.includes('99');
  c.vaultCompanion=snake&&(counts['99']||snakeToken)?(upgraded['99']?snake.upgradedBonus:snake.bonus):0;
 }
 return {vault,fund,sets,pets,hasPets};
}
