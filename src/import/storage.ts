import type { StorageProgress } from '../schema';
import { decode, list, level } from './values';

// Toolbox preserves the physical chest positions in ChestOrder and ChestQuantity.
export function importStorage(raw:Record<string,any>):StorageProgress|undefined {
 const order=list(raw.ChestOrder);
 if(!order.length)return undefined;
 const quantities=list(raw.ChestQuantity);
 const items:StorageProgress['items']=[];
 let capacity=0;
 order.forEach((value,slot)=>{
  if(typeof value!=='string'||!value||value==='LockedInvSpace')return;
  capacity++;
  if(value==='Blank')return;
  items.push({raw:value.slice(0,200),amount:level(quantities[slot]),slot});
 });
 const used=decode(raw.InvStorageUsed);
 let chests:Record<string,number>|undefined;
 if(used&&typeof used==='object'){
  chests={};
  for(const [id,value] of Object.entries(used)){
   if(/^(0|[1-9]\d*)$/.test(id)&&value!=null)chests[id]=level(value);
  }
 }
 return {items,capacity,...(chests?{chests}:{})};
}
