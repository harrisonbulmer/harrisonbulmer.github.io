import type { Character, Entry, PrinterCell, Progress, SystemsProgress } from './schema';
import { emptySystems } from './systems-engine';
import index from './data/toolbox-index.json';
import catalog from './data/alchemy-construction.json';
import locations from './data/source-locations.json';
import talentCatalog from './data/talent-catalog.json';
import planning from './data/planning-catalog.json';
import { emptyCollections } from './schema';

const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function decoded(v:unknown):any{
 if(typeof v!=='string')return v;
 try{return JSON.parse(v);}catch{return v;}
}
const list=(v:unknown):any[]=>{const a=decoded(v);return Array.isArray(a)?a.map(decoded):[];};
const record=(v:unknown):Record<string,any>=>{const a=decoded(v);return a&&typeof a==='object'&&!Array.isArray(a)?a:{};};
const level=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0;};
const rawItemsByName=new Map(Object.entries(index.itemNames).map(([raw,name])=>[norm(name),raw]));
const cardsByRaw=new Map(Object.values(index.cardIndex).map(c=>[c.raw,c]));
const statueAliases:Record<string,string>={expbookstatue:'expstatue',dragonwarriorstatue:'dragonstatue',reefcoralstatue:'coralstatue'};
const talents=talentCatalog as Record<string,{name:string;group:string;description:string}>;
const skillNames=['','Mining','Smithing','Chopping','Fishing','Alchemy','Catching','Trapping','Construction','Worship','Cooking','Breeding','Laboratory','Sailing','Divinity','Gaming','Farming','Sneaking','Summoning','Spelunking','Research'];
const cell=(raw:unknown,rate:unknown):PrinterCell=>{
 const key=String(raw??'');
 return {item:!key||key==='0'?'':(index.itemNames as Record<string,string>)[key]||key.replaceAll('_',' '),rate:level(rate)};
};
export type ImportPreview={progress:Progress;summary:string[];warnings:string[]};
export function importToolbox(input:unknown,current:Progress,entries:Entry[],now=new Date().toISOString()):ImportPreview{
 const envelope=record(input);
 const raw=record(envelope.data||envelope);
 const nameSource=[envelope.charNames,envelope.playerNames,envelope.playernames,envelope.PlayerNames,raw.PlayerNames,raw.playerNames,raw.playernames]
  .map(decoded).find(v=>Array.isArray(v)&&v.length||v&&typeof v==='object'&&Object.keys(v).length);
 const names:Record<number,unknown>=Array.isArray(nameSource)?nameSource:record(nameSource);
 const slots=Object.keys(raw).filter(k=>/^Lv0_\d+$/.test(k)).map(k=>Number(k.slice(4))).sort((a,b)=>a-b);
 const charSlots=slots.length?slots:Object.keys(names).map(Number).filter(i=>Number.isInteger(i)&&raw['Lv0_'+i]!==undefined);
 if(!charSlots.length&&!raw.CauldronInfo&&!raw.StampLv&&!raw.StampLevel&&!raw.Print&&!raw.UpgVault&&!raw.ResFund)throw Error('This does not look like a supported Idleon save. Use Toolbox’s Raw Game JSON or Copy for Support export.');
 const warnings:string[]=[];
 const progress:Progress=structuredClone(current);
 const systems:SystemsProgress=structuredClone(current.systems||emptySystems());
 const grid=structuredClone(systems.printerGrid||{extraColumns:0,rows:{}});
 let charCount=0,stampCount=0,bubbleCount=0,vialCount=0,statueCount=0,cardCount=0,buildingCount=0,printCount=0;
 const cardIdByRaw=new Map<string,string>();
 for(const e of entries.filter(e=>e.kind==='card')){
  const itemRaw=rawItemsByName.get(norm(e.name.replace(/ Card$/i,'')));
  const pos=(index.cardIndex as Record<string,{raw:string}>)[norm(e.name)]||(itemRaw?cardsByRaw.get(itemRaw):undefined);
  if(pos)cardIdByRaw.set(pos.raw,e.id);
 }
 const characters:Character[]=[];
 for(const i of charSlots){
  const lv=list(raw['Lv0_'+i]);
  const rawName=names[i];
  const name=typeof rawName==='string'&&rawName.trim()?rawName.trim():'Player '+(i+1);
  const old=progress.characters.find(c=>norm(c.name)===norm(name))||progress.characters.find(c=>c.id.startsWith('toolbox-'+i+'-')&&/^(Player|Character) \d+$/i.test(c.name));
  const classId=Number(decoded(raw['CharacterClass_'+i]??raw['Class_'+i]));
  const mapId=String(decoded(raw['CurrentMap_'+i])??'');
  const map=index.maps[mapId as keyof typeof index.maps]||'';
  const loc=(locations as Record<string,{world:number}[]>)['place '+map.toLowerCase()];
  const skills={...(old?.skills||{})};
  lv.forEach((v,j)=>{if(skillNames[j])skills[skillNames[j]]=level(v);});
  const c:Character={id:old?.id||'toolbox-'+i+'-'+norm(name),name,className:index.classes[classId]&& !['0','Nope','Filler'].includes(index.classes[classId])?index.classes[classId]:old?.className||'Beginner',
   world:loc?.[0]?.world||old?.world||1,map:map||old?.map||'',combat:level(lv[0]),skills,preset:old?.preset||'',notes:old?.notes||'',
   ...(old?.statValues?{statValues:old.statValues}:{}),...(old?.cardLoadouts?{cardLoadouts:old.cardLoadouts}:{})};
  if(old?.equipment)c.equipment=old.equipment;
  if(old?.talentPresets)c.talentPresets=old.talentPresets;
  const primary=list(raw['PVStatList_'+i]);
  if(primary.length>=4){
   c.statValues={...c.statValues};
   ['Strength','Agility','Wisdom','Luck'].forEach((stat,j)=>{c.statValues![stat]=level(primary[j]);});
  }
  const equip=list(raw['EquipOrder_'+i]);
  if(equip.length>=3){
   const names=(v:unknown)=>list(v).map(x=>typeof x==='string'&&x!=='Blank'&&x!=='0'?((index.itemNames as Record<string,string>)[x]||x.replaceAll('_',' ')):'');
   c.equipment={armor:names(equip[0]),tools:names(equip[1]),food:names(equip[2])};
  }
  const talentLevels=(v:unknown)=>{
   const data=decoded(v);
   const out:Record<string,number>={};
   if(data&&typeof data==='object')for(const [j,n] of Object.entries(data)){
    if(talents[j]&&level(n)>0)out[talents[j].name]=level(n);
   }
   return out;
  };
  const mainTalents=decoded(raw['SL_'+i]);
  const presets=list(raw['SLpre_'+i]);
  if(mainTalents&&typeof mainTalents==='object'){
   c.talentPresets=[{name:'Current talents',levels:talentLevels(mainTalents)},...presets.map((p,j)=>({name:'Preset '+(j+1),levels:talentLevels(p)}))];
  }
  const cardPresets=list(raw['CardPreset_'+i]);
  const currentCards=list(raw['CardEquip_'+i]);
  const cardIds=(v:unknown)=>list(v).slice(0,8).map(x=>cardIdByRaw.get(String(x))||'');
  if(cardPresets.length)c.cardLoadouts=cardPresets.map((p,j)=>({name:'Preset '+(j+1),cardIds:cardIds(p)}));
  else if(currentCards.length)c.cardLoadouts=[{name:'Current cards',cardIds:cardIds(currentCards)}];
  if(!loc)warnings.push('World could not be inferred for '+name+'; review its world.');
  characters.push(c);charCount++;
  const grades=list(raw.StuG||raw.StatueG);
  const statueLevels=list(raw['StatueLevels_'+i]);
  if(statueLevels.length){
   for(const e of entries.filter(e=>e.kind==='statue')){
    const key=norm(e.name);
    const ix=(index.statueIndex as Record<string,number>)[statueAliases[key]||key];
    if(ix===undefined)continue;
    const pair=list(statueLevels[ix]);
    if(pair.length){progress.levels[e.id]=Math.max(progress.levels[e.id]||0,level(pair[0]));statueCount++;}
    if(grades[ix]!==undefined)progress.tiers[e.id]=level(grades[ix])>=2?'Onyx':level(grades[ix])===1?'Gold':'Normal';
   }
   if(grades.some(g=>level(g)>=3))warnings.push('Zenith statue grades are shown as Onyx in this tracker.');
  }
 }
 if(characters.length){
  const ids=new Set(characters.map(c=>c.id));
  progress.characters=[...characters,...progress.characters.filter(c=>!ids.has(c.id))];
 }
 const stamps=list(raw.StampLv||raw.StampLevel);
 for(const e of entries.filter(e=>e.kind==='stamp')){
  const pos=(index.stampIndex as Record<string,{group:number;index:number}>)[norm(e.name)];
  const row=pos?list(stamps[pos.group]):[];
  if(pos&&row[pos.index]!==undefined){progress.levels[e.id]=level(row[pos.index]);stampCount++;}
 }
 const alchemy=list(raw.CauldronInfo);
 for(const e of catalog.bubbles){
  const group=['Orange','Green','Purple','Yellow'].indexOf(e.category);
  const pos=(index.bubbleIndex as Record<string,{group:number;index:number}>)[norm(e.name)+'-'+group];
  const row=pos?list(alchemy[pos.group]):[];
  if(pos&&row[pos.index]!==undefined){systems.bubbles[e.id]=level(row[pos.index]);bubbleCount++;}
 }
 const vials=list(alchemy[4]);
 for(const e of catalog.vials){
  const ix=(index.vialIndex as Record<string,number>)[norm(e.name.split(/[\[(]/)[0])];
  if(ix!==undefined&&vials[ix]!==undefined){systems.vials[e.id]=level(vials[ix]);vialCount++;}
 }
 const towers=list(raw.TowerInfo||raw.Tower);
 for(const e of catalog.buildings){
  const ix=(index.buildingIndex as Record<string,number>)[norm(e.name)];
  if(ix!==undefined&&towers[ix]!==undefined){systems.buildings[e.id]=level(towers[ix]);buildingCount++;}
 }
 const cards=record(list(raw.Cards)[0]||raw.Cards0);
 for(const e of entries.filter(e=>e.kind==='card')){
  const itemRaw=rawItemsByName.get(norm(e.name.replace(/ Card$/i,'')));
  const pos=(index.cardIndex as Record<string,{raw:string;perTier:number}>)[norm(e.name)]||(itemRaw?cardsByRaw.get(itemRaw):undefined);
  if(!pos||cards[pos.raw]===undefined)continue;
  const amount=Number(cards[pos.raw])||0;
  let rank=amount>0?1:0;
  for(let i=0;i<6;i++){
   const factor=i+1+Math.floor(i/3)+16*Math.floor(i/4)+100*Math.floor(i/5);
   if(amount>(pos.raw==='Boss3B'?1.5:pos.perTier)*factor*factor)rank=i+2;
  }
  progress.levels[e.id]=rank;cardCount++;
 }
 if(cardCount)warnings.push('Card stars use quantity thresholds. Special cardifier bonuses may need manual adjustment.');
 const printing=list(raw.Print||raw.Printer),extra=list(raw.PrinterXtra||raw.PrinterXtra);
 if(printing.length>5){
  charSlots.forEach((i,position)=>{
   const c=characters[position];if(!c)return;
   const row=printing.slice(5+i*14,5+(i+1)*14);
   if(row.length<14)return;
   const held=Array.from({length:5},(_,j)=>cell(row[j*2],row[j*2+1]));
   const more=extra.slice(i*10,i*10+10);
   for(let j=0;j<5;j++)held.push(cell(more[j*2],more[j*2+1]));
   const active=[cell(row[10],row[11]),cell(row[12],row[13])];
   grid.rows[c.id]={held,printing:active};
   for(let j=0;j<5;j++)if(held[j+5].item)grid.extraColumns=Math.max(grid.extraColumns,j+1);
   printCount+=active.filter(p=>p.item).length;
  });
  systems.printerGrid=grid;
  warnings.push('Imported printer rates are base sample rates. Game multipliers can change displayed output. Extra empty columns may need manual unlocking.');
 }
 progress.systems=systems;
 const collections=structuredClone(progress.collections||emptyCollections());
 const vault=list(raw.UpgVault); let vaultCount=0,upgradeCount=0,fundCount=0,setCount=0,petCount=0;
 if(vault.length)for(const u of planning.vault)if(vault[u.index]!==undefined){collections.vault[u.index]=level(vault[u.index]);vaultCount++;}
 const fund=list(raw.ResFund);
 if(fund.length)for(const tab of planning.resourceFund){const row=list(fund[tab.tab]);if(!row.length)continue;
  for(const u of tab.upgrades)if(row[u.index]!==undefined){collections.resourceFund[u.id]=level(row[u.index])===1;fundCount++;}}
 const p2w=list(raw.CauldronP2W);
 const upgradeRows=[...Array.from({length:4},(_,i)=>({key:'cauldron-'+i,row:list(p2w[0]),offset:i*3,count:3})),
  ...Array.from({length:4},(_,i)=>({key:'liquid-'+i,row:list(p2w[1]),offset:i*2,count:2})),
  {key:'vial',row:list(p2w[2]),offset:0,count:2},{key:'player',row:list(p2w[3]),offset:0,count:2}];
 for(const row of upgradeRows)for(let j=0;j<row.count;j++)if(row.row[row.offset+j]!==undefined){collections.alchemyUpgrades[row.key+'-'+j]=level(row.row[row.offset+j]);upgradeCount++;}
 const options=list(raw.OptionsListAccount||raw.AccountOptions);
 if(options[379]!==undefined){const handed=new Set(String(options[379]).split(','));for(const set of planning.sets){collections.armorSets[set.id]=handed.has(set.id);setCount++;}}
 const companion=record(envelope.companion||raw.Companions||raw.Companion);
 if(Array.isArray(companion.l)){collections.pets={};for(const copy of companion.l){const ix=String(copy).split(',')[0];if(/^\d+$/.test(ix)){collections.pets[ix]=(collections.pets[ix]||0)+1;petCount++;}}}
 progress.collections=collections;
 const summary=[charCount+' characters',stampCount+' stamps',statueCount+' statue levels',bubbleCount+' bubbles',vialCount+' vials',upgradeCount+' alchemy upgrades',vaultCount+' vault levels',fundCount+' resource fund entries',setCount+' armour sets',petCount+' pets',buildingCount+' buildings',cardCount+' cards',printCount+' active prints'].filter(s=>!s.startsWith('0 '));
 return {progress,summary,warnings:[...new Set(warnings)]};
}
