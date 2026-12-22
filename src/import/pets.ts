import planning from '../data/planning-catalog.json';
import type { CollectionProgress } from '../schema';
import { decode, level, list, normalize, record } from './values';

type PetImport={found:boolean;copies:number;unrecognized:number};
const byIndex=new Map(planning.pets.map(p=>[p.index,p]));
const byName=new Map(planning.pets.map(p=>[normalize(p.name),p.index]));

// Toolbox can export the Firebase companion document or a parsed account's companion list.
export function importPets(raw:Record<string,any>,envelope:Record<string,any>,c:CollectionProgress):PetImport{
 const parsed=record(envelope.parsedData??envelope.extraData);
 const account=record(parsed.account??envelope.account);
 const candidates=[
  envelope.companion,envelope.companions,raw.companion,raw.Companion,raw.Companions,
  account.companions,parsed.companions,
  // A standalone companion document can also be pasted into the importer.
  envelope.l!==undefined||envelope.list!==undefined?envelope:undefined
 ];
 let rows:unknown[]|undefined;
 let keyed=false;
 for(const candidate of candidates){
  if(candidate==null)continue;
  const value=decode(candidate),obj=record(value);
  const contents=Array.isArray(value)?value:obj.l??obj.list??obj.owned;
  if(contents===undefined)continue;
  const decoded=decode(contents);
  if(Array.isArray(decoded)){rows=decoded;break;}
  if(decoded&&typeof decoded==='object'){
   const entries=Object.entries(decoded).filter(([k])=>k!=='length');
   if(entries.every(([k])=>/^\d+$/.test(k))){rows=entries.map(([k,v])=>({index:Number(k),value:v}));keyed=true;break;}
  }
 }
 if(!rows)return {found:false,copies:0,unrecognized:0};
 const counts:Record<string,number>={},tradable:Record<string,number>={},upgraded:Record<string,boolean>={};
 let copies=0,unrecognized=0;
 for(const row of rows){
  if(row==null)continue;
  const value=keyed?record(row).value:row;
  const obj=record(value);
  const fields=typeof value==='string'?value.split(','):[];
  const keyedIndex=keyed?record(row).index:undefined;
  const rawIndex=fields.length?fields[0]:typeof value==='number'&&!keyed?value:obj.index??obj.companionIndex??obj.id??keyedIndex;
  const name=typeof obj.name==='string'?byName.get(normalize(obj.name)):undefined;
  const ix=rawIndex!==undefined&&String(rawIndex).trim()!==''?Number(rawIndex):name;
  if(ix===undefined||!Number.isInteger(ix)||!byIndex.has(ix)){unrecognized++;continue;}
  const count=fields.length||typeof value==='number'&&!keyed?1:level(obj.copies??obj.count??(obj.acquired!==undefined?Number(!!obj.acquired):keyed&&typeof value==='number'?value:1));
  if(!count)continue;
  counts[ix]=(counts[ix]||0)+count;copies+=count;
  const tradeCount=fields.length?Number(fields[1]==='1'):level(obj.tradableCount??obj.tradeableCount??(obj.tradable===true?count:0));
  tradable[ix]=(tradable[ix]||0)+Math.min(count,tradeCount);
  if(level(fields[4]??obj.level)>0)upgraded[ix]=true;
 }
 // An unrecognized nonempty export must never erase the user's existing collection.
 if(!copies&&unrecognized)return {found:false,copies:0,unrecognized};
 c.pets=counts;c.petTradable=tradable;c.petUpgraded=upgraded;
 const snake=byIndex.get(99);
 c.vaultCompanion=counts[99]&&snake?(upgraded[99]?snake.upgradedBonus:snake.bonus):0;
 return {found:true,copies,unrecognized};
}
