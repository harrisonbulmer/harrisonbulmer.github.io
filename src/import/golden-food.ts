import type { GoldenFoodProgress } from '../schema';
import foods from '../data/golden-food.json';
import { list, level } from './values';

const ids=new Set(foods.map(f=>f.raw));
export function goldenFoodStacks(order:unknown,quantity:unknown):Record<string,number>{
 const names=list(order),amounts=list(quantity),result:Record<string,number>={};
 names.forEach((raw,i)=>{
  if(typeof raw==='string'&&ids.has(raw))result[raw]=(result[raw]||0)+level(amounts[i]);
 });
 return result;
}
export function importGoldenFood(raw:Record<string,any>,slots:number[],characterIds:string[],previous?:GoldenFoodProgress):GoldenFoodProgress|undefined{
 const hasStorage=raw.ChestOrder!==undefined&&raw.ChestQuantity!==undefined;
 const inventories={...(previous?.inventories||{})};
 let found=hasStorage;
 slots.forEach((slot,i)=>{
  const order=raw['InventoryOrder_'+slot],quantity=raw['ItemQTY_'+slot];
  if(order===undefined||quantity===undefined||!characterIds[i])return;
  inventories[characterIds[i]]=goldenFoodStacks(order,quantity);found=true;
 });
 return found?{storage:hasStorage?goldenFoodStacks(raw.ChestOrder,raw.ChestQuantity):previous?.storage||{},inventories}:previous;
}
