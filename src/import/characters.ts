import type { Character, Progress } from '../schema';
import index from '../data/toolbox-index.json';
import locations from '../data/source-locations.json';
import talentCatalog from '../data/talent-catalog.json';
import { decode as decoded, list, record, normalize as norm, level } from './values';
import { importStorage } from './storage';
const talents=talentCatalog as Record<string,{name:string;group:string;description:string}>;
const skillNames=['','Mining','Smithing','Chopping','Fishing','Alchemy','Catching','Trapping','Construction','Worship','Cooking','Breeding','Laboratory','Sailing','Divinity','Gaming','Farming','Sneaking','Summoning','Spelunking','Research'];
export function importCharacters(raw:Record<string,any>,names:unknown[],charSlots:number[],progress:Progress,cardIdByRaw:Map<string,string>,warnings:string[]){
 let charCount=0;
 const characters:Character[]=[];
 const usedIds=new Set<string>();
 for(const i of charSlots){
  const lv=list(raw['Lv0_'+i]);
  const rawName=names[i];
  const nameValue=typeof rawName==='string'?rawName:record(rawName).name;
  const importedName=typeof nameValue==='string'?nameValue.trim():'';
  const old=progress.characters.find(c=>!usedIds.has(c.id)&&new RegExp('^toolbox-(?:slot-)?'+i+'(?:-|$)').test(c.id))
   ||progress.characters.find(c=>!usedIds.has(c.id)&&!!importedName&&norm(c.name)===norm(importedName))
   ||(progress.characters[i]&&!usedIds.has(progress.characters[i].id)?progress.characters[i]:undefined);
  if(old)usedIds.add(old.id);
  const name=importedName||old?.name||'Player '+(i+1);
  const classId=Number(decoded(raw['CharacterClass_'+i]??raw['Class_'+i]));
  const mapId=String(decoded(raw['CurrentMap_'+i])??'');
  const map=index.maps[mapId as keyof typeof index.maps]||'';
  const loc=(locations as Record<string,{world:number}[]>)['place '+map.toLowerCase()];
  const skills={...(old?.skills||{})};
  lv.forEach((v,j)=>{if(skillNames[j])skills[skillNames[j]]=level(v);});
  const c:Character={id:old?.id||'toolbox-slot-'+i,name,className:index.classes[classId]&& !['0','Nope','Filler'].includes(index.classes[classId])?index.classes[classId]:old?.className||'Beginner',
   world:loc?.[0]?.world||old?.world||1,map:map||old?.map||'',combat:level(lv[0]),skills,preset:old?.preset||'',notes:old?.notes||'',
   ...(old?.statValues?{statValues:old.statValues}:{}),...(old?.cardLoadouts?{cardLoadouts:old.cardLoadouts}:{})};
  if(old?.equipment)c.equipment=old.equipment;
  const inventory=importStorage({ChestOrder:raw['InventoryOrder_'+i],ChestQuantity:raw['ItemQTY_'+i]});
  if(inventory){c.inventory=inventory.items;c.inventoryCapacity=inventory.capacity;}
  else if(old?.inventory){c.inventory=old.inventory;c.inventoryCapacity=old.inventoryCapacity;}
  if(old?.talentPresets)c.talentPresets=old.talentPresets;
  const primary=list(raw['PVStatList_'+i]);
  if(primary.length>=4){
   c.statValues={...c.statValues};
   ['Strength','Agility','Wisdom','Luck'].forEach((stat,j)=>{c.statValues![stat]=level(primary[j]);});
  }
  const equip=list(raw['EquipOrder_'+i]);
  if(equip.length>=3){
   const names=(v:unknown)=>Array.from(list(v),x=>typeof x==='string'&&x!=='Blank'&&x!=='0'?((index.itemNames as Record<string,string>)[x]||x.replaceAll('_',' ')):'');
   const quantities=list(raw['EquipQTY_'+i]);
   c.equipment={armor:names(equip[0]),tools:names(equip[1]),food:names(equip[2]),
    ...(quantities.length?{foodQuantities:Array.from(list(quantities[2]),level)}:{})};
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
   c.talentPresets=[{name:'Current talents',levels:talentLevels(mainTalents)},...presets.flatMap((p,j)=>p==null?[]:[{name:'Preset '+(j+1),levels:talentLevels(p)}])];
  }
  const cardPresets=list(raw['CardPreset_'+i]);
  const currentCards=list(raw['CardEquip_'+i]);
  const cardIds=(v:unknown)=>Array.from(list(v).slice(0,8),x=>cardIdByRaw.get(String(x))||'');
  if(cardPresets.length)c.cardLoadouts=cardPresets.flatMap((p,j)=>p==null?[]:[{name:'Preset '+(j+1),cardIds:cardIds(p)}]);
  else if(currentCards.length)c.cardLoadouts=[{name:'Current cards',cardIds:cardIds(currentCards)}];
  if(!loc)warnings.push('World could not be inferred for '+name+'; review its world.');
  characters.push(c);charCount++;
 }
 if(characters.length){
  const ids=new Set(characters.map(c=>c.id));
  progress.characters=[...characters,...progress.characters.filter(c=>!ids.has(c.id))];
 }
 return {characters,charCount};
}
