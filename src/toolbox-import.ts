import type { Entry, PrinterCell, Progress, SystemsProgress } from './schema';
import { emptySystems } from './systems-engine';
import index from './data/toolbox-index.json';
import { emptyCollections } from './schema';
import catalog from './data/alchemy-construction.json';
import { importCharacters } from './import/characters';
import { importStorage } from './import/storage';
import { importGoldenFood } from './import/golden-food';
import { list, record, normalize as norm, level, readEnvelope } from './import/values';
import { importStampsAndStatues, importAlchemy, importAccountCollections } from './import/collections';
import { importWorldTrackers } from './import/world-trackers';

const rawItemsByName=new Map(Object.entries(index.itemNames).map(([raw,name])=>[norm(name),raw]));
const cardsByRaw=new Map(Object.values(index.cardIndex).map(c=>[c.raw,c]));
const cell=(raw:unknown,rate:unknown):PrinterCell=>{
 const key=String(raw??'');
 return {item:!key||key==='0'?'':(index.itemNames as Record<string,string>)[key]||key.replaceAll('_',' '),rate:level(rate)};
};
export type ImportPreview={progress:Progress;summary:string[];warnings:string[];petStatus:{found:boolean;copies:number}};
export function importToolbox(input:unknown,current:Progress,entries:Entry[],now=new Date().toISOString()):ImportPreview{
 const {envelope,raw,names}=readEnvelope(input);
 const slots=Object.keys(raw).filter(k=>/^Lv0_\d+$/.test(k)).map(k=>Number(k.slice(4))).sort((a,b)=>a-b);
 const charSlots=slots.length?slots:Object.keys(names).map(Number).filter(i=>Number.isInteger(i)&&raw['Lv0_'+i]!==undefined);
 const petPayload=envelope.companion??envelope.companions??raw.companion??raw.Companion??raw.Companions??envelope.parsedData??envelope.account??envelope.l??envelope.list;
 if(!charSlots.length&&!raw.ChestOrder&&!raw.CauldronInfo&&!raw.StampLv&&!raw.StampLevel&&!raw.Print&&!raw.UpgVault&&!raw.ResFund&&!raw.Research&&petPayload===undefined)throw Error('This does not look like a supported Idleon save or companion export. Use Toolbox’s Copy for Support export.');
 const warnings:string[]=[];
 const progress:Progress=structuredClone(current);
 const storage=importStorage(raw);
 if(storage)progress.storage={...storage,...(storage.chests?{}:current.storage?.chests?{chests:current.storage.chests}:{})};
 const systems:SystemsProgress=structuredClone(current.systems||emptySystems());
 const grid=structuredClone(systems.printerGrid||{extraColumns:0,rows:{}});
 let stampCount=0,bubbleCount=0,vialCount=0,statueCount=0,cardCount=0,buildingCount=0,printCount=0;
 const cardIdByRaw=new Map<string,string>();
 for(const e of entries.filter(e=>e.kind==='card')){
  const itemRaw=rawItemsByName.get(norm(e.name.replace(/ Card$/i,'')));
  const pos=(index.cardIndex as Record<string,{raw:string}>)[norm(e.name)]||(itemRaw?cardsByRaw.get(itemRaw):undefined);
  if(pos)cardIdByRaw.set(pos.raw,e.id);
 }
 const {characters,charCount}=importCharacters(raw,names,charSlots,progress,cardIdByRaw,warnings);
 const goldenFood=importGoldenFood(raw,charSlots,characters.map(c=>c.id),current.goldenFood);
 if(goldenFood)progress.goldenFood=goldenFood;
 const imported=importStampsAndStatues(raw,progress,entries,charSlots);
 stampCount=imported.stamps;statueCount=imported.statues;
 const alchemyCollections=structuredClone(progress.collections||emptyCollections());
 const alchemy=importAlchemy(raw,systems,alchemyCollections);
 bubbleCount=alchemy.bubbles;vialCount=alchemy.vials;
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
 const account=importAccountCollections(raw,envelope,alchemyCollections);
 progress.collections=alchemyCollections;
 const deathNoteCount=importWorldTrackers(raw,charSlots,progress);
 if(charCount&&!names.length)warnings.push('This export has no character names. Copy the complete Toolbox support export to include them.');
 if(!account.hasPets)warnings.push(account.unrecognizedPets
  ?'Companion records were found but their format was not recognized. Existing pets were kept.'
  :'No companion data was found. Raw Game JSON usually omits pets. Use Toolbox’s Copy for Support export. Existing pets were kept.');
 else if(account.unrecognizedPets)warnings.push('Some companion records were not recognized. Review your pet collection after importing.');
 const summary=[charCount+' characters',stampCount+' stamps',statueCount+' statue levels',bubbleCount+' bubbles',vialCount+' vials',alchemy.upgrades+' alchemy upgrades',account.vault+' vault levels',account.fund+' resource fund entries',account.munchers.ranks+' muncher ranks',account.munchers.upgrades+' muncher upgrades',account.sets+' armour sets',account.pets+' pets',buildingCount+' buildings',cardCount+' cards',deathNoteCount+' Death Note entries',printCount+' active prints',(storage?.items.length||0)+' storage stacks'].filter(s=>!s.startsWith('0 '));
 return {progress,summary,warnings:[...new Set(warnings)],petStatus:{found:account.hasPets,copies:account.pets}};
}
