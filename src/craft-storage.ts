import itemIndex from './data/toolbox-index.json';
import type { StorageProgress } from './schema';

// A chest may contain several stacks of the same item.
export function craftStorageLookup(storage?:StorageProgress){
 if(!storage)return (_id:string,_name:string):number|undefined=>undefined;
 const byId=new Map<string,number>(),byName=new Map<string,number>();
 const names=itemIndex.itemNames as Record<string,string>;
 const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 for(const item of storage.items){
  byId.set(item.raw,(byId.get(item.raw)||0)+item.amount);
 }
 for(const [id,amount] of byId){
  const name=normalize(names[id]||id);
  byName.set(name,(byName.get(name)||0)+amount);
 }
 return (id:string,name:string):number=>byId.get(id)??byName.get(normalize(name))??0;
}
